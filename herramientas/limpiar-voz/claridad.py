"""claridad · da una medida objetiva de lo bien que se entiende una voz: confianza media de Whisper por palabra.
  python claridad.py a.wav [b.wav ...]      (con el Python principal, que tiene openai-whisper)
"""
import sys, warnings
warnings.filterwarnings("ignore")
import numpy as np, whisper, subprocess
m = whisper.load_model("small")
for r in sys.argv[1:]:
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", r, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout, np.float32).copy()
    o = m.transcribe(x, language="es", word_timestamps=True, fp16=False, initial_prompt="Servipiscinas, cloro, pH, piscina, Yopal")
    ps = [w["probability"] for s in o["segments"] for w in s["words"]]
    print(f"{r[-40:]:>40} | confianza {np.mean(ps):.3f} · mínima {np.percentile(ps, 10):.3f} · {len(ps)} palabras\n    {o['text'].strip()}")
