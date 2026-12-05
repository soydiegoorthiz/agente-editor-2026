# 6 · Sonido: suave, musical y con espacio. Sale del guion: cada palabra es una nota afinada con tu música, cada palabra enorme un grave redondo
# con aire y arena de cuadros, y todo pasa por la misma sala. Voz por encima y máster a −14 LUFS / −1,5 dBTP.
#   python 6-sonido.py guion.json imagen.mp4 FINAL.mp4 [--musica musica.mp3] [--bajo 20] [--clasico]
import sys, os, re, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import numpy as np
A = sys.argv[1:]; mus = A[A.index('--musica') + 1] if '--musica' in A else None; a = [x for i, x in enumerate(A) if not x.startswith('--') and x != mus and (not i or A[i - 1] != '--bajo')]; CLA = '--clasico' in A; BAJO = float(A[A.index('--bajo') + 1]) if '--bajo' in A else 20
if len(a) < 3: fin('python 6-sonido.py guion.json imagen.mp4 FINAL.mp4')
G = carga(a[0]); SO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sonidos'); SR = 48000; D = sonda(a[1])['dur']; N = int(D * SR); rng = np.random.default_rng(11)
def lee(p, dur=None): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, *(['-t', str(dur)] if dur else []), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def lufs(x):
    if not len(x) or np.abs(x).max() < 1e-5: return -70.
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode('utf8', 'replace'); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
MUS = lee(mus, D) if mus else None
# ---------- notas en la tonalidad de tu música (pentatónica: nunca chocan)
raiz, esc = 0, [0, 3, 5, 7, 10]
if MUS is not None:
    m = MUS[:SR * 30].mean(1); S = np.abs(np.fft.rfft(m * np.hanning(len(m)))); fr = np.fft.rfftfreq(len(m), 1 / SR); ch = np.zeros(12)
    for k in np.where((fr > 110) & (fr < 1400))[0]: ch[int(round(12 * np.log2(fr[k] / 440))) % 12] += S[k] ** 1.2
    MA = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]); MI = np.array([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
    _, raiz, tp = max([(np.corrcoef(np.roll(p, k), ch)[0, 1], k, n) for p, n in ((MA, 'mayor'), (MI, 'menor')) for k in range(12)]); esc = [0, 2, 4, 7, 9] if tp == 'mayor' else esc
    print('tonalidad de la música:', ['La', 'La#', 'Si', 'Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#'][raiz], tp)
def nota(g, o=1): q, r = divmod(g, 5); return 220 * 2 ** ((raiz + esc[r]) / 12 + q + o)
def kalimba(fq, d=.34, br=1.):
    t = np.arange(int(d * 2.2 * SR)) / SR; x = np.sin(2 * np.pi * fq * t + .6 * np.exp(-t * 30) * np.sin(2 * np.pi * fq * 2.01 * t)) * np.exp(-t / d * 2.6) + .2 * br * np.sin(2 * np.pi * fq * 3.93 * t) * np.exp(-t / d * 8); x *= np.minimum(1, t / .003); return np.stack([x, x], 1)
SECO, SALA, C, LOG = np.zeros((N, 2)), np.zeros((N, 2)), {}, []
def pon(n, t, db, p=0, rev=.3, tono=0, ini=False):
    if isinstance(n, str):
        if n not in C:
            # tus propios sonidos mandan: sonidos/mios/<nombre>.wav o .mp3
            q = next((p for p in (os.path.join(SO, 'mios', n + e) for e in ('.wav', '.mp3')) if os.path.exists(p)), os.path.join(SO, 'nuevos', n + '.wav'))
            if not os.path.exists(q): fin('Falta el sonido ' + n)
            C[n] = lee(q)
        x = C[n].copy()
    elif '--notas' not in sys.argv: return      # las notas son opcionales
    else: x = n.copy()
    if tono: k = 2 ** (tono / 12); i = np.arange(0, len(x) - 1, k); j = i.astype(int); f = (i - j)[:, None]; x = x[j] * (1 - f) + x[j + 1] * f
    x *= np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.414 * 10 ** (db / 20)
    pk = 0 if ini else int(np.argmax(np.convolve(np.abs(x).max(1), np.ones(240) / 240, 'same'))); i = int(t * SR) - pk      # el golpe cae en su fotograma
    if i < 0: x = x[-i:]; i = 0
    e = min(N, i + len(x))
    if e > i: SECO[i:e] += x[:e - i]; SALA[i:e] += x[:e - i] * rev
    LOG.append(t)
g, fk, gk = [0], [0], [0]; MEL = [0, 2, 3, 1, 4, 3, 5, 2, 4, 6, 5, 3, 4, 2, 1, 3]
def palabra(t, db=-22):
    if '--notas' not in sys.argv: return pon('aire-suave', t, db - 12, p=[-.3, .25, 0][g[0] % 3], tono=[0, 2, -3, 1][g[0] % 4]) or g.__setitem__(0, g[0] + 1)
    pon(kalimba(nota(MEL[g[0] % 16]), .24, .5), t, db, p=[-.35, .3, -.1, .4, 0][g[0] % 5], rev=.5, ini=True); g[0] += 1
def frase(t, ns, paso=.06, db=-21):
    fk[0] += 1
    for i, k in enumerate(ns if fk[0] % 2 else ns[:4]): pon(kalimba(nota(k, 1 if i or fk[0] % 2 else 0), .4, .6), t + i * (paso if fk[0] % 2 else .018), db - .6 * i, p=-.4 + .8 * i / max(1, len(ns) - 1), rev=.75, ini=True)
def grande(t, db=-14): k = 'abc'[gk[0] % 3]; gk[0] += 1; pon('golpe-' + k, t, db - 10, rev=.16); pon('aire-suave', t - .05, db - 14, rev=.5); pon('arena', t + .08, db - 12, rev=.7)
def viaje(t, db=-19): pon('aire-largo', t, db - 6, rev=.5)
if not CLA:
    ol = 0
    for p in G['piezas']:
        t, tp = p.get('t', 0), p['tipo']
        if tp == 'linea': [palabra(w[1] + .02) for w in p['palabras']]
        elif tp == 'gigante':
            e = p.get('entrada', 'golpe')
            if e == 'descifra': frase(t + .02, [0, 2, 4, 5, 7][:max(3, len(p['texto']) // 2)], .06, -20); pon('golpe-b', t + .06, -20)
            elif e == 'mosaico': pon('aura-corta', t + .2, -12, rev=.45); pon('golpe-b', t + .12, -21)
            else: grande(t + .06)
            if p.get('explosion'): pon('ola-' + 'abc'[ol % 3], t + .12, -11, rev=.5, ini=True); ol += 1; frase(t + .1, [0, 2, 5], .05, -21)
            if p.get('chispas'): pon('chispas', t + .08, -16, rev=.7, ini=True)
            if p.get('tachado'): pon('aire-suave', p['tachado'] + .1, -19, tono=-3)
            if p.get('vuela'): pon('aire-largo', p.get('hasta', t + .6), -18, rev=.5)
            if p.get('cicla'): [pon('toque', t + .085 * i, -19, tono=2 + i) for i in range(len(p['cicla']) + 1)]
            if p.get('muestras'): [pon('toque', t + .12 + .11 * i, -19, tono=i * 2) for i in range(5)]
        elif tp == 'etiqueta': pon('aire-suave', t + .06, -23); pon('golpe-b', t + .2, -21); pon('chispas', t + .22, -18, rev=.6, ini=True)
        elif tp == 'tarjeta': pon('aire-suave', t + .05, -24, rev=.35); pon('toque', t + .2, -15)
        elif tp == 'logo': pon('golpe-b', t + .06, -20); frase(t + .06, [0, 2, 4, 5, 7]); pon('chispas', t + .1, -16, rev=.7, ini=True)
        elif tp == 'prompt':
            pon('aire-suave', t, -21); pon('toque', t + .06, -16)
            for w in p['palabras']: pon('toque', w[1] + rng.uniform(0, .02), -21 - rng.uniform(0, 3), p=rng.uniform(-.2, .2), tono=rng.uniform(4, 8), rev=.18)
            if p.get('enviar'): pon('toque', p['enviar'], -14); pon('aire-suave', p['enviar'] + .12, -19, tono=3); frase(p['enviar'] + .05, [2, 4, 6], .05, -22)
        elif tp == 'comentario':
            pon('aire-suave', t, -23)
            for i in range(len(p['texto'])): pon('toque', p.get('escribe', t + .4) + .085 * i, -18, tono=5 + i * .4, rev=.2)
            if p.get('enviar'): pon('toque', p['enviar'], -13); frase(p['enviar'] + .06, [4, 6, 8], .05, -20)
        elif tp == 'abanico':
            for i in range(len(p.get('cartas', [0, 0, 0]))): pon('aire-suave', t + .04 + .12 * i, -23, p=[-.4, .4, 0][i % 3], rev=.35); pon('toque', t + .16 + .12 * i, -16, tono=i * 2)
        elif tp == 'analisis':
            z = p.get('hasta', t + 1.9); pon('aire-largo', t + .25, -15, rev=.5); pon('aire-largo', z + .15, -15, rev=.5)
            for i in range(6): pon('toque', t + .8 + i * (z - t - 1) / 6, -19, p=-.4 + .16 * i, tono=3 + i % 2, rev=.2)
        elif tp == 'escena': pon('ola-a', t + .1, -11, rev=.5, ini=True); pon('golpe-b', t + .55, -20); pon('ola-b', p.get('hasta', t + 1) + .06, -12, rev=.5, ini=True)
        elif tp == 'mensaje': pon('aire-suave', t, -22); pon('toque', t + .12, -13); pon('chispas', t + .08, -18, rev=.6, ini=True)
        elif tp == 'deshacer': pon('deshacer', t + .35, -5, rev=.6, ini=True); pon('aire-largo', t + .6, -18, rev=.5); pon('armar', p['vuelve'] - .35, -7, rev=.6, ini=True)
    for f in G.get('fondos', []):
        if f['t'] > 0: pon('ola-' + 'bca'[ol % 3], f['t'] + .04, -11, rev=.5, ini=True); ol += 1; pon('aire-largo', f['t'] + .25, -22)
    for c in G.get('camara', []):
        if c['t'] > .3: viaje(c['t'] + .12, -21 if c.get('d', .5) < .6 else -24)
    au = G.get('aura') or []
    for a_ in (au if isinstance(au, list) else [au]):
        if a_.get('vuelve') is not None: pon('aura-corta', a_['vuelve'] + .2, -12, rev=.45)
        pon('aura', a_['t'] + a_.get('dur', .9) * .55, -9, rev=.45)
    pon('aire-grave', .10, -25)
else:      # el diseño anterior, con los sonidos «clásicos» de interfaz
    PIC = json.load(open(os.path.join(SO, 'clasicos', 'picos.json'))); TAP = ['tap-a', 'tap-b', 'tap-c', 'tap-d']; k = [0]
    def s(n, t, db): x = lee(os.path.join(SO, 'clasicos', n + '.wav')); pon(x * 1.0, t - PIC.get(n, 0), db, rev=.1, ini=True)
    for p in G['piezas']:
        if p['tipo'] == 'linea':
            for w in p['palabras']: s(TAP[k[0] % 4], w[1], -14); k[0] += 1
        elif p['tipo'] == 'gigante': s('drop-a', p['t'] + .06, -9); s('haptico-b', p['t'] + .06, -13)
        elif p.get('t') is not None: s('encajar', p['t'] + .15, -12)
# ---------- la misma sala para todo
L = int(1.1 * SR); t = np.arange(L) / SR; ir = rng.normal(0, 1, (L, 2)) * np.exp(-t * 5.6)[:, None] * np.minimum(1, t / .012)[:, None]
F = np.fft.rfft(ir, axis=0); fr = np.fft.rfftfreq(L, 1 / SR); F *= (1 / np.sqrt(1 + (260 / np.maximum(fr, 1)) ** 4) / np.sqrt(1 + (fr / 6200) ** 4))[:, None]; ir = np.fft.irfft(F, L, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(N + L))); X = SECO + .55 * np.fft.irfft(np.fft.rfft(SALA, nf, axis=0) * np.fft.rfft(ir, nf, axis=0), nf, axis=0)[:N]; X = np.tanh(X * 1.15) / 1.15
hay = os.path.exists('trabajo/voz.wav'); mix = np.zeros((N, 2)); voz = lee('trabajo/voz.wav', D) if hay else mix; m = min(N, len(voz)); LV = lufs(voz); mix[:m] += voz[:m]
if hay: X *= 10 ** (np.clip(LV - BAJO - lufs(X), -30, 10) / 20)      # el conjunto, BAJO LU por debajo de la voz (20 por defecto) (que acompañe, no que tape)
mix += X
if MUS is not None: x = np.resize(MUS, (N, 2)) if len(MUS) < N else MUS[:N].copy(); x *= 10 ** (((LV if hay else -14) - 22 - lufs(x)) / 20); f = min(N, int(.8 * SR)); x[-f:] *= np.linspace(1, 0, f)[:, None]; mix += x
f = min(N, int(.05 * SR)); mix[-f:] *= np.linspace(1, 0, f)[:, None]; os.makedirs('trabajo', exist_ok=True); mix.astype(np.float32).tofile('trabajo/_mezcla.f32'); ent = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', 'trabajo/_mezcla.f32']
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', *ent, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, errors='replace').stderr; J = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
LN = f'loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={J["input_i"]}:measured_TP={J["input_tp"]}:measured_LRA={J["input_lra"]}:measured_thresh={J["input_thresh"]}:offset={J["target_offset"]}:linear=true'
corre(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', a[1], *ent, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', LN, '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-t', f'{D:.4f}', '-movflags', '+faststart', a[2]]); os.remove('trabajo/_mezcla.f32')
print(f'✓ {a[2]} · {len(LOG)} sonidos · {lufs(lee(a[2])):.1f} LUFS')
