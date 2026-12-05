"""1) ORIGINAL solo con cortes: mismos tramos y mismo reloj que la v6, cortes secos, sin color, gráficos, música ni limpieza de voz.
   Lo único técnico: paso del rango de la toma a estándar (para que se vea igual en cualquier reproductor) y 4 ms de fundido de audio para evitar chasquidos.
2) COMPARACIÓN horizontal 1920×1080, sincronizada. Audio alternado por bloques con un altavoz en el lado que se oye.
   python comparacion.py
"""
import json, os, subprocess
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HERE, "trabajo")
P = lambda *f: os.path.join(W, *f)
MG = r"D:\Documents\Motion Graphics\servipiscinas-2\recursos"
D = json.load(open(P("words.json"), encoding="utf-8"))
K = json.load(open(P("keep.json"), encoding="utf-8"))
S = json.load(open(P("suave.json"), encoding="utf-8"))
SEG, VOZ, TT, TOTAL = D["segments"], S["voz"], S["T_TOMA"], S["total"]
c0, c1 = K["cola_toma5"]
SEG2 = [list(x) for x in SEG]
SEG2[-1][1] = c1          # la última toma sigue tal cual hasta que acaba el plano (ella se aleja)
ORIG = os.path.join(HERE, "Original solo con cortes.mp4")
EDIT = os.path.join(HERE, "FINAL - Servipiscinas 3 mitos v6.mp4")
COMP = os.path.join(HERE, "Comparacion original vs editado (horizontal).mp4")
TAGS = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]

fc = []
for i, (s, e) in enumerate(SEG2):
    # corte por fotograma exacto: con segundos, cada corte sumaba un fotograma y se desincronizaba (130 ms al final)
    f0, f1 = round(s * 30), round(e * 30)
    s_, e_ = f0 / 30, f1 / 30
    fc.append(f"[0:v]trim=start_frame={f0}:end_frame={f1},setpts=PTS-STARTPTS[v{i}]")
    fc.append(f"[1:a]atrim={s_:.5f}:{e_:.5f},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st={e_ - s_ - 0.004:.4f}:d=0.004[a{i}]")
fc.append("".join(f"[v{i}][a{i}]" for i in range(len(SEG2))) + f"concat=n={len(SEG2)}:v=1:a=1[vc][a]")
fc.append("[vc]fps=30,scale=in_range=pc:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv420p,setsar=1[v]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", P("vertical.mp4"), "-i", P("audio48k.wav"), "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]",
                "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-g", "30", *TAGS, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", ORIG], check=True)
print("ok original")

# ── rótulos ──
AN, AL, PW = 1920, 1080, 608
XL, XR = 130, AN - 130 - PW
F = lambda n, s: ImageFont.truetype(os.path.join(MG, "fuentes", n), s)
def rotulos(oye):
    im = Image.new("RGBA", (AN, AL), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for x, t, sub, col, lado in ((XL, "VIDEO ORIGINAL", "SOLO CORTES", (235, 238, 245), "o"), (XR, "VIDEO EDITADO", "COLOR · GRÁFICOS · VOZ · MÚSICA", (125, 240, 255), "e")):
        d.rounded_rectangle((x + 34, 24, x + PW - 34, 118), 18, fill=(3, 18, 58, 225), outline=col + (255,), width=3)
        d.text((x + PW / 2, 56), t, font=F("Poppins-ExtraBold.ttf", 36), fill=col, anchor="mm")
        d.text((x + PW / 2, 95), sub, font=F("Poppins-SemiBold.ttf", 21), fill=(190, 205, 225), anchor="mm")
        if oye == lado:            # altavoz dibujado en el lado que se oye
            cx, cy = x + PW - 86, 71
            d.polygon([(cx - 16, cy - 8), (cx - 7, cy - 8), (cx + 4, cy - 17), (cx + 4, cy + 17), (cx - 7, cy + 8), (cx - 16, cy + 8)], fill=col)
            for r in (11, 19):
                d.arc((cx + 4 - r, cy - r, cx + 4 + r, cy + r), -48, 48, fill=col, width=3)
    # columna central
    cx = AN / 2
    lg = Image.open(os.path.join(MG, "logos", "logo_barra.png")).convert("RGBA"); lg.thumbnail((270, 100))
    im.alpha_composite(lg, (int(cx - lg.width / 2), 110))
    d.text((cx, 540), "VS", font=F("Poppins-BlackItalic.ttf", 118), fill=(125, 240, 255), anchor="mm")
    nom = {"o": "ORIGINAL", "e": "EDITADO"}[oye]
    d.text((cx, 905), "ESTÁS OYENDO", font=F("Poppins-SemiBold.ttf", 22), fill=(190, 205, 225), anchor="mm")
    d.text((cx, 945), nom, font=F("Poppins-ExtraBold.ttf", 38), fill=(125, 240, 255) if oye == "e" else (235, 238, 245), anchor="mm")
    return im
rotulos("o").save(P("_rot_o.png")); rotulos("e").save(P("_rot_e.png"))
fondo = Image.new("RGB", (AN, AL), (3, 12, 38))
fondo.save(P("_fondo.png"))

# ── bloques de audio: alterna para oír la diferencia ──
BL = [(0, TT[1], "o"), (TT[1], TT[2], "e"), (TT[2], TT[3], "o"), (TT[3], TT[4], "e"), (TT[4], VOZ, "o"), (VOZ, TOTAL + 1, "e")]
FD = 0.12
vol = lambda lado: "+".join(f"between(t,{a:.3f},{b:.3f})*min(1,min((t-{a:.3f})/{FD},({b:.3f}-t)/{FD}+1))" for a, b, l in BL if l == lado)
habla_o = "+".join(f"between(t,{a:.3f},{b:.3f})" for a, b, l in BL if l == "o")
fc = [f"[2:v]scale={PW}:{AL}:force_original_aspect_ratio=increase,crop={PW}:{AL},format=yuv420p,setsar=1,tpad=stop_mode=clone:stop_duration=15,trim=duration={TOTAL:.3f},setpts=PTS-STARTPTS[o]",
      f"[3:v]scale={PW}:{AL},setsar=1[e]",
      f"[0:v]fps=30,format=yuv420p[bg]",
      f"[bg][o]overlay={XL}:0:shortest=0[b1]", f"[b1][e]overlay={XR}:0[b2]",
      f"[b2][4:v]overlay=0:0:enable='{habla_o}':format=auto[b3]", f"[b3][5:v]overlay=0:0:enable='not({habla_o})':format=auto,format=yuv420p[v]",
      f"[2:a]apad,atrim=0:{TOTAL:.3f},aformat=channel_layouts=stereo,volume='{vol('o')}':eval=frame[ao]",
      f"[3:a]atrim=0:{TOTAL:.3f},volume='{vol('e')}':eval=frame[ae]",
      "[ao][ae]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.84:level=disabled[a]"]
subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", "-loop", "1", "-framerate", "30", "-t", f"{TOTAL:.3f}", "-i", P("_fondo.png"), "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=1",
                "-i", ORIG, "-i", EDIT, "-loop", "1", "-framerate", "30", "-t", f"{TOTAL:.3f}", "-i", P("_rot_o.png"), "-loop", "1", "-framerate", "30", "-t", f"{TOTAL:.3f}", "-i", P("_rot_e.png"),
                "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-t", f"{TOTAL:.3f}", "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-g", "30", "-pix_fmt", "yuv420p", *TAGS,
                "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", COMP], check=True)
for f in ("_rot_o.png", "_rot_e.png", "_fondo.png"):
    os.remove(P(f))
print("ok comparación")
