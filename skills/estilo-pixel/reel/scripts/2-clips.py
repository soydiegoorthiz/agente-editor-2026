# 2 · Parte la toma ORIGINAL en clips para cambiar la ropa y el set con IA (de 4 a 29 s, sin cortes por dentro).
#   python 2-clips.py [segundos máximos]   → clips/clip-1.mp4… y trabajo/clips.json
# Sube cada clip a tu IA con el prompt de prompts.md y guarda lo que devuelva como clips/ia-1.mp4, ia-2.mp4…
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
d = carga('trabajo/tramos.json'); v = d['toma']; s = sonda(v); MAX = float(sys.argv[1]) if len(sys.argv) > 1 else 29
G = []
for a, b in d['tramos']:
    if b - a > MAX - .4: fin(f'El tramo {a}-{b} dura más de {MAX} s: pártelo en dos en tramos.json')
    if G and b - G[-1][0] <= MAX - .4 and a - G[-1][1] < 2.5: G[-1][1] = b
    else: G.append([a, b])
C = []; os.makedirs('clips', exist_ok=True)
for i, (a, b) in enumerate(G, 1):
    a = max(0, a - .15); b = min(s['dur'], b + .15)
    if b - a < 4.2: b = min(s['dur'], a + 4.2); a = max(0, b - 4.2)
    n = round((b - a) * 30); dur = n / 30      # duración exacta en fotogramas
    corre(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-i', v, '-t', f'{dur:.4f}', '-an', '-vf', 'fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1', '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'clips/clip-{i}.mp4'])
    C.append({'i': i, 'ini': round(a, 3), 'dur': dur}); print(f'clip-{i}.mp4 · {dur:.2f} s')
guarda('trabajo/clips.json', C); print(f'Total {sum(c["dur"] for c in C):.1f} s. Prueba SIEMPRE antes con 5 s a 720p y di el coste antes de gastar.')
