# El guion del reel (`guion.json`)

Es una lista de piezas con sus segundos. Todos los tiempos son del vídeo ya cortado (`trabajo/corte.mp4`); salen de `trabajo/palabras.json`. Cuadro: 1080×1920. Si no pones tamaño ni sitio, se calculan solos.

| Clave | Qué es |
|---|---|
| `dur` | segundos del reel (si falta, lo que dure el vídeo) |
| `aura` | `{"t": 0.4, "dur": 0.9}`: empieza con tu vídeo REAL y un aura que sale de tu silueta deja el plató. Necesita `4-plato.py --casa 2.2`. Varias: `[{"t": 0.34, "dur": 0.86}, {"vuelve": 5.8, "t": 6.6, "dur": 0.8}]` (en `vuelve` regresa la toma real) |
| `color` | color de acento de todo el reel: un HEX, `coral`, `aurora`, `oro`, `menta` o `violeta` |
| `camara` | planos: `t`, `d` (lo que tarda en llegar), `x`, `y` (a qué punto mira), `z` (zoom: 0,7 lejos · 1,1 cerca), `gz` (empuje lento) |
| `fondos` | cambio de color detrás de ti: `t`, `color`, `oscuro`: true, `rampa` (color de los cuadros), `decor`: `caos` (líneas de tiempo) o `rayos` |
| `piezas` | lo que aparece; ver abajo |

## Piezas
| `tipo` | Campos | Qué hace |
|---|---|---|
| `gigante` | `texto`, `t`, `hasta`, `entrada`, `salida`, `color`, `explosion`, `chispas`, `corchetes`, `brillo` | palabra enorme **detrás de la cabeza**, con resplandor |
| extras de `gigante` | `tachado`: segundo · `regla`: true · `barras`: true (ecualizador) · `arcoiris`: true · `cicla`: ["A","B"] (palabras que pasan antes) · `colores`: [..] + `muestras`: true · `vuela`: true · `curva`: true · `estira`: true · `inc`: 0.16 (cursiva) · `temblor`: true · `casa`: true (sobre la toma real) · `px`, `x`, `y`, `ancho` | mira `referencia/REFERENCIA.md` para cuándo usar cada uno |
| `logo` | `img`, `t`, `hasta`, `y`, `s`, `sube`: {`t`, `y`, `s`} | entra girando con chispas y, si quieres, se aparta arriba |
| `abanico` | `cartas`: 3 de {`img`} o {`seq`, `n`, `fps`}, `t`, `hasta` | tres vídeos o imágenes detrás de la cabeza que luego se juntan |
| `analisis` | `imgs` (8-12), `t`, `hasta` (unos 1,9 s), `palabras`, `texto`, `tTexto`, `pie`, `tPie`, `logo` | la cámara viaja a una tira de fotogramas con escáner y contador. Mete sola sus planos de cámara |
| `escena` | `t`, `hasta`, `txt`, `arriba` [2], `abajo` [2], `color`, `dibujo` (`taza`, `corazon`, `bolsa`, `estrella`, `movil`) o `img`/`seq`, `palabras` | el resultado a pantalla completa; entra y sale con una ola de cuadros |
| `mensaje` | `t`, `titulo`, `sub`, `img` | el mensaje que llega en el cierre |
| `linea` | `fila`: 1 (la de arriba si hay dos), `x`, `y`, `px`, `palabras`: [["Este", 0.02], ["estilo", 0.28, true], ["tú", 1.1, "color"]], `hasta`, `color` | línea pequeña; `true` = negrita. Se pega sola a la palabra grande |
| `etiqueta` | `texto`, `t`, `hasta`, `x`, `y`, `ang` | cartel inclinado que cae con chispas (delante, nunca sobre la cara) |
| `tarjeta` | `img`, `seq` + `n` + `fps`, `escena`: 1 (la escena en pequeño) o `ficha`: {`titulo`, `sub`}; `t`, `hasta`, `x`, `y`, `w`, `h`, `ang`, `capa`: `delante`, `entra`: `abajo`, `halo`, `desliza`: segundo (baja por la captura) | una captura, vídeo o ficha |
| `prompt` | `palabras`: [["Hazme", 22.5], …], `t`, `enviar`, `hasta` | ventana en la que se escribe lo que dices |
| `comentario` | `texto`, `perfil` (foto), `t`, `escribe`, `enviar` | campo de comentario para el final |
| `deshacer` | `t`, `vuelve` | te deshaces en cuadros y te vuelves a armar |

- **entrada** de `gigante`: `golpe` (rebote), `cruza` (viene de la cámara), `descifra` (letras que se resuelven), `mosaico` (bloques que se afinan), `cae`, `sube`, `desliza`.
- **salida**: `rompe`, `pix`, `arriba`, `lado`, `funde`.
- **Imágenes:** rutas desde la carpeta del reel (`recursos/logo.png`) o de la skill (`skill:claude.png`, `skill:fot-3.jpg`, `skill:seq/explosion`). `seq` es una carpeta con `00.webp`, `01.webp`…
- **color**: `noche` (para fondo negro), `coral`, `tinta`, `blanco`, un HEX, `lima`, `aurora`, `oro`, `menta`, `violeta` o 5 HEX de claro a oscuro + acento.

## Reglas que hacen que quede bien
0. **Llega al nivel de la referencia**: `referencia/REFERENCIA.md`.
1. **Una idea por plano** y una palabra clave cada 1-1,5 s.
2. La línea pequeña va **pegada** a la palabra grande.
3. **Máximo 3 explosiones**: gancho, dato clave y final.
4. Nada encima de la cara. La cara nunca se queda pixelada.
5. La cámara nunca para del todo: un plano nuevo cada 2-4 s. En el CTA, quieta.
6. De tres a siete cambios de fondo, cada uno con motivo.
7. En el primer fotograma ya se te ve la cara.

`ejemplo/guion.json` es un reel corto que funciona sin vídeo: sirve para probar. `ejemplo/completo/comp.js` es el reel de Diego tal cual (código a mano: mira cómo están hechas las escenas, no lo copies entero).
