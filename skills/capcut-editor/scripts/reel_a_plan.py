"""reel_a_plan.py · Convierte el trabajo de editar-reels-claude en un plan de CapCut.

Entrada (lo que ya generan transcribe.py / analyze.py / cut.py --words-only):
  --src     la toma original (los cortes se hacen en CapCut, sin re-renderizar)
  --keep    keep.json  {"segments": [[ini, fin], ...]}   (segundos de la toma original)
  --words   words.json (tiempos ya en la línea de tiempo cortada; de cut.py --words-only)
  --frases  frases.txt (opcional) una frase por línea, trozos con |, palabra clave entre *asteriscos*
Salida: plan.json para  python capcut.py crear --plan plan.json

Ejemplo:
  python reel_a_plan.py --nombre "Reel 5 - precios" --src toma.mov --keep trabajo/keep.json \
     --words trabajo/words.json --frases trabajo/frases.txt --zoom alterno \
     --musica "Música/lofi.mp3" --vol-musica 0.18 --out trabajo/plan-capcut.json
"""
import argparse, json, os, re, sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ap = argparse.ArgumentParser()
ap.add_argument("--nombre", required=True)
ap.add_argument("--src", required=True)
ap.add_argument("--keep", required=True)
ap.add_argument("--words")
ap.add_argument("--frases")
ap.add_argument("--palabras-por-trozo", type=int, default=3, help="sin frases.txt: palabras por subtítulo")
ap.add_argument("--zoom", choices=["no", "alterno", "lento", "ambos"], default="alterno")
ap.add_argument("--zoom-max", type=float, default=1.08)
ap.add_argument("--llenar", action="store_true", help="escalar para llenar el lienzo (toma horizontal en 9:16)")
ap.add_argument("--musica")
ap.add_argument("--vol-musica", type=float, default=0.18, help="lineal: 0.25≈-12 dB, 0.18≈-15 dB")
ap.add_argument("--fade-musica", type=float, default=1.5)
ap.add_argument("--ancho", type=int, default=1080)
ap.add_argument("--alto", type=int, default=1920)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--estilo", help="JSON con estilo de subtítulos (tam, color, color_clave, borde, y, fuente, mayusculas…)")
ap.add_argument("--sin-subtitulos", action="store_true")
ap.add_argument("--out", required=True)
a = ap.parse_args()

keep = json.load(open(a.keep, encoding="utf-8"))["segments"]
snap = lambda t: round(t * a.fps) / a.fps
keep = [(snap(s), snap(e)) for s, e in keep]

# ---- vídeo: un clip por tramo, con punch-in alterno y/o zoom lento
clips, t = [], 0.0
for i, (s, e) in enumerate(keep):
    d = e - s
    c = {"archivo": os.path.abspath(a.src), "desde": round(s, 4), "hasta": round(e, 4), "en": round(t, 4)}
    if a.llenar:
        c["llenar"] = True
    base = a.zoom_max if (a.zoom in ("alterno", "ambos") and i % 2 == 1) else 1.0
    if a.zoom in ("lento", "ambos") and d > 1.2:
        c["zoom"] = [{"t": 0, "escala": base}, {"t": round(d, 3), "escala": round(base * 1.04, 4)}]
    elif base != 1.0:
        c["escala"] = base
    clips.append(c)
    t += d
total = t
pistas = [{"tipo": "video", "nombre": "Toma", "clips": clips}]

# ---- subtítulos
if a.words and not a.sin_subtitulos:
    words = json.load(open(a.words, encoding="utf-8"))["words"]
    norm = lambda s: re.sub(r"[^\wáéíóúüñ%]", "", s.lower())
    trozos = []  # (texto con *clave*, n_palabras)
    if a.frases and os.path.isfile(a.frases):
        for linea in open(a.frases, encoding="utf-8"):
            for tr in linea.strip().split("|"):
                tr = tr.strip()
                if tr:
                    trozos.append(tr)
    else:
        n = a.palabras_por_trozo
        for i in range(0, len(words), n):
            trozos.append(" ".join(w["w"] for w in words[i:i + n]))
    subs, wi = [], 0
    for tr in trozos:
        n = len(tr.replace("*", "").split())
        grupo = words[wi:wi + n]
        if not grupo:
            break
        # resincroniza si el texto del trozo no coincide con las palabras (correcciones manuales)
        wi += n
        subs.append({"texto": tr, "en": grupo[0]["start"], "fin": grupo[-1]["end"]})
    for i, s in enumerate(subs):
        fin = subs[i + 1]["en"] if i + 1 < len(subs) and subs[i + 1]["en"] - s["fin"] < 0.6 else s["fin"] + 0.15
        s["dur"] = round(max(0.25, min(fin, total) - s["en"]), 3)
        s["en"] = round(s["en"], 3)
        del s["fin"]
    if wi < len(words):
        print(f"AVISO: {len(words) - wi} palabras sin subtítulo (frases.txt tiene menos palabras que la transcripción)")
    estilo = {"tam": 13, "color": "#FFFFFF", "color_clave": "#FFD400", "tam_clave": 1.25, "borde": "#000000",
              "borde_ancho": 0.1, "negrita": True, "y": -0.42, "mayusculas": False}
    if a.estilo:
        estilo.update(json.loads(open(a.estilo, encoding="utf-8").read() if os.path.isfile(a.estilo) else a.estilo))
    pistas.append({"tipo": "texto", "nombre": "Subtítulos", "estilo": estilo, "clips": subs})

# ---- música
if a.musica:
    pistas.append({"tipo": "audio", "nombre": "Música", "clips": [
        {"archivo": os.path.abspath(a.musica), "en": 0, "dur": round(total, 3), "volumen": a.vol_musica,
         "fade_in": 0.5, "fade_out": a.fade_musica}]})

plan = {"nombre": a.nombre, "lienzo": {"ancho": a.ancho, "alto": a.alto, "fps": a.fps}, "pistas": pistas}
json.dump(plan, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"Plan → {a.out} · {total:.2f} s · {len(clips)} cortes · "
      f"{len(pistas[1]['clips']) if len(pistas) > 1 and pistas[1]['tipo'] == 'texto' else 0} subtítulos")
