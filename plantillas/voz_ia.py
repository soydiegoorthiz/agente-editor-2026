"""Voz final del reel. Por cada toma:
  1) corte de graves por debajo del tono más bajo de SU voz: fuera zumbidos y ambiente sin tocar palabras
  2) quita eco (WPE) + IA de ruido (DeepFilterNet). Toma del gancho a 20 dB (con más se come palabras), resto a 40 dB
Luego: cortes del reel, nivel igualado entre tomas, EQ suave, nivelado lento, compresión 2:1 y puerta entre palabras.
  python voz_ia.py [--ruido 40] [--puerta 34] [--salida trabajo/voz_suave.wav]
"""
import argparse, json, os, subprocess
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--ruido", type=int, default=40)
ap.add_argument("--puerta", type=float, default=34)
ap.add_argument("--salida", default=None)
a_ = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda *f: os.path.join(W, *f)
H = r"D:\Documents\Reels con Claude\Herramientas\limpiar-voz"
SR, HA = 48000, 0.03
CADENA = ("highpass=f=85,equalizer=f=260:t=q:w=1.2:g=-2,equalizer=f=3000:t=q:w=1.3:g=2.5,highshelf=f=8000:g=1,deesser=i=0.3,"
          "dynaudnorm=f=500:g=31:p=0.92:m=3,acompressor=threshold=-18dB:ratio=2:attack=15:release=200:makeup=4.5,alimiter=limit=0.95:attack=5:release=80:level=disabled")


def carga(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).copy()


def f0_baja(x):
    """Tono más bajo de la voz en esta toma (percentil 5, tramos fuertes)."""
    e = np.convolve(x ** 2, np.ones(2400) / 2400, "same")[::2400]
    v = []
    for i in np.where(e > np.percentile(e, 80))[0]:
        s = x[i * 2400:i * 2400 + 4800]
        if len(s) < 4800:
            continue
        ac = np.correlate(s, s, "full")[len(s):]
        a, b = SR // 400, SR // 120
        v.append(SR / (a + ac[a:b].argmax()))
    return float(np.percentile(v, 5))


D = json.load(open(P("words.json"), encoding="utf-8"))
K = json.load(open(P("keep.json"), encoding="utf-8"))
S = json.load(open(P("suave.json"), encoding="utf-8"))
KEEP, DUR, HOLD = D["segments"], D["duration"], S["hold"]
crudo_total = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", P("audio48k.wav")], capture_output=True, text=True, check=True).stdout)
limpio = np.zeros(int(crudo_total * SR) + SR, np.float32)
for nom, a in K["tomas"].items():
    orig = P(nom, "audio48k.wav")
    r_ = 20 if nom == "IMG_0750" else a_.ruido
    corte = min(160.0, 0.85 * f0_baja(carga(orig)))
    corte = max(corte, 110.0) if nom != "IMG_0750" else 160.0
    sal = P(nom, f"final_{int(corte)}_{r_}.wav")
    if not os.path.exists(sal):
        hp = P(nom, "_hp_tmp.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", orig, "-af", f"highpass=f={corte:.0f}:poles=2,highpass=f={corte:.0f}:poles=2", hp], check=True)
        subprocess.run([os.path.join(H, "venv", "Scripts", "python.exe"), os.path.join(H, "limpiar_voz.py"), hp, sal, "--ruido", str(r_)], check=True, stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
        os.remove(hp)
    y = carga(sal)
    # mismo nivel de voz en todas las tomas: solo en el tramo que se usa
    of_fin = [(s - a, e - a) for s, e in KEEP if a <= s < a + len(y) / SR]
    tr = np.concatenate([y[int(s * SR):int(e * SR)] for s, e in of_fin])
    w = int(0.05 * SR)
    pot = np.convolve(tr ** 2, np.ones(w) / w, "same")[::w]
    g = -20.0 - 10 * np.log10(pot[pot > np.percentile(pot, 50)].mean() + 1e-12)
    print(f"{nom}: corte {corte:.0f} Hz · IA {r_} dB · nivel {g:+.1f} dB", flush=True)
    i = int(a * SR)
    limpio[i:i + len(y)] = y * (10 ** (g / 20))

total = int(round((DUR + HOLD) * SR))
voz = np.zeros(total + SR, np.float32)
h = int(HA * SR)
fade_in = np.sin(np.linspace(0, np.pi / 2, 2 * h)) ** 2
off, n = 0.0, len(KEEP)
for i, (s, e) in enumerate(KEEP):
    a = int(round(s * SR)) - (h if i else 0)
    b = int(round(e * SR)) + (h if i < n - 1 else 0)
    seg = limpio[a:b].copy()
    if i:
        seg[:2 * h] *= fade_in
    if i < n - 1:
        seg[-2 * h:] *= fade_in[::-1]
    else:
        f = int(0.12 * SR); seg[-f:] *= np.linspace(1, 0, f)
    pos = int(round(off * SR)) - (h if i else 0)
    voz[pos:pos + len(seg)] += seg
    off += e - s
tmp = P(f"_voz_{os.getpid()}.f32")
voz[:total].tofile(tmp)
out = a_.salida or P("voz_suave.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", tmp, "-af", CADENA + ",aformat=channel_layouts=stereo", "-c:a", "pcm_f32le", out], check=True)
os.remove(tmp)
# Puerta suave entre palabras: se abre pronto y cierra despacio para no morder finales como «-to» o «-so»
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", out, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
fin = int(DUR * SR)
m = x[:fin].mean(1); v = int(0.008 * SR)
d = 10 * np.log10(np.convolve(m ** 2, np.ones(v) / v, "same") + 1e-12)
um = np.percentile(d, 92) - a_.puerta
obj = -np.clip((um - d) * 2.0, 0, 40)
bloq = obj[::48]; k_ = int(0.14 * SR) // 48
obj_h = np.array([bloq[max(0, i - k_):i + 1].max() for i in range(len(bloq))])
obj = np.interp(np.arange(len(obj)), np.arange(len(obj_h)) * 48, obj_h)
at, rl = np.exp(-1 / (0.002 * SR)), np.exp(-1 / (0.10 * SR))
g = np.empty_like(obj); c = -40.0
for i, o in enumerate(obj):
    k = at if o > c else rl
    c = k * c + (1 - k) * o; g[i] = c
x[:fin] *= (10 ** (g / 20))[:, None]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", out], input=x.astype(np.float32).tobytes(), check=True)
print("ok", out)
