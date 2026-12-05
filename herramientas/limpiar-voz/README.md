# limpiar-voz

Herramientas de voz del Agente Editor 2026. El agente las espera en
`D:\Documents\Reels con Claude\Herramientas\limpiar-voz` (cámbialo en `agents/agente-editor-2026.md` si usas otra ruta).

| Script | Qué hace |
|---|---|
| `limpiar_voz.py` | Quita eco (WPE) y ruido con IA (DeepFilterNet 3). `--ruido 20` en tomas ruidosas, 40 en el resto. |
| `medir_voz.py` | Pausas, voz/fondo, ruido bajo la voz, cola de eco. |
| `comparar_voz.py` | Palabras acertadas frente al texto real. |
| `claridad.py` | Medida de claridad de la voz. |
| `igualar_voz.py` | Iguala el nivel y el tono de varias tomas. |
| `restaurar.py` | Restauración de voz. |
| `auditar_cortes.py` | Revisa que ningún corte se coma una palabra. **Pasar antes de entregar.** |
| `palabras_perdidas.py` | Detecta palabras perdidas en el montaje. **Pasar antes de entregar.** |

## Instalación

```powershell
python -m venv venv
.\venv\Scripts\pip install torch deepfilternet nara_wpe numpy soundfile openai-whisper voicefixer
```

Necesita también `ffmpeg` en el PATH.
