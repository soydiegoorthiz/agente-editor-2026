---
name: capcut-editor
description: Edita vídeos directamente dentro de CapCut Escritorio escribiendo sus proyectos (borradores) — cortes, subtítulos con palabra clave, zooms con keyframes, textos, logos, B-roll y música — para que el usuario abra CapCut y lo encuentre editado y listo para retocar y exportar. Úsala cuando pidan editar en CapCut, crear o modificar un proyecto/borrador de CapCut, añadir subtítulos o música a un proyecto de CapCut, o llevar un reel de editar-reels-claude a CapCut.
---

# Editar en CapCut (borradores)

CapCut 9.x en Windows guarda cada proyecto en
`%LOCALAPPDATA%\CapCut\User Data\Projects\com.lveditor.draft\<nombre>\draft_content.json` (JSON sin cifrar).
Esta skill **escribe esos proyectos**: el usuario abre CapCut y ve la edición en la línea de tiempo, editable clip a clip.

Háblale claro y sin jerga; tú ejecutas los comandos. `{SKILL}` = carpeta de esta skill.
Script principal: `python "{SKILL}/scripts/capcut.py" <comando>`. Formato del plan: `{SKILL}/docs/formato-plan.md`.

## Reglas de oro
1. **CapCut cerrado** antes de escribir (también en la bandeja). Si está abierto, al cerrarse borra tus cambios. El script se niega si lo detecta; pide al usuario que lo cierre.
2. **Nunca destruyas su trabajo**: para proyectos existentes usa `agregar` (hace copia en `~/.claude/capcut-backups/`) y ofrece `restaurar` si algo no gusta. Para ediciones grandes, mejor `crear` un borrador nuevo («<nombre> - Claude»).
3. Las tomas originales **no se tocan**: los cortes son no destructivos (in/out de cada clip).
4. Tras cada escritura: `capcut.py ver "<borrador>"` para comprobar, y pide al usuario que abra CapCut y confirme.

## Paso 0 · Comprobar (primera vez)
```bash
python "{SKILL}/scripts/capcut.py" estado
```
- Si falta la plantilla: `capcut.py plantilla --desde "<borrador>"` con un borrador reciente que tenga **vídeo, texto y audio**. Rehazla cuando CapCut se actualice y algo falle.
- Si `listar` muestra «no legible / cifrado», esa versión de CapCut cifra los borradores: avisa y usa el plan B (exportar MP4 con editar-reels-claude e importarlo).

## Comandos
| Para | Comando |
|---|---|
| Ver proyectos recientes | `capcut.py listar` |
| Ver qué tiene un proyecto | `capcut.py ver "<borrador>"` |
| Crear proyecto nuevo | `capcut.py crear --plan plan.json [--reemplazar]` |
| Añadir pistas a uno existente | `capcut.py agregar "<borrador>" --plan plan.json` |
| Deshacer lo último | `capcut.py restaurar "<borrador>"` |

## Flujo: reel de cabeza parlante → CapCut
Reutiliza los scripts de **editar-reels-claude** (`~/.claude/skills/editar-reels-claude/scripts`) para el análisis y deja el montaje en CapCut:
1. `prepare.py` (solo para sacar `audio16k.wav`/`audio48k.wav`; el vídeo lo usa CapCut tal cual) → `transcribe.py` → `analyze.py`.
2. Enseña transcripción, pausas y tomas repetidas; escribe `trabajo/keep.json` con lo que se queda (tiempos de la **toma original**).
3. `cut.py --work trabajo --keep trabajo/keep.json --words-only` → `words.json` en tiempo cortado.
4. Escribe `trabajo/frases.txt` (trozos con `|`, palabra clave entre `*…*`) y **espera el OK** de las palabras clave.
5. Plan:
   ```bash
   python "{SKILL}/scripts/reel_a_plan.py" --nombre "<nombre>" --src "<toma>" --keep trabajo/keep.json \
     --words trabajo/words.json --frases trabajo/frases.txt --zoom alterno [--musica "<mp3>"] [--llenar] \
     [--estilo '{"color_clave":"#FFD400","y":-0.42}'] --out trabajo/plan-capcut.json
   ```
   Si el usuario tiene `Mi estilo/Reglas-de-estilo.md`, traduce sus colores/fuentes a `--estilo`.
6. Añade a mano al plan lo que haga falta (títulos, logos de `Mi estilo/logos/`, B-roll, capas de motion-graphics-claude como MOV con alfa en una pista de vídeo superpuesta).
7. `capcut.py crear --plan trabajo/plan-capcut.json` → `ver` → pide que abra CapCut.

## Flujo: promo / flyer (plantilla que se repite)
El usuario hace muchas piezas con la misma estructura (p. ej. «Flayer N BV», «Promo viernes»):
1. `capcut.py ver "<pieza anterior>"` para entender la estructura (pistas, textos, tiempos).
2. Para una pieza nueva: crea el plan copiando esa estructura y cambiando textos (fecha, artista, precio), imágenes y música; o `agregar` sobre un duplicado.
3. Los efectos/animaciones de la biblioteca de CapCut no se pueden crear desde cero: si la pieza anterior los tenía, se recomienda que el usuario **duplique el proyecto en CapCut** y tú solo cambies textos/medios con `agregar` + `borrar_pistas`, o que los añada él al final.

## Notas técnicas
- Tiempos en segundos en el plan; CapCut usa microsegundos. `y` positivo = arriba.
- Volumen lineal: 0.25 ≈ −12 dB (música bajo voz), 0.1 ≈ −20 dB (efectos).
- El contenido se escribe en la raíz y en `Timelines/<id>/` (CapCut 9 guarda ambas copias).
- Si CapCut muestra el proyecto vacío o da error: `restaurar`, regenera la plantilla desde un borrador recién guardado y vuelve a intentarlo; revisa con `ver` qué cambió.
- Exportar: lo hace el usuario en CapCut (Exportar → 1080p/4K, 30/60 fps). Si el escritorio está controlable (computer use activo), puedes abrir CapCut y el proyecto por él, pero pide permiso antes.

## Cómo tratar las notas
Cada nota es una regla para todo el vídeo. Rehaz el plan, `crear --reemplazar` (o `agregar` con `borrar_pistas`) y vuelve a pedir que lo mire. Si la nota sirve para futuros vídeos, ofrece guardarla en su guía de estilo.
