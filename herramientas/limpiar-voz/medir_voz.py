"""medir_voz · mide lo que el oído nota: ruido en las pausas, ruido mientras habla y eco tras cada palabra.
  python medir_voz.py a.wav [b.wav ...]
- pausas: nivel del fondo cuando no habla (más negativo = mejor)
- voz/fondo: distancia entre voz y fondo (más = mejor)
- ruido bajo voz: energía que hay ENTRE los armónicos en los tramos con voz, frente a la voz (más negativo = mejor)
- cola de eco: milisegundos que tarda el sonido en caer 20 dB al acabar una frase (menos = menos eco)
"""
import subprocess, sys
import numpy as np

SR = 48000


def cargar(r):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", r, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)


def medir(x):
    w = int(0.01 * SR)
    e = 10 * np.log10(np.convolve(x ** 2, np.ones(w) / w, "same")[::w] + 1e-12)
    voz, fondo = np.percentile(e, 95), np.percentile(e, 5)
    n, h = 2048, 480
    win = np.hanning(n)
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::h] * win
    S = np.abs(np.fft.rfft(fr, axis=1)) ** 2
    ef = 10 * np.log10(S.sum(1) + 1e-12)
    voiced = ef > np.percentile(ef, 70)
    # 300 Hz–6 kHz: valles entre armónicos (percentil bajo) frente a picos, en cada trama con voz
    b = S[voiced][:, int(300 * n / SR):int(6000 * n / SR)]
    valles = 10 * np.log10(np.percentile(b, 15, axis=1) + 1e-12)
    picos = 10 * np.log10(np.percentile(b, 97, axis=1) + 1e-12)
    bajo = float(np.median(valles - picos))
    # cola: tras cada bajada de voz fuerte, cuánto tarda en caer 20 dB
    colas, i = [], 0
    alto = voz - 8
    while i < len(e) - 60:
        if e[i] > alto and e[i + 1] <= alto:
            ref = e[i]
            j = next((k for k in range(i + 1, min(i + 60, len(e))) if e[k] < ref - 20), None)
            if j is not None:
                colas.append((j - i) * 10)
            i += 15
        else:
            i += 1
    return voz, fondo, bajo, float(np.median(colas)) if colas else float("nan"), len(colas)


for r in sys.argv[1:]:
    v, f, b, c, n = medir(cargar(r))
    print(f"{r[-44:]:>44} | voz {v:6.1f} · pausas {f:6.1f} · voz/fondo {v - f:5.1f} dB · ruido bajo voz {b:6.1f} dB · cola de eco {c:4.0f} ms ({n})")
