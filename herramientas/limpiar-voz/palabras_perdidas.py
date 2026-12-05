"""palabras_perdidas · compara cada palabra entre el audio original y el final: si una baja mucho más que el resto, se ha dañado.
  python palabras_perdidas.py <carpeta trabajo> voz_final.wav
También mira el final de cada tramo: si justo después hay sonido que se quedó fuera (sílabas tipo «produc…to»).
"""
import json, os, subprocess, sys
import numpy as np

W, F = sys.argv[1], sys.argv[2]; SR = 48000


def c(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)


raw = c(os.path.join(W, "audio48k.wav")); fin = c(F)
D = json.load(open(os.path.join(W, "words.json"), encoding="utf-8"))
crudas = json.load(open(os.path.join(W, "words-raw.json"), encoding="utf-8"))["words"]
K = json.load(open(os.path.join(W, "keep.json"), encoding="utf-8"))
words = D["words"]
db = lambda v: 10 * np.log10(np.mean(v ** 2) + 1e-12)
# mapa tiempo final → tiempo original a partir de los tramos
segs = D["segments"]
def a_original(t):
    acu = 0.0
    for s, e in segs:
        if t < acu + (e - s):
            return s + t - acu
        acu += e - s
    return segs[-1][1]
filas = []
for w in words:
    a, b = w["start"], w["end"]
    if b - a < 0.05:
        continue
    ra, rb = a_original(a), a_original(b - 0.001)
    if rb <= ra:
        continue
    f_e = db(fin[int(a * SR):int(b * SR)]); r_e = db(raw[int(ra * SR):int(rb * SR)])
    filas.append((w["w"], a, f_e, r_e, f_e - r_e))
dif = np.array([x[4] for x in filas])
med = np.median(dif)
print(f"{len(filas)} palabras · cambio mediano {med:+.1f} dB · rango {dif.min() - med:+.1f}…{dif.max() - med:+.1f} dB respecto a la mediana")
malas = [x for x in filas if x[4] - med < -10]
print("palabras que bajan más de 10 dB respecto al resto:" if malas else "ninguna palabra baja más de 10 dB respecto al resto")
for w, a, fe, re, d in malas:
    print(f"   {a:6.2f} s «{w}»: original {re:.1f} dB → final {fe:.1f} dB ({d - med:+.1f})")
# sonido justo tras cada corte que se queda fuera
w_ = int(0.01 * SR)
e = 10 * np.log10(np.convolve(raw ** 2, np.ones(w_) / w_, "same")[::w_] + 1e-12)
for i, (s, t) in enumerate(segs):
    sig = segs[i + 1][0] if i + 1 < len(segs) else t + 0.5
    k0, k1 = int(t * 100), int(min(sig, t + 0.5) * 100)
    if k1 > k0:
        pico = e[k0:k1].max(); dentro = np.percentile(e[int(s * 100):int(t * 100)], 90)
        marca = "  <-- REVISAR" if pico > dentro - 12 else ""
        print(f"   tramo {i + 1:2d} acaba {t:6.2f}: pico tras el corte {pico:6.1f} dB, voz del tramo {dentro:6.1f} dB{marca}")
