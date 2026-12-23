# Arquitectura de nithos.com.mx

Una ruta, seis secciones y seis diálogos. Astro resuelve los componentes y los datos al compilar. El navegador recibe HTML utilizable, CSS global, un módulo de cliente y, si el equipo lo permite, un programa separado para la superficie del planeta. No hay un servidor de aplicación en este repositorio.

## Mapa del proyecto

| Ruta | Responsabilidad |
| --- | --- |
| `src/pages/index.astro` | Crea la ruta `/`, los metadatos, las precargas y el orden del documento. Inserta las excepciones tempranas y el reproductor. |
| `src/data/pages.ts` y `src/pages/[...path].astro` | Preparan las rutas estáticas y el contenido relacionado a partir de los tres catálogos. |
| `src/pages/blog.astro` y `src/layouts/Reading.astro` | El índice, los artículos y las fichas comparten una plantilla ligera sin el motor de animaciones. |
| `src/components/Seo.astro` | Genera metadatos y JSON-LD para cada documento. El mapa y `robots.txt` usan el mismo origen público de Astro. |
| `src/components/` | Genera el marcado. Las propiedades de los componentes se validan durante el desarrollo. |
| `src/data/` | Catálogos que Astro transforma en HTML. No requieren peticiones al cargar la página. |
| `src/scripts/` | Controladores de interfaz, reglas puras, audio y motores de dibujo. |
| `src/scripts/scene/` | Coordinación, medidas, interacción y representación visual de la portada y el desplazamiento. |
| `src/styles/` | Manifiesto, estilos por responsabilidad y las dos imágenes pequeñas de respaldo que Vite incorpora al CSS. |
| `public/fonts/`, `public/images/`, `public/audio/` | Archivos que se copian con su nombre. Las licencias tipográficas se conservan en `LICENCIAS.txt`. |
| `scripts/` | Pruebas, comparación visual y preparación manual del paisaje. No se entrega al visitante. |
| `docs/` | Guías actuales y notas históricas de diseño y validación. |
| `dist/`, `.astro/`, `node_modules/` | Salida compilada, datos generados de Astro y paquetes instalados. No se editan a mano. |

`astro.config.mjs` conserva la salida estática de Astro. Durante la sincronización de tipos en producción, el complemento local `nithos:static-sync` evita que el servidor temporal precompile dependencias de la barra de desarrollo. Esto permite compilar en equipos que restringen el acceso a directorios superiores. El servidor de desarrollo mantiene la optimización habitual. `tsconfig.json` extiende el modo estricto de Astro. `package.json` define las tareas y `package-lock.json` fija las versiones resueltas. Netlify ejecuta `npm run build` y sirve `dist` según `netlify.toml`.

## De la compilación al primer clic

```mermaid
flowchart TD
  Data["Catálogos"] --> Parts["Componentes Astro"]
  Parts --> Page["index.astro"]
  Styles["nithos.css"] --> Page
  Page --> Build["Astro y Vite"]
  Build --> Markup["HTML y CSS"]
  Build --> Client["Módulo de cliente"]
  Build --> Worker["Worker del planeta"]
  Markup --> Early["head.js e inicio estático"]
  Early --> Main["main.js"]
  Client --> Main
  Main --> UI["Controles y diálogos"]
  Main --> Scene["Medición y reloj"]
  Scene --> Surface["Superficie"]
  Surface -->|Si es compatible| Worker
  Surface -->|Respaldo| Canvas["Canvas 2D"]
```

1. Las importaciones de la cabecera de un archivo `.astro` se resuelven al construir la página. `?raw` entrega texto. Se usa para `head.js` y `noscript.css` porque deben estar en el HTML aunque el módulo aún no haya arrancado.
2. El script temprano decide la bienvenida y la restauración de lectura. La imagen estática y el SVG cubren la espera del primer dibujo.
3. El script procesado por Astro importa `main.js`. Este crea los controladores una sola vez, conecta las funciones que comparten y habilita las acciones que necesitan JavaScript.
4. La selección inicial del servicio se resuelve antes de medir. Se instalan observadores, se calcula la portada, se solicita la textura y se prepara Contacto en tiempos ociosos. El reloj coordina los dibujos.
5. Un cambio de estado solicita trabajo para el próximo fotograma. Un diálogo abierto suspende los dibujos del fondo. La demo del mapa conserva su propio tiempo dentro del mismo reloj.

## Componentes y contenido

En `src/components/` los archivos siguientes tienen extensión `.astro`.

| Componentes | Qué producen y de dónde viene el contenido |
| --- | --- |
| `Symbols` y `Icon` | El primero declara los símbolos SVG una sola vez. El segundo referencia `#i-{name}` y se mantiene oculto para tecnologías de asistencia. |
| `Opening` y `Inicio` | Trazado del logotipo, caja de la O, botones de intro, título, llamadas a la acción y capas del cielo, planeta, ciudad y área de giro. |
| `Header`, `SectionLinks` y `SoundButton` | Menú principal, enlaces de `navigation.ts` y dos vistas del mismo estado de audio. |
| `Servicios`, `ServiceChoice` y `ServiceExamples` | Recorren `services.json` y generan el acordeón y un panel móvil compartido. `topic` identifica el ejemplo, la consulta y el motivo del holograma. |
| `Proyectos` y `Nosotros` | La galería genera botones desde `projects.json`. La lista ordenada de pasos es el origen de las mediciones de la línea luminosa. |
| `Blog` y `DialogArticle` | `articles.json` produce una tarjeta y un `template` por ID. El diálogo reutiliza el contenido elegido. |
| `Contacto`, `DialogConfirm` y `DialogPreview` | El formulario reutiliza etiquetas y ejemplos de `services.json`. Los diálogos confirman acciones destructivas locales y presentan el texto para copiar. |
| `DialogHeader`, `DialogAbout` | Cabecera con slot y botón de cierre compartida por cinco diálogos. Acerca del sitio presenta contadores de la visita. |
| `DialogDemo` y `DialogWebsite` | Mapa de entregas y página de Bruma. `bruma.ts` contiene los enlaces, cabañas y experiencias. Bruma necesita su propia cabecera con navegación interna. |
| `Footer` y `SocialLinks` | Reutilizan los servicios y enlaces de sección. Los iconos de marcas provienen de Font Awesome. Solo se muestran las redes con URL configurada. |

## Archivos del navegador

Cada fila parte de `src/scripts/`. Los controladores se crean mediante funciones. Los valores que varían se leen mediante getters o desde el estado de la función que los posee.

| Archivo | Responsabilidad y relación |
| --- | --- |
| `head.js` | Se ejecuta antes del cuerpo. Recuerda sección y desplazamiento en la pestaña y expone `finishReloadIntro`. |
| `main.js` | Conecta los módulos y las referencias que necesitan. Mantiene los contadores de la visita y las consultas de medios. |
| `dom.js` | Selección de nodos, visibilidad, controles pulsados y referencias a iconos internos. |
| `navigation.js` | Anclas, menú, foco, historial, indicador de lectura y evento `nithos:section`. |
| `dialogs.js` | Un diálogo activo, origen del foco, Escape, fondo y delegación de `data-open`, `data-close` y `data-talk`. |
| `articles.js` y `cabins.js` | Copia el artículo desde su plantilla. Bruma administra la luz del paisaje, selección, noches, navegación y vista de estancia. |
| `services.js` y `service-examples.js` | Gestionan selección, adaptación de la maqueta, animación de filas y cinco ejemplos con estado local. |
| `sales.js` | Filtra los folios repetidos y calcula importes sin alterar la lista fuente. |
| `contact.js` y `inquiry.js` | El primero maneja controles, confirmación, copia y transporte. El segundo valida y compone texto sin depender del DOM. |
| `shipments.js` | Une datos ficticios por folio y centraliza retrasos, cambios de ruta y reglas de aviso. |
| `alerts.js` | Selección, umbral, revisiones, escenarios, filtros, mensajes accesibles y reinicio de la demo. |
| `alert-map.js`, `routes.js` y `map-base.js` | El primero prepara las capas y partículas. El segundo interpola y pinta rutas y unidades. El último define terreno, ciudades y dimensiones del mapa. |
| `audio.js` | Reproductor local, notas sintetizadas, volumen por sección y suspensión al ocultarse el documento. |
| `math.js` y `geometry.js` | Funciones puras de interpolación, semilla, proyección del paisaje, órbita, meteoritos, cronología y cámara de la intro. |
| `intro.js` | Mide letras y destinos, forma las partículas, controla el foco y entrega el control a la portada. |
| `webgl.js`, `planet.worker.js` y `canvas-surface.js` | Sombreado con WebGL 2, protocolo del hilo auxiliar y proyección de software con una paleta reutilizable. |
| `hologram.js` | Motivos de servicio y órbitas compartidas. El motivo se elige por tema. |
| `hand-paths.js`, `hand-geometry.js` y `hands.js` | Datos de silueta, construcción tridimensional por tramos y proyección de puntos con destellos. |

### La carpeta scene

| Archivo | Responsabilidad |
| --- | --- |
| `state.js` | Instancia por página con tiempos, geometría, cursor, visibilidad y marcas de actualización. |
| `layout.js` | Encuentra lienzos, mide la portada, ajusta densidad y observa cambios de tamaño, fuentes y desplazamiento. |
| `controls.js` | Pausa, movimiento reducido, repetición, arrastre, inercia y teclado del planeta. |
| `loop.js` | Agrupa pedidos de fotograma, limita tiempos y llama a cada dibujo cuando corresponde. Programa también la preparación de las manos. |
| `scroll.js` | Visibilidad de tarjetas, recortes y variables de los tres pasos de Nosotros. |
| `camera.js` | Pose del planeta, orientación y proyección de los anillos, ángulos y sombra. No accede al DOM. |
| `particles.js` | Genera las muestras compartidas y el polvo orbital con semilla reproducible. |
| `canvas.js` | Densidad, dimensiones, transformaciones, halos y estrellas reutilizables. |
| `sky.js` | Cielo fijo, estrellas de portada, meteoritos y fondo de las secciones inferiores. |
| `planet.js` | Compone atmósfera, sol, superficie, anillos y recorrido en orden de profundidad. |
| `surface.js` | Descarga la textura, escoge motor y conserva solo la pose pendiente más reciente del worker. |
| `rings.js` | Traza arcos, separa polvo frontal y posterior y añade destellos. |
| `trail.js` | Precalcula muestras de la montaña y recorre el camino desde el anillo hasta Servicios. |

## Estilos y herramientas

`src/styles/nithos.css` hace explícito el orden de las hojas. `base/` contiene tema, valores iniciales y accesibilidad. `layout/` contiene página, cabecera y pie. `components/` reúne botones, formularios, diálogos y ejemplos de servicio. `sections/` contiene una hoja por sección. `demos/` separa alertas y Bruma. `animations/opening.css` da continuidad al primer fotograma. Los ajustes de ancho están junto a los selectores que modifican. Consulta la [guía de CSS](GUIA-CSS.md).

En la raíz, `scripts/test.mjs` y `models.test.mjs` prueban contratos y cálculos con Node. `browser.mjs` coordina el recorrido general, `reading.mjs` las recargas y el desplazamiento reversible, `netlify.mjs` el formulario, `service-examples.mjs` las simulaciones y `project-scroll.mjs` la entrada de las miniaturas. `test-site.mjs` abre el navegador y sirve archivos mediante interceptación. `interaction.mjs` cubre teclado y motores. `views.mjs` y `compare-views.mjs` capturan y comparan. `first-paint.mjs` y `city-view.mjs` inspeccionan la composición inicial y el paisaje. `prepare-city.mjs` regenera el WebP de la ciudad y solo debe ejecutarse al cambiar el arte fuente.

## Límites y decisiones

- Astro y los datos de compilación aprovechan TypeScript. Se conservó JavaScript con comentarios JSDoc para la interfaz y el dibujo. Una migración total exigiría tipar los contextos gráficos y los contratos del DOM sin resolver por sí sola el acoplamiento.
- El sitio no usa un almacén de estado global. La escena comparte una instancia. Cada ejemplo conserva su estado en el cierre de su controlador. El formulario mantiene sus campos en el DOM. El historial solo guarda la ubicación de lectura.
- Los eventos se instalan para la vida de un documento estático. Si en el futuro se incorpora navegación que conserve la página entre rutas, será necesario desmontar observadores, reloj, audio y worker antes de inicializar una segunda instancia.
- El formulario está preparado para Netlify Forms. El sitio no lleva secretos ni credenciales de transporte. Las simulaciones no crean reservas, ventas ni envíos reales. La entrega de correos y la configuración del proveedor se verifican por separado.
