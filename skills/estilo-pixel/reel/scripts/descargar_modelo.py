# Descarga el modelo de recorte (Robust Video Matting, GPL-3.0). Pide permiso a la persona antes de ejecutarlo.
import os, urllib.request
U = 'https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_resnet50_fp32.torchscript'
d = os.path.join(os.path.expanduser('~'), '.cache', 'estilo-pixel'); os.makedirs(d, exist_ok=True); p = os.path.join(d, 'rvm_resnet50_fp32.torchscript')
if not os.path.exists(p):
    urllib.request.urlretrieve(U, p + '.parte'); os.replace(p + '.parte', p)
print('Listo: ' + p)
