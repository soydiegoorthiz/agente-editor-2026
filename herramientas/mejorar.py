"""Filtro «mejorar»: sube un poco el contraste, la saturación y ajusta la exposición de todos los vídeos de una carpeta,
como el botón de «mejora automática» de un móvil, pero midiendo cada vídeo para no quemar blancos ni dejarlo gris.

  python mejorar.py "<carpeta>"                    → vídeos mejorados en "<carpeta>/Mejorados/" (los originales no se tocan)
  python mejorar.py "<carpeta>" --preview          → solo fotogramas antes/después en "<carpeta>/Mejorados/vista_previa.jpg"
  python mejorar.py "<carpeta>" --fuerza 1.3       → efecto más marcado (0,5 suave · 1 normal · 1,5 intenso)
  python mejorar.py "<carpeta>" --solo IMG_1516,IMG_1551   → solo esos vídeos

Cómo decide (por vídeo, con los fotogramas clave):
  exposición  → acerca el brillo medio a 0,48 con una curva gamma (a medias, para no cambiar el ambiente)
  contraste   → curva en S más fuerte si la imagen es plana; los blancos se recogen al 95 % (nada quemado)
  saturación  → más si el vídeo está apagado; vibrance para avivar sin pasar los colores que ya son fuertes;
                amarillos contenidos para que la piel no se vaya a naranja
Vídeos HDR del iPhone (HLG/PQ) se pasan a color normal antes, como los muestra el iPhone.
"""
import argparse, math, os, re, subprocess
from pathlib import Path

EXT = {".mov", ".mp4", ".m4v", ".mkv", ".avi"}
# (v4) foto de referencia: natural, poco saturado, blancos neutros → le pareció «un poquito muy blanco»
REF_DEFECTO = Path(r"D:\Documents\Reels con Claude\Mi estilo\referencias\referencia color mejorar.png")
# (v5) perfil por defecto sacado de su 2.ª referencia (peluquería con ladrillo y madera): exposición más baja,
# blancos crema (no blanco puro), tono cálido suave, saturación media, contraste suave. Valores tomados a ojo.
PERFILES = {
    "calido": {"sat": 10.5, "u": -4.5, "v": 5.0, "media": 0.52, "blanco": 0.90},
}
TAGS = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"]
HDR2SDR = ("zscale=tin={tin}:min=bt2020nc:pin=bt2020:rin=tv:t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,"
           "tonemap=tonemap=mobius:param=0.3:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p")
clamp = lambda v, a, b: max(a, min(b, v))


def probe(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer:format=duration",
                        "-of", "default=nw=1", str(f)], capture_output=True, text=True).stdout
    trc = re.search(r"color_transfer=(\S+)", r)
    dur = re.search(r"duration=([\d.]+)", r)
    return (trc.group(1) if trc else ""), float(dur.group(1)) if dur else 0.0


def base_chain(trc):
    """Paso a color normal (solo si el vídeo es HDR)."""
    if trc in ("arib-std-b67", "smpte2084"):
        return HDR2SDR.format(tin=trc) + ","
    return ""


def medir(f, base):
    """Brillo medio, percentiles 10/90 y saturación media sobre los fotogramas clave."""
    out = subprocess.run(["ffmpeg", "-v", "error", "-skip_frame", "nokey", "-i", str(f), "-an",
                          "-vf", f"{base}scale=270:-2,signalstats,metadata=print:file=-", "-f", "null", "-"],
                         capture_output=True, text=True).stdout
    return stats(out)


def stats(out):
    vals = {k: [float(v) for v in re.findall(rf"lavfi\.signalstats\.{k}=([\d.]+)", out)] for k in ("YAVG", "YLOW", "YHIGH", "SATAVG", "UAVG", "VAVG")}
    if not vals["YAVG"]:
        return None
    m = {k: sum(v) / len(v) for k, v in vals.items()}
    n = lambda y: clamp((y - 16) / 219, 0.001, 1)
    return {"media": n(m["YAVG"]), "bajo": n(m["YLOW"]), "alto": n(m["YHIGH"]), "sat": m["SATAVG"],
            "u": m["UAVG"] - 128, "v": m["VAVG"] - 128}


def medir_ref(img):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", str(img), "-vf", "scale=270:-2,signalstats,metadata=print:file=-", "-f", "null", "-"],
                         capture_output=True, text=True).stdout
    return stats(out)


def receta_ref(s, ref, fuerza=1.0):
    """(v4) Iguala el vídeo a una foto de referencia: misma saturación media, tono de blancos neutro como el suyo,
    negros firmes y altas luces suaves. La exposición del vídeo se respeta (la referencia puede ser de otra luz)."""
    k = 0.85 * fuerza                                                  # cuánto se acerca a la referencia (1 = igual)
    # mínimo 0,78: en primeros planos la piel llena el cuadro y su color medio es alto por naturaleza (con 0,6 salía gris)
    sat = clamp(1 + (ref["sat"] / max(s["sat"], 1) - 1) * k, 0.80, 1.05)   # (v7) la v6 (0,84-1,12) le pareció muy saturada
    # dominante de color corregida al 75 %, como mucho ±4: en primeros planos la «dominante» es la propia piel
    # (con ±10 la piel salía gris y los guantes verdosos)
    du = clamp((ref["u"] - sat * s["u"]) * 0.75 * fuerza, -4, 4)
    dv = clamp((ref["v"] - sat * s["v"]) * 0.75 * fuerza, -4, 4)
    bajo = s["bajo"]                                                   # (v6) negros más profundos y S más marcada, para redes
    negro = clamp(0.07 + (bajo - 0.15) * 0.12, 0.05, 0.11) * fuerza
    blanco = ref.get("blanco", 0.95)
    curva = (f"0/0 {negro:.3f}/0.012 0.25/0.205 0.5/0.5 0.75/{0.79 - (0.95 - blanco) * 0.3:.3f} 1/{blanco}")
    # (v5) exposición: si el perfil la marca, las escenas más claras que él bajan a medias (nada de «todo blanco»)
    gamma = 1.0
    if "media" in ref and s["media"] > ref["media"]:
        gamma = clamp(1 + (math.log(s["media"]) / math.log(ref["media"]) - 1) * 0.5 * fuerza, 0.86, 1.0)
    return {"sat": round(sat, 3), "du": round(du, 2), "dv": round(dv, 2), "curva": curva, "gamma": round(gamma, 3)}


def filtro_ref(r, hd=False):
    """hd=True: nitidez para imagen ya reducida a 1080 (la normal está pensada para 4K y en 1080 haría halos)."""
    nitidez = "unsharp=5:5:0.4:5:5:0,unsharp=9:9:0.15:9:9:0" if hd else "unsharp=5:5:0.55:5:5:0,unsharp=13:13:0.25:13:13:0"
    return (f"eq=saturation={r['sat']}:gamma={r['gamma']},lutyuv=u='clip(val+{r['du']},16,240)':v='clip(val+{r['dv']},16,240)',"
            # (v6) más intensidad con vibrance (sube lo apagado, no la piel); piel hacia el rosa, sin amarillo;
            # nitidez en dos radios (detalle fino + contorno) para que se vea enfocado en el móvil
            f"curves=master='{r['curva']}',vibrance=intensity=0.12,"
            "huesaturation=hue=-8:saturation=-0.22:colors=y,huesaturation=hue=-3:saturation=-0.05:colors=r,"
            f"colorbalance=gm=-0.014:bm=0.004,{nitidez}")


def receta(s, fuerza=1.0):
    # exposición: (v2) objetivo 0,58 — los consultorios blancos son claros a propósito; con 0,48 todo salía gris.
    # Solo se oscurece lo que pasa de 0,72 de brillo medio; lo oscuro se aclara a medias.
    objetivo = 0.58 if s["media"] <= 0.72 else 0.66
    g_full = math.log(s["media"]) / math.log(objetivo)
    gamma = clamp(1 + (g_full - 1) * 0.5 * fuerza, 1.0 if s["media"] <= 0.72 else 0.94, 1.22)
    # contraste: S más marcada cuanto más plana (poca distancia entre percentil 10 y 90); negros firmes
    rango = s["alto"] - s["bajo"]
    c = clamp(0.04 + 0.06 * (0.6 - rango) / 0.3, 0.03, 0.07) * fuerza
    blanco = 0.97 if s["alto"] < 0.85 else 0.95           # escenas muy blancas: recoger un poco más
    curva = f"0/0 0.06/0.04 0.25/{0.25 - c:.3f} 0.5/0.5 0.75/{0.75 + c * 0.7:.3f} 1/{blanco}"
    # saturación: el vídeo apagado sube más
    sat = clamp(1 + (0.10 + (25 - s["sat"]) * 0.004) * fuerza, 1.05, 1.22)
    vib = clamp(0.2 * fuerza, 0, 0.35)
    return {"gamma": round(gamma, 3), "curva": curva, "sat": round(sat, 3), "vib": round(vib, 3)}


def filtro(r):
    return (f"eq=gamma={r['gamma']}:saturation={r['sat']},curves=master='{r['curva']}',"
            # (v3) piel protegida: amarillos y rojos un poco hacia el rosa y menos saturados, si no la piel sale naranja
            f"vibrance=intensity={r['vib']},huesaturation=hue=-6:saturation=-0.16:colors=y,"
            "huesaturation=hue=-2:saturation=-0.07:colors=r,colorbalance=gm=-0.012:bm=0.006,"
            "unsharp=5:5:0.25:5:5:0")


def vista_previa(items, dst):
    from PIL import Image, ImageDraw, ImageFont
    W, H = 300, 533
    try:
        font = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 18)
    except OSError:
        font = ImageFont.load_default()
    cols = 3
    filas = math.ceil(len(items) / cols)
    lienzo = Image.new("RGB", (cols * (2 * W + 20), filas * (H + 34)), (18, 18, 18))
    d = ImageDraw.Draw(lienzo)
    for k, (nombre, antes, despues) in enumerate(items):
        x, y = (k % cols) * (2 * W + 20), (k // cols) * (H + 34)
        d.text((x + 6, y + 8), f"{nombre}   ANTES  |  DESPUÉS", font=font, fill=(255, 200, 225))
        for j, p in enumerate((antes, despues)):
            lienzo.paste(Image.open(p).convert("RGB").resize((W, H), Image.LANCZOS), (x + j * W, y + 34))
            os.remove(p)
    lienzo.save(dst, quality=88)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("carpeta")
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--fuerza", type=float, default=1.0)
    ap.add_argument("--solo", default="")
    ap.add_argument("--max-preview", type=int, default=6)
    ap.add_argument("--referencia", default="calido",
                    help="perfil (calido), o una foto cuyo color se imita, o 'ninguna' = receta automática v3")
    a = ap.parse_args()
    if a.referencia in PERFILES:
        ref = PERFILES[a.referencia]
    else:
        ref = medir_ref(a.referencia) if a.referencia != "ninguna" and os.path.exists(a.referencia) else None
    if ref:
        print(f"referencia: {Path(a.referencia).name} · sat {ref['sat']:.1f} · tono u{ref['u']:+.1f} v{ref['v']:+.1f}")

    src = Path(a.carpeta)
    out = src / "Mejorados"
    out.mkdir(exist_ok=True)
    vids = sorted(p for p in src.iterdir() if p.suffix.lower() in EXT)
    if a.solo:
        quiero = {s.strip().lower() for s in a.solo.split(",")}
        vids = [v for v in vids if v.stem.lower() in quiero]
    if a.preview and not a.solo and len(vids) > a.max_preview:   # muestra repartida por la carpeta
        paso = len(vids) / a.max_preview
        vids = [vids[int(i * paso)] for i in range(a.max_preview)]

    items = []
    for i, f in enumerate(vids, 1):
        trc, dur = probe(f)
        base = base_chain(trc)
        s = medir(f, base)
        if not s:
            print(f"[{i}/{len(vids)}] {f.name}: no se pudo medir, se salta")
            continue
        if ref:
            r = receta_ref(s, ref, a.fuerza)
            print(f"[{i}/{len(vids)} · {100 * i // len(vids)} %] {f.name}: sat {s['sat']:.1f} · tono u{s['u']:+.1f} v{s['v']:+.1f} "
                  f"· brillo {s['media']:.2f} → sat ×{r['sat']} · gamma {r['gamma']} · corrección u{r['du']:+} v{r['dv']:+}", flush=True)
            vf = f"{base}{filtro_ref(r)},setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
        else:
            r = receta(s, a.fuerza)
            print(f"[{i}/{len(vids)} · {100 * i // len(vids)} %] {f.name}: brillo {s['media']:.2f} · rango {s['alto'] - s['bajo']:.2f} · "
                  f"sat {s['sat']:.0f} → gamma {r['gamma']} · S {r['curva']} · sat {r['sat']}", flush=True)
            vf = f"{base}{filtro(r)},setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
        if a.preview:
            t = f"{dur * 0.5:.2f}"
            pa, pd = out / f"_{f.stem}_a.png", out / f"_{f.stem}_d.png"
            for p, chain in ((pa, base + "null"), (pd, vf)):
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", t, "-i", str(f), "-frames:v", "1",
                                "-vf", f"{chain},scale=600:-2", str(p)], check=True)
            items.append((f.stem, pa, pd))
        else:
            dst = out / f"{f.stem}.mp4"
            subprocess.run(["ffmpeg", "-v", "error", "-stats", "-y", "-i", str(f), "-vf", vf, "-c:v", "libx264", "-preset", "medium",
                            "-crf", "17", "-pix_fmt", "yuv420p", *TAGS, "-c:a", "copy", "-movflags", "+faststart", str(dst)], check=True)
    if a.preview and items:
        dst = out / "vista_previa.jpg"
        vista_previa(items, dst)
        print("vista previa →", dst)
    elif not a.preview:
        print("listo →", out)


if __name__ == "__main__":
    main()
