"""Pasada 5 · Voz limpia + efectos + música Lo-Fi casi inaudible bajo la voz + máster.  python mezcla.py [--sin-musica]
Todos los tiempos salen de las palabras (words.json) y del reloj (suave.json): si cambian los cortes, no hay que tocar nada.
"""
import json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda f: os.path.join(W, f)
SR, LUFS, TP = 48000, -12, -2   # pidió voz más fuerte: 2 dB sobre los −14 de la guía
DUCK, SFX_MENOS = 3, 7   # v6: la música no se oía; suave pero presente
SIN_MUSICA = "--sin-musica" in sys.argv
S = json.load(open(P("suave.json"), encoding="utf-8"))
WORDS = json.load(open(P("words.json"), encoding="utf-8"))["words"]
VOZ_FIN, OUTT, DUR = S["voz"], S["OUT"], S["total"]
OUT_T, LIFT = VOZ_FIN + 0.1, 5.0    # al acabar la voz la música sube
OUT = os.path.join(HERE, "FINAL - Servipiscinas 3 mitos v6" + (" (sin musica)" if SIN_MUSICA else "") + ".mp4")


def t_de(p, n=1):
    v = 0
    for w in WORDS:
        if w["w"].lower().strip(".,").startswith(p):
            v += 1
            if v == n:
                return w["start"]
    raise SystemExit("no encuentro " + p)


MITO = [t_de("mito", i) for i in (2, 3, 4)]
REAL = [t_de("realidad", i) for i in (1, 2, 3)]
FALSO = [t_de("totalmente", i) for i in (1, 2, 3)]
# En el gancho ningún golpe ni glitch: se confundían con ruido de fondo (nota del usuario sobre los primeros 4 s)
ev = [("uiclick", t_de("botar") - 0.15, -25)]
for t in MITO:
    ev += [("whoosh", t - 0.12, -21), ("impact", t + 0.18, -22), ("glitch", t + 0.2, -26)]
for t in FALSO:
    ev += [("glitch", t - 0.03, -21), ("impact", t, -21)]
for t in REAL:
    ev += [("whoosh", t - 0.12, -21), ("uiclick", t + 0.2, -19), ("impact", t + 0.18, -25)]
for t in (t_de("entre"), t_de("regulas"), t_de("cloro", 2), t_de("que", 3), t_de("mueven"), t_de("oxigenan"), t_de("recibo"),
          t_de("llave") - 0.5, t_de("llega", 3), t_de("calle"), t_de("llévate"), t_de("para")):
    ev.append(("uiclick", t - 0.1, -24))
for t in (t_de("óxido"), t_de("sedimentos"), t_de("mucho")):
    ev.append(("uiclick", t - 0.08, -21))
sv = t_de("servipiscinas")
ev += [("whoosh", sv - 0.18, -22), ("impact", sv + 0.12, -24), ("whoosh", VOZ_FIN - 0.05, -23), ("whoosh", OUTT - 0.08, -20), ("impact", OUTT + 0.27, -22)]


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=True)


def load(path):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


def lufs(x):
    x.astype(np.float32).tofile(P("_tmp.f32"))
    r = run(["ffmpeg", "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", P("_tmp.f32"), "-af", "ebur128", "-f", "null", "-"]).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])


n = int(DUR * SR)
voz = load(P("voz_suave.wav"))[:n]
voz = np.pad(voz, ((0, n - len(voz)), (0, 0)))
mix = voz.copy()
cache = {}
for nom, t, db in ev:
    s = cache.setdefault(nom, load(os.path.join(W, "sfx", nom + ".wav")))
    i = max(0, int(round(t * SR))); j = min(n, i + len(s))
    mix[i:j] += s[:j - i] * (10 ** ((db - SFX_MENOS) / 20))
mus = load(P("musica_propia.wav"))[:n]; mus = np.pad(mus, ((0, n - len(mus)), (0, 0)))
# hueco para la voz: versión de la música con menos presencia donde se entienden las palabras
run(["ffmpeg", "-v", "error", "-y", "-i", P("musica_propia.wav"), "-af", "equalizer=f=350:t=q:w=1:g=-2,equalizer=f=2800:t=q:w=1.1:g=-4,equalizer=f=1200:t=q:w=1:g=-2", "-c:a", "pcm_f32le", P("_mus_hueco.wav")])
mus_h = load(P("_mus_hueco.wav"))[:n]; mus_h = np.pad(mus_h, ((0, n - len(mus_h)), (0, 0))); os.remove(P("_mus_hueco.wav"))
win = int(0.02 * SR)
env = np.sqrt(np.convolve(voz[:, 0] ** 2, np.ones(win) / win, mode="same"))
act = (env > 10 ** (-38 / 20)).astype(np.float32)
at, rl = np.exp(-1 / (0.04 * SR)), np.exp(-1 / (0.6 * SR))
duck = np.empty_like(act); g = 0.0
for k in range(n):
    c = at if act[k] > g else rl
    g = c * g + (1 - c) * act[k]; duck[k] = g
# La música se fija por lo que se oye en un móvil (300 Hz-5 kHz): OBJ dB bajo la voz mientras ella habla. Sin subgraves que el móvil no da.
OBJ = 19
LOW = ["-af", "highshelf=f=6000:g=1,lowshelf=f=140:g=-7"]
def filtra(x, af):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", af, "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)
mus_c = filtra(mus_h * duck[:, None] + mus * (1 - duck[:, None]), "lowshelf=f=140:g=-7")   # con voz, la versión con hueco
mus_c = np.pad(mus_c, ((0, n - len(mus_c)), (0, 0)))[:n]
t = np.arange(n) / SR
banda = lambda x: 10 * np.log10(np.mean(filtra(x, "highpass=f=300,lowpass=f=5000") ** 2) + 1e-12)
fin_v = int(VOZ_FIN * SR)
forma = 10 ** (-DUCK * duck / 20) * np.clip(t / 0.6, 0, 1) * np.clip((DUR - t) / 1.6, 0, 1) * 10 ** (LIFT * np.clip((t - OUT_T) / 0.6, 0, 1) / 20)
vb = banda(voz[:fin_v]); mb = banda(mus_c[:fin_v] * forma[:fin_v, None])
base = vb - OBJ - mb
gain = 10 ** (base / 20) * forma
if SIN_MUSICA:
    gain *= np.clip((t - OUT_T) / 0.6, 0, 1)
mix += mus_c * gain[:, None]
print(f"música: {base:+.1f} dB · banda de móvil: voz {vb:.1f} dB, música {banda(mus_c[:fin_v] * gain[:fin_v, None]):.1f} dB · ducking {DUCK} dB · +{LIFT} dB al final")

# Máster sin normalizador dinámico (subía el fondo y se pasaba de 0 dB): ganancia fija hasta el objetivo + limitador transparente
L0 = lufs(mix)
g = 10 ** ((LUFS - L0) / 20)
(mix * g).astype(np.float32).tofile(P("_mezcla.f32"))
LIM = 10 ** (-2.0 / 20)   # −2 dBFS: margen para que el AAC no se pase de 0 dB al decodificarse
run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", P("_mezcla.f32"), "-af", f"alimiter=limit={LIM:.4f}:attack=3:release=50:level=disabled,aresample=48000", "-c:a", "pcm_s24le", P("master.wav")])
sal = load(P("master.wav"))
tocados = (np.abs(mix * g) > LIM).mean() * 100
print(f"ganancia {20 * np.log10(g):+.1f} dB · {tocados:.2f} % de muestras tocan el limitador · pico antes de limitar {20 * np.log10(np.abs(mix * g).max()):+.1f} dB")
for f in ("_tmp.f32", "_mezcla.f32"):
    os.remove(P(f))
run(["ffmpeg", "-v", "error", "-y", "-i", P("reel-video.mp4"), "-i", P("master.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
     "-shortest", "-movflags", "+faststart", OUT])
r = run(["ffmpeg", "-hide_banner", "-i", OUT, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
li, pk = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1], re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1]
print(f"máster: {li} LUFS · pico {pk} dBTP → {OUT}")
