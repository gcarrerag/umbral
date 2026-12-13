# UMBRAL · sitio de la tesis

Archivos: `index.html`, `styles.css`, `main.js` y la carpeta `img/`.

## Imágenes
Casi todas las imágenes ya son las reales; `mapa.webp` y `boceto-terminal.webp` siguen siendo marcadores con los nombres originales. Para poner las reales, reemplaza cada archivo
por el tuyo con **el mismo nombre** (`aereo-1.webp`, `borde-2.webp`, …). No hay que tocar código.
Recomendado: WebP, máximo ~2000 px de ancho y ~250 KB cada una. `mapa.webp` debe tener proporción 2160×1840,
porque los anillos del mapa están colocados en porcentajes (56,7 % / 56,5 % y 17,6 % / 19,6 %).

## Sector 02: vídeo a todo el ancho
`video/contexto.mp4` se reproduce solo, en bucle y sin sonido, a todo el ancho de la pantalla. Se mueve con la página
al hacer scroll y los dos textos (Contexto portuario y umbral.) quedan fijos encima. Si el archivo no existe, la web usa el mapa animado.
Para exportar o recortar un vídeo (ejemplo: del segundo 16 al 46):

    ffmpeg -ss 16 -to 46 -i tu-video.mp4 -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -an -movflags +faststart video/contexto.mp4

## Sector 04: giro de la maqueta
La transición entre la maqueta en perspectiva y la vista desde arriba usa una secuencia de 109 fotogramas (`img/giro/g_000.webp …`), generada a partir de las imágenes de alta calidad de la maqueta a distintas inclinaciones (cada una se deforma y se funde con la siguiente). Empieza en la maqueta lateral y acaba en la vista desde arriba. Se dibujan en un `<canvas>` según el scroll. Los datos de cada fotograma (caja de la maqueta) están en la constante `GIRO` de `main.js`. Si los fotogramas no cargan, se hace un simple fundido entre las dos imágenes.

## Sector 04: pop-up de detalle
Los textos y fotos de **Módulos distribuidos**, **Módulos fijos** y **Espacios de conexión** (con la rotonda del centro y los cuatro espacios) ya no están en el scroll de la página: viven dentro de `<div id="det">` (al final de `index.html`) y se abren pulsando el esquema de capas del sector 04. Solo responden tres capas: sombras → Módulos distribuidos, gastronomía → Módulos fijos, terminal → Espacios de conexión (el pasto y la maqueta completa no hacen nada). Al pasar el cursor, la capa proyecta una sombra con su forma (`img/sombra-capa.webp`) y el cursor se vuelve un círculo que muestra la capa con el fondo en marrón y los edificios en celeste (`img/capa-*-lente.webp`, colores `--tierra` y `--cielo`). En pantallas táctiles hay además un botón «Ver detalle». El pop-up se cierra con la X, con Esc o pulsando fuera.

## Documentos (sección 06)

Los archivos están en `docs/` (Bitácora, Panel, Editorial, Carrusel de Instagram y Video). Cada fila de la sección `#documentos` tiene **Ver** y **Descargar**:

- **Ver** abre un visor a pantalla grande (PDF o vídeo). En móvil, los PDF se abren en otra pestaña del navegador y el vídeo se abre en el visor.
- **Descargar** baja el archivo con un nombre limpio (por ejemplo `Bitacora-UMBRAL.pdf`).
- Para añadir un documento: copia el archivo a `docs/` y duplica un `<li>` de `ul.docs` en `index.html`, cambiando nombre, datos y los dos enlaces.
- La Bitácora original pesaba 229 MB; se comprimió a 22 MB (imágenes a ~130 ppp). Los límites de GitHub son 25 MB por archivo si se sube desde la web y 100 MB por git.

El pie de la sección de cierre tiene las columnas Diseñadoras, Tesis de grado, Ubicación, Documentos (enlaza a la sección) y Volver al inicio (icono de recargar).
