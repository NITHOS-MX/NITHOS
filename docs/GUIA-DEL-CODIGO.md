# Cómo funciona el código de NITHOS

**Guía ilustrada · Sitio 1.1.0 · Proyecto NIT-2026-001**

[Volver al repositorio](../README.md) · [Consultar el código de referencia](https://github.com/NITHOS-MX/NITHOS/tree/775399d5420a74d87e1e4507affe5191d0675a88)

![Imagen para compartir NITHOS. A la izquierda aparece el mensaje de la empresa y a la derecha, un planeta con dos anillos sobre el Cerro de la Silla.](../public/images/nithos.jpg)

*Esta es la tarjeta que el sitio propone para compartir un enlace en redes. En la portada, en cambio, el título se puede seleccionar, el planeta gira y el paisaje cambia al desplazarte. En esta guía vas a descubrir qué archivo produce cada efecto.*

## Cómo usar esta guía

Imagina que una persona entra al sitio, elige **Software a medida**, prueba una agenda y pulsa **Definir mi sistema**. ¿Cómo llega su elección hasta el formulario? Seguiremos ese recorrido desde los textos del catálogo hasta el último clic. Después veremos qué cambia cuando entra directamente desde un buscador.

Puedes leer el manual completo en GitHub sin instalar nada. Si hoy tienes diez minutos, lee los capítulos 1 y 4, y responde las dos primeras preguntas del capítulo 14. Para experimentar, usa una copia local. Cada ejemplo indica qué buscar y qué resultado esperar. Si tu lector muestra texto donde debería haber un diagrama, abre el archivo en la vista de lectura de GitHub.

| Tu objetivo | Empieza aquí |
| --- | --- |
| Entender las piezas sin conocer programación | [1. Del archivo a la pantalla](#1-del-archivo-a-la-pantalla) |
| Abrir el proyecto en tu computadora | [2. Primer recorrido local](#2-primer-recorrido-local) |
| Entender las etiquetas y los archivos `.astro` | [3. Leer un componente Astro](#3-leer-un-componente-astro) |
| Seguir un servicio desde los datos hasta el clic | [4. Del catálogo al formulario](#4-del-catálogo-al-formulario) |
| Cambiar colores, tamaños y diseño móvil | [5. Cómo se aplica el CSS](#5-cómo-se-aplica-el-css) |
| Entender el menú, las ventanas y el teclado | [6. JavaScript en el navegador](#6-javascript-en-el-navegador) |
| Probar la agenda, las ventas, el inventario y Bruma | [7. Cinco ejemplos de servicios](#7-cinco-ejemplos-de-servicios) |
| Calcular el retraso de un pedido | [8. El mapa y las alertas](#8-el-mapa-y-las-alertas) |
| Distinguir revisar, copiar y enviar | [9. Qué ocurre con el mensaje](#9-qué-ocurre-con-el-mensaje) |
| Entender la intro, el planeta, el cerro y el sonido | [10. Cómo se dibuja la escena](#10-cómo-se-dibuja-la-escena) |
| Comprender las páginas individuales y el SEO | [11. Las doce páginas del sitio](#11-las-doce-páginas-del-sitio) |
| Hacer un cambio pequeño y comprobarlo | [12. Taller de mantenimiento](#12-taller-de-mantenimiento) |
| Elegir una prueba o investigar un error | [13. Pruebas y diagnóstico](#13-pruebas-y-diagnóstico) |
| Buscar una palabra o repasar | [14. Glosario y autoevaluación](#14-glosario-y-autoevaluación) |

## 1. Del archivo a la pantalla

Abre [Inicio.astro](../src/components/Inicio.astro) y busca **Ver servicios**. Encontrarás este enlace.

```html
<a class="btn blue" href="#servicios">Ver servicios <Icon name="down" /></a>
```

Puedes leerlo de izquierda a derecha. `a` crea un enlace. `class` le asigna dos nombres para aplicar estilos. `href` indica el destino. El texto es lo que lee la persona. `Icon` añade una flecha. En [Servicios.astro](../src/components/Servicios.astro) hay una sección con `id="servicios"`. El símbolo `#` permite saltar a ese punto del documento.

**Una sola acción atraviesa varias partes del código.** Si el botón dice algo incorrecto, revisa el archivo que contiene las palabras. Si apunta al lugar equivocado, compara `href` con `id`. Si apenas se distingue del fondo, revisa sus estilos.

### Cuatro palabras para comenzar

**HTML** indica qué hay en la página, por ejemplo un título o un enlace. **CSS** decide cómo se ve y dónde se coloca. **JavaScript** responde a las acciones, como abrir una ventana. **Astro** es la herramienta que reúne los componentes del proyecto y prepara las páginas que recibirá el navegador. A ese proceso de preparación lo llamamos *compilar*.

### Tres momentos distintos

| Cuándo | Qué ocurre | Ejemplo visible |
| --- | --- | --- |
| Al preparar el sitio | Astro lee datos y componentes y genera documentos HTML. Vite procesa los estilos y módulos que importan las páginas. | La lista de cinco servicios ya está escrita en el HTML. |
| Al abrir una página | El navegador interpreta el HTML, calcula el diseño con CSS y carga los recursos que necesita. | Se muestran textos, imágenes y botones con el tamaño apropiado. |
| Al interactuar | JavaScript escucha acciones y modifica la página abierta. | Una tarjeta se expande y aparece una agenda. |

```mermaid
flowchart TD
    A["Catálogos y componentes"] --> C["Astro prepara las páginas"]
    B["Estilos y programas"] --> C
    C --> D["Carpeta dist"]
    E["Imágenes, fuentes y audio de public"] --> D
    D --> F{"¿Qué dirección abre la persona?"}
    F -->|Portada| G["Seis secciones y controles interactivos"]
    F -->|Ficha o blog| H["Plantilla de lectura"]
    H -->|Ver ejemplo| G
```

**Estático** describe cuándo se prepara el HTML. Una página estática puede contener un simulador, animaciones y un formulario. En NITHOS, los pedidos de ejemplo viven en el navegador. El envío de una consulta real depende de un servicio externo.

### Mapa del repositorio

Las rutas de esta guía parten de la carpeta que contiene [package.json](../package.json). Esa carpeta se llama **raíz del proyecto**. Los enlaces del manual llevan a las carpetas y archivos del repositorio. Los ejemplos corresponden a la revisión indicada al inicio, así que podrían cambiar si lees una versión posterior.

| Lugar | Qué contiene | Cuándo abrirlo |
| --- | --- | --- |
| [src/pages](../src/pages) | Entradas del sitio y archivos para buscadores | Quieres saber qué se muestra en una dirección. |
| [src/components](../src/components) | Piezas como la cabecera, las tarjetas y el formulario | Necesitas cambiar texto, estructura o etiquetas. |
| [src/layouts](../src/layouts) | La plantilla que comparten fichas y guías | Cambiarás la presentación de las páginas de lectura. |
| [src/data](../src/data) | Catálogos JSON y datos organizados con TypeScript | Cambiarás un servicio, artículo o proyecto. |
| [src/styles](../src/styles) | Aspecto, distribución y adaptaciones por pantalla | Algo se ve mal o quieres ajustar un estilo. |
| [src/scripts](../src/scripts) | Lógica que corre en el navegador | Un control deja de responder o produce un resultado incorrecto. |
| [src/scripts/scene](../src/scripts/scene) | Cámara, dibujo, medidas y controles del planeta | Investigas una animación. |
| [public](../public) | Recursos que conservan su nombre al compilar | Buscas una imagen, una fuente o el audio. |
| [scripts](../scripts) | Pruebas y herramientas de desarrollo | Necesitas comprobar un cambio. |
| [docs](../docs) | Guías y antecedentes | Quieres comprender una decisión. |

Dos distinciones ahorran tiempo. `scripts/` y `src/scripts/` cumplen funciones diferentes. Además, `public/images/nithos.jpg` se solicita desde la web como `/images/nithos.jpg`. La carpeta `public` se copia a la raíz de la salida de compilación.

## 2. Primer recorrido local

**Necesitas** un editor de texto, un navegador, Git para descargar el repositorio y Node.js con npm para ejecutar el proyecto. Node.js ejecuta las herramientas de desarrollo. npm instala los paquetes que utiliza el proyecto y ejecuta las tareas que define `package.json`.

En VS Code abre **Terminal → Nueva terminal**. Los ejemplos usan PowerShell en Windows. En Linux o macOS usa `npm` donde veas `npm.cmd`. Comprueba qué herramientas tienes disponibles.

```powershell
git --version
node --version
npm.cmd --version
```

Si ya tienes una copia, abre su carpeta raíz y omite la descarga. Para empezar en una carpeta nueva, ejecuta estas dos instrucciones.

```powershell
git clone https://github.com/NITHOS-MX/NITHOS.git nithos.com.mx
cd nithos.com.mx
```

Comprueba que estén `package.json` y `package-lock.json`. El primero declara las dependencias y las tareas. El segundo registra las versiones resueltas. En una copia limpia, instala las dependencias e inicia el servidor local.

```powershell
npm.cmd ci
npm.cmd run dev
```

`npm ci` vuelve a crear `node_modules/`. Si la copia ya cuenta con las dependencias correctas, puedes ejecutar directamente `npm.cmd run dev`. Abre la dirección que imprima Astro. Mantén esa terminal abierta mientras pruebas. Para terminar, presiona **Ctrl+C**.

### Prueba de orientación

A la derecha del dominio local, prueba cada una de estas rutas en una pestaña nueva. La parte que empieza con `?` pasa opciones al código. La parte que empieza con `#` señala una posición dentro del documento.

| Ruta | Qué deberías observar con JavaScript activo |
| --- | --- |
| `/` | Portada con la bienvenida si las preferencias y el tipo de navegación lo permiten. |
| `/#servicios` | La lista de servicios. En pantalla compacta el acceso general permite ver las opciones cerradas. |
| `/#svc1` | Se abre Software a medida con el ejemplo de la agenda. |
| `/software-a-medida/` | Una página independiente con el servicio explicado. |
| `/?servicio=app#contacto` | Se selecciona Software a medida si el campo de servicio estaba vacío. |
| `/?demo=demo#proyectos` | Se abre el ejemplo de alertas. El primer `demo` es el parámetro y el segundo es el identificador del diálogo. |

> **Haz una primera comprobación sin editar archivos.** Abre `/#svc1`, elige un horario libre para Ana y cambia el ancho del navegador. La reserva simulada se conserva. Si vuelves a cargar el documento, la agenda se inicializa de nuevo. El capítulo 4 explica por qué.

### Qué carpetas se generan

`node_modules/` contiene las dependencias, `.astro/` contiene información generada por Astro y `dist/` contiene el resultado listo para servir. Los cambios duraderos se hacen en las fuentes. Una nueva compilación puede reemplazar lo que hayas cambiado directamente en `dist/`.

[Volver al índice](#cómo-usar-esta-guía)

## 3. Leer un componente Astro

Empieza con [index.astro](../src/pages/index.astro). La parte entre dos líneas de tres guiones se llama *frontmatter*. Allí se importan las piezas y se preparan los datos. Debajo se describe el documento. Este ejemplo reducido a una sola sección ilustra la separación.

```astro
---
import Inicio from '../components/Inicio.astro';
---

<main>
  <Inicio />
</main>
```

- `import` trae una pieza desde otro archivo. `../` significa subir una carpeta desde la ubicación del archivo actual.
- `<main>` delimita el contenido principal. Es una etiqueta HTML que el navegador conoce.
- `<Inicio />` pide a Astro que inserte el contenido de ese componente. En el HTML final encontrarás una sección con `id="inicio"`.
- En este proyecto, el código del *frontmatter* prepara el HTML durante la compilación. En desarrollo, Astro también lo procesa al servir la página. El código que debe responder a un clic llega al navegador mediante un `<script>`.

### Qué coloca la portada y en qué orden

| Parte de la página | Fuente | Qué buscar |
| --- | --- | --- |
| Información del documento | [Seo.astro](../src/components/Seo.astro) | Título, descripción y enlace principal de la página. |
| Bienvenida y cabecera | [Opening.astro](../src/components/Opening.astro) · [Header.astro](../src/components/Header.astro) | Nombre inicial, menú, sonido y pausa. |
| Inicio | [Inicio.astro](../src/components/Inicio.astro) | Título, llamadas a la acción y superficies de dibujo. |
| Servicios | [Servicios.astro](../src/components/Servicios.astro) | Lista de opciones y un panel compartido de ejemplos. |
| Proyectos | [Proyectos.astro](../src/components/Proyectos.astro) | Botones para probar las demos y enlaces para leer las fichas. |
| Nosotros | [Nosotros.astro](../src/components/Nosotros.astro) | Los tres pasos del trabajo con una empresa. |
| Blog | [Blog.astro](../src/components/Blog.astro) | Tarjetas, resúmenes y enlaces a guías completas. |
| Contacto | [Contacto.astro](../src/components/Contacto.astro) | Campos, mensajes de ayuda y acciones. |
| Pie | [Footer.astro](../src/components/Footer.astro) | Enlaces de servicios, repetición de la intro y estadísticas de la visita. |

Bajo las secciones, `index.astro` también coloca seis diálogos, el elemento de audio y la importación de [main.js](../src/scripts/main.js). Los iconos se definen en [Symbols.astro](../src/components/Symbols.astro) y [Icon.astro](../src/components/Icon.astro) elige uno por nombre. La misma flecha se puede reutilizar sin copiar su dibujo.

### Qué significa cada símbolo

La siguiente línea pertenece a la portada.

```html
<h1 id="headline">Páginas web<br />y software<br /><em>a tu medida.</em></h1>
```

`h1` identifica el título principal. `id="headline"` le da un nombre único dentro de la página. Cada `br` fuerza un salto de línea y `em` marca el énfasis. Para corregir el texto edita esta línea. Para cambiar su tamaño busca `h1` en [home.css](../src/styles/sections/home.css). Si alargas el título, comprueba también dónde queda el planeta, porque el código mide el espacio ocupado por el texto.

## 4. Del catálogo al formulario

Vamos a seguir **Software a medida**. El objetivo es poder explicar de dónde sale el texto, qué recuerda el programa cuando haces clic y cómo se conserva la elección al llegar a Contacto.

### Paso 1. Leer los datos

[services.json](../src/data/services.json) contiene una lista de cinco objetos. Un objeto agrupa datos que pertenecen a la misma cosa. En este extracto se han omitido campos para facilitar la lectura.

```json
{
  "title": "Software a medida",
  "subtitle": "Organiza citas, ventas e inventario.",
  "topic": "app",
  "action": "Definir mi sistema",
  "path": "/software-a-medida/",
  "heading": "Software a medida en Monterrey"
}
```

El texto de la tarjeta sale de `title`. La página individual usa `heading` como título principal. `topic` es una clave interna que enlaza la tarjeta, su ejemplo y la opción del formulario. `path` es una dirección pública. Cambiar una frase y cambiar una clave tienen consecuencias diferentes.

### Paso 2. Construir las tarjetas

[Servicios.astro](../src/components/Servicios.astro) importa la lista y la recorre con esta expresión.

```astro
{services.map((service, index) => <ServiceChoice {service} {index} />)}
```

Las llaves exteriores permiten evaluar una expresión en la plantilla. `map` toma cada elemento y devuelve un resultado por cada uno. `service` es el objeto actual, `index` es su posición y `=>` separa los datos que recibe la función del resultado que produce. `{service}` equivale aquí a `service={service}`. Es la forma corta de pasar información al componente.

| Posición | Botón | Servicio | Clave `topic` | Página individual |
| ---: | --- | --- | --- | --- |
| 0 | `svc0` | Páginas web | `web` | `/desarrollo-web/` |
| 1 | `svc1` | Software a medida | `app` | `/software-a-medida/` |
| 2 | `svc2` | Automatización | `auto` | `/automatizacion/` |
| 3 | `svc3` | Conexión de sistemas | `link` | `/integracion-de-sistemas/` |
| 4 | `svc4` | Asesoría y soporte | `help` | `/consultoria-tecnologica/` |

En [ServiceChoice.astro](../src/components/ServiceChoice.astro), `interface Props` describe los datos que espera la tarjeta. TypeScript ayuda a detectar incongruencias durante el desarrollo. `(typeof services)[number]` significa «el tipo de un elemento de este catálogo». La tarjeta recibe un servicio, aunque el catálogo contenga cinco.

```ts
const { index, service } = Astro.props;
const expanded = index === 0;
const panelId = `explain${index}`;
```

`const` da un nombre a un valor que no se va a reasignar. La primera línea extrae las dos propiedades. La segunda usa `===` para comprobar si el índice es exactamente el número cero. La tercera inserta el número en el texto donde aparece `${index}`. Para Software a medida, la respuesta inicial es `false` y el panel se llama `explain1`.

### Paso 3. Comparar la plantilla con lo que llega al navegador

Esta representación abreviada muestra los atributos relevantes de la segunda tarjeta antes de que el programa active los controles.

```html
<button disabled data-requires-js id="svc1"
        aria-expanded="false" aria-controls="explain1">
  Software a medida
</button>
<div id="explain1" class="detail" hidden>
  <a href="/software-a-medida/">Conocer más</a>
  <button data-talk="app">Definir mi sistema</button>
</div>
```

`aria-controls` identifica el panel que controla el botón. `aria-expanded` comunica si está abierto a las tecnologías de asistencia. `hidden` oculta el detalle. `data-talk` es información que el programa puede leer con `button.dataset.talk`.

Cuando [main.js](../src/scripts/main.js) termina de conectar los controles, habilita los botones marcados con `data-requires-js`. Si se entró con `#svc1`, abre esa opción. Si no hay una selección directa, inicia con la primera en escritorio y con todas cerradas en pantalla compacta.

### Paso 4. Seguir un clic

En [services.js](../src/scripts/services.js) cada botón conoce su posición gracias a la función que se crea dentro del recorrido.

```js
serviceButtons.forEach((button, index) => {
  button.onclick = () => selectService(index);
});
```

Si eliges la segunda opción mientras está abierta otra tarjeta, se ejecuta `selectService(1)`. La función recorre todas las filas y aplica lo siguiente a cada una.

```js
const active = position === index;
button.setAttribute('aria-expanded', String(active));
choices[position].classList.toggle('active', active);
setVisible(details[position], active);
```

| Pregunta | Resultado en la fila 1 | Resultado en la fila 0 |
| --- | --- | --- |
| ¿La posición coincide con la elegida? | `true` | `false` |
| ¿Qué anuncia el botón? | `aria-expanded="true"` | `aria-expanded="false"` |
| ¿Qué clase se aplica? | Se agrega `active`. | Se retira `active`. |
| ¿Se ve la descripción? | Sí, `hidden` queda desactivado. | Queda oculta. |

Pulsa la misma opción de nuevo. Si fue una acción manual, `selectService` cambia el índice a `-1`, el valor elegido para indicar «todo cerrado». En escritorio queda disponible la orientación general. En móvil se oculta el panel de ejemplos.

**¿Por qué no se pierde la cita al girar el teléfono?** `placeExample()` mueve el mismo elemento `#serviceVisual` con `append()`. En escritorio lo ubica junto a la lista. En móvil lo coloca dentro de la fila abierta. Los controles y su estado siguen siendo los mismos.

### Paso 5. Distinguir los dos caminos a Contacto

```mermaid
flowchart TD
    A["Software a medida"] --> B{"¿Qué acción eliges?"}
    B -->|Definir mi sistema| C["El botón lleva la clave app"]
    C --> D["startInquiry prepara el formulario"]
    D --> E{"¿Ya escribiste tu idea?"}
    E -->|Sí| F["Conservar el texto propio"]
    E -->|No| G["Proponer un ejemplo editable"]
    B -->|Conocer más| H["Leer la ficha del servicio"]
    H -->|Definir mi sistema| I["Volver con el parámetro servicio igual a app"]
    I --> J["Preseleccionar si el campo está vacío"]
    F --> K["Contacto"]
    G --> K
    J --> K
```

En la portada, [dialogs.js](../src/scripts/dialogs.js) detecta `data-talk` y llama a `startInquiry()`. La función puede proponer un mensaje. Desde la ficha, [pages.ts](../src/data/pages.ts) genera `/?servicio=app#contacto`. Al cargar la portada, [contact.js](../src/scripts/contact.js) verifica la opción y puede preseleccionarla. Ese enlace por sí solo deja la redacción al visitante.

> **Prueba el recorrido.** En la portada escribe «Ya tengo una agenda de papel» en *Tu proyecto*. Regresa a Servicios sin recargar y pulsa *Definir mi sistema*. El formulario selecciona el servicio y conserva tu frase. *Usar ejemplo* solicita confirmación antes de reemplazar un mensaje propio.

[Volver al índice](#cómo-usar-esta-guía)

## 5. Cómo se aplica el CSS

CSS describe qué aspecto debe tener cada elemento. Una regla tiene un **selector**, que elige elementos, y **declaraciones**, que les asignan propiedades. En [services.css](../src/styles/sections/services.css) aparece el efecto de abrir una tarjeta.

```css
.choice.active {
  background-color: #356dc513;
  box-shadow: inset 2px 0 #8ac3ff;
}
```

`.choice.active` busca un elemento que tenga **las dos clases a la vez**. El color de ocho dígitos incluye transparencia en el último par. `inset` dibuja la sombra hacia dentro, lo que produce una línea luminosa en el borde izquierdo. Si escribieras `.choice .active` con un espacio, buscarías un elemento interior y cambiarías el significado de la regla.

### De dónde sale el botón azul

1. [index.astro](../src/pages/index.astro) importa [nithos.css](../src/styles/nithos.css). Este archivo reúne 19 hojas y establece su orden.
2. [theme.css](../src/styles/base/theme.css) declara `--primary-button` en `:root`. Es una propiedad personalizada que pueden heredar los elementos de la página.
3. [buttons.css](../src/styles/components/buttons.css) aplica `background: var(--primary-button)` a `.blue`. La clase `.btn` se ocupa de la estructura compartida.
4. [home.css](../src/styles/sections/home.css) ajusta los botones dentro de la portada. [accessibility.css](../src/styles/base/accessibility.css) se importa al final del conjunto principal.

| Quieres ajustar | Empieza por | Revisa también |
| --- | --- | --- |
| Fondo, texto, fuente o separación global | [theme.css](../src/styles/base/theme.css) | `--ink`, `--white`, `--font-body`, `--gutter` y `--bar`. |
| Contenedor y ancho del contenido | [page.css](../src/styles/layout/page.css) | Reglas de `.wrap` y `.section`. |
| Cabecera y menú | [header.css](../src/styles/layout/header.css) | Estado `.open` y ancho del dispositivo. |
| Botones de todos los apartados | [buttons.css](../src/styles/components/buttons.css) | Estados de foco, puntero y botón deshabilitado. |
| Panel de ejemplos | [service-examples.css](../src/styles/components/service-examples.css) | [services.css](../src/styles/sections/services.css) controla la fila contenedora. |
| Formulario | [forms.css](../src/styles/components/forms.css) | [contact.css](../src/styles/sections/contact.css) organiza los campos. |
| Páginas de lectura | [reading.css](../src/styles/reading.css) | [Reading.astro](../src/layouts/Reading.astro) importa su propio conjunto de hojas. |

**La cascada** decide qué declaración prevalece. Entre reglas normales del mismo origen y capa, primero importa la especificidad del selector. `.pitch .btn` es más específico que `.btn`. Si empatan, gana la regla aplicable que aparece después. Una condición `@media` decide si participa esa regla. En el inspector del navegador, las propiedades tachadas ayudan a identificar qué declaración perdió.

### Un ejercicio de un minuto

Abre la portada, haz clic derecho sobre **Ver servicios** y elige **Inspeccionar**. En *Elementos* selecciona el contenedor con clase `pitch`. En el panel *Estilos*, dentro de `element.style`, escribe solo la línea que empieza con `--primary-button`. Si prefieres crear una regla nueva, usa el bloque completo.

```css
.pitch {
  --primary-button: linear-gradient(108deg, #137768, #075648);
}
```

**Predicción.** El botón azul dentro de `.pitch` cambia a verde. El botón de Contacto conserva su color porque está fuera de ese contenedor. Recarga la página para descartar el cambio temporal.

### Cómo se adapta a una pantalla pequeña

**Flexbox** acomoda elementos en una dirección, como las acciones de una tarjeta. **Grid** organiza filas y columnas, como los campos de Contacto. `1fr` representa una parte del espacio disponible. `minmax(0, 1fr)` permite que una columna se reduzca sin imponer el ancho mínimo de su contenido.

En `contact.css` hay dos niveles distintos. `.contactGrid` reparte la presentación y el formulario. `.fields` reparte los campos dentro del formulario. Para comprobarlo, abre el modo de dispositivo del inspector y cambia el tamaño en píxeles CSS.

| Pantalla | Distribución exterior | Columnas de `.fields` | Qué regla ayuda a explicarlo |
| --- | --- | ---: | --- |
| 1366 × 768 | Dos columnas | 2 | Diseño general. |
| 900 × 600 | Dos columnas | 1 | El ancho no supera 940 px y la orientación es horizontal. |
| 820 × 1180 | Bloques apilados | 2 | La orientación vertical permite que el formulario use el ancho completo y recupere dos columnas. |
| 390 × 844 | Bloques apilados | 1 | Las reglas para 570 y 540 px reducen la cuadrícula. |

En la portada encontrarás `clamp(4.25rem, min(6.58vw, 10.25svh), 8rem)`. Lee la fórmula de dentro hacia fuera. `min` elige la menor de dos medidas vinculadas al ancho y la altura de la ventana. `clamp` mantiene el resultado entre un mínimo y un máximo. `rem` depende del tamaño de letra raíz. En otros anchos pueden intervenir reglas más específicas.

![Paisaje nocturno de Monterrey con el perfil del Cerro de la Silla, sin el planeta ni el texto de la portada.](../public/images/monterrey-noche-movil.webp)

*Esta es la capa del paisaje para pantallas de hasta 600 px de ancho. Busca `#space #valley` en [home.css](../src/styles/sections/home.css). El selector cambia la imagen. El movimiento y la luz que recorre la silueta se calculan en otros archivos.*

Para profundizar, sigue los ejercicios de la [guía de CSS](GUIA-CSS.md).

## 6. JavaScript en el navegador

El **DOM** es la representación de la página que mantiene el navegador. JavaScript puede localizar un botón en esa estructura, escuchar lo que haces y cambiar un atributo. Un **evento** informa que ocurrió algo, como un clic. El **estado** reúne los valores que hacen falta para decidir cómo responder.

### En qué orden arrancan las piezas

1. [head.js](../src/scripts/head.js) se inserta en la cabecera. Examina el tipo de navegación, la dirección y las preferencias de movimiento. Al recargar puede recuperar la posición de lectura guardada en el historial o en `sessionStorage`.
2. Astro ya preparó las secciones. [dom.js](../src/scripts/dom.js) ofrece `find` para localizar el primer elemento coincidente y `findAll` para obtener una lista.
3. [main.js](../src/scripts/main.js) crea los controladores y les pasa las funciones o datos que van a necesitar. También configura el estado gráfico y las preferencias del dispositivo.
4. Se habilitan controles, se resuelve el enlace inicial, se mide el espacio disponible y se pide la textura. Abrir una tarjeta antes de medir importa porque puede cambiar la altura de la página.
5. Los eventos posteriores activan acciones. El navegador conserva el documento abierto mientras te desplazas entre secciones.

### Cómo se comunican los módulos

Una **función** agrupa instrucciones que pueden ejecutarse usando su nombre. Un **módulo** es un archivo que puede compartir funciones con otros mediante `export` e `import`. Una función con nombre `create…` suele inicializar una parte del sitio una vez. Por ejemplo, `createContact` localiza los campos, prepara las acciones y devuelve `{ startInquiry }`. Otros módulos pueden pedir que se prepare una consulta sin tener que conocer todos los campos.

En `main.js` aparece este fragmento al crear el controlador de contacto.

```js
get threshold() { return alerts.threshold; },
```

Es un *getter*, una propiedad cuyo valor se consulta cuando alguien la lee. Si en la demo cambias el límite de 15 a 30 minutos y luego pides el ejemplo de consulta, la función puede leer **30**. Copiar el número inicial al arrancar dejaría el mensaje desactualizado.

### Navegación, ventanas y teclado

[Datos de navegación](../src/data/navigation.ts) y [SectionLinks.astro](../src/components/SectionLinks.astro) preparan los enlaces. [navigation.js](../src/scripts/navigation.js) coordina el desplazamiento, el menú y la sección activa. Cuando cambia la sección, emite `nithos:section`. Cuando el menú está abierto, **Esc** lo cierra y devuelve el foco al control que lo abrió.

El **foco** es el elemento que recibirá la siguiente acción del teclado. Prueba a usar **Tab** hasta una tarjeta de Proyectos, pulsa **Enter** y luego **Esc**. Deberías volver a la tarjeta. [dialogs.js](../src/scripts/dialogs.js) conserva el control original incluso si la primera ventana abre otra.

| Identificador | Componente | Qué permite hacer |
| --- | --- | --- |
| `website` | [DialogWebsite.astro](../src/components/DialogWebsite.astro) | Explorar las cabañas de Bruma. |
| `demo` | [DialogDemo.astro](../src/components/DialogDemo.astro) | Simular retrasos. |
| `article` | [DialogArticle.astro](../src/components/DialogArticle.astro) | Leer el resumen de una guía. |
| `preview` | [DialogPreview.astro](../src/components/DialogPreview.astro) | Revisar y copiar un borrador. |
| `confirm` | [DialogConfirm.astro](../src/components/DialogConfirm.astro) | Confirmar antes de borrar o sustituir contenido. |
| `about` | [DialogAbout.astro](../src/components/DialogAbout.astro) | Consultar contadores de interacción de esta visita. |

**Si haces clic en el dibujo dentro del botón**, el evento puede empezar en el propio icono. `event.target.closest('button')` sube por la estructura hasta encontrar el botón. Un solo manejador puede atender muchos botones según tengan `data-open`, `data-close` o `data-talk`. Esta técnica se conoce como delegación de eventos.

**Si JavaScript está desactivado**, [noscript.css](../src/styles/noscript.css) muestra los detalles de servicios y oculta controles que necesitan programación. Se mantienen los enlaces a las páginas de lectura y el formulario HTML nativo. La demostración interactiva requiere JavaScript.

[Guía de JavaScript](GUIA-JAVASCRIPT.md) · [Volver al índice](#cómo-usar-esta-guía)

## 7. Cinco ejemplos de servicios

Abre [ServiceExamples.astro](../src/components/ServiceExamples.astro) junto a [service-examples.js](../src/scripts/service-examples.js). El primero define los controles que ves. El segundo conecta esos controles con el cálculo o la decisión que se ejecuta al pulsarlos.

| Servicio | Función | Acción para probar | Resultado esperado desde el inicio |
| --- | --- | --- | --- |
| Páginas web | `setupCabinPicker` | Elige tres huéspedes. | Recomienda Encino, con capacidad para cuatro. |
| Software a medida | `setupAgenda` | Elige las 10:30 para Ana. | Las 09:00 siguen ocupadas por Luis. Quedan dos horarios libres. |
| Automatización | `setupCashReport` | Corrige el corte de la mañana. | El total baja de $1,100 a $750 MXN al excluir un ticket repetido. |
| Conexión de sistemas | `setupShop` | Vende los dos termos seleccionados inicialmente. | Pedido 101, diez disponibles y dos por empacar. |
| Asesoría y soporte | `setupConsultation` | Elige 30 minutos al día. | Se muestran 10 horas en 20 días de trabajo. |

### La agenda y el inventario

La agenda usa un `Map`, una colección que permite buscar un valor mediante una clave. La clave es la hora y el valor es el nombre de quien la ocupó. `taken.has('09:00')` pregunta si la hora está ocupada. Para cambiar la reservación de Ana, `book` libera su horario anterior y registra el nuevo. La reserva inicial de Luis se mantiene.

En el inventario hay dos contadores. `orders` representa cuántas ventas se han realizado y `sold` cuántas unidades se vendieron. Una venta de dos termos incrementa el primero en uno y el segundo en dos. Las existencias se calculan siempre como `initialStock - sold`. Al llegar a cero, el botón para vender se deshabilita.

### Por qué cambia el total del corte

En [sales.js](../src/scripts/sales.js), `calculateSales` recorre los tickets. Un `Set` guarda los folios que ya aparecieron. Con la corrección activa, se excluye el importe de las apariciones posteriores y se conserva la fila para poder mostrarla marcada.

| Ticket del turno matutino | Importe | ¿Ya se había visto? | Acumulado corregido |
| --- | ---: | --- | ---: |
| A01 | $180 | No | $180 |
| A02 | $350 | No | $530 |
| A03 | $220 | No | $750 |
| A02 | $350 | Sí | $750 |

Con **Ver corte original** se vuelven a contar las cuatro filas. En el turno de la tarde se repite B01 y el total cambia de $1,310 a $890 MXN. La simulación considera válida la primera aparición de un folio. Un sistema real tendría que definir cómo trata sucursales, cancelaciones y correcciones.

### Bruma, una página dentro del portafolio

![Ilustración del proyecto Bruma con una cabaña iluminada entre pinos y montañas al atardecer.](../public/images/scene-3.webp)

*Esta ilustración identifica Bruma en Proyectos. La selección de huéspedes y la vista previa de estancia son controles programados por separado.*

- [bruma.ts](../src/data/bruma.ts) define las cabañas Pino y Encino, sus capacidades y los textos del ejemplo.
- La recomendación busca la **primera** cabaña que admite al grupo. El orden del catálogo influye en el resultado. La opción de abrir Bruma selecciona la cabaña recomendada antes de llevar el foco a su tarjeta.
- [cabins.js](../src/scripts/cabins.js) cambia `data-light` para indicar mañana, atardecer o noche. [bruma.css](../src/styles/demos/bruma.css) interpreta ese valor. El número de noches y la cabaña forman el resumen.
- Al cambiar noches o cabaña, el resumen anterior se limpia. La vista previa es una simulación y no registra una reserva.

## 8. El mapa y las alertas

![Miniatura azul del proyecto de alertas con puntos luminosos y rutas conectadas.](../public/images/alertas-preview-movil.webp)

*La tarjeta de Proyectos usa esta imagen en su variante pequeña. Cuando abres la demo, el programa dibuja un mapa interactivo con datos ficticios. Cambiar esta miniatura solo altera la presentación de la tarjeta y de las vistas que la reutilizan.*

### Del folio a la hora de llegada

En [shipments.js](../src/scripts/shipments.js) hay dos listas. `orders` contiene el trayecto y la hora comprometida. `schedules` contiene la hora estimada y el estado de entrega. Sus filas llegan en distinto orden. Observa el mismo pedido en ambas.

```js
// Las dos filas del catálogo, aquí con nombres para leerlas por separado
const pedido = ['107', 'Monterrey', 'Santa Catarina', 615];
const horario = ['107', 625, false];
```

`joinSchedules` usa el folio `107` como clave. Si uniera la primera fila de cada lista por posición, asignaría al pedido 104 el horario del 107. El código comprueba duplicados e informa si falta el horario de un pedido. Una vez unidos los registros, `createShipment` construye un objeto modificable para la simulación.

Los tiempos representan minutos desde medianoche. **615** equivale a 10 horas y 15 minutos. **625** equivale a las 10:25. La llegada estimada supera a la acordada por diez minutos. `Math.max(0, eta - due)` evita que llegar temprano aparezca como retraso negativo.

### Cuándo se enciende un aviso

```js
export function exceedsLimit(shipment, threshold) {
  return !shipment.done && shipment.late > threshold;
}
```

`!` invierte un valor lógico. `!shipment.done` significa que sigue pendiente. `&&` exige que se cumplan las dos condiciones. `>` exige superar el límite. Si el retraso y el límite son idénticos, el resultado es `false`.

```mermaid
flowchart TD
    A["Leer pedido y límite"] --> B{"¿Está entregado?"}
    B -->|Sí| F["Sin aviso"]
    B -->|No| D{"¿Modo manual?"}
    D -->|Sí| E{"¿Ya se revisó?"}
    E -->|No| H["Pendiente de revisión"]
    E -->|Sí| C{"¿Supera el límite?"}
    D -->|No| C
    C -->|No| F
    C -->|Sí| G["Aviso activo"]
```

El diagrama describe lo que ve el visitante. `hasActiveAlert` combina la regla de retraso con la revisión manual. Mientras falte esa revisión, `statusLabel` muestra *Por revisar* para el pedido pendiente.

**Prueba con el estado inicial.** Pulsa **Reiniciar**, deja el modo automático y cambia únicamente el límite. De los seis pedidos, el 105 llega 30 minutos tarde y el 107 llega 10 minutos tarde. Los otros cuatro no generan avisos.

| Límite | Pedidos con aviso | Cantidad | Por qué |
| ---: | --- | ---: | --- |
| 5 min | MTY-105 y MTY-107 | 2 | Tanto 30 como 10 superan 5. |
| 10 min | MTY-105 | 1 | El 107 iguala el límite. |
| 15 min | MTY-105 | 1 | Solo 30 supera 15. |
| 30 min | Ninguno | 0 | El 105 iguala el límite. |

### Tráfico y desvío paso a paso

Reinicia la demo y mantén MTY-107 seleccionado con un límite de 15 minutos. Ejecuta las acciones de la tabla en orden. La última columna habla solo de ese pedido.

| Acción | Llegada | Retraso | ¿Aviso para MTY-107? |
| --- | --- | ---: | --- |
| Estado inicial | 10:25 | 10 min | No |
| Activa Tráfico | 10:40 | 25 min | Sí |
| Activa también Otra ruta | 10:30 | 15 min | No |
| Desactiva Tráfico y conserva Otra ruta | 10:15 | 0 min | No |
| Desactiva Otra ruta | 10:25 | 10 min | No |

`toggleRoute` vuelve a calcular desde la estimación base, suma 15 por tráfico y resta 10 por desvío. Además, esta demo fija las 10:15 como hora de llegada más temprana al ajustar la ruta. Pulsar dos veces el mismo cambio revierte su efecto. El otro pedido con aviso sigue contando en el total.

### Qué archivo hace cada trabajo

| Fuente | Responsabilidad |
| --- | --- |
| [DialogDemo.astro](../src/components/DialogDemo.astro) | Define el selector, el límite de 0 a 45 minutos, los botones, el mapa y la tabla. |
| [alerts.js](../src/scripts/alerts.js) | Mantiene selección, modo, filtros y revisiones. Actualiza cantidades y mensajes. |
| [shipments.js](../src/scripts/shipments.js) | Calcula retrasos y decide si un pedido cumple la regla. |
| [map-base.js](../src/scripts/map-base.js) | Pinta el fondo y aporta las posiciones de las ciudades. |
| [routes.js](../src/scripts/routes.js) | Mide los tramos y coloca las unidades sobre recorridos normales o alternos. |
| [alert-map.js](../src/scripts/alert-map.js) | Coordina el dibujo, la entrada del mapa y los controles superpuestos. |

En modo manual, cambiar el límite borra las revisiones anteriores. Cambiar una ruta invalida la revisión de ese pedido. Los filtros limitan las filas visibles sin cambiar el pedido seleccionado. **Reiniciar** restaura el estado y limpia los filtros. Cerrar y reabrir el diálogo conserva el estado de la visita.

> **Dos formas de relacionar datos.** Los horarios se relacionan con los pedidos por folio. La geometría de las rutas se relaciona con la lista de pedidos por posición. Si reordenas `orders`, revisa también las rutas normales y alternativas.

[Volver al índice](#cómo-usar-esta-guía)

## 9. Qué ocurre con el mensaje

[Contacto.astro](../src/components/Contacto.astro) crea el formulario. [inquiry.js](../src/scripts/inquiry.js) comprueba valores y prepara el texto. [contact.js](../src/scripts/contact.js) conecta los botones, el borrador y la petición de envío.

| Acción | Qué necesita | Qué hace |
| --- | --- | --- |
| Usar ejemplo | Un tema o la opción general | Propone un texto. Pide confirmación si reemplazaría un mensaje propio. |
| Revisar mensaje | Una idea con contenido | `buildDraft` reúne el texto y los campos no vacíos en una vista previa local. |
| Copiar | Un borrador abierto | Intenta usar el portapapeles. Si falla, deja el texto seleccionado para copiarlo a mano. |
| Limpiar | Datos escritos y confirmación | Restablece los campos, el borrador y los mensajes de ayuda. |
| Solicitar consulta | Datos válidos y un formulario procesado por el proveedor para el envío con JavaScript | Intenta transmitir la solicitud y muestra el resultado. |

### Qué se valida

Nombre, correo, servicio y descripción son obligatorios para enviar. Empresa, WhatsApp y presupuesto son opcionales. Un teléfono escrito debe contener entre 7 y 15 dígitos y respetar el formato admitido. El presupuesto acepta ejemplos como `25000`, `25,000` y `25000.50`. Los espacios solos no satisfacen un campo obligatorio.

Un atributo `id` ayuda a localizar un control y a conectarlo con su etiqueta. `name` es la clave con la que viaja su valor. Por ejemplo, el campo de la descripción tiene `id="idea"` y `name="proyecto"`. Al detectar un problema, el programa marca el control con `aria-invalid` y lleva el foco al primer campo incorrecto.

### Recorrido del envío con JavaScript

```mermaid
flowchart TD
    A["Solicitar consulta"] --> B{"¿Ya se está enviando?"}
    B -->|Sí| C["Evitar una segunda petición"]
    B -->|No| D{"¿Campos válidos?"}
    D -->|No| E["Mostrar errores y enfocar el primero"]
    D -->|Sí| F{"¿Coincide form-name con el formulario?"}
    F -->|No| G["Ofrecer revisión y copia local"]
    F -->|Sí| H["Enviar datos mediante POST"]
    H --> I{"¿Respuesta satisfactoria?"}
    I -->|Sí| J["Limpiar y confirmar"]
    I -->|Error o espera agotada| K["Conservar los campos para reintentar"]
```

La función crea `FormData` **antes** de deshabilitar los campos, ya que un control deshabilitado se omite al recopilar los datos. Comprueba la marca `form-name` que espera de Netlify, prepara el cuerpo del mensaje y usa `fetch` para hacer un `POST` a `/`. El límite de espera es de 20 segundos. Al terminar, `finally` vuelve a habilitar los controles.

En el servidor local normal falta la marca que incorpora Netlify. Esto evita presentar como envío exitoso una respuesta genérica de un servidor estático. Con JavaScript desactivado interviene el envío nativo del navegador y no se ejecuta esta protección de `contact.js`.

**Práctica local.** Escribe únicamente «Necesito organizar mis citas» y pulsa **Revisar mensaje**. La vista previa puede funcionar sin datos personales. Para comprobar respuestas de envío simuladas usa `npm.cmd run test:contact` después de compilar. La confirmación de la interfaz y la llegada de un correo al destinatario son comprobaciones distintas.

El borrador se mantiene en los controles de la página abierta. Si falla la petición, el programa conserva los campos. Para guardar tu mensaje antes de cerrar o recargar la pestaña, cópialo. La posición de lectura que recuerda `head.js` cumple otra función.

## 10. Cómo se dibuja la escena

Si es tu primera vez con gráficos, comienza por una observación. El cerro, el planeta, el polvo orbital y las letras tienen movimientos distintos. El navegador puede tratarlos por separado porque la portada usa varias capas. Un `canvas` es una superficie de dibujo que el programa actualiza. El título y los enlaces siguen siendo elementos HTML que puedes seleccionar o enfocar.

### Dos imágenes que cubren la espera

| Primer fotograma | Respaldo de la esfera |
| --- | --- |
| ![Planeta pequeño con el brillo y los anillos ya incluidos.](../src/styles/planet-first-frame.webp) | ![Esfera azul iluminada desde arriba a la izquierda y sin anillos.](../src/styles/planet-surface.webp) |
| `planet-first-frame.webp` muestra una composición mientras llega el primer dibujo. | `planet-surface.webp` cubre la espera de la textura. Los anillos se pueden dibujar por separado. |

[opening.css](../src/styles/animations/opening.css) incorpora estos recursos mediante `?inline`. Cuando el ciclo produce el primer dibujo, agrega `planetPainted` al elemento raíz y se retira el cartel inicial. La imagen que el motor usa para calcular el aspecto de la superficie en rotación es [planet-texture.webp](../public/images/planet-texture.webp). Distinguirlas ayuda si el planeta se ve bien al abrir y cambia después de un instante.

### La bienvenida y la letra O

En la primera visita, [head.js](../src/scripts/head.js) muestra la bienvenida y guarda `nithos:intro:v1` en `localStorage`; en visitas y recargas posteriores ya no se repite y la posición de lectura se restaura directo. Entrar directamente a `/#contacto` o tener activada la preferencia de movimiento reducido también evita la intro. **Repetir intro** en el pie la muestra otra vez a petición. [intro.js](../src/scripts/intro.js) mide el nombre y la posición final de la portada, obtiene puntos de las letras y prepara el desplazamiento de las partículas.

La función `introTimeline` de [geometry.js](../src/scripts/geometry.js) calcula varios avances simultáneos. Los tiempos son segundos desde el inicio de la animación. Los intervalos se superponen.

| Tiempo | Qué cambia en la bienvenida animada |
| --- | --- |
| 0 a 1.04 s | El nombre permanece legible y el planeta ocupa la posición de la O. |
| 0.75 a 2.34 s | Aparece gradualmente el paisaje. |
| 1.04 a 1.46 s | Las letras pierden opacidad durante la transición a partículas. |
| 1.10 a 2.70 s | La cámara viaja desde el nombre hasta la posición del planeta en la portada. |
| 1.58 a 2.20 s | Se revela la cabecera. |
| 1.67 a 2.27 s | Aparecen el título y las acciones principales. |
| A partir de 2.70 s | Termina la bienvenida y vuelve a usarse la cámara habitual. |

`easeBetween` de [math.js](../src/scripts/math.js) transforma un intervalo de tiempo en un valor de 0 a 1 que empieza y termina suavemente. `lerp` calcula una posición entre dos extremos. Si algo viaja de 100 a 300 píxeles, con avance 0.5 estará en 200. La cámara aplica esta idea a más de una medida a la vez.

Durante la bienvenida, **Esc**, la rueda, un desplazamiento táctil o **Saltar intro** permiten continuar. **Repetir intro**, en el pie, vuelve al principio y llama a `startIntro`. Si se había pausado la escena, esa acción también reactiva el movimiento.

### Cómo se consigue profundidad

En [Inicio.astro](../src/components/Inicio.astro), los lienzos se colocan en un orden deliberado. La zona de control `#spin` permite arrastrar el planeta o girarlo con el teclado.

| Capa | Qué aporta |
| --- | --- |
| `#sky` y fondos | Cielo de la portada y atmósfera de fondo. |
| `#rear` | Arcos y partículas que pasan por detrás, además de otros efectos del cielo. |
| `#sphere` o `#surface` | Esfera dibujada por Canvas 2D o WebGL. Su cuerpo oculta lo que queda detrás. |
| `#front` | Arcos, reflejos y partículas que pasan por delante. |
| `#valley` | Imagen independiente del paisaje. |
| `#bridge` | Recorrido luminoso que conecta el anillo y el cerro con Servicios. Se ubica en `index.astro`. |

[camera.js](../src/scripts/scene/camera.js) proyecta un círculo inclinado sobre la pantalla. Desde ese punto de vista el círculo se ve como una elipse. `x` e `y` indican dónde dibujar y `z` distingue el lado cercano del lejano. [rings.js](../src/scripts/scene/rings.js) separa los arcos y el polvo entre las superficies trasera y delantera. [planet.js](../src/scripts/scene/planet.js) reúne el resultado para los dos anillos.

### Qué motor se encarga de la esfera

WebGL 2 permite hacer cálculos gráficos en la GPU, el procesador especializado en gráficos. Un *shader* es un programa que participa en esos cálculos, por ejemplo para obtener el color de cada punto visible de la esfera. Un *worker* es un programa separado que puede asumir parte del trabajo para dejar libre el hilo principal que atiende los controles.

```mermaid
flowchart TD
    A["Textura disponible"] --> B{"¿Inicio en bajo detalle?"}
    B -->|Sí| C["Canvas 2D"]
    B -->|No| D{"¿Puede transferir el lienzo y usar worker?"}
    D -->|Sí y sin full| E["Intentar WebGL en worker"]
    D -->|No o con full| F["Intentar WebGL local"]
    E -->|Primer dibujo| G["Mostrar superficie WebGL"]
    F -->|Primer dibujo| G
    F -->|WebGL no disponible| C
    E -->|Fallo tras la transferencia| C
```

[surface.js](../src/scripts/scene/surface.js) toma la decisión. Si el navegador no permite crear el worker, todavía puede intentar el motor local. Si el lienzo ya se transfirió y falla el worker, hay un segundo lienzo disponible. Si la textura no llega a cargarse, queda la imagen de respaldo.

- [webgl.js](../src/scripts/webgl.js) prepara el programa gráfico y la textura.
- [planet.worker.js](../src/scripts/planet.worker.js) recibe el lienzo y los datos de dibujo. Si está ocupado, el controlador conserva la posición más reciente para evitar acumular trabajo desactualizado.
- [canvas-surface.js](../src/scripts/canvas-surface.js) ofrece la alternativa con Canvas 2D.

**Comparación local.** Prueba `/`, `/?lite` y `/?full` con el mismo tamaño de ventana. `lite` inicia con detalle reducido. `full` evita el worker, pero respeta el nivel de detalle del equipo y la disponibilidad de WebGL. Para observar qué superficie está visible, inspecciona el atributo `hidden` de `#sphere` y `#surface` después del primer dibujo.

### Un fotograma explicado

Un **fotograma** es una imagen de una secuencia. En [loop.js](../src/scripts/scene/loop.js), `requestAnimationFrame(renderFrame)` pide al navegador una oportunidad para actualizar el dibujo antes de repintar. El tiempo transcurrido permite calcular el movimiento aunque varíe la cantidad de cuadros que el dispositivo pueda dibujar.

```mermaid
flowchart TD
    A["Solicitud de fotograma"] --> B{"¿Pestaña visible?"}
    B -->|No| C["Esperar a que vuelva"]
    C -->|Vuelve| A
    B -->|Sí| D["Actualizar medidas pendientes"]
    D --> E{"¿Hay diálogo abierto?"}
    E -->|No| F["Actualizar escenas visibles"]
    E -->|Mapa| G["Actualizar mapa"]
    E -->|Otro diálogo| H["Esperar un cambio"]
    F --> I{"¿Movimiento activo?"}
    G --> I
    I -->|Sí| A
    I -->|No| H
    H -->|Cambio que requiere dibujo| A
```

Tres indicadores de [state.js](../src/scripts/scene/state.js) evitan repetir trabajo. `layoutDirty` señala que hay que medir de nuevo. `scrollDirty` indica que cambió el desplazamiento. `dirty` solicita un nuevo dibujo aunque haya pausa. Por eso se puede mover el planeta con las flechas después de pausar. El ciclo también limita los saltos de tiempo y puede reducir detalle tras varios fotogramas lentos.

### Del movimiento del dedo al ángulo de giro

En [controls.js](../src/scripts/scene/controls.js), `deltaX` mide el avance horizontal desde la última posición. La rotación acumulada se actualiza así.

```js
state.rotation += (deltaX * 1.16) / planetRadius;
```

Si avanzas 100 píxeles con radio de 250, sumas 0.464 radianes, aproximadamente 26.6°. El signo cambia al mover el dedo en sentido contrario. Cada flecha modifica el ángulo en 15°. `TAU` representa una vuelta completa en radianes. La velocidad base `TAU / 64` equivale a una vuelta cada 64 segundos de animación normal. Al soltar el planeta, `advanceOrbit` reduce poco a poco la velocidad adicional del arrastre.

### Dónde buscar los demás efectos

| Efecto | Cómo se produce | Fuente |
| --- | --- | --- |
| Ajuste al tamaño de pantalla | Se mide la portada, se localiza el texto y se adapta la resolución de los lienzos. | [layout.js](../src/scripts/scene/layout.js) · [canvas.js](../src/scripts/scene/canvas.js) |
| Polvo, estrellas y meteoros | Las partículas parten de secuencias reproducibles. Los meteoros tienen instantes de aparición definidos. | [particles.js](../src/scripts/scene/particles.js) · [sky.js](../src/scripts/scene/sky.js) |
| Luz sobre el cerro | `ridgeHeight` calcula alturas entre puntos del perfil. El dibujo transforma esas coordenadas al tamaño de la imagen. | [geometry.js](../src/scripts/geometry.js) · [trail.js](../src/scripts/scene/trail.js) |
| Entrada de secciones | El desplazamiento se traduce en valores como `--entry`, cambios de opacidad y recortes. | [scroll.js](../src/scripts/scene/scroll.js) |
| Figura sobre los servicios | El dibujo recibe la clave del servicio elegido. | [hologram.js](../src/scripts/hologram.js) |
| Manos de luz en Contacto | Los trazos se convierten en puntos. El sitio puede prepararlos en pequeños intervalos y dibujarlos al acercarse a Contacto. | [hand-paths.js](../src/scripts/hand-paths.js) · [hand-geometry.js](../src/scripts/hand-geometry.js) · [hands.js](../src/scripts/hands.js) |
| Música y respuesta sonora | Los dos controles comparten estado. La primera activación prepara el audio, los cambios de sección ajustan el volumen y ocultar la pestaña inicia la suspensión. | [SoundButton.astro](../src/components/SoundButton.astro) · [audio.js](../src/scripts/audio.js) |

Si sustituyes la imagen del cerro por otra con una silueta diferente, tendrás que revisar también `ridgePoints`. El trazo se guía por coordenadas guardadas y no detecta las montañas automáticamente.

[Guía de animaciones](GUIA-ANIMACIONES.md) · [Volver al índice](#cómo-usar-esta-guía)

## 11. Las doce páginas del sitio

Una sección y una página se distinguen en la propia dirección. `/#blog` muestra la sección de la portada. `/blog/` solicita el índice independiente. Al contar las páginas HTML de la versión 1.1.0 obtenemos una portada, cinco servicios, dos proyectos, un índice del blog y tres artículos.

| Grupo | Fuente | Resultado |
| --- | --- | --- |
| Portada | [index.astro](../src/pages/index.astro) | `/` con sus seis secciones. |
| Servicios | [services.json](../src/data/services.json) | Las cinco direcciones de la tabla del [capítulo 4](#4-del-catálogo-al-formulario). |
| Proyectos | [projects.json](../src/data/projects.json) | `/proyectos/bruma/` y `/proyectos/alertas-de-retrasos/`. |
| Índice del blog | [blog.astro](../src/pages/blog.astro) | `/blog/`. |
| Artículos | [articles.json](../src/data/articles.json) | `/blog/que-busca-un-cliente-en-tu-sitio-web/`, `/blog/que-tarea-automatizar-primero/` y `/blog/cuando-activar-alertas-de-retraso/`. |

### Cómo salen diez páginas de una plantilla

[pages.ts](../src/data/pages.ts) convierte los tres catálogos en una lista común. Cada elemento declara su tipo, dirección, título, descripción, secciones y destino de la acción. El archivo [de rutas dinámicas](../src/pages/%5B...path%5D.astro) se llama `[...path].astro`. Los tres puntos permiten abarcar tanto un nivel, como `desarrollo-web`, como varios, por ejemplo `proyectos/bruma`.

```ts
export function getStaticPaths() {
  return pages.map(page => ({
    params: { path: page.path.slice(1, -1) },
    props: { page },
  }));
}
```

`params` indica qué ruta debe crear Astro. `slice(1, -1)` quita la primera y la última barra de una dirección como `/desarrollo-web/`. `props` lleva el contenido de esa ficha. Si al agregar una dirección olvidas la barra final, la misma operación cortará la última letra.

```mermaid
flowchart TD
    A["Servicios"] --> D["pages.ts"]
    B["Proyectos"] --> D
    C["Artículos"] --> D
    D --> E["getStaticPaths"]
    E --> F["Diez fichas y guías"]
    F --> G["Plantilla Reading"]
    H["Índice del blog"] --> G
    D --> I["Lista de rutas con portada e índice"]
    I --> J["sitemap.xml"]
```

[Reading.astro](../src/layouts/Reading.astro) proporciona la cabecera, las migas de pan, el título y el pie. La etiqueta `<slot />` indica dónde insertar el contenido particular. La plantilla importa estilos de lectura y prescinde del motor interactivo de la portada.

![Ilustración vertical del planeta con anillos sobre la ciudad que acompaña las páginas de lectura.](../public/images/orbita.webp)

*Busca `orbitArt` dentro de Reading.astro. Las fichas de proyecto muestran su propia imagen. Las demás páginas que usan esta plantilla pueden mostrar la ilustración de arriba.*

### Blog, recomendaciones y regreso a la portada

Al pulsar una tarjeta breve de Blog, [articles.js](../src/scripts/articles.js) busca una plantilla con el mismo identificador y copia su contenido al diálogo. `cloneNode(true)` conserva el original para abrirlo otra vez. **Guía completa** lleva a una dirección independiente. La página completa reúne `sections` y `details`.

Los enlaces relacionados se calculan al compilar. Un tema compartido, como `web`, puede relacionar el servicio de páginas web con Bruma. La guía de alertas usa el identificador de diálogo `demo` para volver a la simulación. Al llegar a Proyectos, `main.js` busca el botón publicado que coincide con el parámetro de la dirección. Así puede devolverle el foco cuando se cierre la demo.

### Qué prepara el sitio para buscadores y redes

**SEO** reúne las decisiones que ayudan a que un buscador descubra y entienda las páginas. En este proyecto puedes examinar qué se declara leyendo el código fuente de una ficha.

| Elemento | Pregunta que responde |
| --- | --- |
| `title` y `description` | ¿Cómo se llama esta página y de qué trata? |
| `canonical` | ¿Qué dirección principal se quiere identificar, sin parámetros de la demo ni anclas? |
| `og:title`, `og:description` y `og:image` | ¿Qué título, texto e imagen se proponen al compartir un enlace? |
| JSON-LD | ¿El contenido describe una organización, un servicio, un proyecto o un artículo? |
| [sitemap.xml.ts](../src/pages/sitemap.xml.ts) | ¿Qué direcciones incluye el mapa del sitio? |
| [robots.txt.ts](../src/pages/robots.txt.ts) | ¿Qué acceso se declara a los rastreadores y dónde está el mapa? |

[astro.config.mjs](../astro.config.mjs) fija el origen canónico en `https://nithos.com.mx` y solo lo cambia si se define `NITHOS_SITE_URL`; deliberadamente ignora `URL`/`DEPLOY_URL` de Netlify para que ningún subdominio `*.netlify.app` llegue a sitemap, robots o canonical. [Seo.astro](../src/components/Seo.astro) combina la compilación de producción con la decisión de indexación tomada a partir de `CONTEXT`. Una compilación sin `CONTEXT` puede permitir indexación. Una vista previa de Netlify con contexto distinto de `production` emite `noindex,follow`. El servidor de desarrollo y la vista previa local de archivos ya compilados pueden mostrar etiquetas diferentes.

**Compruébalo.** Abre el código fuente de una ficha y busca `canonical`. Compáralo con la entrada de `/sitemap.xml` y la dirección de `/robots.txt`. Si el dominio cambia, revisa el origen de compilación y vuelve a generar el sitio. Estas etiquetas describen la intención del proyecto. La presencia efectiva en los resultados se comprueba aparte.

[Volver al índice](#cómo-usar-esta-guía)

## 12. Taller de mantenimiento

### Ejercicio guiado. Cambiar una frase y comprobar su alcance

Trabaja sobre tu copia local. El objetivo es cambiar una sola propiedad y descubrir qué partes de la interfaz dependen de ella. Si el archivo ya tiene cambios tuyos, guarda su contenido antes de comenzar.

1. Abre [services.json](../src/data/services.json). Busca `"topic": "app"` y localiza el campo `subtitle` del mismo objeto.
2. Sustituye temporalmente `Organiza citas, ventas e inventario.` por `Consulta los horarios libres de tu equipo.`. Conserva las comillas y la coma.
3. Guarda y abre `/#svc1` en una ventana amplia. Debes encontrar el nuevo subtítulo. Comprueba también el servicio abierto en móvil.
4. Pulsa **Conocer más**. El encabezado de la ficha sigue siendo *Software a medida en Monterrey* porque usa `heading`. La opción del formulario conserva el valor `app` y el texto de `label`.
5. En la terminal ejecuta `git diff -- src/data/services.json`. Identifica las líneas anterior y nueva. Repón únicamente tu frase original y vuelve a revisar la diferencia.

**Qué aprendiste.** Un servicio tiene distintos textos para distintas funciones. Puedes cambiar el subtítulo de una tarjeta sin cambiar su dirección, su ejemplo ni la opción que aparece en el formulario.

### Ejercicio de depuración. Observar el clic sin modificar la página

En el navegador local, abre las herramientas de desarrollo con **F12**. En *Elementos* busca `#svc1` y localiza el contenedor `.choice`. Alterna entre dos servicios. Observa cómo cambian `aria-expanded`, la clase `active` y el atributo `hidden` del panel.

En *Consola* puedes consultar el estado actual con estas expresiones de solo lectura. Úsalas en la portada una vez que haya terminado de cargar.

```js
document.querySelector('#svc1').getAttribute('aria-expanded')
document.querySelector('#explain1').hidden
document.querySelector('#serviceVisual').parentElement.className
```

Con Software a medida abierto, la primera expresión devuelve la cadena `"true"` y la segunda el valor lógico `false`. La tercera muestra las clases del contenedor. Reduce el ancho con la tarjeta abierta. En escritorio el padre es `.serve` y en pantalla compacta es la fila elegida.

Para detener la ejecución paso a paso, busca `selectService` en *Fuentes*, pulsa el número de línea donde se asigna `selectedService = index` y elige otra tarjeta. Ese punto de interrupción permite comparar el estado anterior con el índice solicitado. Reanuda la ejecución y retira el punto al terminar.

### Si el cambio es más grande

| Cambio | Qué revisar antes de darlo por terminado |
| --- | --- |
| Nuevo servicio interactivo | Agrega el registro, su `topic`, icono y página. Conecta el panel de [ServiceExamples.astro](../src/components/ServiceExamples.astro), su comportamiento y el dibujo correspondiente. Prueba el formulario, el pie, los enlaces y las pruebas que esperan cinco servicios. |
| Reordenar servicios | Los identificadores `svc0`, `svc1` y siguientes dependen del orden. Comprueba a qué opción llegarán los enlaces guardados. |
| Nuevo proyecto | Revisa `path`, `dialog`, `variant`, imágenes, medidas y texto alternativo. Si requiere otra demo, crea su diálogo, enlázalo en la portada y prueba el retorno de foco. |
| Nuevo artículo | Dale un `id` y un `path` únicos. Revisa el resumen, la lectura completa, los enlaces relacionados y el destino de la acción. |
| Nueva sección | Coordina el componente, `index.astro`, [navigation.ts](../src/data/navigation.ts), estilos, desplazamiento y navegación por teclado. |
| Nueva red social | [SocialLinks.astro](../src/components/SocialLinks.astro) descarta las entradas con dirección vacía. Comprueba que el enlace oficial abre el perfil previsto. |
| Nueva fuente | Revisa `@font-face`, las precargas en `index.astro`, [las licencias](../public/fonts/LICENCIAS.txt) y las medidas del título y la intro. |

En [mantenimiento](GUIA-MANTENIMIENTO.md) encontrarás ejemplos adicionales de cambios y comparación visual.

## 13. Pruebas y diagnóstico

### Elegir una comprobación

Antes de compartir una modificación del sitio, la comprobación básica del proyecto es la siguiente.

```powershell
npm.cmd run verify
```

Esta tarea encadena tres pasos. Si uno falla, los siguientes quedan pendientes.

```mermaid
flowchart TD
    A["npm run verify"] --> B{"¿Compila con build?"}
    B -->|No| C["Revisar el primer error de compilación"]
    B -->|Sí| D{"¿Pasan las pruebas de Node?"}
    D -->|No| E["Comparar resultado esperado y obtenido"]
    D -->|Sí| F{"¿Pasa astro check?"}
    F -->|No| G["Revisar el diagnóstico de tipos o componentes"]
    F -->|Sí| H["Probar en navegador la parte modificada"]
```

| Comando | Para qué sirve | Qué conviene recordar |
| --- | --- | --- |
| `npm.cmd run dev` | Trabajar con los archivos fuente. | Los cambios se reflejan durante el desarrollo. |
| `npm.cmd run build` | Regenerar `dist/`. | Hazlo antes de las pruebas que leen el resultado compilado. |
| `npm.cmd test` | Ejecutar [test.mjs](../scripts/test.mjs), [models.test.mjs](../scripts/models.test.mjs) y [seo.test.mjs](../scripts/seo.test.mjs). | Incluye reglas de negocio simuladas, HTML, datos, enlaces y metadatos. |
| `npm.cmd run check` | Revisar diagnósticos de Astro y TypeScript. | Ayuda a descubrir propiedades ausentes o incompatibles. |
| `npm.cmd run preview` | Servir localmente la última compilación. | Si ves una versión anterior, vuelve a compilar. |

Los recorridos de navegador requieren un Chromium compatible con Playwright. El [README](../README.md) explica cómo elegir el navegador. Ejecuta las pruebas pertinentes después de compilar. `verify` cubre la comprobación básica y deja estos recorridos como tareas separadas.

| Qué cambiaste | Comando de navegador | Qué observar |
| --- | --- | --- |
| Agenda, corte, inventario o asesoría | `npm.cmd run test:services` | Estados, acciones y adaptación a varios anchos. |
| Validación y solicitudes | `npm.cmd run test:contact` | Pruebas locales con respuestas simuladas de éxito y error. |
| Rutas y fichas | `npm.cmd run test:seo` | Enlaces, lectura sin JavaScript y regreso a la portada. |
| Teclado, diálogos y dibujo | `npm.cmd run test:interaction` | Foco, giro y alternativas gráficas. |
| Primer dibujo o paisaje | `npm.cmd run test:paint` y `npm.cmd run test:city` | Imágenes de respaldo, paisaje y orientación. |
| Desplazamiento o distribución | `npm.cmd run test:scroll` y `npm.cmd run test:views` | Movimiento de las miniaturas y vistas por resolución. |
| Recorrido general | `npm.cmd run test:browser` | Bienvenida, navegación, sonido, pausa y demos. |

### Cuando algo falla

Comienza por reproducir el problema con una acción concreta. Anota la dirección, el tamaño de la ventana, lo que hiciste y lo que esperabas. En el navegador, *Elementos* muestra el HTML actual, *Estilos* las reglas aplicadas, *Consola* los errores y *Red* las solicitudes de archivos.

| Síntoma | Primera comprobación | Siguiente archivo o paso |
| --- | --- | --- |
| npm no encuentra `package.json` | Verifica la carpeta abierta. | Vuelve a la raíz que contiene `src`, `public` y `package.json`. |
| Una frase sigue igual | Identifica si estás viendo tarjeta, ficha o formulario. | Compara `title`, `subtitle`, `heading` y `label`. Si usas `preview`, recompila. |
| La tarjeta abre el ejemplo equivocado | Compara `topic`, `data-talk` y `data-example`. | Revisa `placeExample` y el orden de los servicios. |
| El CSS funciona en escritorio pero falla en móvil | Busca la declaración ganadora con el ancho y la orientación reales. | Revisa las reglas `@media` de la sección y la condición `compactScreen` de `main.js`. |
| Se ve una imagen del planeta pero no gira | Comprueba pausa, movimiento reducido, consola y descarga de la textura. | Compara `/?lite` con `/?full` y revisa `surface.js`. |
| La luz pasa fuera de la montaña | Comprueba el tamaño y la posición de `#valley`. | Compara `ridgePoints` con la imagen y las escalas de `layout.js`. |
| Hay menos avisos de los esperados | Revisa modo, entregados, límite estricto y revisiones. | Quita filtros, reinicia y repite la tabla del [capítulo 8](#8-el-mapa-y-las-alertas). |
| Una consulta local ofrece copiar el texto | Comprueba si el HTML contiene la marca `form-name` de Netlify. | Es esperable en local. Usa la prueba simulada de Contacto. |
| Un enlace abre un dominio inesperado | Mira la etiqueta canónica y el mapa del sitio. | Comprueba que `NITHOS_SITE_URL` no esté definida con otro origen en [astro.config.mjs](../astro.config.mjs). |

### Qué se publica

[netlify.toml](../netlify.toml) indica que el proveedor ejecuta `npm run build` y sirve `dist/`. El repositorio conserva también las fuentes, las pruebas y la documentación. Este manual se lee en GitHub. Guardarlo en `docs/` no añade una sección al menú de la web.

Antes de compartir tu trabajo, `git status --short` muestra qué archivos cambiaron. `git diff` permite revisar cambios pendientes en archivos ya rastreados y `git diff --cached` muestra los cambios preparados para el siguiente commit. Comprueba por separado los archivos nuevos y conserva los cambios ajenos a tu ejercicio.

## 14. Glosario y autoevaluación

| Término | Significado dentro de este proyecto |
| --- | --- |
| Repositorio y commit | El repositorio conserva el proyecto y su historial. Un commit identifica una revisión concreta. |
| Componente | Pieza reutilizable, por ejemplo la tarjeta que muestra cada servicio. |
| Plantilla o layout | Estructura que varias páginas comparten. `Reading.astro` recibe el contenido de cada ficha. |
| Propiedad o prop | Dato que se entrega a un componente, como un servicio y su posición. |
| JSON | Formato de texto con listas y objetos. Aquí conserva los catálogos. |
| TypeScript | Permite describir los tipos de datos esperados mientras se desarrolla. |
| HTML y DOM | El HTML describe el documento. El DOM es la estructura que el navegador crea y puede modificar. |
| Selector CSS | Expresión que identifica a qué elementos aplicar una regla. `#svc1` busca un identificador y `.choice` una clase. |
| Evento y controlador | El evento comunica una acción. El controlador decide cómo responder. |
| Estado | Valores actuales, por ejemplo el servicio abierto o el límite de retraso. |
| Función pura | Calcula una salida utilizando sus entradas, sin cambiar la página ni los datos recibidos. `exceedsLimit` es un ejemplo. |
| Compilación | Proceso que prepara los archivos para publicar el sitio. |
| Ruta, parámetro y ancla | En `/?servicio=app#contacto`, la ruta es `/`, el parámetro es `servicio=app` y el ancla es `#contacto`. |
| Foco | Elemento que recibe las acciones del teclado. |
| Canvas, WebGL y worker | Superficie para dibujar, tecnología gráfica y programa que puede trabajar en paralelo, respectivamente. |
| POST | Tipo de petición que se utiliza aquí para transmitir un formulario. |

### Comprueba lo que entendiste

Intenta responder antes de desplegar cada solución.

<details>
<summary>1. Si modifico el título de la tarjeta, ¿por qué no cambia el encabezado de la ficha?</summary>

La tarjeta lee `title` y la ficha de servicio obtiene su título de `heading`. Ambos campos pertenecen al mismo objeto del catálogo. Busca la transformación en `servicePages` dentro de [pages.ts](../src/data/pages.ts).

</details>

<details>
<summary>2. ¿Cómo cambia el diseño del servicio al pulsarlo si no se recarga la página?</summary>

`selectService` actualiza la clase `active`, el atributo `aria-expanded` y la visibilidad de los detalles. CSS aplica las reglas que coinciden con el estado actual. El mismo panel de ejemplos puede moverse dentro del documento.

</details>

<details>
<summary>3. ¿Un retraso de exactamente 15 minutos activa un aviso con límite de 15?</summary>

No. La comparación es estricta. Con minutos enteros, un pedido pendiente empieza a superar ese límite a los 16 minutos. El modo manual exige además una revisión.

</details>

<details>
<summary>4. Si el planeta está en pausa, ¿por qué sigue respondiendo a las flechas?</summary>

El control cambia el ángulo y llama a `invalidate()`. La escena queda marcada para un nuevo dibujo aunque el movimiento continuo esté detenido.

</details>

<details>
<summary>5. ¿Qué demuestra que apareció el borrador de mi solicitud?</summary>

Que el navegador pudo preparar una vista previa. La transmisión ocurre al solicitar la consulta. La recepción efectiva depende también del servicio configurado y del destino de los avisos.

</details>

<details>
<summary>6. ¿Dónde investigarías si una guía se lee en la portada pero falla su dirección individual?</summary>

Primero revisaría `path` y sus barras en [articles.json](../src/data/articles.json). Después comprobaría `articlePages` en [pages.ts](../src/data/pages.ts), la generación mediante `getStaticPaths` y el HTML compilado. El diálogo de la portada utiliza además un `id` que puede seguir funcionando aunque la ruta tenga un error.

</details>

### Para continuar

- [Arquitectura](ARQUITECTURA.md) explica las responsabilidades y las dependencias entre módulos.
- [CSS](GUIA-CSS.md) y [JavaScript](GUIA-JAVASCRIPT.md) profundizan en reglas, eventos y depuración.
- [Animaciones](GUIA-ANIMACIONES.md) desarrolla las matemáticas y el dibujo de la escena.
- [Mantenimiento](GUIA-MANTENIMIENTO.md) reúne procedimientos de cambio y comprobación.
- [Refactorización](REFACTORIZACION.md) documenta decisiones y mediciones históricas. Contrasta las cifras con la versión y el equipo que estés evaluando.

**Práctica final.** Elige una interacción que aún no hayas estudiado. Localiza el control en un componente, identifica el dato que lee, sigue el evento hasta la función que cambia el estado y describe cómo se muestra el resultado. Antes de tocar código, decide qué acción comprobaría que el cambio salió bien.

[Volver al índice](#cómo-usar-esta-guía) · [Volver al repositorio](../README.md)
