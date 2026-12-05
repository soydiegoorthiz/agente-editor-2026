"""restaurar · IA VoiceFixer: reconstruye la voz (más cuerpo, más agudos, menos sala). Mejor sobre audio ya limpio.
  venv\\Scripts\\python.exe restaurar.py entrada.wav salida.wav [--modo 0|1|2]
modo 0 = suave (recomendado), 1 = añade limpieza previa, 2 = para audio muy dañado. La salida va a 44,1 kHz.
"""
import argparse, os, warnings
warnings.filterwarnings("ignore")
from voicefixer import VoiceFixer

ap = argparse.ArgumentParser()
ap.add_argument("entrada"); ap.add_argument("salida"); ap.add_argument("--modo", type=int, default=0)
a = ap.parse_args()
vf = VoiceFixer()
vf.restore(input=a.entrada, output=a.salida, cuda=False, mode=a.modo)
print("ok →", a.salida, os.path.getsize(a.salida))
