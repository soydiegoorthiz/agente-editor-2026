"""Une las tomas (en el orden del guion) en una sola línea de tiempo y escribe keep.json.
Orden: gancho · cloro · bombas solares · agua de la llave · cierre.  python unir_tomas.py
"""
import json, os, shutil, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda *f: os.path.join(W, *f)
# toma → tramos que se quedan (s, relativos a la toma)
TOMAS = {
    "IMG_0750": [(0.72, 5.52)],
    "IMG_0755": [(0.80, 1.44), (1.76, 4.70), (5.08, 6.84), (7.06, 7.92), (8.10, 12.62)],
    "IMG_0763": [(0.60, 4.83), (5.12, 10.82)],
    "IMG_0759": [(0.58, 1.10), (1.30, 3.60), (3.70, 5.30), (5.38, 8.95)],
    "IMG_0768": [(0.20, 6.80)],   # de 6,72 a 9,5 sale andando: fondo de la tarjeta final (lo añade corte_suave.py)
}
FIXES = {"plaza": "plata", "cloros": "cloro", "152135": "15 #21-35", "resto": "recibo", "del": "del"}

dur = lambda f: float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                                     capture_output=True, text=True, check=True).stdout)
names = list(TOMAS)
for t in names:
    shutil.copy2(P("tomas", t + ".json"), P(t, "words-raw.json"))
OFFS, acc = [], 0.0
for t in names:
    OFFS.append(acc)
    acc += dur(P(t, "vertical.mp4"))

lst = P("_concat.txt")
open(lst, "w", encoding="utf-8").write("".join(f"file '{P(t, 'vertical.mp4')}'\n".replace("\\", "/") for t in names))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", P("vertical.mp4")], check=True)
os.remove(lst)

ins, fil = [], []
for k, t in enumerate(names):
    ins += ["-i", P(t, "audio48k.wav")]
    d = (OFFS[k + 1] if k + 1 < len(names) else acc) - OFFS[k]
    fil.append(f"[{k}:a]apad=whole_dur={d:.6f},atrim=0:{d:.6f}[a{k}]")
fil.append("".join(f"[a{k}]" for k in range(len(names))) + f"concat=n={len(names)}:v=0:a=1[o]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fil), "-map", "[o]", "-c:a", "pcm_s24le", P("audio48k.wav")], check=True)

words, base = [], None
for t, off in zip(names, OFFS):
    j = json.load(open(P(t, "words-raw.json"), encoding="utf-8"))
    base = base or j
    words += [{**w, "start": round(w["start"] + off, 3), "end": round(w["end"] + off, 3)} for w in j["words"]]
json.dump({**base, "words": words}, open(P("words-raw.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

segs = [[round(a + off, 3), round(b + off, 3)] for t, off in zip(names, OFFS) for a, b in TOMAS[t]]
json.dump({"segments": segs, "fixes": FIXES, "tomas": dict(zip(names, [round(o, 3) for o in OFFS])), "cola_toma5": [round(OFFS[-1] + 6.80, 3), round(OFFS[-1] + 9.45, 3)]},
          open(P("keep.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("ok · tomas desde " + ", ".join(f"{o:.3f}" for o in OFFS) + f" s · {len(words)} palabras · {len(segs)} tramos · "
      f"{sum(b - a for a, b in segs):.2f} s de voz")
