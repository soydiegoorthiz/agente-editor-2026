# Prompts para copiar

## A · Cambiar la ropa y el set (Seedance 2.5, modo «editar vídeo»)
Es el que usamos (aquí, traducido del inglés; si la IA no te obedece, pídele a Claude que te lo pase a inglés). Cambia lo que está entre «corchetes» y deja el resto: es lo que protege tu cara.

### Prueba de 5 segundos (720p)
```text
Edita @Video1. Cambia SOLO la ropa, el asiento y el fondo. Mantén exactamente a la misma persona: cara, expresiones, movimiento de los labios, pelo, barba, gafas, tono de piel, cuerpo, manos, dedos, gestos, postura, ritmo, posición de la cámara, escala y encuadre idénticos. No embellezcas, no adelgaces, no cambies la edad ni toques la cara de ninguna manera.
Ropa: cambia [LO QUE LLEVAS AHORA] por [una americana de lana gris carbón, a medida y abierta, sobre una camisa blanca con el primer botón abierto, sin corbata, de manga larga hasta la muñeca, y pantalón negro ajustado]. Deja [las zapatillas blancas de piel].
Asiento: cambia [el taburete] por [un sillón tapizado negro con patas finas de metal negro] que encaje justo en la posición en la que está sentada la persona.
Escenario: quita [TODO LO QUE HAY EN TU HABITACIÓN]. Cámbialo todo por un plató blanco infinito sin costuras: sin esquinas, sin línea de horizonte, con luz frontal muy suave y uniforme y una sombra ligera bajo el sillón y los zapatos. Nada más en la escena.
Cámara fija, fotorrealista, textura de piel natural, nítido. Sin texto, sin logos, sin más personas y sin movimientos añadidos.
```

### Los clips definitivos (1080p)
Sube el clip como @Video1 y **un fotograma bueno de la prueba como @Image1**: así todos los clips salen con la misma ropa y el mismo sillón.
```text
Edita @Video1. Cambia SOLO la ropa, el asiento y el fondo. Mantén exactamente a la misma persona de @Video1: cara, expresiones, movimiento de los labios, pelo, barba, gafas, dientes, tono de piel, cuerpo, manos, dedos, gestos, postura y ritmo idénticos. No embellezcas, no adelgaces, no cambies la edad ni toques la cara de ninguna manera. Respeta la posición de la cámara, la escala y el encuadre de @Video1: la cabeza en el mismo sitio y el mismo aire por encima en cada fotograma, sin zoom, sin reencuadrar y sin deriva.
La ropa, el sillón y el escenario tienen que ser iguales que en @Image1: [DESCRIBE LA ROPA, LOS ACCESORIOS Y EL SILLÓN].
Escenario: quita [TODO LO QUE HAY EN TU HABITACIÓN]. Cámbialo todo por el mismo plató infinito blanco cálido de @Image1: sin esquinas, sin línea de horizonte, con luz frontal muy suave y uniforme y una sombra ligera bajo el sillón y los zapatos. Nada más en la escena.
Cámara fija, fotorrealista, textura de piel natural, nítido. Sin texto, sin logos, sin más personas y sin movimientos añadidos.
```
Ajustes: audio generado **desactivado** (tu voz es siempre la original), bitrate alto, y el clip de 4 a 29 s sin cortes por dentro.

### Pídeselo a Claude (si tienes conectada la IA)
```text
Tengo conectado [Higgsfield / OpenArt / DomoAI]. Con clips/clip-1.mp4 haz primero una prueba de 5 segundos a 720p con el prompt A de prompts.md. Dime antes cuánto cuesta y espera mi sí. Cuando termine, compara mi cara con la original en 10 momentos y enséñame las dos juntas. No hagas los demás clips hasta que te lo diga.
```

## B · Todo el reel, de principio a fin
```text
Usa la skill estilo-pixel. Quiero un reel completo con el estilo píxel a partir de mi toma: «RUTA-DE-TU-VIDEO». Comprueba mi equipo y dime qué falta antes de instalar nada. Luego: 1) corta silencios y errores y quédate siempre con el último intento de cada frase, 2) prepara los clips para cambiarme la ropa y el set y espera a que te los devuelva, 3) pásalos a 60 fps y recórtame, 4) mira las hojas de referencia, enséñame un plan y escribe el guion a ese nivel: cada idea se enseña, no solo palabras, y no bajes de 11 en el nivel visual, 5) enséñame la hoja de fotogramas antes de exportar, 6) ponle los sonidos y entrégamelo a −14 LUFS. Pregúntame la palabra del CTA y el color.
```

## C · Sin cambiar la ropa ni el set
```text
Usa la skill estilo-pixel con mi vídeo «RUTA-DE-TU-VIDEO» tal cual, sin pasar por ninguna IA. Usa 4-plato.py --directo (con --fondo-claro si mi pared es clara y lisa; si no, no pongas cambios de color). Llega al nivel de la referencia. Enséñame la hoja antes de exportar.
```

## C2 · Mi vídeo ya viene con la ropa y el escenario cambiados
```text
Usa la skill estilo-pixel y hazme la edición completa del vídeo que te arrastro, al nivel del vídeo de referencia que trae la skill. Ya está cortado y ya tiene la ropa y el fondo blanco cambiados: no cortes nada, no uses ninguna IA de vídeo y no gastes créditos. Comprueba mi equipo y pídeme permiso antes de instalar nada.
1) mira primero las hojas de referencia de la skill y enséñame un plan: qué se ve en cada frase.
2) si va a menos de 50 fps, pásalo a 60. Limpia el fondo, sepárame del fondo y mejora un poco el color, con la piel natural.
3) si te arrastro también mi toma original, con los mismos cortes, úsala para las transiciones de aura.
4) que cada idea se enseñe, no solo palabras: usa, donde encajen con lo que digo, logos, vídeos en abanico, el viaje de cámara fotograma a fotograma, la ventana de un prompt, una escena a pantalla completa, el ecualizador, la palabra tachada, las letras que vuelan, tarjetas y los cambios de fondo. No bajes de 11 en el nivel visual.
5) anima con el color «COLOR»; las palabras, enormes y detrás de mi cabeza; máximo 3 explosiones y nada que me tape la cara.
6) termina con fondo de rayos, comenta «PALABRA», el campo de comentario con mi foto (te la arrastro) y el mensaje que llega.
7) sonidos suaves, 20 LU por debajo de mi voz; mi voz es siempre la original; máster a −14 LUFS.
8) enséñame la hoja de fotogramas y espera mi sí antes de exportar.
```

## D · Solo una pieza
```text
Hazme un gancho en estilo píxel que diga CAFÉ, en marrón, con «Tu mejor momento» arriba y «del día» abajo.
```

## E · Corregir
```text
En el segundo 12 la línea pequeña está lejos de la palabra grande: pégala. En «NEGOCIO» usa la entrada «descifra». Y baja un poco los sonidos de las palabras pequeñas. Vuelve a enseñarme solo esos segundos.
```

## F · Grabar la toma
```text
Dame una lista corta para grabar mi toma con el móvil: vertical, 4K a 60, cámara fija a la altura del pecho, cuerpo entero, dos palmos de aire por encima de la cabeza, luz de frente y fondo despejado.
```
