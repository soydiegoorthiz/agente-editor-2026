# Saca una secuencia de fotogramas de un vídeo tuyo para usarla en «abanico», «analisis» o «tarjeta».
#   python secuencia.py video.mp4 recursos/mi-video [24]     → recursos/mi-video/00.webp … 23.webp
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comun import *
if len(sys.argv) < 3 or not os.path.exists(sys.argv[1]): fin('python secuencia.py video.mp4 recursos/mi-video [24]')
v, d, n = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 24; os.makedirs(d, exist_ok=True)
corre(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', v, '-vf', f'fps={n}/{sonda(v)["dur"]:.4f},scale=360:640:force_original_aspect_ratio=increase,crop=360:640', '-frames:v', str(n), '-start_number', '0', '-c:v', 'libwebp', '-quality', '84', os.path.join(d, '%02d.webp')])
k = len([x for x in os.listdir(d) if x.endswith('.webp')]); s = d.replace(os.sep, '/')
print(f'✓ {k} fotogramas → "seq": "{s}", "n": {k}, "fps": 10')
