"""igualar_voz · ecualización automática: mide el timbre de una voz y lo lleva a una curva de locución profesional.
Corrige lo que no se ve en un EQ fijo: una toma suena a caja, otra lejana, otra apagada.
  python igualar_voz.py entrada.wav salida.wav [--fuerza 0.8]      también se importa: igualar(x, sr, fuerza)
"""
import argparse, subprocess
import numpy as np

# Curva objetivo de una voz de locución cercana (dB relativos, por 1/3 de octava aprox.)
OBJ_F = np.array([60, 90, 125, 180, 250, 350, 500, 700, 1000, 1400, 2000, 2800, 4000, 5600, 8000, 11000, 15000, 20000], float)
OBJ_D = np.array([-24, -12, -5, -1.5, 0, 0, 0, -2, -5, -7.5, -9.5, -10.5, -12.5, -16, -21, -28, -38, -55], float)   # espectro medio del habla con algo de presencia en 2-5 kHz


def igualar(x, sr, fuerza=0.7, maxdb=5.0):
    n, h = 4096, 1024
    w = np.hanning(n)
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::h] * w
    S = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    e = S.sum(1)
    voz = e > np.percentile(e, 45)                 # solo tramos con voz
    ltas = 10 * np.log10(S[voz].mean(0) + 1e-14)
    fq = np.fft.rfftfreq(n, 1 / sr)
    # suavizado de 1/3 de octava
    sm = np.empty_like(ltas)
    for i, f in enumerate(fq):
        a, b = np.searchsorted(fq, f / 1.122), np.searchsorted(fq, f * 1.122) + 1
        sm[i] = ltas[a:max(b, a + 1)].mean()
    obj = np.interp(np.maximum(fq, 60), OBJ_F, OBJ_D)
    rango = (fq > 200) & (fq < 6000)
    dif = obj - sm
    dif -= np.median(dif[rango])                     # solo timbre: no cambia el volumen general
    dif = np.clip(dif * fuerza, -maxdb, maxdb)
    dif[fq < 70] = np.minimum(dif[fq < 70], 0)       # nunca sube graves profundos ni lo que no hay por arriba
    dif[fq > 14000] = np.minimum(dif[fq > 14000], 0)
    # filtro FIR de fase lineal (no emborrona la voz)
    M = 2049
    H = np.interp(np.linspace(0, sr / 2, M // 2 + 1), fq, 10 ** (dif / 20))
    fir = np.roll(np.fft.irfft(H, M), M // 2) * np.hanning(M)
    L = len(x) + M
    y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(fir, L), L)[M // 2:M // 2 + len(x)]
    bandas = {f: float(np.interp(f, fq, dif)) for f in (150, 300, 1000, 3000, 6000, 10000)}
    return y.astype(np.float32), bandas


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("entrada"); ap.add_argument("salida"); ap.add_argument("--fuerza", type=float, default=0.8)
    a = ap.parse_args(); SR = 48000
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", a.entrada, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)
    y, b = igualar(x, SR, a.fuerza)
    print({k: round(v, 1) for k, v in b.items()})
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", a.salida], input=y.tobytes(), check=True)
