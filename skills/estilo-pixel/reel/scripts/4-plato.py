# 4 · Prepara los fotogramas del montaje: iguala los clips (tamaño, sitio y color), deja el fondo de UN color exacto y recorta a la persona.
#   python 4-plato.py                  con recorte (PyTorch + modelo RVM)
#   python 4-plato.py --sin-recorte    sin PyTorch: las palabras van por encima de la cabeza, no por detrás
#   --casa 2.2 (o varios trozos: --casa 0-2.2,5.6-7.6)   guarda los primeros 2,2 s de tu toma REAL alineados con el plató (para la transición de aura)   ·   --solo-casa  rehace solo eso   ·   --color-original  sin el punto de contraste y saturación en la persona
#   --toma-real original.mp4   con --casa: saca el aura de este vídeo (tu toma sin pasar por la IA, cortada igual) cuando el que editas ya viene cambiado
#   --directo   usa trabajo/corte.mp4 (si no has pasado la toma por una IA; añade --fondo-claro si tu pared es clara y lisa)   ·   --sin-alinear   ·   --color "#EEEAE6"   ·   --hasta 120 (prueba)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
A = sys.argv[1:]
def op(n, d=None): return A[A.index(n) + 1] if n in A else d
CS = [tuple(float(x) for x in q.split('-')) if '-' in q else (0., float(q)) for q in (op('--casa', '') or '').split(',') if q]; CASA, VIV = [list(q) for q in CS], '--color-original' not in A
REC, DIR, ALI, HAS = '--sin-recorte' not in A, '--directo' in A, '--sin-alinear' not in A, int(op('--hasta', 0))
hx = op('--color', '#EEEAE6').lstrip('#'); C = np.array([int(hx[i:i + 2], 16) for i in (4, 2, 0)], np.float32)
os.makedirs('trabajo/f/p', exist_ok=True); os.makedirs('trabajo/f/o', exist_ok=True)
W, H = 1080, 1920; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); xn, yn = X / 540 - 1, Y / 960 - 1
def ss(a, b, x): k = np.clip((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def muestra(p, n=13):
    c = cv2.VideoCapture(p); N = int(c.get(7)); L = []
    for k in np.linspace(min(3, N - 1), max(0, N - 4), n).astype(int):
        c.set(1, int(k)); ok, f = c.read()
        if ok: L.append(f)
    if not L: fin('No puedo leer ' + p)
    return np.median(np.stack(L), 0).astype(np.float32)
def caja(md):   # caja de lo oscuro que no es fondo (persona + asiento). Solo vale con fondo claro
    lum = md.mean(2); bg = np.median(np.concatenate([lum[60:300].ravel()[::9], lum[:, :40].ravel()[::7], lum[:, -40:].ravel()[::7]]))
    if bg < 120: return None
    o = cv2.morphologyEx((lum < bg * .55).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9))); xs = np.where(o[int(H * .45):int(H * .85)].sum(0) > 60)[0]; ys = np.where(o.sum(1) > 8)[0]
    return None if len(xs) < 80 or len(ys) < 80 else (int(xs[0]), int(xs[-1]), int(ys[-1]))
PS = {}
def prepara(i, p):
    md = muestra(p); b = caja(md) if not DIR or '--fondo-claro' in A else None; M = np.float32([[1, 0, 0], [0, 1, 0]])
    if b:
        PS.setdefault('ref', b); r = PS['ref']; s = (r[1] - r[0]) / max(1, b[1] - b[0])
        if not ALI: pass
        elif .75 < s < 1.34: M = np.float32([[s, 0, (r[0] + r[1]) / 2 - s * (b[0] + b[1]) / 2], [0, s, r[2] - s * b[2]]])
        else: print(f'  ⚠ clip {i}: encuadre muy distinto, lo dejo como está')
    mw = cv2.warpAffine(md, M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE); ok = cv2.warpAffine(np.full((H, W), 255, np.uint8), M, (W, H)) > 0
    if not b: print(f'clip {i}: el fondo no es claro y uniforme, lo dejo sin limpiar'); return M, None, np.ones((H, W, 1), np.float32)
    ys, xs = np.where(ok); d = np.minimum(np.minimum(X - xs.min(), xs.max() - X), np.minimum(Y - ys.min(), ys.max() - Y)); FE = ss(0, 1, (d - 3) / 110)[..., None].astype(np.float32)
    lum = mw.mean(2); q = cv2.erode((ok & (lum > np.percentile(lum, 55) * .86)).astype(np.uint8), np.ones((25, 25))) > 0
    r = PS['ref']; z = np.zeros_like(q); z[int(H * .42):min(H, r[2] + 60), max(0, r[0] - 110):r[1] + 110] = True; q &= ~z
    sub = np.zeros_like(q); sub[::8, ::8] = True; q &= sub
    if q.sum() < 400: print(f'clip {i}: no encuentro fondo libre, lo dejo sin limpiar'); return M, None, FE
    def base(a, b): return np.stack([a ** e * b ** f for e in range(4) for f in range(5) if e + f <= 4], -1)
    Bm, full, pol = base(xn[q], yn[q]), base(xn, yn), []
    for ch in range(3):
        v = mw[..., ch][q]; w = np.ones(len(v))
        for _ in range(8):
            co = np.linalg.lstsq(Bm * w[:, None], v * w, rcond=None)[0]; rr = v - Bm @ co; w = np.where(rr < -3, .25, 1.) / np.maximum(1, np.abs(rr) / 3) ** .5   # la sombra pesa menos
        pol.append(full @ co)
    print(f'clip {i}: escala {M[0, 0]:.3f} · fondo limpio'); return M, np.maximum(40, np.stack(pol, -1)).astype(np.float32), FE
net = None
if REC:
    try: import torch
    except ImportError: fin('Falta PyTorch: pip install torch (o usa --sin-recorte)')
    mps = getattr(torch.backends, 'mps', None); dev = 'cuda' if torch.cuda.is_available() else 'mps' if mps and mps.is_available() else 'cpu'
    mp = os.environ.get('RVM') or os.path.join(os.path.expanduser('~'), '.cache', 'estilo-pixel', 'rvm_resnet50_fp32.torchscript')
    if not os.path.exists(mp): fin('Falta el modelo de recorte: python descargar_modelo.py (o usa --sin-recorte)')
    net = torch.jit.load(mp, map_location=dev).to(dev).eval()
N = round(sonda('trabajo/corte.mp4')['dur'] * 60)
if DIR: lista, seg, CL = {0: 'trabajo/corte.mp4'}, [(0, 0, N / 60)], [{'i': 0, 'ini': 0, 'dur': N / 60}]
else:
    CL = carga('trabajo/clips.json'); seg, ac = [], 0.
    for a, b in carga('trabajo/tramos.json')['tramos']: seg.append((ac, a, b)); ac += b - a
    lista = {c['i']: f'clips/f60-{c["i"]}.mp4' for c in CL}
PR = {i: prepara(i, p) for i, p in lista.items()}; V = {}
def cuadro(i, k):   # lectura en orden
    if V.get('i') != i or k < V['k']: V.clear(); V.update(i=i, k=-1, c=cv2.VideoCapture(lista[i]), f=None)
    while V['k'] < k:
        ok, f = V['c'].read()
        if not ok: break
        V['f'] = f; V['k'] += 1
    return V['f']
lut = np.clip(np.clip((np.arange(256) / 255 - .5) * 1.17 + .488 + .05 * np.sin(np.pi * np.arange(256) / 255), 0, 1) + .02 * np.sin(np.pi * np.arange(256) / 255), 0, 1); LUT = (lut * 255 + .5).astype(np.uint8)
def viveza(b):   # contraste en S y saturación, con menos fuerza en la piel para que no se ponga naranja
    lab = cv2.cvtColor(b, cv2.COLOR_BGR2LAB).astype(np.float32); l = cv2.LUT(lab[..., 0].astype(np.uint8), LUT); a, c = lab[..., 1] - 128, lab[..., 2] - 128; k = 1.30 - .14 * np.clip((np.hypot(a, c) - 14) / 18, 0, 1)
    return cv2.cvtColor(np.clip(np.dstack([l.astype(np.float32), 128 + a * k, 128 + c * k]), 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
def guarda_f(n, pn, al):
    cv2.imwrite(f'trabajo/f/p/{n:05d}.jpg', np.clip(pn + .5, 0, 255).astype(np.uint8), [1, 95])
    if al is not None:
        a3 = al[..., None]; fo = np.where(a3 > .02, (pn - (1 - a3) * C) / np.maximum(a3, .02), pn); fo = np.clip(fo, 0, 255).astype(np.uint8); fo = viveza(fo) if VIV else fo
        cv2.imwrite(f'trabajo/f/o/{n:05d}.webp', np.dstack([fo, (al * 255 + .5).astype(np.uint8)]), [cv2.IMWRITE_WEBP_QUALITY, 92])
GAN, CF = {}, np.full((H, W, 3), C, np.float32)
ex = ThreadPoolExecutor(max(2, (os.cpu_count() or 4) - 2)); fut, rec, ja, cab = [], [None] * 4, -1, []; NT = min(N, HAS) if HAS else N
if '--solo-casa' in A: NT = 0
for n in range(NT):
    t = (n + .5) / 60; j = max(k for k in range(len(seg)) if seg[k][0] <= t + 1e-6); t0, a, b = seg[j]; tk = min(b, a + t - t0)
    c = next((c for c in CL if c['ini'] - .02 <= tk <= c['ini'] + c['dur'] + .25), None)
    if c is None: fin(f'El segundo {tk:.2f} de la toma no está en ningún clip')
    f = cuadro(c['i'], max(0, int((tk - c['ini']) * 60))); M, BG, FE = PR[c['i']]
    if f.shape[:2] != (H, W): f = cv2.resize(f, (W, H))
    pn = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LANCZOS4 if M[0, 0] >= 1 else cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE).astype(np.float32) if M[0, 0] != 1 or M[0, 2] or M[1, 2] else f.astype(np.float32); al = None
    if BG is not None:
        if c['i'] not in GAN: GAN[c['i']] = (C / BG * FE).astype(np.float32), (C * (1 - FE)).astype(np.float32)
        g_, b_ = GAN[c['i']]; pn = np.minimum(cv2.add(cv2.multiply(pn, g_), b_), 255, dtype=np.float32)
        q_ = cv2.GaussianBlur(np.abs(cv2.resize(pn, (W // 4, H // 4), interpolation=cv2.INTER_AREA) - C).max(2), (0, 0), 1.2); w = cv2.merge([cv2.resize((1 - ss(4, 16, q_)).astype(np.float32), (W, H))] * 3); pn = cv2.add(pn, cv2.multiply(cv2.subtract(CF, pn), w))   # lo que es casi fondo, fondo exacto: sin anillos
    if net is not None:
        rep = 4 if j != ja else 1
        if j != ja: rec = [None] * 4; ja = j
        with torch.inference_mode():
            s = torch.from_numpy(cv2.cvtColor(pn, cv2.COLOR_BGR2RGB)).to(dev).permute(2, 0, 1)[None].float() / 255
            for _ in range(rep): fg, pha, *rec = net(s, *rec, .4)
        al = np.clip((pha[0, 0].float().cpu().numpy() - .07) / .90, 0, 1)
        if BG is not None:   # el asiento oscuro no es una persona: se añade por diferencia con el fondo
            r = PS['ref']; y0, y1, x0, x1 = int(H * .25), min(H, r[2] + 50), max(0, r[0] - 40), r[1] + 40; al[y0:y1, x0:x1] = np.maximum(al[y0:y1, x0:x1], ss(.36, .62, 1 - pn[y0:y1, x0:x1].mean(2) / C.mean()))
        if n % 6 == 0:
            ys = np.where((al > .6).sum(1) > 20)[0]
            if len(ys):
                xs = np.where((al[ys[0]:ys[0] + 120] > .6).sum(0) > 10)[0]
                if len(xs): cab.append([int(ys[0]), int(xs.mean())])
    fut.append(ex.submit(guarda_f, n, pn.copy(), None if al is None else al.copy()))
    if len(fut) > 40: fut.pop(0).result()
    if n % 300 == 0: print(n, 'de', NT, flush=True)
[x.result() for x in fut]
if CASA:   # la toma real, con la misma alineación que el plató (la cara cae en el mismo sitio)
    os.makedirs('trabajo/f/h', exist_ok=True); M = PR[CL[0]['i']][0]; T0 = np.vstack([M, [0, 0, 1]]).astype(np.float64); TR = op('--toma-real'); v = cv2.VideoCapture(TR or 'trabajo/corte.mp4'); fpr = (v.get(5) or 60.) if TR else 60.; INI = carga('trabajo/tramos.json')['tramos'][0][0] if TR and os.path.exists('trabajo/tramos.json') else 0.
    if TR and not v.isOpened(): fin('No puedo abrir ' + TR)
    def lee(t):
        v.set(1, int(round((INI + t) * fpr)) if TR else int(round(t * 60))); ok, q = v.read()
        if ok and q.shape[:2] != (H, W): z = max(W / q.shape[1], H / q.shape[0]); q = cv2.resize(q, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); y0_, x0_ = (q.shape[0] - H) // 2, (q.shape[1] - W) // 2; q = q[y0_:y0_ + H, x0_:x0_ + W]
        return ok, q
    ok, fr = lee(20 / 60); pl = cv2.imread('trabajo/f/p/00020.jpg'); R = np.eye(3)
    if net is not None and ok and pl is not None:   # ajuste: la IA recoloca un poco a la persona; se igualan cabeza, pies y, al final, la cara
        a0 = cv2.warpAffine(fr, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
        with torch.inference_mode():
            r_ = [None] * 4; s_ = torch.from_numpy(a0[..., ::-1].copy()).to(dev).permute(2, 0, 1)[None].float() / 255
            for _ in range(5): _, ph, *r_ = net(s_, *r_, .4)
        def mide(al):
            o = cv2.morphologyEx((al > .6).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7))); ys = np.where(o.sum(1) > 24)[0]; xs = np.where(o[ys[0]:ys[0] + 110].sum(0) > 12)[0]; return float(ys[0]), float(ys[-1]), float(xs.mean())
        try:
            h, p_ = mide(ph[0, 0].float().cpu().numpy()), mide(cv2.imread('trabajo/f/o/00020.webp', -1)[..., 3] / 255.); k = (p_[1] - p_[0]) / (h[1] - h[0]); k = k if (.5 < k < 2.2 if TR else .85 < k < 1.18) else 1.; R = np.float64([[k, 0, p_[2] - k * h[2]], [0, k, p_[0] - k * h[0]], [0, 0, 1]])
            cx, cy = int(p_[2]), int(p_[0]); x0, x1, y0, y1 = max(0, cx - 110), min(W, cx + 110), cy + 70, min(H, cy + 270); gr = lambda q: cv2.GaussianBlur(cv2.cvtColor(q, cv2.COLOR_BGR2GRAY), (0, 0), 2).astype(np.float32)[y0:y1, x0:x1]
            try:
                cc, wf = cv2.findTransformECC(gr(pl), gr(cv2.warpAffine(a0, R[:2], (W, H))), np.eye(2, 3, dtype=np.float32), cv2.MOTION_TRANSLATION, (3, 200, 1e-4), None, 5)
                if cc > .5 and np.abs(wf[:, 2]).max() < 40: R = np.float64([[1, 0, -wf[0, 2]], [0, 1, -wf[1, 2]], [0, 0, 1]]) @ R
            except cv2.error: pass
            print(f'  casa: escala {k:.3f} · mueve {R[0, 2]:.0f}, {R[1, 2]:.0f} px')
        except Exception as e: print('  ⚠ casa: no he podido ajustarla, queda la alineación del clip')
    E = 1.5; Z = np.float64([[E, 0, 240 * E], [0, E, 300 * E], [0, 0, 1]]) @ R @ T0; v.set(1, 0)
    for n in sorted({n for x, y in CASA for n in range(max(0, int(x * 60) - 1), min(N, int(y * 60) + 2))}):
        ok, f = lee(n / 60)
        if not ok: break
        cv2.imwrite(f'trabajo/f/h/{n:05d}.jpg', cv2.warpAffine(f, Z[:2], (int(1560 * E), int(2460 * E)), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101), [1, 91])
if '--solo-casa' in A: P_ = carga('trabajo/plato.json'); P_['casa'] = CASA; guarda('trabajo/plato.json', P_); print('✓ toma real lista'); sys.exit()
guarda('trabajo/plato.json', {'casa': CASA, 'fotogramas': NT, 'recorte': net is not None, 'limpio': all(p[1] is not None for p in PR.values()), 'color': '#' + hx, 'cabeza_y': int(np.median([c[0] for c in cab])) if cab else 560, 'cabeza_x': int(np.median([c[1] for c in cab])) if cab else 540})
print('✓ trabajo/f y trabajo/plato.json')
