"""auditar_cortes · comprueba que ningún corte caiga dentro de una frase.  python auditar_cortes.py <carpeta trabajo>
Usa la voz ya limpia de cada toma (voz_ia.wav): sin ruido, lo que queda con energía es habla.
Para cada corte dice qué hay justo antes y después, y lista el habla que se ha quedado FUERA del reel.
"""
import json, os, subprocess, sys
import numpy as np

W = sys.argv[1]; SR = 48000
K = json.load(open(os.path.join(W, "keep.json"), encoding="utf-8"))
tomas = list(K["tomas"].items())
D = json.load(open(os.path.join(W, "words.json"), encoding="utf-8"))
segs = D["segments"]
for idx, (nom, of) in enumerate(tomas):
    fin = tomas[idx + 1][1] if idx + 1 < len(tomas) else 1e9
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(W, nom, "voz_ia.wav"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)
    w = int(0.01 * SR)
    e = 10 * np.log10(np.convolve(x ** 2, np.ones(w) / w, "same")[::w] + 1e-12)
    habla = e > np.percentile(e, 95) - 38
    keep = np.zeros(len(e), bool)
    mis = [(s - of, t - of) for s, t in segs if of <= s < fin]
    for s, t in mis:
        keep[int(s * 100):int(t * 100)] = True
    print(f"--- {nom} · tramos: " + " ".join(f"{s:.2f}-{t:.2f}" for s, t in mis))
    for s, t in mis:
        for nombre, c in (("inicio", s), ("fin", t)):
            k = int(c * 100)
            a, b = e[max(0, k - 4):k + 1].max(), e[k:k + 5].max() if k + 5 <= len(e) else -120
            aviso = "  <-- CORTA HABLA" if habla[max(0, k - 2):k + 3].all() else ""
            print(f"   {nombre} {c:6.2f}: antes {a:6.1f} dB · después {b:6.1f} dB{aviso}")
    # habla que se queda fuera
    i = 0
    while i < len(e):
        if habla[i] and not keep[i]:
            j = i
            while j < len(e) and habla[j] and not keep[j]:
                j += 1
            if j - i >= 6:
                print(f"   FUERA DEL REEL: {i / 100:.2f}-{j / 100:.2f} ({(j - i) * 10} ms) a {e[i:j].max():.1f} dB")
            i = j
        else:
            i += 1
