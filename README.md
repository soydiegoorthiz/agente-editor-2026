# Agente Editor 2026

Agente de [Claude Code](https://claude.com/claude-code) que edita reels, shorts y TikToks verticales (1080×1920) a partir de tus tomas y entrega el **MP4 final** y la portada: cortes, subtítulos karaoke, palabras gigantes detrás de la persona, tarjetas y escenas 3D de motion graphics, barra de contacto, logo, voz limpia con IA, música propia y máster.

## Qué incluye

```
agents/
  agente-editor-2026.md        El agente (reglas, proceso y herramientas)
skills/
  editar-reels-claude/         Cortes, Whisper, recorte de la persona, subtítulos, montaje, sonido y máster
  motion-graphics-claude/      Escenas 3D (three.js), tarjetas, textos y capas para reels
  estilo-pixel/                Estilo píxel viral: explosión, aura, transiciones por cuadros, pantalla retro
  capcut-editor/               Escribe proyectos de CapCut Escritorio ya editados
herramientas/
  limpiar-voz/                 Quitar eco y ruido con IA, medir la voz, auditar cortes y palabras perdidas
  mejorar.py                   Filtro de color «mejorar» para una carpeta de tomas
plantillas/                    Scripts de un reel real (unir tomas, corte suave, voz, montaje, música, mezcla, comparación)
instalar.ps1                   Copia el agente y las skills a ~/.claude
```

## Requisitos

- Claude Code
- Windows 10/11 (las rutas del agente usan `D:\Documents\...`; cámbialas en `agents/agente-editor-2026.md` si usas otras)
- `ffmpeg` y `ffprobe` en el PATH
- Python 3.10+ y Node.js 18+

## Instalación

```powershell
git clone https://github.com/<tu-usuario>/agente-editor-2026.git
cd agente-editor-2026
powershell -ExecutionPolicy Bypass -File .\instalar.ps1
```

Después, una sola vez:

1. Dependencias de Node: `npm install` en `~\.claude\skills\editar-reels-claude\scripts` y en `~\.claude\skills\estilo-pixel`.
2. Modelo de recorte (`rvm_resnet50_fp32.torchscript`, ~100 MB, no va en el repositorio): `python ~\.claude\skills\estilo-pixel\reel\scripts\descargar_modelo.py` y cópialo también a `~\.claude\skills\editar-reels-claude\models\`.
3. Herramientas de voz: ver [herramientas/limpiar-voz/README.md](herramientas/limpiar-voz/README.md).

## Uso

En Claude Code, pide por ejemplo:

> Edítame el reel de la carpeta `Reels\2026-12-05 · Tema` con subtítulos karaoke y palabras gigantes detrás.

Claude delegará en **agente-editor-2026**, que usa las skills y entrega el MP4 final.

## Créditos

Las skills `editar-reels-claude`, `motion-graphics-claude` y `estilo-pixel` parten del kit gratuito de **Viegas Estudio**. `three.js` se incluye con su licencia MIT en `skills/motion-graphics-claude/motor/vendor/`.
