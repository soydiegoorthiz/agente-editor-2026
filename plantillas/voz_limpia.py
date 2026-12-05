"""Voz v2: reducción de ruido por toma (perfil medido en sus propias pausas) + voz más clara y más presente.
Sustituye a trabajo/voz_suave.wav con el mismo reloj (la v1 queda en voz_suave_v1.wav).   python voz_limpia.py
"""
import json, os, shutil, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda f: os.path.join(W, f)
SR, HA = 48000, 0.03
N, HOP = 2048, 512
OVER, FLOOR = 2.0, 0.08     # sustracción fuerte, suelo de −22 dB para que no suene a «robot»
# Pausas reales de cada toma (s), medidas con la energía: el ruido se aprende de aquí, nunca de la voz
PAUSAS = {"IMG_0750": [(0.63, 0.80), (5.45, 5.78), (6.05, 6.20)], "IMG_0755": [(12.45, 13.75)], "IMG_0763": [(10.85, 12.15)],
          "IMG_0759": [(9.0, 9.7), (9.78, 10.05)], "IMG_0768": [(0.02, 0.28), (6.85, 9.4)]}
CADENA = ("highpass=f=95,lowpass=f=15000,afftdn=nf=-40:nr=5:tn=0,"
          "equalizer=f=220:t=q:w=1.1:g=-3.5,equalizer=f=450:t=q:w=1.2:g=-1.5,"   # quita el sonido a caja
          "equalizer=f=2800:t=q:w=1.3:g=4,equalizer=f=5000:t=q:w=1.5:g=2,highshelf=f=9000:g=2,"   # inteligibilidad y aire
          "deesser=i=0.45,acompressor=threshold=-26dB:ratio=3.5:attack=5:release=110:makeup=5,"
          "dynaudnorm=f=150:g=9:p=0.92:m=8,acompressor=threshold=-15dB:ratio=2.5:attack=3:release=80:makeup=2,alimiter=limit=0.94:attack=3:release=40")


def denoise(x, pausas):
    win = np.sqrt(np.hanning(N + 1)[:-1])
    n_fr = 1 + (len(x) - N) // HOP
    X = np.empty((n_fr, N // 2 + 1), np.complex64)
    for i in range(n_fr):
        X[i] = np.fft.rfft(x[i * HOP:i * HOP + N] * win)
    mag = np.abs(X)
    calmos = np.zeros(n_fr, bool)
    for a, b in pausas:
        calmos[int(a * SR / HOP):max(int(a * SR / HOP) + 1, int((b * SR - N) / HOP))] = True
    e = (mag ** 2).sum(1)
    voz_fr = e > np.percentile(e, 60)
    ruido = np.median(mag[calmos], 0) * 1.25
    g = np.clip(1 - OVER * ruido / (mag + 1e-9), FLOOR, 1)
    # suaviza la máscara en frecuencia y tiempo: evita los pitidos típicos («ruido musical»)
    k = np.ones(5) / 5
    g = np.apply_along_axis(lambda v: np.convolve(v, k, "same"), 1, g)
    a_sube, a_baja = 0.35, 0.82
    for i in range(1, n_fr):
        sube = g[i] > g[i - 1]
        g[i] = np.where(sube, a_sube * g[i - 1] + (1 - a_sube) * g[i], a_baja * g[i - 1] + (1 - a_baja) * g[i])
    y = np.zeros(len(x), np.float32); wsum = np.zeros(len(x), np.float32)
    for i in range(n_fr):
        y[i * HOP:i * HOP + N] += np.fft.irfft(X[i] * g[i], N).astype(np.float32) * win
        wsum[i * HOP:i * HOP + N] += win ** 2
    y /= np.maximum(wsum, 1e-3)
    conserva = 10 * np.log10(((mag * g)[voz_fr] ** 2).sum() / ((mag[voz_fr] ** 2).sum() + 1e-9))
    return y, conserva, 10 * np.log10(((mag * g)[calmos] ** 2).sum() / ((mag[calmos] ** 2).sum() + 1e-9))


D = json.load(open(P("words.json"), encoding="utf-8"))
K = json.load(open(P("keep.json"), encoding="utf-8"))
S = json.load(open(P("suave.json"), encoding="utf-8"))
KEEP, DUR, HOLD = D["segments"], D["duration"], S["hold"]
raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", P("audio48k.wav"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                   capture_output=True, check=True).stdout, np.float32).copy()
# limpia cada toma por separado: cada sitio tiene su ruido
ofs = list(K["tomas"].items()) + [("fin", len(raw) / SR)]
limpio = raw.copy()
for (nom, a), (_, b) in zip(ofs, ofs[1:]):
    i, j = int(a * SR), int(b * SR)
    y, conserva, baja = denoise(raw[i:j], PAUSAS[nom])
    limpio[i:i + len(y)] = y[:j - i]
    print(f"{nom}: voz conservada {conserva:+.1f} dB · ruido de pausas {baja:+.1f} dB")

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
if not os.path.exists(P("voz_suave_v1.wav")):
    shutil.copy2(P("voz_suave.wav"), P("voz_suave_v1.wav"))
voz[:total].tofile(P("_voz.f32"))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", P("_voz.f32"), "-af", CADENA + ",aformat=channel_layouts=stereo",
                "-c:a", "pcm_f32le", P("voz_suave.wav")], check=True)
os.remove(P("_voz.f32"))
# Puerta suave al final: el nivelador vuelve a subir el fondo en las pausas; aquí se baja sin morder el final de las palabras
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", P("voz_suave.wav"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
m = x.mean(1); v = int(0.01 * SR)
env = np.sqrt(np.convolve(m ** 2, np.ones(v) / v, "same"))
UMBRAL, RATIO, MAXDB = -34.0, 3.0, 24.0
d = 20 * np.log10(env + 1e-9)
obj = -np.clip((UMBRAL - d) * (RATIO - 1), 0, MAXDB)
hold = int(0.09 * SR)                                            # mantiene abierta la puerta tras cada palabra
from numpy.lib.stride_tricks import sliding_window_view as sw
obj_h = np.pad(sw(obj[::48], hold // 48).max(1), (hold // 48 - 1, 0), mode="edge")
obj = np.interp(np.arange(len(obj)), np.arange(len(obj_h)) * 48, obj_h)
at, rl = np.exp(-1 / (0.004 * SR)), np.exp(-1 / (0.09 * SR))
g = np.empty_like(obj); c = 0.0
for i, o in enumerate(obj):
    k = at if o > c else rl
    c = k * c + (1 - k) * o; g[i] = c
x *= (10 ** (g / 20))[:, None]
x.astype(np.float32).tofile(P("_voz.f32"))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", P("_voz.f32"), "-c:a", "pcm_f32le", P("voz_suave.wav")], check=True)
os.remove(P("_voz.f32"))
print("ok voz_suave.wav")
