"""capcut.py · Lee y escribe proyectos (borradores) de CapCut Escritorio directamente.

Probado con CapCut 9.8 en Windows (borradores en JSON sin cifrar).
Unidades internas de CapCut: microsegundos. En los planes usamos SEGUNDOS.

Comandos:
  python capcut.py estado                         # versión, carpeta de borradores, ¿CapCut abierto?
  python capcut.py listar [--n 20]                # borradores más recientes
  python capcut.py ver "<borrador>"               # resumen de pistas y clips
  python capcut.py plantilla --desde "<borrador>" # guarda un borrador como plantilla base (una vez)
  python capcut.py crear --plan plan.json [--reemplazar]   # crea un borrador NUEVO desde un plan
  python capcut.py agregar "<borrador>" --plan plan.json   # añade pistas a un borrador existente (con copia de seguridad)
  python capcut.py restaurar "<borrador>" [--copia <carpeta>]  # deshace el último cambio de Claude

Formato del plan: ver ../docs/formato-plan.md
CapCut debe estar CERRADO al escribir (si no, al cerrarse sobreescribe los cambios).
"""
import argparse, copy, datetime, glob, json, os, re, shutil, subprocess, sys, time, uuid

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TPL_DIR = os.path.join(SKILL, "plantilla")
LOCAL = os.environ.get("LOCALAPPDATA", os.path.expanduser("~/AppData/Local"))
CAPCUT = os.path.join(LOCAL, "CapCut")
DRAFTS = os.path.join(CAPCUT, "User Data", "Projects", "com.lveditor.draft")
BACKUPS = os.path.join(os.path.expanduser("~"), ".claude", "capcut-backups")
US = 1_000_000
CONTENT_COPIES = ("draft_content.json", "draft_content.json.bak", "template-2.tmp")


# ---------------------------------------------------------------- utilidades
def fwd(p):
    return os.path.abspath(p).replace("\\", "/")


def new_id():
    return str(uuid.uuid4()).upper()


def us(sec):
    return int(round(float(sec) * US))


def load(p):
    with open(p, encoding="utf-8-sig") as f:
        return json.load(f)


def save(p, data):
    tmp = p + ".claude-tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, p)


def capcut_abierto():
    try:
        out = subprocess.run(["tasklist", "/FI", "IMAGENAME eq CapCut.exe", "/NH"], capture_output=True, text=True).stdout
        return "CapCut.exe" in out
    except Exception:
        return False


def exigir_cerrado(forzar=False):
    if capcut_abierto() and not forzar:
        sys.exit("ERROR: CapCut está abierto. Ciérralo (también de la bandeja del sistema) y vuelve a intentarlo.\n"
                 "Si CapCut sigue abierto, al cerrarse borraría los cambios de Claude.")


def version_capcut():
    apps = os.path.join(CAPCUT, "Apps")
    vs = [d for d in os.listdir(apps) if re.fullmatch(r"\d+(\.\d+)+", d)] if os.path.isdir(apps) else []
    vs.sort(key=lambda v: [int(x) for x in v.split(".")])
    return vs[-1] if vs else None


def fuente_sistema(nombre="CapCutSansText-Bold.otf"):
    v = version_capcut()
    if v:
        p = os.path.join(CAPCUT, "Apps", v, "Resources", "Font", "SystemFont", nombre)
        if os.path.isfile(p):
            return fwd(p)
    return ""


def probe(path):
    """Duración (s), ancho, alto y si tiene audio, con ffprobe."""
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height:stream_tags=rotate:stream_side_data=rotation",
                        "-of", "json", path], capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        sys.exit(f"ERROR: no puedo leer {path}: {r.stderr.strip()}")
    j = json.loads(r.stdout)
    dur = float(j.get("format", {}).get("duration") or 0)
    w = h = 0
    audio = False
    for s in j.get("streams", []):
        if s.get("codec_type") == "video" and not w:
            w, h = s.get("width", 0), s.get("height", 0)
            rot = int(float((s.get("tags") or {}).get("rotate", 0) or 0))
            for sd in s.get("side_data_list", []) or []:
                if "rotation" in sd:
                    rot = int(float(sd["rotation"]))
            if abs(rot) % 180 == 90:
                w, h = h, w
        if s.get("codec_type") == "audio":
            audio = True
    return dur, w, h, audio


def hex_rgb(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def u16len(s):
    return len(s.encode("utf-16-le")) // 2


def resolver_borrador(nombre):
    p = nombre if os.path.isdir(nombre) else os.path.join(DRAFTS, nombre)
    if not os.path.isfile(os.path.join(p, "draft_content.json")):
        sys.exit(f"ERROR: no encuentro el borrador «{nombre}» en {DRAFTS}")
    return p


def rutas_contenido(carpeta):
    """Todas las copias del contenido: raíz y línea de tiempo principal (CapCut 9+)."""
    rutas = []
    for n in CONTENT_COPIES:
        rutas.append(os.path.join(carpeta, n))
    pj = os.path.join(carpeta, "Timelines", "project.json")
    if os.path.isfile(pj):
        main = load(pj).get("main_timeline_id")
        for n in CONTENT_COPIES:
            rutas.append(os.path.join(carpeta, "Timelines", main, n))
    return rutas


def escribir_contenido(carpeta, content):
    escritas = 0
    for i, p in enumerate(rutas_contenido(carpeta)):
        if os.path.basename(p) == "draft_content.json" or os.path.isfile(p):
            if os.path.isdir(os.path.dirname(p)):
                save(p, content)
                escritas += 1
    return escritas


def copia_seguridad(carpeta):
    nombre = os.path.basename(carpeta)
    dst = os.path.join(BACKUPS, nombre, datetime.datetime.now().strftime("%Y%m%d-%H%M%S"))
    for p in rutas_contenido(carpeta) + [os.path.join(carpeta, "draft_meta_info.json")]:
        if os.path.isfile(p):
            rel = os.path.relpath(p, carpeta)
            os.makedirs(os.path.dirname(os.path.join(dst, rel)), exist_ok=True)
            shutil.copy2(p, os.path.join(dst, rel))
    return dst


# ---------------------------------------------------------------- prototipos
class Protos:
    """Objetos de ejemplo sacados de la plantilla: se clonan y se rellenan."""

    def __init__(self, content):
        self.c = content
        idx = {}
        for k, v in content["materials"].items():
            if isinstance(v, list):
                for m in v:
                    if isinstance(m, dict) and "id" in m:
                        idx[m["id"]] = (k, m)
        self.idx = idx
        self.seg = {}
        for t in content["tracks"]:
            for s in t["segments"]:
                self.seg.setdefault(t["type"], s)
        faltan = [t for t in ("video", "text", "audio") if t not in self.seg]
        if faltan:
            sys.exit(f"ERROR: la plantilla no tiene clips de tipo {faltan}. Usa como plantilla un borrador con vídeo, texto y audio.")

    def material(self, mid):
        return copy.deepcopy(self.idx[mid][1])

    def extras(self, tipo):
        return [(self.idx[e][0], copy.deepcopy(self.idx[e][1])) for e in self.seg[tipo]["extra_material_refs"] if e in self.idx]

    def segment(self, tipo):
        return copy.deepcopy(self.seg[tipo])


def contenido_vacio(content):
    c = copy.deepcopy(content)
    c["tracks"] = []
    for k, v in c["materials"].items():
        if isinstance(v, list):
            c["materials"][k] = []
    c["keyframes"] = {k: [] for k in c.get("keyframes", {})} if isinstance(c.get("keyframes"), dict) else c.get("keyframes")
    c["relationships"] = []
    c["group_container"] = None
    c["time_marks"] = None
    return c


# ---------------------------------------------------------------- constructor
class Constructor:
    def __init__(self, content, protos):
        self.c = content
        self.P = protos
        self.next_render = {"video": 0, "text": 14000, "audio": 0, "sticker": 15000}

    def _add_mat(self, kind, m):
        self.c["materials"].setdefault(kind, []).append(m)

    def _extras(self, tipo, speed=1.0, quitar_anim=True):
        refs = []
        for kind, m in self.P.extras(tipo):
            m["id"] = new_id()
            if kind == "speeds":
                m["speed"] = speed
                m["mode"] = 0
                m["curve_speed"] = None
            if kind == "material_animations" and quitar_anim:
                m["animations"] = []
            self._add_mat(kind, m)
            refs.append(m["id"])
        return refs

    def _track(self, tipo, nombre=None, flag=0):
        t = {"id": new_id(), "type": tipo, "segments": [], "flag": flag, "attribute": 0,
             "name": nombre or "", "is_default_name": not nombre}
        self.c["tracks"].append(t)
        return t

    def _segment(self, tipo, mat_id, start, dur, src=None, speed=1.0, volume=1.0, extras=(), track_index=0):
        s = self.P.segment(tipo)
        s["id"] = new_id()
        s["material_id"] = mat_id
        s["target_timerange"] = {"start": start, "duration": dur}
        s["source_timerange"] = src
        s["render_timerange"] = {"start": 0, "duration": 0}
        s["speed"] = speed
        s["volume"] = volume
        s["last_nonzero_volume"] = volume or 1.0
        s["extra_material_refs"] = list(extras)
        s["common_keyframes"] = []
        s["keyframe_refs"] = []
        s["track_render_index"] = track_index
        s["render_index"] = self.next_render.get(tipo, 0)
        s["visible"] = True
        s["reverse"] = False
        s["group_id"] = ""
        s["raw_segment_id"] = ""
        if s.get("clip") is not None:
            s["clip"] = {"scale": {"x": 1.0, "y": 1.0}, "rotation": 0.0, "rotation3d": [],
                         "transform": {"x": 0.0, "y": 0.0}, "flip": {"vertical": False, "horizontal": False}, "alpha": 1.0}
        return s

    @staticmethod
    def _kf(prop, puntos, seg_start_s):
        lst = []
        for p in puntos:
            lst.append({"curveType": "Line", "graphID": "", "id": new_id(),
                        "left_control": {"x": 0.0, "y": 0.0}, "right_control": {"x": 0.0, "y": 0.0},
                        "string_value": "", "time_offset": max(0, us(p["t"])), "values": [float(p["v"])]})
        return {"id": new_id(), "keyframe_list": lst, "material_id": "", "property_type": prop}

    def _aplicar_transform(self, s, clip, base_scale=1.0):
        esc = float(clip.get("escala", 1.0)) * base_scale
        s["clip"]["scale"] = {"x": esc, "y": esc}
        s["clip"]["transform"] = {"x": float(clip.get("x", 0.0)), "y": float(clip.get("y", 0.0))}
        s["clip"]["rotation"] = float(clip.get("rotacion", 0.0))
        s["clip"]["alpha"] = float(clip.get("opacidad", 1.0))
        s["uniform_scale"] = {"on": True, "value": 1.0}
        kfs = []
        if clip.get("zoom"):
            kfs.append(self._kf("KFTypeScaleX", [{"t": z["t"], "v": z["escala"] * base_scale} for z in clip["zoom"]], 0))
        if clip.get("mover"):
            kfs.append(self._kf("KFTypePositionX", [{"t": m["t"], "v": m.get("x", clip.get("x", 0.0))} for m in clip["mover"]], 0))
            kfs.append(self._kf("KFTypePositionY", [{"t": m["t"], "v": m.get("y", clip.get("y", 0.0))} for m in clip["mover"]], 0))
        if clip.get("fundido"):
            kfs.append(self._kf("KFTypeAlpha", [{"t": f["t"], "v": f["opacidad"]} for f in clip["fundido"]], 0))
        s["common_keyframes"] = kfs

    # ---- vídeo / imagen
    def pista_video(self, pista, canvas, track_index):
        t = self._track("video", pista.get("nombre"), flag=0 if track_index == 0 else 2)
        cursor = 0.0
        cache = {}
        for clip in pista["clips"]:
            path = clip["archivo"]
            if not os.path.isfile(path):
                sys.exit(f"ERROR: no existe {path}")
            if path not in cache:
                cache[path] = probe(path)
            dur_f, w, h, has_audio = cache[path]
            es_imagen = os.path.splitext(path)[1].lower() in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif")
            speed = float(clip.get("velocidad", 1.0))
            desde = float(clip.get("desde", 0.0))
            if es_imagen:
                dur = float(clip.get("dur", 3.0))
                src_dur = dur
            else:
                hasta = float(clip.get("hasta", dur_f))
                src_dur = hasta - desde
                dur = src_dur / speed
            en = float(clip["en"]) if "en" in clip else cursor
            m = self.P.material(self.P.seg["video"]["material_id"])
            m.update({"id": new_id(), "unique_id": uuid.uuid4().hex, "type": "photo" if es_imagen else "video",
                      "path": fwd(path), "material_name": os.path.basename(path),
                      "duration": us(10800 if es_imagen else dur_f), "width": w, "height": h,
                      "has_audio": bool(has_audio), "local_material_id": "", "media_path": "",
                      "crop": {"upper_left_x": 0.0, "upper_left_y": 0.0, "upper_right_x": 1.0, "upper_right_y": 0.0,
                               "lower_left_x": 0.0, "lower_left_y": 1.0, "lower_right_x": 1.0, "lower_right_y": 1.0},
                      "crop_ratio": "free", "crop_scale": 1.0})
            if "matting" in m and isinstance(m["matting"], dict):
                m["matting"]["flag"] = 0
            self._add_mat("videos", m)
            extras = self._extras("video", speed)
            s = self._segment("video", m["id"], us(en), us(dur), {"start": us(desde), "duration": us(src_dur)},
                              speed, float(clip.get("volumen", 1.0)), extras, track_index)
            base = 1.0
            if clip.get("llenar") and w and h:
                cw, ch = canvas
                fit = min(cw / w, ch / h)
                base = max(cw / w, ch / h) / fit
            self._aplicar_transform(s, clip, base)
            t["segments"].append(s)
            cursor = en + dur
        t["segments"].sort(key=lambda s: s["target_timerange"]["start"])
        return t

    # ---- texto
    def pista_texto(self, pista, track_index):
        t = self._track("text", pista.get("nombre"))
        estilo_pista = pista.get("estilo", {})
        for clip in pista["clips"]:
            st = dict(estilo_pista)
            st.update({k: v for k, v in clip.items() if k not in ("texto", "en", "dur")})
            raw = clip["texto"]
            # *palabra* = palabra clave con color destacado
            plano, rangos, pos = "", [], 0
            for parte in re.split(r"(\*[^*]+\*)", raw):
                if not parte:
                    continue
                clave = parte.startswith("*") and parte.endswith("*")
                txt = parte[1:-1] if clave else parte
                rangos.append((u16len(plano), u16len(plano) + u16len(txt), clave))
                plano += txt
            if st.get("mayusculas"):
                plano = plano.upper()
            fuente = st.get("fuente") or fuente_sistema(st.get("fuente_sistema", "CapCutSansText-Bold.otf"))
            size = float(st.get("tam", 12))
            color = st.get("color", "#FFFFFF")
            color_clave = st.get("color_clave", "#FFD400")
            borde = st.get("borde")
            borde_ancho = float(st.get("borde_ancho", 0.08))
            styles = []
            for a, b, clave in rangos:
                sty = {"fill": {"alpha": 1.0, "content": {"render_type": "solid", "solid": {"alpha": 1.0, "color": hex_rgb(color_clave if clave else color)}}},
                       "font": {"path": fuente, "id": ""},
                       "size": size * float(st.get("tam_clave", 1.0)) if clave else size,
                       "bold": bool(st.get("negrita", False)), "italic": False, "underline": False,
                       "useLetterColor": True, "range": [a, b]}
                if borde:
                    sty["strokes"] = [{"content": {"render_type": "solid", "solid": {"alpha": 1.0, "color": hex_rgb(borde)}}, "width": borde_ancho}]
                styles.append(sty)
            m = self.P.material(self.P.seg["text"]["material_id"])
            m.update({"id": new_id(), "content": json.dumps({"text": plano, "styles": styles}, ensure_ascii=False),
                      "text_color": color, "font_size": size, "font_path": fuente, "font_name": "", "font_title": "none",
                      "alignment": {"izq": 0, "centro": 1, "der": 2}.get(st.get("alinear", "centro"), 1),
                      "border_color": borde or "", "border_width": borde_ancho, "has_shadow": bool(st.get("sombra", False)),
                      "line_spacing": float(st.get("interlineado", 0.02)), "line_max_width": float(st.get("ancho_max", 0.82)),
                      "words": {"start_time": [], "end_time": [], "text": []},
                      "current_words": {"start_time": [], "end_time": [], "text": []},
                      "check_flag": 7 | (8 if borde else 0) | (16 if st.get("sombra") else 0),
                      "combo_info": {"text_templates": []}})
            if st.get("fondo"):
                m.update({"background_style": 1, "background_color": st["fondo"], "background_alpha": float(st.get("fondo_alpha", 1.0))})
                m["check_flag"] |= 32
            self._add_mat("texts", m)
            extras = self._extras("text")
            s = self._segment("text", m["id"], us(clip["en"]), us(clip["dur"]), None, 1.0, 1.0, extras, track_index)
            self.next_render["text"] += 1
            c2 = {"escala": st.get("escala", 1.0), "x": st.get("x", 0.0), "y": st.get("y", -0.45),
                  "zoom": st.get("zoom"), "mover": st.get("mover"), "fundido": st.get("fundido")}
            self._aplicar_transform(s, c2)
            t["segments"].append(s)
        return t

    # ---- audio
    def pista_audio(self, pista, track_index):
        t = self._track("audio", pista.get("nombre"))
        cursor = 0.0
        for clip in pista["clips"]:
            path = clip["archivo"]
            if not os.path.isfile(path):
                sys.exit(f"ERROR: no existe {path}")
            dur_f, _, _, _ = probe(path)
            desde = float(clip.get("desde", 0.0))
            hasta = float(clip.get("hasta", dur_f))
            if "dur" in clip:
                hasta = min(dur_f, desde + float(clip["dur"]))
            en = float(clip["en"]) if "en" in clip else cursor
            m = self.P.material(self.P.seg["audio"]["material_id"])
            m.update({"id": new_id(), "unique_id": uuid.uuid4().hex, "type": "extract_music",
                      "name": os.path.splitext(os.path.basename(path))[0], "path": fwd(path),
                      "duration": us(dur_f), "video_id": "", "music_id": "", "wave_points": [],
                      "local_material_id": ""})
            self._add_mat("audios", m)
            extras = []
            for kind, em in self.P.extras("audio"):
                em["id"] = new_id()
                if kind == "speeds":
                    em["speed"] = 1.0
                if kind == "audio_fades":
                    em["fade_in_duration"] = us(clip.get("fade_in", 0))
                    em["fade_out_duration"] = us(clip.get("fade_out", 0))
                if kind == "beats":
                    continue
                self._add_mat(kind, em)
                extras.append(em["id"])
            s = self._segment("audio", m["id"], us(en), us(hasta - desde), {"start": us(desde), "duration": us(hasta - desde)},
                              1.0, float(clip.get("volumen", 1.0)), extras, track_index)
            t["segments"].append(s)
            cursor = en + (hasta - desde)
        return t

    def aplicar_plan(self, plan, canvas, primera_video_es_principal=True):
        base_idx = len(self.c["tracks"])
        hay_video = any(t["type"] == "video" for t in self.c["tracks"])
        for i, pista in enumerate(plan["pistas"]):
            ti = base_idx + i
            tipo = pista["tipo"]
            if tipo == "video":
                idx = 0 if (not hay_video and primera_video_es_principal) else ti
                self.pista_video(pista, canvas, idx)
                hay_video = True
            elif tipo == "texto":
                self.pista_texto(pista, ti)
            elif tipo == "audio":
                self.pista_audio(pista, ti)
            else:
                sys.exit(f"ERROR: tipo de pista desconocido: {tipo}")
        fin = 0
        for t in self.c["tracks"]:
            for s in t["segments"]:
                fin = max(fin, s["target_timerange"]["start"] + s["target_timerange"]["duration"])
        self.c["duration"] = fin
        return fin


# ---------------------------------------------------------------- comandos
def cmd_estado(a):
    print("CapCut:", version_capcut() or "no encontrado")
    print("Borradores:", DRAFTS, "(existe)" if os.path.isdir(DRAFTS) else "(NO existe)")
    print("CapCut abierto:", "sí" if capcut_abierto() else "no")
    print("Plantilla:", "lista" if os.path.isfile(os.path.join(TPL_DIR, "draft_content.json")) else "falta → python capcut.py plantilla --desde \"<borrador>\"")
    print("Fuente por defecto:", fuente_sistema() or "(no encontrada)")


def cmd_listar(a):
    ds = [d for d in glob.glob(os.path.join(DRAFTS, "*")) if os.path.isfile(os.path.join(d, "draft_content.json"))]
    ds.sort(key=os.path.getmtime, reverse=True)
    for d in ds[: a.n]:
        try:
            c = load(os.path.join(d, "draft_content.json"))
            dur = c.get("duration", 0) / US
            cv = c.get("canvas_config", {})
            info = f"{dur:6.1f}s  {cv.get('width')}x{cv.get('height')}"
        except Exception:
            info = "  (no legible / cifrado)"
        print(f"{datetime.datetime.fromtimestamp(os.path.getmtime(d)):%Y-%m-%d %H:%M}  {info}  {os.path.basename(d)}")


def cmd_ver(a):
    d = resolver_borrador(a.borrador)
    c = load(os.path.join(d, "draft_content.json"))
    idx = {m["id"]: (k, m) for k, v in c["materials"].items() if isinstance(v, list) for m in v if isinstance(m, dict) and "id" in m}
    cv = c["canvas_config"]
    print(f"«{os.path.basename(d)}» · {cv['width']}x{cv['height']} · {c['fps']} fps · {c['duration'] / US:.2f} s")
    for i, t in enumerate(c["tracks"]):
        print(f"\nPista {i} · {t['type']} · {len(t['segments'])} clips {('· ' + t['name']) if t.get('name') else ''}")
        for s in t["segments"][: a.max]:
            tr = s["target_timerange"]
            k, m = idx.get(s["material_id"], ("?", {}))
            if t["type"] == "text":
                try:
                    desc = json.loads(m["content"])["text"].replace("\n", " / ")
                except Exception:
                    desc = "(texto)"
            else:
                desc = os.path.basename(m.get("path", "")) or m.get("name", "") or k
            src = s.get("source_timerange")
            srcs = f" [fuente {src['start'] / US:.2f}+{src['duration'] / US:.2f}]" if src else ""
            kf = f" · {len(s['common_keyframes'])} keyframes" if s.get("common_keyframes") else ""
            print(f"  {tr['start'] / US:7.2f}s → {(tr['start'] + tr['duration']) / US:7.2f}s  {desc[:70]}{srcs}{kf}")
        if len(t["segments"]) > a.max:
            print(f"  … y {len(t['segments']) - a.max} más")


def cmd_plantilla(a):
    src = resolver_borrador(a.desde)
    c = load(os.path.join(src, "draft_content.json"))
    Protos(c)  # valida que tenga vídeo, texto y audio
    if os.path.isdir(TPL_DIR):
        shutil.rmtree(TPL_DIR)
    ignorar = shutil.ignore_patterns("*.bak", "template*.tmp", "Resources", "matting", "smart_crop", "adjust_mask",
                                     "subdraft", "qr_upload", "patch", "draft_cover.jpg", "*.claude-tmp")
    shutil.copytree(src, TPL_DIR, ignore=ignorar)
    print(f"Plantilla guardada desde «{os.path.basename(src)}» (CapCut {version_capcut()}) → {TPL_DIR}")


def _registrar_root(carpeta, meta, dur):
    rp = os.path.join(DRAFTS, "root_meta_info.json")
    if not os.path.isfile(rp):
        return
    r = load(rp)
    shutil.copy2(rp, rp + ".claude-backup")
    r["all_draft_store"] = [e for e in r["all_draft_store"] if fwd(e.get("draft_fold_path", "")) != fwd(carpeta)]
    base = copy.deepcopy(r["all_draft_store"][0]) if r["all_draft_store"] else {}
    now = int(time.time() * US)
    base.update({"draft_cover": fwd(carpeta) + "\\draft_cover.jpg", "draft_fold_path": fwd(carpeta),
                 "draft_id": meta["draft_id"], "draft_json_file": fwd(carpeta) + "\\draft_content.json",
                 "draft_name": meta["draft_name"], "draft_root_path": fwd(DRAFTS),
                 "tm_draft_create": now, "tm_draft_modified": now, "tm_duration": dur,
                 "draft_timeline_materials_size": 0, "tm_draft_removed": 0})
    for k in ("tm_draft_cloud_completed", "tm_draft_cloud_modified"):
        if k in base:
            base[k] = 0
    for k in ("tm_draft_cloud_entry_id", "tm_draft_cloud_parent_entry_id", "tm_draft_cloud_space_id", "tm_draft_cloud_user_id"):
        if k in base:
            base[k] = -1 if isinstance(base[k], int) else ""
    r["all_draft_store"].insert(0, base)
    r["draft_ids"] = len(r["all_draft_store"])
    save(rp, r)


def cmd_crear(a):
    exigir_cerrado(a.forzar)
    if not os.path.isfile(os.path.join(TPL_DIR, "draft_content.json")):
        sys.exit("ERROR: falta la plantilla. Ejecuta: python capcut.py plantilla --desde \"<borrador con vídeo, texto y audio>\"")
    plan = load(a.plan)
    nombre = re.sub(r'[<>:"/\\|?*]', "-", plan["nombre"]).strip()
    dst = os.path.join(DRAFTS, nombre)
    if os.path.exists(dst):
        if not a.reemplazar:
            sys.exit(f"ERROR: ya existe el borrador «{nombre}». Usa otro nombre o --reemplazar.")
        copia_seguridad(dst)
        shutil.rmtree(dst)
    tpl_content = load(os.path.join(TPL_DIR, "draft_content.json"))
    protos = Protos(tpl_content)
    content = contenido_vacio(tpl_content)
    lz = plan.get("lienzo", {})
    cw, ch = int(lz.get("ancho", 1080)), int(lz.get("alto", 1920))
    content["canvas_config"] = {"ratio": "original", "width": cw, "height": ch, "background": None}
    content["fps"] = float(lz.get("fps", 30))
    content["name"] = ""
    tl_id = new_id()
    content["id"] = tl_id
    b = Constructor(content, protos)
    dur = b.aplicar_plan(plan, (cw, ch))

    shutil.copytree(TPL_DIR, dst)
    # línea de tiempo principal con id nuevo
    tdir = os.path.join(dst, "Timelines")
    if os.path.isdir(tdir):
        pj = os.path.join(tdir, "project.json")
        proj = load(pj)
        old = proj["main_timeline_id"]
        if os.path.isdir(os.path.join(tdir, old)):
            os.rename(os.path.join(tdir, old), os.path.join(tdir, tl_id))
        now = int(time.time() * US)
        proj.update({"id": new_id(), "main_timeline_id": tl_id, "create_time": now, "update_time": now})
        proj["timelines"] = [{"create_time": now, "id": tl_id, "is_marked_delete": False, "name": "Timeline 01", "update_time": now}]
        save(pj, proj)
        for extra in glob.glob(os.path.join(tdir, "*")):
            if os.path.isdir(extra) and os.path.basename(extra) != tl_id:
                shutil.rmtree(extra)
    escribir_contenido(dst, content)
    mp = os.path.join(dst, "draft_meta_info.json")
    meta = load(mp)
    now = int(time.time() * US)
    meta.update({"draft_id": new_id(), "draft_name": nombre, "draft_fold_path": fwd(dst), "draft_root_path": fwd(DRAFTS),
                 "tm_duration": dur, "tm_draft_create": now, "tm_draft_modified": now, "draft_materials": [],
                 "draft_cover": "", "draft_timeline_materials_size_": 0, "draft_need_rename_folder": False})
    save(mp, meta)
    for f in ("draft_settings",):
        p = os.path.join(dst, f)
        if os.path.isfile(p):
            os.remove(p)
    _registrar_root(dst, meta, dur)
    print(f"OK · borrador «{nombre}» creado ({dur / US:.2f} s, {len(content['tracks'])} pistas) → {dst}")
    print("Abre CapCut: aparece en la lista de proyectos.")


def cmd_agregar(a):
    exigir_cerrado(a.forzar)
    d = resolver_borrador(a.borrador)
    plan = load(a.plan)
    content = load(os.path.join(d, "draft_content.json"))
    if os.path.isfile(os.path.join(TPL_DIR, "draft_content.json")):
        tpl = load(os.path.join(TPL_DIR, "draft_content.json"))
    else:
        tpl = content
    protos = Protos(tpl)
    bk = copia_seguridad(d)
    if plan.get("borrar_pistas"):
        tipos = set(plan["borrar_pistas"])
        content["tracks"] = [t for t in content["tracks"] if t["type"] not in tipos]
    cv = content["canvas_config"]
    b = Constructor(content, protos)
    b.next_render["text"] = 14000 + sum(len(t["segments"]) for t in content["tracks"] if t["type"] == "text")
    dur = b.aplicar_plan(plan, (cv["width"], cv["height"]), primera_video_es_principal=False)
    escribir_contenido(d, content)
    mp = os.path.join(d, "draft_meta_info.json")
    if os.path.isfile(mp):
        meta = load(mp)
        meta["tm_duration"] = dur
        meta["tm_draft_modified"] = int(time.time() * US)
        save(mp, meta)
    print(f"OK · añadido a «{os.path.basename(d)}» ({dur / US:.2f} s). Copia de seguridad: {bk}")


def cmd_restaurar(a):
    exigir_cerrado(a.forzar)
    d = resolver_borrador(a.borrador)
    base = os.path.join(BACKUPS, os.path.basename(d))
    copias = sorted(glob.glob(os.path.join(base, "*")))
    if not copias:
        sys.exit("No hay copias de seguridad de este borrador.")
    src = a.copia or copias[-1]
    for root, _, files in os.walk(src):
        for f in files:
            rel = os.path.relpath(os.path.join(root, f), src)
            shutil.copy2(os.path.join(root, f), os.path.join(d, rel))
    print(f"Restaurado «{os.path.basename(d)}» desde {src}")


def main():
    ap = argparse.ArgumentParser(description="Editar borradores de CapCut")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("estado")
    p = sub.add_parser("listar"); p.add_argument("--n", type=int, default=20)
    p = sub.add_parser("ver"); p.add_argument("borrador"); p.add_argument("--max", type=int, default=40)
    p = sub.add_parser("plantilla"); p.add_argument("--desde", required=True)
    p = sub.add_parser("crear"); p.add_argument("--plan", required=True); p.add_argument("--reemplazar", action="store_true"); p.add_argument("--forzar", action="store_true")
    p = sub.add_parser("agregar"); p.add_argument("borrador"); p.add_argument("--plan", required=True); p.add_argument("--forzar", action="store_true")
    p = sub.add_parser("restaurar"); p.add_argument("borrador"); p.add_argument("--copia"); p.add_argument("--forzar", action="store_true")
    a = ap.parse_args()
    {"estado": cmd_estado, "listar": cmd_listar, "ver": cmd_ver, "plantilla": cmd_plantilla,
     "crear": cmd_crear, "agregar": cmd_agregar, "restaurar": cmd_restaurar}[a.cmd](a)


if __name__ == "__main__":
    main()
