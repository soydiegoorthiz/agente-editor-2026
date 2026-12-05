# Formato del plan (plan.json)

Todos los tiempos en **segundos**. Posiciones `x`, `y` normalizadas: 0 = centro, `y` positivo = arriba
(±1 ≈ borde del lienzo). `escala` 1.0 = tamaño ajustado al lienzo.

```json
{
  "nombre": "Reel 5 - precios",
  "lienzo": {"ancho": 1080, "alto": 1920, "fps": 30},
  "borrar_pistas": ["text"],              // solo en «agregar»: quita pistas existentes de ese tipo
  "pistas": [
    {"tipo": "video", "nombre": "Toma", "clips": [
      {"archivo": "D:/Videos/toma.mov", "desde": 2.7, "hasta": 7.56},            // "en" se encadena solo
      {"archivo": "D:/Videos/toma.mov", "desde": 8.1, "hasta": 14.8, "escala": 1.08},  // punch-in
      {"archivo": "D:/Videos/toma.mov", "desde": 16.9, "hasta": 25.2,
       "zoom": [{"t": 0, "escala": 1.0}, {"t": 8.3, "escala": 1.06}]},            // zoom lento (keyframes)
      {"archivo": "D:/logos/logo.png", "en": 3, "dur": 2, "escala": 0.3, "y": 0.6} // imagen (en otra pista = superpuesta)
    ]},
    {"tipo": "texto", "nombre": "Subtítulos",
     "estilo": {"tam": 13, "color": "#FFFFFF", "color_clave": "#FFD400", "tam_clave": 1.25,
                "borde": "#000000", "borde_ancho": 0.1, "negrita": true, "y": -0.42,
                "mayusculas": false, "fuente": null, "fondo": null},
     "clips": [
      {"texto": "Esto lo edita *Claude*", "en": 0.2, "dur": 1.6},
      {"texto": "TÍTULO", "en": 0, "dur": 3, "y": 0.6, "tam": 20, "color": "#FF3366"}
    ]},
    {"tipo": "audio", "nombre": "Música", "clips": [
      {"archivo": "D:/Música/lofi.mp3", "en": 0, "dur": 38, "volumen": 0.18, "fade_in": 0.5, "fade_out": 1.5}
    ]}
  ]
}
```

## Claves por clip
| Tipo | Claves |
|---|---|
| video / imagen | `archivo`, `desde`, `hasta` (vídeo) o `dur` (imagen), `en`, `velocidad`, `volumen` (0 = mudo), `escala`, `x`, `y`, `rotacion`, `opacidad`, `llenar` (true = recorta para llenar 9:16), `zoom` [{t, escala}], `mover` [{t, x, y}], `fundido` [{t, opacidad}] |
| texto | `texto` (palabra clave entre `*asteriscos*`), `en`, `dur`, y cualquier clave de `estilo` para sobreescribirla en ese clip. `fuente` = ruta a .ttf/.otf; sin ella usa CapCut Sans Bold |
| audio | `archivo`, `desde`, `hasta` o `dur`, `en`, `volumen` (lineal: 1 = 0 dB, 0.5 ≈ −6 dB, 0.25 ≈ −12 dB), `fade_in`, `fade_out` |

En los keyframes, `t` es relativo al inicio del clip en la línea de tiempo.

## Reglas
- La **primera pista de vídeo** de un borrador nuevo es la principal; las demás son superpuestas (PiP, logos, B-roll).
- Cada pista de texto es una capa; usa pistas distintas para subtítulos y títulos.
- Lo que el plan no cubre (efectos de CapCut, transiciones de la biblioteca, plantillas de texto, auto-subtítulos con su IA) se hace después a mano en CapCut, o se pre-renderiza con ffmpeg / motion-graphics-claude y se mete como clip de vídeo superpuesto (MOV con alfa o PNG).
