"""comparar_voz · puntúa variantes de una voz frente al texto real: palabras acertadas, confianza, ruido y eco.
  python comparar_voz.py referencia.txt a.wav b.wav ...
"""
import difflib, re, subprocess, sys, unicodedata, warnings
warnings.filterwarnings("ignore")
import numpy as np, whisper

SR = 16000
norm = lambda s: re.sub(r"[^a-z0-9ñ ]", " ", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()).split()
ref = norm(open(sys.argv[1], encoding="utf-8").read())
m = whisper.load_model("small")
for r in sys.argv[2:]:
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", r, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).copy()
    o = m.transcribe(x, language="es", word_timestamps=True, fp16=False)
    ps = [w["probability"] for s in o["segments"] for w in s["words"]]
    hyp = norm(o["text"])
    sm = difflib.SequenceMatcher(None, ref, hyp, autojunk=False)
    ok = sum(b.size for b in sm.get_matching_blocks())
    fallos = [(" ".join(ref[i1:i2]), " ".join(hyp[j1:j2])) for t, i1, i2, j1, j2 in sm.get_opcodes() if t != "equal"]
    print(f"{r[-34:]:>34} | aciertos {ok}/{len(ref)} ({100 * ok / len(ref):.1f} %) · confianza {np.mean(ps):.3f} · mínima {np.percentile(ps, 10):.3f}")
    print("     fallos:", "; ".join(f"{a or '∅'}→{b or '∅'}" for a, b in fallos), flush=True)
