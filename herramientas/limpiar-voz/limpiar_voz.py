"""limpiar_voz · quita el ruido de fondo (también mientras la persona habla) y el eco de la sala de una toma.
  1) WPE: quita la reverberación (eco de sala).
  2) DeepFilterNet 3: IA entrenada para separar voz de ruido.

Uso (con el Python de esta carpeta):
  venv\\Scripts\\python.exe limpiar_voz.py entrada.wav salida.wav [--eco 0..1] [--ruido dB] [--sin-eco]
    --ruido  dB máximos de reducción de ruido (100 = sin límite; 30 suena más natural)
    --eco    fuerza del quitador de eco: 1 = completo, 0.5 = mitad (mezcla con la señal original)
Cualquier formato que entienda ffmpeg; la salida es WAV mono de 48 kHz en coma flotante.
"""
import argparse, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import torch

SR = 48000


def cargar(ruta):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", ruta, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()


def quitar_eco(x, fuerza):
    """WPE de un canal: predice la cola de reverberación a partir de lo anterior y la resta."""
    from nara_wpe.wpe import wpe
    from nara_wpe.utils import stft, istft
    n, hop = 1024, 256                      # 21 ms / 5 ms
    X = stft(x[None, :], size=n, shift=hop).transpose(2, 0, 1)    # (frecuencia, canal, tiempo)
    Y = wpe(X, taps=24, delay=6, iterations=3, statistics_mode="full")   # ventana de 30–155 ms: el eco, no la propia voz
    y = istft(Y.transpose(1, 2, 0), size=n, shift=hop)[0]
    y = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)].astype(np.float32)
    return fuerza * y + (1 - fuerza) * x


def quitar_ruido(x, limite):
    import df.logger, df.utils
    df.logger.get_commit_hash = df.utils.get_commit_hash = lambda: None   # solo sirve para el registro y exige tener git instalado
    from df.enhance import enhance, init_df
    model, st, _ = init_df(log_level="ERROR")
    t = torch.from_numpy(x).unsqueeze(0)
    y = enhance(model, st, t, atten_lim_db=None if limite >= 100 else float(limite))
    return y.squeeze(0).cpu().numpy().astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada"); ap.add_argument("salida")
    ap.add_argument("--eco", type=float, default=0.9)
    ap.add_argument("--ruido", type=float, default=40)
    ap.add_argument("--sin-eco", action="store_true")
    ap.add_argument("--pasadas", type=int, default=1, help="pasadas de la IA de ruido (2 = para tomas muy ruidosas)")
    a = ap.parse_args()
    x = cargar(a.entrada)
    pico = float(np.abs(x).max()) + 1e-9
    x = x / pico * 0.9
    y = x if a.sin_eco else quitar_eco(x, a.eco)
    print("eco listo", flush=True)
    for _ in range(a.pasadas):
        y = quitar_ruido(y, a.ruido)
    y = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
    sf.write(a.salida, y, SR, subtype="FLOAT")
    print(f"ok → {a.salida} ({len(y) / SR:.2f} s)", flush=True)


if __name__ == "__main__":
    main()
