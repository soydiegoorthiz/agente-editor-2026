# 3 · Pasa cada clip de la IA a 60 fps de verdad (flujo óptico ida y vuelta) y lo estira a su duración exacta: la IA comprime un poco el tiempo.
#   python 3-fluido60.py            todos a la vez     ·   --rapido  sin flujo óptico (repite fotogramas)
#   python 3-fluido60.py --video mi-video.mp4 mi-video-60.mp4   un vídeo entero que ya viene cambiado (conserva su sonido)
import sys, os, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
import cv2, numpy as np
H, W = 1920, 1080
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
RAP = '--rapido' in sys.argv
def lee_uno(c):
    ok, f = c.read()
    if not ok: return None
    if f.shape[:2] != (H, W):
        k = max(W / f.shape[1], H / f.shape[0]); f = cv2.resize(f, None, fx=k + 1e-4, fy=k + 1e-4, interpolation=cv2.INTER_CUBIC); y = (f.shape[0] - H) // 2; x = (f.shape[1] - W) // 2; f = f[y:y + H, x:x + W]
    return f
def lee(p):
    c = cv2.VideoCapture(p); L = []
    while True:
        f = lee_uno(c)
        if f is None: return L
        L.append(f)
class Cola:   # lee el vídeo poco a poco, para no llenar la memoria
    def __init__(s, p): s.c = cv2.VideoCapture(p); s.n = int(s.c.get(7)); s.q = {}; s.k = -1
    def __len__(s): return s.n
    def __getitem__(s, k):
        while s.k < k:
            f = lee_uno(s.c)
            if f is None: return s.q[s.k]
            s.k += 1; s.q[s.k] = f; s.q.pop(s.k - 4, None)
        return s.q[k]
def flujo(dis, a, b):
    g = [cv2.cvtColor(cv2.resize(i, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for i in (a, b)]
    return cv2.resize(dis.calc(g[0], g[1], None), (W, H)) * 2
def mezcla(A, B, ab, ba, u):
    tA = -(1 - u) * u * ab + u * u * ba; tB = (1 - u) ** 2 * ab - u * (1 - u) * ba
    r = lambda I, t, **k: cv2.remap(I, gx + t[..., 0], gy + t[..., 1], cv2.INTER_LINEAR, **k)
    wA = r(A, tA, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); wB = r(B, tB, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    err = np.abs(r(ab, tA) + r(ba, tB)).sum(2); mg = np.hypot(ab[..., 0], ab[..., 1]) + np.hypot(ba[..., 0], ba[..., 1]); dif = np.abs(wA - wB).mean(2)
    mal = ((err > 2 + .35 * mg) & (dif > 14)) | (dif > 60)          # donde el flujo no es fiable, el fotograma más cercano
    m = cv2.GaussianBlur(cv2.dilate(mal.astype(np.float32), np.ones((9, 9))), (0, 0), 5)[..., None]
    return np.clip((wA * (1 - u) + wB * u) * (1 - m) + (wA if u < .5 else wB) * m, 0, 255).astype(np.uint8)
def interp(L, n60):
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(0); N = len(L); k0 = -1
    for n in range(n60):
        x = min(n / n60 * N, N - 1.0); k = int(x); u = x - k
        if RAP or k >= N - 1 or u < .04: yield L[min(k, N - 1)]; continue
        if u > .96: yield L[k + 1]; continue
        if k != k0: ab = flujo(dis, L[k], L[k + 1]); ba = flujo(dis, L[k + 1], L[k]); k0 = k
        yield mezcla(L[k], L[k + 1], ab, ba, u)
def entero(p, d):
    v = sonda(p); L = Cola(p); n = round(len(L) / v['fps'] * 60); print(f'{len(L)} fotogramas a {v["fps"]:.2f} por segundo → {n} a 60', flush=True)
    if not len(L): fin('No puedo leer ' + p)
    q = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '60', '-i', '-', *(['-i', p] if v['audio'] else []), '-map', '0:v', *(['-map', '1:a', '-c:a', 'aac', '-b:a', '256k'] if v['audio'] else []), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-colorspace', 'bt709', '-movflags', '+faststart', d], stdin=subprocess.PIPE)
    for i, f in enumerate(interp(L, n)):
        q.stdin.write(f.tobytes())
        if i % 300 == 0: print(i, 'de', n, flush=True)
    q.stdin.close(); q.wait(); print('✓ ' + d)
def uno(c):
    p = f'clips/ia-{c["i"]}.mp4'
    if not os.path.exists(p): fin(f'Falta {p} (lo que te devolvió la IA para clip-{c["i"]})')
    L = lee(p); n = round(c['dur'] * 60); esp = c['dur'] * sonda(p)['fps']; print(f'ia-{c["i"]}: {len(L)} fotogramas para {c["dur"]:.2f} s')
    if not L: fin('No puedo leer ' + p)
    if abs(len(L) / esp - 1) > .06: print(f'  ⚠ dura un {len(L) / esp * 100 - 100:+.1f} % distinto: revisa que sea el clip correcto')
    q = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '60', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-colorspace', 'bt709', f'clips/f60-{c["i"]}.mp4'], stdin=subprocess.PIPE)
    for f in interp(L, n): q.stdin.write(f.tobytes())
    q.stdin.close(); q.wait(); print(f'✓ clips/f60-{c["i"]}.mp4 · {n} fotogramas')
if __name__ == '__main__':
    if '--video' in sys.argv:
        k = sys.argv.index('--video')
        if len(sys.argv) < k + 3 or not os.path.exists(sys.argv[k + 1]): fin('python 3-fluido60.py --video mi-video.mp4 mi-video-60.mp4')
        entero(sys.argv[k + 1], sys.argv[k + 2]); sys.exit()
    C = carga('trabajo/clips.json'); sel = [int(x) for x in sys.argv[1:] if x.isdigit()]
    if len(C) > 1 and not sel:
        ps = [subprocess.Popen([sys.executable, os.path.abspath(__file__), str(c['i'])] + (['--rapido'] if RAP else [])) for c in C]; sys.exit(max(p.wait() for p in ps))
    for c in C:
        if not sel or c['i'] in sel: uno(c)
