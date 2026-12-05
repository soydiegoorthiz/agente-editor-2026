---
name: estilo-pixel
description: Edita con el estilo píxel viral, en código, a 1080×1920 y 60 fps - hace el REEL COMPLETO a partir de tu toma (cortes, cambio de ropa y set con IA, aura del vídeo real al plató, recorte, palabras enormes con brillo detrás de la cabeza, cuadros, cámara, sonidos y máster) o solo una pieza suelta (explosión, te deshaces en píxeles, transición por cuadros, pantalla retro). Úsala cuando pidan «estilo píxel», «la explosión de píxeles», «conviérteme en píxeles», «transición de píxeles», un gancho o cierre con este estilo o «hazme el reel como el de Viegas», aunque no nombren la skill. Kit gratuito de Viegas Estudio.
---

# Estilo píxel con Claude · Viegas Estudio

La persona puede usar Claude por primera vez: háblale claro y sin jerga, ejecuta tú los comandos, di en una frase qué vas a hacer y enseña el resultado en cada paso. `<skill>` es la carpeta de este archivo. **Nunca gastes créditos ni instales nada sin su sí.**

## Lo primero: ¿qué quiere?
1. **El reel completo** a partir de su vídeo → «Reel completo».
2. **Una pieza suelta** (gancho, transición…) → «Piezas sueltas».

Pregunta en un solo mensaje: la toma (ruta), qué palabra pide en el CTA, el color de acento, si quiere cambiar de ropa y set con IA (y cuál tiene) o usar su vídeo tal cual, y si tiene música. Si no contesta algo, propón y sigue.

---

# Reel completo
Trabaja en una carpeta por reel. Los comandos están en `<skill>/reel/scripts/` y se ejecutan **desde la carpeta del reel**. En Mac, `python3`.

**Paso 0 · El equipo** — `python 0-requisitos.py`. Obligatorio: Python con numpy y OpenCV, ffmpeg, Node y Playwright. Opcional: faster-whisper (el segundo de cada palabra) y PyTorch + modelo (recorte). Sin PyTorch hay modo `--sin-recorte`.

**Paso 1 · Cortar** — `python 1-cortar.py toma.mp4 --proponer` deja `trabajo/tramos.json`. Escucha y lee: de cada frase, **siempre el último intento**; fuera silencios y errores; ningún corte dentro de una palabra. Luego `python 1-cortar.py toma.mp4`.

**Paso 2 · Cambiar ropa y set (opcional)** — `python 2-clips.py` prepara los clips. El prompt está en `reel/prompts.md` (A). **Vale cualquier IA de vídeo a vídeo**; Seedance 2.5 es la que usamos. Reglas: primero 5 s a 720p; di el coste y espera el sí; el mejor fotograma de la prueba es la referencia de los demás; audio generado apagado. Guarda lo que devuelva como `clips/ia-1.mp4`, `ia-2.mp4`… **Compara la cara** con la original en 10 momentos y enséñalo.

**Paso 3 · 60 fps** — `python 3-fluido60.py`. La IA devuelve 24 fps y comprime el tiempo hasta un 2,5 %: esto lo estira a su duración exacta (si no, los labios se van) y crea los fotogramas que faltan. Tarda minutos: en segundo plano.

**Paso 4 · Plató y recorte** — `python 4-plato.py --casa 2.2` (para una segunda aura, los dos trozos: `--casa 0-2.2,5.6-7.6`; se puede rehacer solo eso con `--solo-casa`) (añade `--directo` si no pasó por IA, `--fondo-claro` además si su pared es clara y lisa, `--sin-recorte` sin PyTorch). Iguala los clips, deja el fondo de un solo color, recorta, da contraste y saturación a la persona (menos en la piel) y guarda el principio de la toma real para el **aura**. Mira un fotograma de `trabajo/f/o` sobre negro: bordes limpios.

**Si su vídeo ya viene con la ropa y el fondo cambiados** (lo pasó por una IA antes): no uses ninguna IA y sáltate el paso 2. Si va a menos de 50 fps, antes de nada `python 3-fluido60.py --video su-video.mp4 su-video-60.mp4` (en segundo plano) y sigue con ese. Haz el paso 1 y después `python 4-plato.py --directo --fondo-claro --casa 2.2 --toma-real original.mp4` (la toma real es opcional: solo sirve para el aura; debe estar cortada igual). Si además ya está cortado, en el paso 1 deja un único tramo de principio a fin.

**Paso 5 · Animar. Aquí se decide el nivel: no entregues un reel de solo palabras.**
1. **Mira** `referencia/hoja-1.jpg`, `hoja-2.jpg` y `hoja-3.jpg` (el reel terminado) y lee `referencia/REFERENCIA.md`, con su tabla «De frase a pieza», y `reel/guion.md`. Es obligatorio, aunque la persona no lo pida.
2. **Junta recursos** en `recursos/` de la carpeta del reel: su foto de perfil (pídesela; nunca dejes el círculo vacío), logos de lo que nombra y vídeos o capturas suyos. De un vídeo saca una secuencia con `python secuencia.py video.mp4 recursos/mi-video` y úsala en `abanico`, `analisis` o `tarjeta`. **No descargues nada ni uses material de otros sin su permiso.** Si no tiene, la skill trae los suyos: el robot y las demás piezas (`skill:seq/explosion`, `skill:seq/pantalla`, `skill:seq/transicion`, `skill:seq/lados`), 12 fotogramas (`skill:fot-0.jpg`…`skill:fot-11.jpg`), la guía de Diego (`skill:guia.jpg`, solo para sus reels) y el logo de Claude (`skill:claude.png`). Úsalos si habla de Claude, de este estilo o de vídeo; si su tema es otro, usa lo suyo o `escena` con `dibujo`.
3. **Escribe antes un plan**: cada frase con su segundo y qué se ve. Ninguna idea se queda solo en palabra si se puede enseñar.
4. Escribe `guion.json` con los segundos de `trabajo/palabras.json`, partiendo de `reel/ejemplo/guion-referencia.json` como modelo de ritmo (sus tiempos y textos no valen para otra voz).
5. `node 5-render.mjs hoja hoja.jpg`. Te dirá el **nivel visual (de 14)**, los tramos de solo texto y las entradas repetidas. **Con un vídeo de más de 20 s, no sigas por debajo de 11** (12 o más si dura 40 s); arregla los avisos. Excepción: con su fondo original no hay cambios de fondo ni viaje de cámara; ahí, 8.
6. **MIRA la hoja** al lado de las de referencia: textos enteros, nada sobre la cara, línea pegada a la palabra sin pisarla, cara en el primer fotograma. Haz otra hoja con segundos sueltos en las partes con piezas. Enséñasela y espera su sí.
7. `node 5-render.mjs video imagen.mp4`.

**Paso 6 · Sonido** — `python 6-sonido.py guion.json imagen.mp4 FINAL.mp4 [--musica musica.mp3]`. Sale del guion y se afina con la música.

**Paso 7 · Entregar** — comprueba duración, 60 fps, −14 LUFS y que la voz es la original. Di qué has comprobado y qué no (tú no puedes oírlo). Nada se publica solo.

## Reglas del estilo
1. **Elegante antes que llamativo.** Fondo limpio, aire y una sola idea por plano.
2. **Cuadros finos** (10-16 px) con trama, degradado y halo **de su propio color**, en una rejilla que no gira. Los cuadros grandes y planos quedan baratos.
3. **Brillo en las palabras clave**: resplandor que respira y una luz que las cruza. No en las pequeñas.
4. La ola va **detrás del texto y de la persona**. Nunca se deja una cara pixelada en reposo.
5. **Aura:** el vídeo real se desenfoca e ilumina desde el contorno de la persona y aparece el plató. En el gancho y, si dice «mira» o compara, una segunda vez.
6. La **línea pequeña, pegada** a la palabra enorme (unos 16 px).
7. Palabra: 25 → 131 → 92 → 100 % en 0,7 s. Cámara: de 2,03 a 1 en 0,93 s y nunca quieta, salvo en el CTA.
8. **Máximo 3 explosiones por reel.** La transición a otro plano dura 1,1 s y nunca pasa por negro.
9. Persona con un punto más de **contraste y saturación**; la piel, menos.
10. Nunca se genera una cara: siempre la suya.
11. **Cada idea se enseña.** Más de 2,6 s seguidos de solo texto es un fallo.
12. **Nunca tres palabras seguidas entran igual**, y como mucho la mitad del reel sobre el mismo fondo.
13. El cierre siempre lleva fondo de color con rayos, campo de comentario con su foto real y el mensaje que llega.

## Reglas del sonido
Los sonidos de interfaz (clics, teclas, pitidos) suenan **mecánicos** si se ponen en todo. Por eso:
- **Pocos clics.** Aire (`aire-*`), graves redondos (`golpe-*`), arena de cuadros (`ola-*`, `arena`, `chispas`), `deshacer`/`armar`, `aura` y **notas afinadas** con la música.
- Cada palabra pequeña es una nota muy suave y distinta; cada palabra enorme, un grave + aire + arena.
- Todo pasa por **la misma sala** (una reverb corta). Nunca dos gestos iguales seguidos.
- **Tus propios sonidos:** pon tus archivos en `sonidos/mios/` con el nombre del sonido que quieres cambiar (`golpe-a.mp3`, `aire-suave.wav`, `aura.wav`…) y se usan en su lugar. Comprueba que su licencia te deja usarlos en tus vídeos; no los repartas con la skill.
- Las notas afinadas van apagadas; se encienden con `--notas`.
- El conjunto, unos **20 LU por debajo de la voz** (`--bajo 20`): acompañan, casi no se notan hasta que faltan. La música, unos 22. Los golpes de las palabras grandes y los aires, lo más bajo.
- `sonidos/nuevos` son los recomendados; `sonidos/clasicos` son los 57 de antes (`--clasico`).
- Todos son de síntesis propia de Viegas Estudio: úsalos en tus vídeos, también de clientes; no los revendas.

## Errores frecuentes
| Se ve o se oye | Arreglo |
|---|---|
| Los labios van tarde | el clip de la IA no se estiró: repite el paso 3 y comprueba `trabajo/clips.json` |
| Cambia de tamaño en un corte | un clip salió con otro encuadre: no uses `--sin-alinear`; si avisa de «encuadre muy distinto», repite ese clip |
| La cara ya no es la suya | vuelve a generar con el prompt entero y una imagen de referencia; si no, usa la toma real con `--directo` |
| Borde blanco en el pelo sobre fondo oscuro | menos cambios a fondo oscuro o plató más gris |
| Palabra que se sale | quita `px` (se calcula solo) o baja `ancho` |
| Queda básico, solo palabras | mira las hojas de `referencia/` y la tabla «De frase a pieza»; sube el nivel visual a 11 o más |
| Círculo vacío en el comentario | falta `perfil`: pídele su foto |
| Todo suena a ratón | estás con `--clasico`: quítalo |
| Va muy lento | para la prueba, `3-fluido60.py --rapido` y `4-plato.py --sin-recorte` |

---

# Piezas sueltas
Crea una carpeta y trabaja desde ella. Los ajustes van en un JSON; todo es opcional.

| Escena | Qué hace | Ajustes |
|---|---|---|
| `explosion` (2,6 s) | palabra enorme con degradado y una ola de cuadros | `txt`, `arriba` [2], `abajo` [2], `color`, `sujeto` (PNG recortado), `imagenes` [3], `tarjetas`: false, `celda` (12) |
| `persona` (3,6 s) | tu vídeo real y una ola de cuadros de tus colores se lo lleva | antes: `node <skill>/scripts/persona.mjs video.mp4 <segundo>` · `mensaje`, `color`, `modo` (`diagonal`, `centro`, `barrido`, `lado`) |
| `lados` (2,8 s) | cuadros que se juntan en una píldora y 3 pasos | `pildora`, `titulo`, `color` |
| `transicion` (4,4 s) | 3 cambios de plano con una ola de cuadros | `imagenes` [2-3] o `textos` [3] y `etiquetas` [3], `colores` [3], `dur` |
| `pantalla` (2,9 s) | pantalla retro con cuenta atrás | `cabecera`, `linea`, `final`, `paleta` |
| `suelta` / `suelta2` (0,95 s) | la explosión sola, con fondo transparente | `color`, `celda`, `semilla` |

**Color:** un HEX o `lima`, `coral`, `aurora`, `oro`, `menta`, `violeta`, o 5 HEX (claro → oscuro + acento). Paletas de `pantalla`: `teja`, `fosforo`, `ambar`, `hielo`, `violeta`, `tinta`.

```bash
node "<skill>/scripts/render.mjs" explosion hoja hoja.jpg ajustes.json   # siempre primero: MÍRALA
node "<skill>/scripts/render.mjs" explosion gancho.mp4 ajustes.json
node "<skill>/scripts/render.mjs" suelta explosion.mov ajustes.json      # transparente
```
Ejemplo: `{ "txt": "CAFÉ", "arriba": ["Tu mejor", "momento"], "abajo": ["del", "día"], "color": "#B5622E" }`. Sonido de las piezas: `--sonido=mezcla|interfaz|glitch|drop` o `--sin-sonido`.

`ejemplos/00-reel-completo.mp4` es el reel de referencia (hojas y análisis en `referencia/`). Para piezas nuevas: `motor/pixel.js` y `motor/elegante.js` (`PX`), `reel/motor/base.js` y `reel/motor/aura.js` (`B`); todo depende solo de `t`.
