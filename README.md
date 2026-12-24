# NITHOS · nithos.com.mx · 1.1.0

NIT-2026-001 · Portafolio web corporativo en español. Inicio autorizado el 16 de diciembre de 2026. La base visual es el prototipo 9.5 con los cambios posteriores del sitio oficial.

Astro genera 12 páginas estáticas. La portada conserva Inicio, Servicios, Proyectos, Nosotros, Blog y Contacto. Cada servicio, demo y guía tiene una dirección propia, y el blog tiene un índice. El planeta, las partículas, las manos y los ejemplos se ejecutan en el navegador. Bruma y Alertas de retrasos usan datos ficticios. El visitante puede revisar y copiar un mensaje localmente. El formulario también admite Netlify Forms cuando el proveedor ha procesado la página.

## Páginas y buscadores

| Contenido | Direcciones |
| --- | --- |
| Portada interactiva | `/` y los enlaces existentes como `/#servicios` |
| Servicios | `/desarrollo-web/`, `/software-a-medida/`, `/automatizacion/`, `/integracion-de-sistemas/` y `/consultoria-tecnologica/` |
| Proyectos de demostración | `/proyectos/bruma/` y `/proyectos/alertas-de-retrasos/` |
| Blog | `/blog/` y las tres guías en `/blog/<nombre>/` |
| Rastreo | `/robots.txt` y `/sitemap.xml` |

La portada permite probar los ejemplos y leer versiones breves de las guías. Los enlaces de detalle funcionan sin JavaScript. Las fichas de servicio llevan al ejemplo correspondiente o al formulario con el tema seleccionado. Las fichas de proyecto abren la demo en la portada. No se envían datos al seguir esos enlaces.

Cada documento incluye un título, descripción, URL canónica, tarjeta para redes y datos estructurados en español de México. La empresa figura como `Organization`. Los servicios, proyectos ficticios y artículos se identifican como `Service`, `CreativeWork` y `BlogPosting`. El paisaje y la vista previa de alertas disponen de variantes móviles. Los enlaces sociales solo se muestran cuando tienen una dirección configurada.

## Cambios principales de esta versión

- **Contenido.** Astro compone las seis secciones y los diálogos a partir de componentes y catálogos compartidos. Los cambios de texto de los artículos, proyectos y servicios se hacen en `src/data/`.
- **Interactividad.** `main.js` concentra la inicialización. Los 13 módulos de `src/scripts/scene/` separan el reloj, la interacción, la cámara, los anillos, las partículas y el recorrido por el Cerro de la Silla. La superficie del planeta admite WebGL 2, un worker y una alternativa en Canvas 2D.
- **Estilos.** `src/styles/nithos.css` ordena las 19 hojas principales. Las adaptaciones de pantalla están junto a cada sección y componente. `noscript.css` habilita la presentación de lectura sin JavaScript.
- **Accesibilidad y contacto.** El sitio permite pausar el movimiento, girar el planeta con el teclado, volver al control que abrió un diálogo y conservar un borrador si falla un envío. El audio requiere una acción del visitante.
- **Verificación.** Las pruebas de Node y Playwright cubren las reglas de las demostraciones, el formulario, la lectura sin JavaScript, los dos motores gráficos y las vistas de 320 a 1920 px. El [informe técnico](docs/REFACTORIZACION.md) recoge las mediciones y sus límites.

## Clonar el repositorio

Con acceso a [NITHOS-MX/NITHOS](https://github.com/NITHOS-MX/NITHOS), clona el repositorio en la carpeta del sitio y entra en ella. Si ya tienes el proyecto abierto, continúa desde la raíz donde se encuentra `package.json`.

```sh
git clone https://github.com/NITHOS-MX/NITHOS.git nithos.com.mx
cd nithos.com.mx
```

## Por dónde empezar

| Si quieres | Abre |
| --- | --- |
| Entender qué ejecuta Astro y qué ejecuta el navegador | [ARQUITECTURA.md](docs/ARQUITECTURA.md) |
| Aprender a leer la cascada y practicar con la portada | [GUIA-CSS.md](docs/GUIA-CSS.md) |
| Seguir una acción desde el clic hasta la respuesta | [GUIA-JAVASCRIPT.md](docs/GUIA-JAVASCRIPT.md) |
| Comprender la introducción, WebGL, las órbitas y el cerro | [GUIA-ANIMACIONES.md](docs/GUIA-ANIMACIONES.md) |
| Cambiar un botón, agregar contenido o diagnosticar un fallo | [GUIA-MANTENIMIENTO.md](docs/GUIA-MANTENIMIENTO.md) |
| Revisar el antes y después, pruebas, límites y pendientes | [REFACTORIZACION.md](docs/REFACTORIZACION.md) |

## Ruta de aprendizaje en seis sesiones de dos horas

Si ya conoces Angular y JavaScript, aprovecha esa base para distinguir tres momentos en NITHOS. Astro genera el documento, CSS calcula su presentación y JavaScript responde a eventos sobre el HTML existente. En cada sesión dedica 20 minutos a leer, 70 a practicar y 30 a comprobar tu predicción y explicar el cambio con tus palabras. Las prácticas son locales y reversibles.

| Sesión | Práctica | Señal de que la dominas |
| --- | --- | --- |
| 1 · De Astro al navegador | Sigue un registro de `services.json` hasta `ServiceChoice.astro`. Busca después su botón en `dist/index.html`. | Distingues una propiedad de Astro de un atributo del DOM y sabes en qué momento se crea cada uno. |
| 2 · Cascada | Cambia `--primary-button` solo en la portada desde las herramientas del navegador. | Explicas por qué el botón de Contacto conserva su color y localizas la regla ganadora. |
| 3 · Diseño adaptable | Predice el número de columnas del formulario a 390, 820 vertical y 1024 px. Compruébalo con la superposición de Grid. | Puedes señalar la consulta de medios responsable, incluso tras cambiar de orientación. |
| 4 · Eventos y estado | Sigue `selectService()`, `placeExample()` y `startInquiry()` con puntos de interrupción. Repite con una idea escrita. | Explicas por qué el ejemplo se mueve en móvil y qué impide borrar el texto propio. |
| 5 · Animación | Dibuja en papel un anillo inclinado y prueba `TAU / 96` localmente. Compara modo 2D, motor normal y pausa. | Calculas los grados por segundo y sabes qué función decide si un grano queda delante de la esfera. |
| 6 · Cambio completo | Practica con el artículo de ejemplo de la guía de mantenimiento. Prueba su acción y el retorno del foco. Revierte solo el ejercicio. | Puedes justificar los archivos que tocaste, el resultado de cada prueba y cómo recuperar el estado previo. |

## Requisitos e instalación

Necesitas Node.js y npm. Entorno verificado en Windows con Node.js 26.15.0, npm 11.21.3 y Astro 5.18.2. Para las pruebas visuales necesitas además un navegador Chromium compatible con Playwright. Una vez descargado el código, el desarrollo local no requiere cuentas, claves ni variables de entorno. En macOS y Linux sustituye `npm.cmd` y `npx.cmd` por `npm` y `npx`.

En una instalación limpia, desde la carpeta que contiene `package.json` y `package-lock.json`, instala las versiones fijadas. Si ya hay dependencias válidas puedes pasar directamente a desarrollo. `npm ci` vuelve a crear `node_modules/`.

```powershell
npm.cmd ci
```

## Desarrollo local

```powershell
npm.cmd run dev
```

Abre la dirección que muestra Astro. Prueba la raíz para la selección normal del motor, `/?lite` para el modo de bajo detalle con Canvas 2D y `/?full` para evitar el worker. La última opción respeta el nivel de detalle del equipo. Un enlace como `/#servicios` permite revisar una sección directamente. Termina el servidor con Ctrl+C.

## Compilación y vista previa

```powershell
npm.cmd run build
npm.cmd run preview
```

En una compilación estática, la sincronización de tipos omite la preparación de dependencias de la barra de desarrollo. La salida está en `dist/`. Es regenerable. Haz los cambios en `src/` o `public/` y vuelve a compilar. `netlify.toml` conserva `npm run build` y `dist` como directorio de publicación. El servidor local no procesa Netlify Forms. La vista previa sirve para inspeccionar la interfaz, no confirma una entrega de correo.

## Pruebas

Para la comprobación básica usa `npm run verify`. Ese comando encadena compilación, pruebas de Node y diagnóstico de Astro. Para el recorrido completo ejecuta los siguientes comandos desde la raíz del repositorio, en otra terminal si tienes un servidor abierto. Compila primero porque los recorridos y varias pruebas de Node leen el HTML de `dist/`.

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run check
npm.cmd run test:seo
npm.cmd run test:browser
npm.cmd run test:contact
npm.cmd run test:services
npm.cmd run test:scroll
npm.cmd run test:interaction
npm.cmd run test:views
npm.cmd run test:paint
npm.cmd run test:city
```

| Comando después de `npm run` | Qué verifica |
| --- | --- |
| `check` | Diagnósticos de Astro y TypeScript. |
| `test:seo` | Lectura sin JavaScript a 320, 390, 820 y 1366 px, enlaces de servicio, formulario, demos y retorno de foco. |
| `test:browser` | Recarga, navegación, bienvenida, sonido, pausa, demostraciones, movimiento reducido y lectura sin JavaScript. |
| `test:contact` | Formulario HTML, modo local, validación y respuestas simuladas de envío, error y reintento. |
| `test:services` | Los cinco ejemplos, sus estados y su adaptación a siete anchos. |
| `test:scroll` | Intervalos entre fotogramas y desplazamiento de las miniaturas de Proyectos. |
| `test:interaction` | Teclado, foco, rotación, artículos, WebGL 2 local, worker y recuperación en Canvas 2D. |
| `test:views` | Capturas y medidas de seis secciones a seis resoluciones con movimiento reducido. |
| `test:paint` y `test:city` | Primer dibujo, respaldo estático, paisaje y orientación. |
| `compare:views -- antes despues --clock` | Diferencias entre dos series de capturas guardadas. Consulta el procedimiento de [mantenimiento](docs/GUIA-MANTENIMIENTO.md). |

`npm test` ejecuta `scripts/test.mjs`, `scripts/models.test.mjs` y `scripts/seo.test.mjs` con el ejecutor de Node. Valida la geometría, el HTML compilado, los catálogos, las ventas ficticias, los retrasos, las reglas del formulario, el mapa del sitio, los enlaces internos y los metadatos.

### Navegador de pruebas

La configuración habitual abre Edge en Windows si está disponible. Puedes indicar un ejecutable Chromium mediante `BROWSER_PATH` o una instalación de Playwright mediante `PLAYWRIGHT_BROWSERS_PATH`. Para instalar el navegador de Playwright en una carpeta elegida, establece esa variable antes de ejecutar `npx.cmd playwright-core install chromium --only-shell`. Solo hace falta si no tienes un navegador compatible.

Los recorridos normales cargan archivos compilados por interceptación de solicitudes en Playwright. No necesitan que `dev` o `preview` estén activos. Las pruebas de contacto simulan el transporte. Usa datos ficticios y conserva la interceptación de los POST.

| Variable opcional | Uso |
| --- | --- |
| `NITHOS_CAPTURES` | Directorio de las capturas del recorrido principal y vistas estáticas. Por defecto se usa `nithos-capturas` en la carpeta temporal del sistema. |
| `NITHOS_REFERENCE` | Ruta absoluta del HTML independiente 9.5 para comparar con `test:browser`. Déjala sin definir al verificar la implementación actual. |
| `NITHOS_URL` | Origen alternativo para las pruebas de paisaje y primer dibujo. Déjala sin definir para validar `dist/` de manera aislada. |

## Tecnologías y estructura

Astro y Vite componen el HTML, el CSS y los módulos de cliente. TypeScript se usa en componentes y datos. JavaScript nativo conecta la interfaz con Canvas 2D, WebGL 2, Web Audio y el worker. Font Awesome aporta marcas sociales. Playwright Core y Sharp se usan para verificar el resultado.

| Ruta | Qué encontrarás |
| --- | --- |
| [src/pages/index.astro](src/pages/index.astro) | Cabecera del documento, precargas, orden de secciones, diálogos, audio y arranque. |
| `src/pages/[...path].astro`, `src/pages/blog.astro` y `src/layouts/Reading.astro` | Fichas, guías, índice del blog y diseño de lectura. |
| `src/components/Seo.astro`, `src/pages/robots.txt.ts` y `src/pages/sitemap.xml.ts` | Metadatos, datos estructurados y archivos para buscadores. |
| `src/components/` | Marcado de secciones, símbolos, diálogos y controles compartidos. |
| `src/data/` | `services.json`, `articles.json`, `projects.json`, `pages.ts`, `navigation.ts` y `bruma.ts`. |
| [src/styles/nithos.css](src/styles/nithos.css) | Orden de las hojas globales. `noscript.css` se inserta por separado en el documento. |
| [src/scripts/main.js](src/scripts/main.js) | Crea y conecta controladores. La carpeta `scene/` reúne estado, medidas, interacción y dibujo. |
| `public/` | Imágenes, audio y fuentes originales. Los avisos de licencia están en `public/fonts/LICENCIAS.txt`. |
| `scripts/` y `docs/` | Verificaciones, herramientas de preparación y documentación. |

## Mantenimiento y control

Empieza los cambios de contenido en el catálogo correspondiente. Un artículo usa el mismo ID en su tarjeta y plantilla. Un servicio usa el mismo `topic` en el ejemplo y en Contacto. Conserva la relación entre `id`, `aria-controls`, `data-open` y `data-talk`. Si cambias un identificador, revisa sus consumidores y las pruebas.

La referencia visual independiente 9.5 se conserva fuera del repositorio. No se necesita para compilar ni para ejecutar las pruebas habituales. Para el comportamiento actual consulta el código y las seis guías anteriores. Se conservan como antecedentes [PRIMER-FOTOGRAMA.md](docs/PRIMER-FOTOGRAMA.md), [UX-SERVICIOS-CONTACTO.md](docs/UX-SERVICIOS-CONTACTO.md), [VERIFICACION-MODULAR.md](docs/VERIFICACION-MODULAR.md) y la [prueba H-03](docs/PRUEBA.md).

## Alcance del repositorio

El repositorio contiene exclusivamente el sitio `nithos.com.mx`. Se versionan las fuentes, los recursos de ejecución y sus avisos de licencia, las pruebas, las guías técnicas, la configuración y `package-lock.json`. Los PDF, los prototipos HTML, los expedientes comerciales, los archivos comprimidos y las evidencias de pruebas se mantienen fuera del repositorio. Las fuentes tipográficas conservan sus [licencias](public/fonts/LICENCIAS.txt).

`.gitignore` excluye dependencias instaladas, resultados de compilación, cachés, configuración local, credenciales y capturas. Los archivos de entorno reales se mantienen en cada equipo. Si en el futuro se necesita una plantilla `.env.example`, utiliza únicamente nombres y valores ficticios. `.gitattributes` normaliza el texto a LF y protege el contenido binario de las imágenes, fuentes y audio.

Antes de confirmar cambios comprueba `git status --short --untracked-files=all`, `git diff --cached --stat` y `git diff --cached --check`. Añade explícitamente los archivos que hayas revisado. Un patrón de exclusión no retira archivos que Git ya conoce.

## Licencia

La licencia del proyecto se encuentra en [LICENSE](LICENSE). Las fuentes y los iconos de terceros conservan sus avisos de atribución.

## Publicación y dominio

Netlify ejecuta `npm run build` y publica `dist/`. El origen canónico es siempre [nithos.com.mx](https://nithos.com.mx): no se usa la variable `URL` de Netlify porque puede contener el subdominio `*.netlify.app` y contaminar sitemap, robots, canonical y Open Graph. Solo una migración de dominio debería definir `NITHOS_SITE_URL` con el nuevo origen HTTPS. El desarrollo y las vistas previas de Netlify emiten `noindex,follow`; la compilación de producción permite la indexación.

1. Revisa la vista previa de la rama y los enlaces de cada servicio. Comprueba la detección del formulario en Netlify y el correo de destino. Las pruebas de envío locales son simuladas.
2. Al conectar el dominio propio, configúralo como principal en Netlify, comprueba HTTPS y vuelve a compilar. Verifica que los dominios alternativos redirijan al principal y que la etiqueta canónica, `robots.txt` y el mapa coincidan.
3. Tras publicar, verifica el dominio en [Google Search Console](https://search.google.com/search-console/) y envía `sitemap.xml`. La indexación depende del buscador. Comprueba por separado la recepción de una consulta de prueba autorizada.
