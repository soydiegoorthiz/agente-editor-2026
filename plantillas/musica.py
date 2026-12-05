"""Música original del reel, generada por síntesis (sin muestras ni temas ajenos) y hecha a medida de su línea de tiempo:
gancho en tensión → MITO: oscura y contenida → REALIDAD: se abre y brilla → cierre con melodía y final en el outro.
Timbre «agua»: arpegio de gotas con eco, pad suave y bajo redondo.   python musica.py → trabajo/musica_propia.wav
"""
import json, os, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
SR = 48000
S = json.load(open(os.path.join(W, "suave.json"), encoding="utf-8"))
WORDS = json.load(open(os.path.join(W, "words.json"), encoding="utf-8"))["words"]
DUR, VOZ, OUT, TT = S["total"], S["voz"], S["OUT"], S["T_TOMA"]
BPM = 104.0
BEAT = 60 / BPM
BAR = 4 * BEAT
N = int(DUR * SR) + SR
rng = np.random.default_rng(21)


def t_de(p, n=1):
    v = 0
    for w in WORDS:
        if w["w"].lower().strip(".,").startswith(p):
            v += 1
            if v == n:
                return w["start"]
    raise SystemExit(p)


MITO = [t_de("mito", i) for i in (2, 3, 4)]
REAL = [t_de("realidad", i) for i in (1, 2, 3)]
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
# La menor natural con color «abierto»: Am9 · Fmaj7 · C · G(add9). Notas MIDI.
ACORDES = [([57, 64, 67, 71, 72], 45), ([53, 60, 64, 69, 72], 41), ([48, 55, 64, 67, 72], 48), ([55, 62, 67, 69, 74], 43)]
tiempo = np.arange(N) / SR


def apertura(t):
    """0 = oscura y contenida · 1 = abierta y brillante. Sigue la historia del vídeo."""
    pts = [(0, .12), (MITO[0] - .4, .42), (MITO[0], .12), (REAL[0] - .15, .15), (REAL[0] + .25, .8), (MITO[1] - .2, .8), (MITO[1], .12),
           (REAL[1] - .15, .15), (REAL[1] + .25, .8), (MITO[2] - .2, .8), (MITO[2], .12), (REAL[2] - .15, .15), (REAL[2] + .25, .8),
           (TT[4], .7), (VOZ - .2, .75), (VOZ + .4, 1), (DUR, 1)]
    return np.interp(t, *zip(*pts))


def lp(x, fc):
    """Paso bajo de 2 polos (biquad) con numpy puro, sin bucles lentos en estéreo mínimo."""
    w = 2 * np.pi * fc / SR; q = 0.707
    a = np.sin(w) / (2 * q); c = np.cos(w)
    b0, b1, b2, a0, a1, a2 = (1 - c) / 2, 1 - c, (1 - c) / 2, 1 + a, -2 * c, 1 - a
    from scipy.signal import lfilter
    return lfilter([b0 / a0, b1 / a0, b2 / a0], [1, a1 / a0, a2 / a0], x, axis=0)


def env_ar(n, ata, sol):
    e = np.ones(n); a, s = int(ata * SR), int(sol * SR)
    e[:a] = np.linspace(0, 1, max(a, 1))[:a]
    if s:
        e[-s:] *= np.linspace(1, 0, s)
    return e


def pon(buf, i, s):
    if i >= len(buf):
        return
    j = min(len(buf), i + len(s))
    buf[max(i, 0):j] += s[max(0, -i):j - i]


pad = np.zeros((N, 2), np.float32); bajo = np.zeros(N, np.float32); gotas = np.zeros((N, 2), np.float32)
bombo = np.zeros(N, np.float32); palma = np.zeros(N, np.float32); hihat = np.zeros(N, np.float32); campana = np.zeros((N, 2), np.float32)
n_bars = int(DUR / BAR) + 2
for b in range(n_bars):
    t0 = b * BAR; notas, raiz = ACORDES[b % 4]; i0 = int(t0 * SR); L = int(BAR * SR * 1.12); tt = np.arange(L) / SR
    # pad: tres sierras desafinadas por nota, en estéreo
    e = env_ar(L, 0.18, 0.5)
    for m in notas:
        for det, pan in ((-0.09, .25), (0.0, .5), (0.09, .75)):
            f = hz(m + det)
            fase = rng.random() * 6.28
            v = sum(np.sin(2 * np.pi * f * k * tt + fase * k) / k ** 1.25 for k in range(1, 7)) * e * 0.05
            pon(pad, i0, np.stack([v * (1 - pan), v * pan], 1).astype(np.float32))
    # bajo: patrón sincopado redondo
    for paso, dur in ((0, .9), (1.5, .4), (2.5, .4), (3, .8)):
        tb = np.arange(int(dur * BEAT * SR)) / SR
        fb = hz(raiz - 12 + 12 if raiz < 40 else raiz)
        v = (np.sin(2 * np.pi * fb * tb) + 0.25 * np.sin(4 * np.pi * fb * tb)) * env_ar(len(tb), 0.006, min(.12, dur * BEAT * .6)) * 0.34
        pon(bajo, int((t0 + paso * BEAT) * SR), v.astype(np.float32))
    # gotas: arpegio en semicorcheas con caída de tono, tipo gota de agua
    orden = [0, 2, 4, 3, 1, 3, 2, 4, 0, 2, 3, 4, 1, 3, 4, 2]
    for k, o in enumerate(orden):
        if k % 8 == 3 and b % 2:      # respira: alguna nota se omite
            continue
        m = notas[o] + 12
        tg = np.arange(int(0.34 * SR)) / SR
        f = hz(m) * (1 + 0.5 * np.exp(-tg * 70))
        v = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tg * 11) * env_ar(len(tg), 0.002, 0.02) * (0.18 if k % 4 == 0 else 0.12)
        pan = .5 + .34 * np.sin(k * 1.7)
        pon(gotas, int((t0 + k * BEAT / 4) * SR), np.stack([v * (1 - pan), v * pan], 1).astype(np.float32))
    # batería
    for p in range(4):
        tk = np.arange(int(.28 * SR)) / SR
        v = np.sin(2 * np.pi * np.cumsum(52 + 95 * np.exp(-tk * 32)) / SR) * np.exp(-tk * 13) * .62
        pon(bombo, int((t0 + p * BEAT) * SR), v.astype(np.float32))
    for p in (1, 3):
        tc = np.arange(int(.17 * SR)) / SR
        v = lp(rng.standard_normal(len(tc)), 5200) * np.exp(-tc * 24) * .2
        pon(palma, int((t0 + p * BEAT) * SR), v.astype(np.float32))
    for p in range(8):
        th = np.arange(int(.05 * SR)) / SR
        ruido = rng.standard_normal(len(th)); v = (ruido - lp(ruido, 7500)) * np.exp(-th * 95) * (.1 if p % 2 else .05)
        pon(hihat, int((t0 + p * BEAT / 2) * SR), v.astype(np.float32))
# melodía de campana solo en el cierre: motivo propio sobre el acorde
MOTIVO = [(0, 76, 1.0), (1.0, 79, .5), (1.5, 76, .5), (2, 74, 1), (3, 72, .5), (3.5, 74, .5), (4, 72, 1.5), (6, 69, 1), (7, 71, 1)]
ini = np.ceil((VOZ + .05) / BAR) * BAR
for rep in range(4):
    for p, m, d in MOTIVO:
        t = ini + rep * 2 * BAR + p * BEAT
        if t > DUR - 1.5:
            continue
        tg = np.arange(int(1.3 * SR)) / SR
        f = hz(m)
        v = (np.sin(2 * np.pi * f * tg) + .35 * np.sin(2 * np.pi * 2.76 * f * tg) * np.exp(-tg * 7)) * np.exp(-tg * 3.2) * env_ar(len(tg), .003, .05) * .13
        pon(campana, int(t * SR), np.stack([v * .55, v * .45], 1).astype(np.float32))

t = tiempo
o = apertura(t)[:, None]
# el pad se abre y se cierra: mezcla entre dos versiones filtradas
pad_osc, pad_br = lp(pad, 1300), lp(pad, 5000)   # más cuerpo en medios: que se oiga también en el altavoz del móvil
pad_mix = pad_osc * (1 - o) + pad_br * o
# bombeo del pad y el bajo con el bombo: da pulso sin subir el volumen
bomba = np.convolve(np.abs(bombo), np.ones(int(.09 * SR)) / int(.09 * SR), "same"); bomba = np.clip(bomba / (bomba.max() + 1e-9), 0, 1)[:, None]
pump = 1 - .42 * bomba
# ecos de las gotas: corchea con puntillo, cruzados
def eco(x, seg, fb, n=5):
    y = x.copy(); d = int(seg * SR)
    for k in range(1, n):
        c = np.zeros_like(x)
        c[d * k:] = x[:-d * k] * fb ** k
        if k % 2:
            c = c[:, ::-1]
        y += c
    return y
gotas_e = eco(gotas, BEAT * .75, .42)
gotas_e = lp(gotas_e, 7000)
ogot = .35 + .65 * np.clip((o - .25) / .5, 0, 1)   # las gotas se oyen siempre, más en las realidades
batk = np.interp(t, [0, TT[1] - BAR, TT[1], DUR], [0, .3, 1, 1])
ohat = np.clip((o[:, 0] - .45) / .3, 0, 1)
mezcla = pad_mix * pump * .95 + np.stack([bajo, bajo], 1) * pump * (.3 + .35 * o) + gotas_e * ogot * 1.0 + (np.stack([bombo * batk] * 2, 1)) * .5 \
    + np.stack([palma * ohat] * 2, 1) * .9 + np.stack([hihat * ohat] * 2, 1) + campana * 1.25
# reverberación ligera de cola (peines) para unir todo sin efecto de cueva
rev = sum(eco(mezcla, d, .28, 3) for d in (.031, .047, .071)) / 3
mezcla = mezcla * .85 + lp(rev, 5000) * .22
# entrada y final musical en el último compás
mezcla *= (np.clip(t / .5, 0, 1) * np.clip((DUR - t) / 1.4, 0, 1))[:, None]
mezcla = np.tanh(mezcla * 1.15) / 1.15
mezcla = mezcla[:int(DUR * SR)]
mezcla /= np.abs(mezcla).max() + 1e-9
mezcla = (mezcla * .89).astype(np.float32)
sal = os.path.join(W, "musica_propia.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", sal], input=mezcla.tobytes(), check=True)
print(f"ok {sal} · {DUR:.2f} s · {BPM:.0f} BPM")
