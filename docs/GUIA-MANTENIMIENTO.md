# Guía de mantenimiento

Trabaja desde la raíz de `nithos.com.mx`. Ejecuta `npm run dev` y abre la dirección que indica Astro. Los cambios a `src/` se reflejan en desarrollo. Las pruebas del proyecto leen `dist/`, así que ejecuta `npm run build` antes de validar. Las rutas de esta guía son relativas al repositorio. En PowerShell puedes escribir `npm.cmd` en lugar de `npm`.

## Encuentra la pieza que debes tocar

| Quiero cambiar | Primero abre | Busca |
| --- | --- | --- |
| El fondo, el color del texto o el azul compartido | `src/styles/base/theme.css` | `:root`, `--ink`, `--white`, `--sky`, `--primary-button` |
| La forma o los estados de un botón | `src/styles/components/buttons.css` | `.btn`, `.blue`, `.blue:hover` |
| La fuente de texto, marca o etiquetas | `src/styles/base/theme.css` | `@font-face`, `--font-body`, `--font-brand` y `--font-label` |
| Ancho de contenido y separación entre secciones | `src/styles/layout/page.css` y `base/theme.css` | `.wrap`, `.section`, `--gutter` y `--pad` |
| Menú, altura de la cabecera y anclas | `src/styles/layout/header.css`, `base/theme.css` y `src/scripts/navigation.js` | `#head`, `--bar`, `setMenu()` y `navigate()` |
| Tamaño del título principal | `src/styles/sections/home.css` | `h1` y las variantes `.pitch h1` |
| Encabezados de otras secciones | `src/styles/layout/page.css` | `.section h2` y `#contacto h2` |
| Texto de Inicio, Nosotros o Contacto | `src/components/Inicio.astro`, `Nosotros.astro` o `Contacto.astro` | El texto visible y su encabezado asociado |
| Tarjetas o ejemplos de Servicios | `src/styles/sections/services.css` y `src/styles/components/service-examples.css` | `.choice`, `.detail`, `#mini` |
| Ventanas, demo de alertas o Bruma | `src/styles/components/dialogs.css`, `src/styles/demos/alerts.css` y `bruma.css` | `.modalBody`, `#demo`, `#website` |
| Enlaces sociales o año del pie | `src/components/SocialLinks.astro` y `Footer.astro` | Destino de cada red y `.footerBase` |
| Título, descripción e indexación | `src/components/Seo.astro`, `astro.config.mjs` | `NITHOS_SITE_URL`, `CONTEXT`, `canonical` y `robots` |
| Contenido y ruta de una ficha | `src/data/` y `src/data/pages.ts` | `path`, `summary`, `details` y `related` |
| Diseño de las páginas de lectura | `src/layouts/Reading.astro` y `src/styles/reading.css` | `.readingIntro`, `.readingBody` y `.articleList` |
| Audio | `src/pages/index.astro` y `src/scripts/audio.js` | `#orbita`, `data-src`, `sectionVolumes`, `playNote()` |

## 1. Cambiar color, fuente o tamaño

**Un botón.** En Inicio, inspecciona «Ver servicios». En la pestaña Estilos desactiva el fondo de `.blue` y vuelve a activarlo. Sigue `var(--primary-button)` hasta `:root`. Cambiar su valor en `base/theme.css` afecta a todos los botones que lo consumen. Para experimentar solo en la portada, prueba esta regla en las herramientas del navegador.

```css
.pitch .btn.blue {
  --primary-button: linear-gradient(108deg, #285fd4, #173ba6 96%);
}
```

La variable se redefine solo en el elemento que tiene las dos clases dentro de `.pitch`. Antes de guardar una variante verifica contraste, puntero, Tab, foco y estado deshabilitado. Si se convierte en una variante común, dale un nombre y muévela a `buttons.css`.

**Una tipografía.** Manrope se usa en el cuerpo, Michroma en la marca y Exo en etiquetas. Para sustituir una familia, añade los archivos autorizados y su licencia en `public/fonts/`. Declara el formato y cada peso utilizado en `@font-face`, cambia la variable correspondiente y revisa las precargas de `src/pages/index.astro`. Abre Red, filtra por fuentes y recarga sin caché. Comprueba qué familia se dibuja en los estilos calculados. Una fuente más ancha altera los saltos de línea y la posición del planeta. El trazado del logotipo de la intro está en `Opening.astro`.

**Un título.** En `sections/home.css`, `clamp(4.25rem, min(6.58vw, 10.25svh), 8rem)` limita el tamaño de escritorio. En móvil busca la última regla activa para `.pitch h1`. Hasta 390 px aparece `11.65vw`, y hasta 360 × 740 hay otra regla de `11.5vw`. Cambiar el valor de escritorio puede dejar intacta la vista móvil. Revisa la [guía de CSS](GUIA-CSS.md) para calcular la prioridad de las reglas.

## 2. Ajustar la versión móvil

1. Abre el archivo de la sección en `src/styles/sections/`. Las consultas `@media` están junto a sus reglas base. El orden entre archivos se consulta en `src/styles/nithos.css`.
2. Reproduce el ancho **y la altura** del problema. Prueba un píxel a cada lado del punto de corte. El menú cambia a 940 px. La composición vertical de Inicio se activa hasta 780 px o hasta 940 px en orientación vertical.
3. Si cambias esa condición de Inicio, actualiza también `compactScreen` en `src/scripts/main.js`. `scene/layout.js → measureHero()` utiliza la misma decisión al llamar a `heroGeometry()`. Si solo modificas el espaciado en CSS, comprueba primero las medidas nuevas antes de tocar JavaScript.
4. Comprueba el menú con Tab y Escape, la transición de orientación, los botones con texto largo, las imágenes y la sección siguiente. En Consola, `document.documentElement.scrollWidth > document.documentElement.clientWidth` detecta un posible desbordamiento horizontal. Ocultar el desbordamiento no corrige el elemento demasiado ancho.
5. Para una regresión móvil ejecuta `npm run test:views`, `npm run test:interaction` y la prueba de la sección afectada después de compilar.

### Rutas y metadatos

Cada registro de servicio, proyecto o guía tiene un `path` único que empieza y termina en barra. Conserva las rutas publicadas. Si una cambia, configura una redirección permanente desde la anterior. El catálogo alimenta las fichas, los enlaces y el mapa del sitio. `details` contiene bloques de texto con `heading` y `body`. En las guías, `sections` se usa también en el diálogo breve de la portada.

Tras cambiar el número de páginas, actualiza los recuentos en `scripts/seo.test.mjs` y `scripts/seo-browser.mjs`. Ejecuta `npm run verify` y `npm run test:seo`. Para comprobar un dominio sin modificar DNS o Netlify, define `NITHOS_SITE_URL` y `CONTEXT` en la terminal antes de compilar. Elige `deploy-preview` para la revisión y `production` para probar la salida pública. Elimina las variables de prueba al terminar.

## 3. Agregar o editar un servicio

Si cambias únicamente texto, empieza en `src/data/services.json`. Para añadir una opción funcional hay que enlazar el catálogo, su demostración y Contacto.

1. Añade al final un objeto con `icon`, `title`, `subtitle`, `description`, `topic`, `action`, `example`, `label`, `path`, `heading`, `summary` y `details`. Usa un tema corto, único y estable, por ejemplo `inventory`. Evita los valores reservados `closed`, `alert` y `other`. Comprueba que `Symbols.astro` defina el icono.
2. `Servicios.astro` recorre el catálogo. `ServiceChoice.astro` crea los pares `svc0` y `explain0`, y así sucesivamente. `Footer.astro` enlaza por índice. Insertar una fila en medio cambia el significado de anclas anteriores. `Contacto.astro` usa el tema como valor del selector, `label` como texto y `example` como sugerencia.
3. En `src/components/ServiceExamples.astro` añade dentro de `#mini` un panel hermano con `data-example="inventory"` y `hidden`. El panel `closed` corresponde al acordeón cerrado. Evita duplicar los ID de controles. Un resultado dinámico puede anunciarse con `role="status"`.
4. En `src/scripts/service-examples.js` define una función como `setupInventory()` y ejecútala una vez en `createServiceExamples()` si hay interacción. El cambio de tema ya muestra el panel correspondiente. `services.js → selectService()` y `placeExample()` gestionan la selección y el traslado de la maqueta en móvil.
5. Para una figura propia añade una función a `src/scripts/hologram.js` y regístrala en `motifs` con esa misma clave. Si falta, se usa la brújula.
6. Amplía `scripts/service-examples.mjs`, revisa el recuento de cinco detalles sin JavaScript en `scripts/browser.mjs` y revisa las expectativas de `scripts/models.test.mjs`. Comprueba apertura, cierre, enlace del pie, uso del ejemplo sin borrar una idea propia y el tema en Contacto. Ejecuta `test:services`, `test:contact` y `test:browser`.

## 4. Agregar un artículo

Añade un registro en `src/data/articles.json`. El siguiente es un ejemplo de estructura para practicar.

```json
{
  "id": "inventory-check",
  "path": "/blog/cuando-revisar-el-inventario/",
  "details": [
    { "heading": "Prueba con un producto", "body": "Repite la revisión después de una devolución y registra la diferencia." }
  ],
  "icon": "site",
  "category": "Operación",
  "title": "¿Cuándo conviene revisar el inventario?",
  "duration": "1 min",
  "intro": "Empieza por el producto que más vendes.",
  "sections": [
    { "heading": "Cuenta", "body": "Anota las existencias al abrir." },
    { "heading": "Compara", "body": "Resta las ventas y suma las entradas." },
    { "heading": "Investiga", "body": "Revisa las diferencias antes del cierre." }
  ],
  "action": "Hablar de una integración",
  "topic": "link"
}
```

Usa un `id` único, sin espacios. Elige exactamente una salida, `topic` para abrir una consulta o `dialog` para mostrar una demo existente como `demo` o `website`. `Blog.astro` genera `[data-story]` y `template#story-inventory-check`. `articles.js → createArticles()` clona ese fragmento y cambia la acción de `#articleAction`. No hace falta copiar el contenido en JavaScript.

Abre dos artículos diferentes y vuelve a abrir el primero. Revisa que no se acumulen textos o acciones y que Escape devuelva el foco. Amplía el recorrido de `scripts/interaction.mjs` para cubrir el nuevo destino.

## 5. Agregar un proyecto

1. Coloca la portada optimizada en `public/images/`. Registra en `src/data/projects.json` los campos `path`, `topic`, `summary`, `details`, `alt`, `variant`, `dialog`, `category`, `icon`, `title`, `description`, `action`, `image`, `width` y `height`. Las dimensiones son las del archivo original. Si hay una versión de 720 px, añade su ruta en `mobileImage`. La URL parte de `/images/`.
2. `Proyectos.astro` usa `lodge` para Bruma y `routes` para la vista de alertas con `#sampleArt`. Usa una variante nueva para una tercera demo. Por defecto recibe la presentación de software. Si necesita otra, adapta `.cover` y `.gallery` en `sections/projects.css` y revisa el texto que actualmente presenta dos proyectos.
3. Para un nuevo diálogo toma `DialogAbout.astro` como referencia de estructura. Asigna al `<dialog>` el mismo ID que en `dialog`, enlaza `aria-labelledby` con su título y conserva `DialogHeader`, `data-close` y `.modalBody`. Importa el componente en `src/pages/index.astro` y colócalo junto a los diálogos existentes.
4. `dialogs.js → openDialog()` recibe el destino de `data-open`. Registra en `main.js` solo la inicialización adicional que necesite la demo. Usa datos ficticios. Si es otra cabaña de Bruma, edita `src/data/bruma.ts` y revisa `cabins.js`, sin agregar un nuevo diálogo.
5. Actualiza en `scripts/test.mjs` la expectativa de seis diálogos si añadiste uno. Prueba Tab, Escape, el foco al cerrar, cambios de tamaño y el regreso al desplazamiento original. Revisa `test:browser`, `test:scroll` y `test:views`.

## 6. Modificar una animación

| Efecto | Archivo dentro de `src/scripts/` | Parámetro o función |
| --- | --- | --- |
| Velocidad natural de la esfera | `geometry.js` | `orbitSpeed = TAU / 64`. Una vuelta en 96 s es más lenta. |
| Sensibilidad y frenado | `scene/controls.js` y `geometry.js` | `bindSpin()`, `dragVelocity()`, `damping` |
| Momento en que aparece la ciudad | `geometry.js` y `intro.js` | Canal `city` de `introTimeline()` y `applyTimeline()` |
| Posición y escala en Inicio | `geometry.js` y `scene/camera.js` | `heroGeometry()`, `planetPose()` |
| Tamaño y color de anillos | `scene/camera.js` y `scene/rings.js` | `RING_RADII`, `STROKES` |
| Meteoritos y estrellas | `geometry.js` y `scene/sky.js` | `meteorTracks`, `meteorAt()`, `drawMeteor()` y `drawStars()` |
| Recorrido por el cerro | `scene/trail.js` y `geometry.js` | `drawTrail()`, `ridgeHeight()` |
| Revelado de secciones y pasos | `scene/scroll.js` | `REVEAL_SELECTOR`, `updateReveals()` y `updateSteps()` |
| Manos y destello | `hands.js` | `contactProgress()`, `drawHand()` y `drawFlash()` |
| Holograma del servicio | `hologram.js` | `motifs` y `drawHologram()` |

Para CSS busca `@keyframes` en la hoja dueña del efecto y revisa `src/styles/base/accessibility.css`. Si cambias los 2.7 segundos de bienvenida, revisa los relojes y el foco descritos en la [guía de animaciones](GUIA-ANIMACIONES.md). Comprueba movimiento normal, pausa, preferencia de movimiento reducido y entrada por ancla. Prueba tanto `/?lite` como la selección normal del motor.

## 7. Modificar el formulario sin enviar datos reales

`src/components/Contacto.astro` contiene `form#message`. El contrato con Netlify usa `name="contacto"`, `method="POST"`, `data-netlify="true"` y `netlify-honeypot="bot-field"`. Conserva el campo oculto correspondiente. En local, con JavaScript, la ausencia del campo `form-name` procesado evita declarar una entrega ficticia. La versión sin JavaScript mantiene las restricciones y el envío HTML nativos. No pruebes entregas reales para validar un cambio de interfaz.

| Campo | ID del DOM | Nombre para el envío | Obligatorio |
| --- | --- | --- | --- |
| Nombre | `who` | `nombre` | Sí |
| Empresa | `company` | `empresa` | No |
| Correo | `email` | `email` | Sí |
| WhatsApp | `phone` | `whatsapp` | No |
| Servicio | `theme` | `servicio` | Sí |
| Presupuesto | `budget` | `presupuesto-mxn` | No |
| Descripción | `idea` | `proyecto` | Sí |

1. Para agregar un campo, usa un `label for` que coincida con su `id` y un `name` para incluirlo en `FormData`. Define límites y autocompletado adecuados. Revisa `src/styles/components/forms.css` y `sections/contact.css`.
2. Si necesita validación, añade un aviso con ID formado por el ID del control más `Error` y enlázalo con `aria-describedby`. En `src/scripts/contact.js → createContact()` agrega la referencia al arreglo `fields`. `checkField()` y `showError()` actualizan el texto y `aria-invalid`.
3. Añade la regla a `src/scripts/inquiry.js → validationMessage()`. Si debe aparecer en la vista previa, pasa el valor desde `contact.js` y modifica `buildDraft()`. El borrador permite revisar solo la idea. El envío valida todos los campos obligatorios.
4. Mantén la confirmación antes de sustituir o borrar texto propio. `sendInquiry()` procesa respuestas HTTP, `AbortController` limita la espera a 20 segundos y `setSending()` bloquea reenvíos simultáneos. El contenido debe conservarse tras cualquier fallo.
5. Agrega casos en `scripts/models.test.mjs` y `scripts/netlify.mjs`. Compila y ejecuta `npm test` y `npm run test:contact`. Este último simula respuestas de Netlify en el navegador. La validación local mejora la experiencia y no certifica el tratamiento posterior de los datos.

## 8. Agregar una sección

Un ejemplo mínimo de `src/components/Process.astro` sería

```astro
<section id="proceso" class="section" aria-labelledby="processTitle">
  <div class="wrap">
    <div class="intro">
      <h2 id="processTitle">Cómo preparamos una entrega</h2>
    </div>
  </div>
</section>
```

- Importa el componente en `src/pages/index.astro`. Inclúyelo como hijo directo de `main` en su orden de lectura, por ejemplo antes de Contacto. El último elemento se utiliza para marcar el final del recorrido.
- Añade `{ id: 'proceso', label: 'Proceso' }` en el mismo orden de `src/data/navigation.ts`. `SectionLinks.astro` reutiliza los destinos, salvo Inicio y Servicios en el pie. Verifica que quepa el nuevo enlace antes de que aparezca el menú móvil.
- Si hay presentación propia, agrega `src/styles/sections/process.css` y su `@import` en `nithos.css` junto a las demás secciones. `.section .intro` ya participa en el revelado. Comprueba movimiento reducido y lectura sin JavaScript.
- `navigation.js` y `head.js` recorren `main > section`. Comprueba el enlace directo, volver, avanzar, recargar y el indicador activo. `audio.js` utiliza el volumen predeterminado si la nueva sección carece de nivel propio.
- Actualiza el orden de secciones de `scripts/test.mjs`, el recuento de `scripts/views.mjs` y los recorridos de `browser.mjs`, `reading.mjs` e `interaction.mjs`. Una prueba debe seguir fallando ante una sección perdida. Documenta cualquier cambio intencional en la referencia visual.

## 9. Encontrar un error y demostrar su corrección

1. Registra ruta, resolución, orientación, dispositivo, preferencia de movimiento y pasos mínimos. Por ejemplo, «a 390 × 844 abro el segundo servicio, cambio a horizontal y desaparece el ejemplo».
2. En Elementos, verifica `aria-expanded`, `hidden` y la ubicación de `#serviceVisual`. Si está en el lugar equivocado, pon un punto de interrupción en `placeExample()`. Si está bien colocado pero oculto, revisa la regla ganadora y su consulta de medios. Si falta el panel, busca su tema en el catálogo y en `[data-example]`.
3. En Consola atiende primero el error más temprano. En Red revisa rutas, estado y tipo de archivo. En Fuentes prueba un punto de interrupción en el evento que inicia el cambio. Para buscar referencias con PowerShell usa, por ejemplo

```powershell
Get-ChildItem -Path src -Recurse -File -Include *.astro,*.js,*.ts,*.css,*.json |
  Select-String -SimpleMatch 'serviceVisual'
```

4. Añade un caso reproducible a la prueba más cercana. Las funciones puras se prueban en Node. El foco, la maquetación y los eventos necesitan navegador. Cambia una sola causa, vuelve a compilar y repite el caso y las pruebas relacionadas.
5. Si solo falla la versión compilada, compara con `npm run preview` después de regenerar `dist/`. Si falla solo en WebGL, compara `/?lite`, `/?full` y `/`, y revisa `test:interaction`. Si una imagen parece vacía, distingue una descarga fallida de una captura tomada antes de decodificarla.

## 10. Guardar y comparar capturas reproducibles

Ejecuta este bloque **antes de editar**. Abre una sesión de PowerShell sin variables de referencia externas. Las carpetas únicas evitan reutilizar capturas antiguas.

```powershell
$run = Join-Path $env:TEMP ('nithos-' + [guid]::NewGuid())
$before = Join-Path $run 'antes'
$after = Join-Path $run 'despues'
$env:NITHOS_CAPTURES = $before
npm.cmd run build
npm.cmd run test:views
npm.cmd run test:browser
```

Comprueba que los comandos terminaron sin errores. Después del cambio, en la misma sesión, ejecuta

```powershell
$env:NITHOS_CAPTURES = $after
npm.cmd run build
npm.cmd run test:views
npm.cmd run test:browser
npm.cmd run compare:views -- "$before" "$after" --clock
Remove-Item Env:NITHOS_CAPTURES
```

Para una revisión estática puedes omitir ambos `test:browser` y el argumento `--clock`. `test:views` genera `medidas.json` y las vistas quietas. `test:browser` añade la entrada a tiempo fijo. `compare:views` exige dimensiones y geometría iguales e informa de diferencias RGB. `changed` cuenta píxeles con al menos un canal distinto y `aboveThreshold` cuenta los que difieren en más de 16 niveles en algún canal. Los cambios de color requieren revisión visual aunque el comando termine correctamente.

Mantén navegador, fuentes y escala constantes. Abre las dos imágenes del mismo ancho lado a lado y verifica especialmente los textos, el foco, las portadas y la trayectoria. Si se agregó una sección o cambió una altura a propósito, documenta la nueva referencia solo después de revisar la diferencia.

## 11. Antes de compartir el cambio

Revisa `git status --short --untracked-files=all` y `git diff`. El segundo omite archivos sin seguimiento. Conserva una copia del trabajo propio antes de revertir cambios y selecciona los archivos de forma explícita. Consulta el [informe de refactorización](REFACTORIZACION.md) para el respaldo inicial. La lista completa de pruebas está en [README.md](../README.md). Publicar, activar la indexación y validar entregas reales son operaciones independientes del desarrollo local.
