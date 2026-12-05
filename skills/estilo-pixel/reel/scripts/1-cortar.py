# 1 · Corta la toma.
#   python 1-cortar.py toma.mp4 --proponer   → trabajo/tramos.json con los trozos que tienen voz (revísalo: de cada frase, SIEMPRE el último intento)
#   python 1-cortar.py toma.mp4              → con tramos.json revisado: trabajo/corte.mp4, voz.wav y palabras.json
import sys, os, re, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
a = sys.argv[1:]; pro = '--proponer' in a; a = [x for x in a if not x.startswith('--')]
if not a or not os.path.exists(a[0]): fin('Dime el vídeo: python 1-cortar.py toma.mp4 --proponer')
v = a[0]; s = sonda(v); os.makedirs('trabajo', exist_ok=True)
if not s['audio']: fin('La toma no tiene sonido')
if pro:
    r = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', v, '-vn', '-af', 'silencedetect=noise=-38dB:d=0.32', '-f', 'null', '-'], capture_output=True, text=True, errors='replace').stderr
    si = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', r)]; sf = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    L, t = [], 0.0
    for i, x in enumerate(si):
        if x - t > .18: L.append([round(max(0, t - .06), 3), round(min(s['dur'], x + .09), 3)])
        t = sf[i] if i < len(sf) else s['dur']
    if s['dur'] - t > .18: L.append([round(max(0, t - .06), 3), round(s['dur'], 3)])
    guarda('trabajo/tramos.json', {'toma': os.path.abspath(v), 'tramos': L})
    print(f'{len(L)} trozos con voz · {sum(b - c for c, b in L):.1f} s → trabajo/tramos.json. Quita los intentos fallidos y vuelve a lanzarlo sin --proponer.'); sys.exit()
T = carga('trabajo/tramos.json')['tramos']
for i, (x, y) in enumerate(T):
    if y - x < .1 or (i and x < T[i - 1][1] - .001): fin(f'El tramo {i + 1} está mal o pisa al anterior: {x}-{y}')
vf = 'fps=60,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1'
fa = ''.join(f'[0:a]atrim={x}:{y},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={y - x - .012:.3f}:d=0.012[a{i}];' for i, (x, y) in enumerate(T))
fv = ''.join(f'[0:v]trim={x}:{y},setpts=PTS-STARTPTS,{vf}[v{i}];' for i, (x, y) in enumerate(T))
n = len(T)
corre(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', v, '-filter_complex', fv + fa + ''.join(f'[v{i}][a{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=1[v][a]', '-map', '[v]', '-map', '[a]', *codificador(), '-pix_fmt', 'yuv420p', '-r', '60', '-c:a', 'aac', '-b:a', '256k', 'trabajo/corte.mp4'])
corre(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', v, '-filter_complex', fa + ''.join(f'[a{i}]' for i in range(n)) + f'concat=n={n}:v=0:a=1[a]', '-map', '[a]', '-ar', '48000', '-ac', '2', 'trabajo/voz.wav'])
if s['w'] > s['h']: print('⚠ La toma es horizontal: he recortado el centro.')
try:
    from faster_whisper import WhisperModel
    W = [{'p': w.word.strip(), 'a': round(w.start, 3), 'b': round(w.end, 3)} for g in WhisperModel(os.environ.get('WHISPER', 'small'), device='cpu', compute_type='int8').transcribe('trabajo/voz.wav', language=os.environ.get('IDIOMA', 'es'), word_timestamps=True)[0] for w in g.words]
    guarda('trabajo/palabras.json', W); print(f'{len(W)} palabras → trabajo/palabras.json')
except ImportError: print('· Sin faster-whisper no hay palabras.json: instálalo o escribe los segundos a mano.')
print(f'✓ trabajo/corte.mp4 · {sonda("trabajo/corte.mp4")["dur"]:.2f} s')
