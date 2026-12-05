"""Montaje del reel «3 mitos» · Servipiscinas (estilo Aqua HUD).
  python montaje.py base        → trabajo/base.mp4: color + gigantes y monedas DETRÁS de la modelo (con el mate) + B/N en «falso»
  python montaje.py zoom        → trabajo/base_zoom.mp4: deriva lenta por toma y punch del 5 % en las gigantes (subpíxel, PIL)
  python montaje.py final       → trabajo/reel-video.mp4: base + outro con apertura circular + capas 3D y 2D de delante
  python montaje.py prueba t,t  → fotogramas de prueba de la base en trabajo/frames/
Las tomas vienen en SDR (BT.709): NO se aplica la conversión HLG de la guía, solo el look aprobado.
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda *f: os.path.join(W, *f)
MG = r"D:\Documents\Motion Graphics\servipiscinas-2\resultados"
M = lambda f: os.path.join(MG, f)
FPS, RW, RH = 30, 1080, 1920

S = json.load(open(P("suave.json"), encoding="utf-8"))
WORDS = json.load(open(P("words.json"), encoding="utf-8"))["words"]
BASE_DUR = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", P("cut.mp4")], capture_output=True, text=True, check=True).stdout)
OUT, OUTRO_D = S["OUT"], 6.03
TOTAL = OUT + OUTRO_D
# Tomas en el reloj final
T_TOMA = S["T_TOMA"] + [BASE_DUR]


def t_de(palabra, n=1):
    v = 0
    for w in WORDS:
        if w["w"].lower().strip(".,").startswith(palabra):
            v += 1
            if v == n:
                return w["start"]
    raise SystemExit("no encuentro " + palabra)


FALSO = [t_de("totalmente", i) for i in (1, 2, 3)]
REAL = [t_de("realidad", i) for i in (1, 2, 3)]
MITO = [t_de("mito", i) for i in (2, 3, 4)]   # la 1.ª coincidencia es «mitos» del gancho
BW0, BW1, BT = t_de("esto") - 0.05, REAL[0] - 0.18, 0.10   # remate en blanco y negro: «Esto es totalmente falso»
SATEXP = (f"if(between(t,{BW0 + BT:.3f},{BW1 - BT:.3f}),0,if(between(t,{BW0:.3f},{BW0 + BT:.3f}),1-(t-{BW0:.3f})/{BT},"
          f"if(between(t,{BW1 - BT:.3f},{BW1:.3f}),(t-{BW1 - BT:.3f})/{BT},1)))")
EXT0, EXT1 = T_TOMA[2], T_TOMA[3]        # exterior muy luminoso: baja la exposición
ext = f"between(t,{EXT0},{EXT1})"
# cut.mp4 es de rango completo (yuvj420p): hay que pasarlo a rango TV ANTES de marcarlo BT.709 o se aplastan los negros.
# Look: versión suave del de la guía, porque el de la guía se ajustó para material HLG y aquí la toma ya es SDR.
GRADE = ("scale=in_range=pc:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv420p,"
         f"eq=eval=frame:contrast=1.04:saturation='if({ext},1.0,1.03)':brightness='if({ext},-0.03,-0.01)':gamma='if({ext},0.95,0.98)',"
         "curves=master='0/0.0 0.15/0.135 0.5/0.495 0.85/0.85 1/0.96',"
         "colorbalance=rs=-0.012:bs=0.015:rm=0.005:bm=-0.004:rh=0.008:bh=-0.008,"
         "huesaturation=saturation=-0.10:colors=g,"
         "smartblur=lr=1.6:ls=0.55:lt=5:cr=1:cs=0.35:ct=5,unsharp=5:5:0.3:5:5:0")
TAGS = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]
COIN_T = t_de("botar") - 0.25


def base_graph():
    # Carteles 3D MITO/REALIDAD también DETRÁS: su onda pasa por detrás de la cabeza (nada cruza la cara) y el dedo queda delante
    cart, cur, idx = "", "b2", 4
    for lista, pos in ((MITO, POS_M), (REAL, POS_R)):
        for t, (x, y) in zip(lista, pos):
            cart += (f"[{idx}:v]format=yuva444p10le,setpts=PTS-STARTPTS+{t - 0.05:.3f}/TB[c{idx}];"
                     f"[{cur}][c{idx}]overlay=x={x - 500}:y={y - 350}:eof_action=pass:format=auto[d{idx}];")
            cur, idx = f"d{idx}", idx + 1
    return (f"[0:v]{GRADE},hue=s='{SATEXP}',split[bg][fg0];"
            f"[2:v]format=yuva444p10le[det];[3:v]format=yuva444p10le,setpts=PTS-STARTPTS+{COIN_T:.3f}/TB[mon];"
            f"[bg][mon]overlay=eof_action=pass:format=auto:enable='lt(t,{T_TOMA[1] + 0.03:.3f})'[b1];[b1][det]overlay=eof_action=pass:format=auto[b2];"
            f"{cart}[{cur}]null[bw];"
            f"[1:v]scale={RW}:{RH}:flags=bicubic,format=gray,gblur=sigma=0.6,tpad=stop_mode=add:stop_duration=12:color=black,trim=0:{BASE_DUR:.3f}[m];"
            f"[fg0][m]alphamerge[fg];[bw][fg]overlay=format=auto,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[v]")


def inputs():
    carteles = [a for f in ["mito"] * 3 + ["realidad"] * 3 for a in ("-i", M(f + "-1080p.mov"))]
    return ["-i", P("cut.mp4"), "-i", P("matte.mp4"), "-i", M("aqua-detras-1080p.mov"), "-i", M("monedas-1080p.mov"), *carteles]


def base():
    subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", *inputs(), "-filter_complex", base_graph(), "-map", "[v]", "-t", f"{BASE_DUR:.3f}",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-g", "30", "-pix_fmt", "yuv420p", *TAGS, P("base.mp4")], check=True)
    print("ok base.mp4")


def zoom_de(t):
    # deriva por toma, alternando 1,00→1,06 y 1,06→1,00
    z = 1.0
    for i in range(len(T_TOMA) - 1):
        a, b = T_TOMA[i], T_TOMA[i + 1]
        if a <= t < b or i == len(T_TOMA) - 2:
            u = max(0.0, min(1.0, (t - a) / (b - a)))
            u = u * u * (3 - 2 * u) * 0.35 + u * 0.65
            z = 1.0 + 0.06 * (u if i % 2 == 0 else 1 - u)
            break
    # punch de +5 % en las gigantes: sube en 0,22 s y baja en 0,6 s
    for t0, t1 in [(t_de("tres"), t_de("sobre") + 1.0)] + list(zip(FALSO, [r - 0.2 for r in REAL])):
        if t0 <= t:
            up = min(1.0, (t - t0) / 0.22)
            dn = min(1.0, max(0.0, (t - t1) / 0.6))
            f = (1 - (1 - up) ** 3) * (1 - dn * dn * (3 - 2 * dn))
            z *= 1 + 0.05 * f
    return z


def zoom():
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", P("base.mp4"), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{RW}x{RH}", "-r", str(FPS), "-i", "-",
                            "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-g", "30", *TAGS, P("base_zoom.mp4")], stdin=subprocess.PIPE)
    n, tam, cy = 0, RW * RH * 3, RH * 0.42   # centro del zoom a la altura de la cara: la cara no se sale
    while True:
        b = dec.stdout.read(tam)
        if len(b) < tam:
            break
        z = zoom_de(n / FPS)
        im = Image.frombuffer("RGB", (RW, RH), b, "raw", "RGB", 0, 1)
        cx = RW / 2
        out = im.transform((RW, RH), Image.AFFINE, (1 / z, 0, cx - cx / z, 0, 1 / z, cy - cy / z), resample=Image.BICUBIC)
        enc.stdin.write(out.tobytes())
        n += 1
        if n % 150 == 0:
            print(f"zoom {100 * n * 3 // (int(BASE_DUR * FPS) * 3)} %", flush=True)
    enc.stdin.close(); enc.wait(); dec.wait()
    print("ok base_zoom.mp4", n, "fotogramas")


# posición del centro de cada cartel 3D junto a la mano que señala (lienzo 1000×700)
POS_M = [(262, 545), (265, 640), (270, 362)]
POS_R = [(760, 508), (760, 640), (745, 368)]


def final():
    ins = ["-i", P("base_zoom.mp4"), "-i", os.path.join(W, "..", "outro_v.mp4"), "-i", M("aqua-delante-1080p.mov"), "-i", M("logo3d-1080p.mov")]
    fc = [f"[0:v]fps={FPS},format=yuv420p,setsar=1[b];[1:v]fps={FPS},format=yuv420p,setsar=1[o];[b][o]xfade=transition=circleopen:duration=0.6:offset={OUT:.3f}[v0]"]
    cur, idx = "v0", 4
    t_serv = t_de("servipiscinas") - 0.12
    fc.append(f"[3:v]format=yuva444p10le,scale=570:-1,setpts=PTS-STARTPTS+{t_serv:.3f}/TB[lg]")
    fc.append(f"[{cur}][lg]overlay=x=-50:y=205:eof_action=pass:format=auto[v1]"); cur = "v1"
    # La barra es permanente hasta el outro; el outro ya trae dirección y teléfonos en ese mismo sitio y se pisarían: se funde al abrirse
    fc.append(f"[2:v]format=yuva444p10le,fade=t=out:st={OUT + 0.3:.3f}:d=0.35:alpha=1[del]")
    fc.append(f"[{cur}][del]overlay=eof_action=pass:format=auto,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[v]")
    subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-t", f"{TOTAL:.3f}",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-g", "30", "-pix_fmt", "yuv420p", *TAGS, P("reel-video.mp4")], check=True)
    print("ok reel-video.mp4")


if __name__ == "__main__":
    m = sys.argv[1]
    if m == "base":
        base()
    elif m == "zoom":
        zoom()
    elif m == "final":
        final()
    elif m == "tiempos":
        print(json.dumps({"MITO": MITO, "REAL": REAL, "FALSO": FALSO, "BW": [BW0, BW1], "COIN": COIN_T, "serv": t_de("servipiscinas")}))
