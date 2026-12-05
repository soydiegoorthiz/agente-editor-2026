"""Corte suave: fundido de imagen de 0,2 s en cada corte, voz limpia y fuerte, y cola a cámara lenta (ella se aleja)
como fondo de la tarjeta final. El reloj de words.json se mantiene.   python corte_suave.py
Requiere cut.py --words-only antes.
"""
import json, os, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda f: os.path.join(W, f)
SR, FPS, HV, HA = 48000, 30, 0.10, 0.03
SLOW = 1.7
# Voz siempre fuerte y clara (guía + nota del 02-11): limpieza, presencia, compresión en dos etapas y nivelado por frase
VOICE = ("highpass=f=85,lowpass=f=15500,afftdn=nf=-28:nr=16:tn=1,"
         "equalizer=f=250:t=q:w=1:g=-2.5,equalizer=f=3000:t=q:w=1.2:g=3,highshelf=f=8000:g=2,"
         "deesser=i=0.35,acompressor=threshold=-24dB:ratio=3:attack=6:release=120:makeup=4,"
         "dynaudnorm=f=200:g=11:p=0.9:m=6,acompressor=threshold=-14dB:ratio=2:attack=4:release=90:makeup=1,alimiter=limit=0.89")

D = json.load(open(P("words.json"), encoding="utf-8"))
K = json.load(open(P("keep.json"), encoding="utf-8"))
KEEP, DUR = D["segments"], D["duration"]
c0, c1 = K["cola_toma5"]
HOLD = round((c1 - c0) * SLOW * FPS) / FPS
n = len(KEEP)

parts, cur, length = [], "[s0]", 0.0
for i, (s, e) in enumerate(KEEP):
    a = s - (HV if i else 0)
    b = e + (HV if i < n - 1 else 0)
    parts.append(f"[0:v]trim={a:.4f}:{b:.4f},setpts=PTS-STARTPTS,fps={FPS},format=yuv420p[s{i}]")
    if i == 0:
        length = b - a
    else:
        off = length - 2 * HV
        parts.append(f"{cur}[s{i}]xfade=transition=fade:duration={2 * HV:.3f}:offset={off:.4f}[x{i}]")
        cur, length = f"[x{i}]", off + (b - a)
parts.append(f"[0:v]trim={c0:.4f}:{c1:.4f},setpts={SLOW}*(PTS-STARTPTS),framerate=fps={FPS},format=yuv420p,trim=duration={HOLD:.4f}[cola]")
parts.append(f"{cur}[cola]concat=n=2:v=1:a=0,fps={FPS}[v]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", P("vertical.mp4"), "-filter_complex", ";".join(parts), "-map", "[v]",
                "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", P("_video_suave.mp4")], check=True)
print(f"imagen: {n} tramos · {length:.3f} s + cola {HOLD:.2f} s")

raw = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", P("audio48k.wav"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                                   capture_output=True, check=True).stdout, np.float32)
total = int(round((DUR + HOLD) * SR))
voz = np.zeros(total + SR, np.float32)
h = int(HA * SR)
fade_in = np.sin(np.linspace(0, np.pi / 2, 2 * h)) ** 2
off = 0.0
for i, (s, e) in enumerate(KEEP):
    a = int(round(s * SR)) - (h if i else 0)
    b = int(round(e * SR)) + (h if i < n - 1 else 0)
    seg = raw[a:b].copy()
    if i:
        seg[:2 * h] *= fade_in
    if i < n - 1:
        seg[-2 * h:] *= fade_in[::-1]
    else:
        f = int(0.12 * SR); seg[-f:] *= np.linspace(1, 0, f)
    pos = int(round(off * SR)) - (h if i else 0)
    voz[pos:pos + len(seg)] += seg
    off += e - s
voz[:total].tofile(P("_voz.f32"))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", P("_voz.f32"), "-af", VOICE + ",aformat=channel_layouts=stereo",
                "-c:a", "pcm_f32le", P("voz_suave.wav")], check=True)
os.remove(P("_voz.f32"))

subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", P("_video_suave.mp4"), "-i", P("voz_suave.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", P("cut.mp4")], check=True)
os.remove(P("_video_suave.mp4"))
tomas = list(K["tomas"].values()); T_TOMA, acu = [], 0.0
for k, o in enumerate(tomas):
    T_TOMA.append(round(acu, 3))
    fin = tomas[k + 1] if k + 1 < len(tomas) else 1e9
    acu += sum(e - s for s, e in KEEP if o <= s < fin)
TOTAL_BASE = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", P("cut.mp4")], capture_output=True, text=True, check=True).stdout)
OUT = round(TOTAL_BASE - 0.30, 3)
json.dump({"voz": round(DUR, 3), "hold": HOLD, "duracion_total": round(DUR + HOLD, 3), "T_TOMA": T_TOMA, "base": round(TOTAL_BASE, 3), "OUT": OUT, "total": round(OUT + 6.03, 3)}, open(P("suave.json"), "w"))
for w_ in [D]:
    for i_, x_ in enumerate(w_["words"][:-1]):
        if x_["w"] == "se" and w_["words"][i_ + 1]["w"] == "llega":
            x_["w"] = "te"
json.dump(D, open(P("words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"ok → cut.mp4 ({DUR + HOLD:.2f} s; voz hasta {DUR:.2f} s), voz_suave.wav")
