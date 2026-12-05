# Piezas comunes: consola en UTF-8, ffmpeg y lectura de vídeo
import subprocess, sys, os, json, shutil
for s in (sys.stdout, sys.stderr):
    try: s.reconfigure(encoding='utf-8')
    except Exception: pass
def fin(m): print('✗ ' + m); sys.exit(1)
def corre(c, **k):
    r = subprocess.run(c, capture_output=True, text=True, encoding='utf-8', errors='replace', **k)
    if r.returncode: fin((r.stderr or r.stdout or 'orden fallida')[-900:])
    return r
def sonda(v):
    r = corre(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', v]); d = json.loads(r.stdout)
    s = next((x for x in d['streams'] if x['codec_type'] == 'video'), None)
    if not s: fin('No hay imagen en ' + v)
    a, b = map(int, s['r_frame_rate'].split('/'))
    return {'w': s['width'], 'h': s['height'], 'fps': a / max(1, b), 'dur': float(d['format']['duration']), 'audio': any(x['codec_type'] == 'audio' for x in d['streams'])}
def carga(p):
    if not os.path.exists(p): fin('No encuentro ' + p)
    return json.load(open(p, encoding='utf-8-sig'))
def guarda(p, o): json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def codificador():   # el más rápido que funcione en este equipo
    if shutil.which('ffmpeg') is None: fin('Falta ffmpeg')
    for c, x in (('h264_nvenc', ['-preset', 'p6', '-rc', 'vbr', '-cq', '15', '-b:v', '0']), ('h264_videotoolbox', ['-b:v', '40M']), ('libx264', ['-preset', 'medium', '-crf', '14'])):
        if subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'color=s=640x640:d=0.1', '-c:v', c, *x, '-f', 'null', '-'], capture_output=True).returncode == 0: return ['-c:v', c, *x]
    fin('Tu ffmpeg no puede codificar H.264')
