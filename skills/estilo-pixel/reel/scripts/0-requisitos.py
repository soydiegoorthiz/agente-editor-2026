# python 0-requisitos.py   → dice qué tienes y qué falta (no instala nada)
import shutil, os, sys, importlib.util
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun
def hay(m): return importlib.util.find_spec(m) is not None
CASA = os.path.expanduser('~')
pw = any(os.path.isdir(os.path.join(d, 'node_modules', 'playwright')) for d in (os.getcwd(), os.path.dirname(os.getcwd()), os.path.join(CASA, 'Documents', 'Motion Graphics')))
modelo = os.path.join(CASA, '.cache', 'estilo-pixel', 'rvm_resnet50_fp32.torchscript')
R = [('Python 3.10 o más', sys.version_info >= (3, 10), True, 'python.org'),
     ('ffmpeg', shutil.which('ffmpeg') is not None, True, 'Windows: winget install Gyan.FFmpeg · Mac: brew install ffmpeg'),
     ('Node.js 18 o más', shutil.which('node') is not None, True, 'nodejs.org'),
     ('numpy', hay('numpy'), True, 'pip install numpy'),
     ('OpenCV', hay('cv2'), True, 'pip install opencv-python'),
     ('Playwright, en la carpeta del proyecto', pw, True, 'npm i playwright && npx playwright install chromium'),
     ('faster-whisper: saca el segundo de cada palabra', hay('faster_whisper'), False, 'pip install faster-whisper'),
     ('PyTorch: recorta a la persona (sin él, modo «sin recorte»)', hay('torch'), False, 'pip install torch'),
     ('Modelo de recorte RVM (unos 100 MB, licencia GPL-3.0)', os.path.exists(modelo), False, 'python descargar_modelo.py')]
mal = 0
for n, ok, ob, c in R:
    mal += (not ok and ob); print(('✓ ' if ok else '✗ ' if ob else '· ') + n + ('' if ok else '   → ' + c))
if hay('torch'):
    import torch
    mps = getattr(torch.backends, 'mps', None)
    print('  El recorte usará: ' + ('tarjeta NVIDIA' if torch.cuda.is_available() else 'GPU de Apple' if mps and mps.is_available() else 'el procesador (irá lento)'))
print('\nTodo lo obligatorio está.' if not mal else f'\nFaltan {mal} cosas obligatorias (✗). Las de «·» son opcionales.'); sys.exit(1 if mal else 0)
