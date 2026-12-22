# JavaScript de NITHOS, de la carga al primer clic

Si vienes de Angular, primero separa dos momentos. En este proyecto Astro ejecuta el frontmatter de cada componente para generar HTML. Cuando llega un clic, ese código ya terminó. La interacción la resuelven módulos JavaScript que trabajan con los nodos de la página. No hay un ciclo de detección de cambios de Angular.

## 1. Sigue la carga

1. Abre `src/pages/index.astro`. Entre los delimitadores `---` se importan componentes, hojas de estilo y dos archivos con `?raw`. Astro lee esos dos como texto durante la compilación.
2. El navegador ejecuta `src/scripts/head.js` al leer la cabecera. Este script se encapsula en una función que se ejecuta de inmediato. Decide si añade `arriving` al elemento `html` antes de que aparezca el cuerpo.
3. Se crea el DOM de las seis secciones y los diálogos. El reproductor tiene `data-src`, de modo que la música espera una elección del visitante.
4. El módulo al final de `index.astro` importa `src/scripts/main.js`. Las importaciones estáticas exponen funciones con nombre. Por ejemplo, `createServices` viene de `services.js`.
5. `main.js` crea los controladores, resuelve enlaces como `#svc2`, llama a `layout.measureLayout()` y arranca `surface.loadPlanet()`. La descarga de la textura avanza mientras se muestra el respaldo.
6. Los eventos posteriores cambian estado y piden un dibujo si hace falta. El reloj de `scene/loop.js` agrupa los cambios antes de pintar.

**Para comprobarlo** abre la pestaña Red con una ventana nueva. Busca el archivo de textura y el módulo compilado. El MP3 debe empezar a cargarse al activar el sonido. En desarrollo el navegador puede mostrar archivos separados que la compilación de producción agrupa.

## 2. Qué significa crear un controlador

`createServices(context)` declara `selectedService` y `preferredService` dentro de la función. Devuelve operaciones que todavía pueden leer esas variables. Esa memoria se llama **cierre**. La selección actual queda compartida por los manejadores creados juntos sin convertirse en una variable de `window`.

```js
// Versión abreviada del objeto que devuelve createServices
const selection = {
  get selectedService() { return selectedService; },
  get selectedTopic() { return topics[selectedService] ?? 'closed'; },
};
```

Un getter vuelve a consultar el dato en cada lectura. Si copiaras el número inicial en una constante de otro módulo, esa copia seguiría valiendo lo mismo después del siguiente clic. El reloj lee `services.selectedTopic` cuando dibuja el holograma.

`main.js` pasa a cada controlador un objeto con datos y funciones. Por ejemplo, `const startInquiry = (topic, text) => contact.startInquiry(topic, text)` guarda una función que se ejecutará más tarde. Cuando se crea todavía puede faltar `contact`. Invocarla en el constructor antes de declarar `contact` produciría un error. Por eso las conexiones se completan antes de empezar la interacción.

| Estado | Dueño | Duración |
| --- | --- | --- |
| Movimiento, posición, cámara y tamaño | `scene/state.js` | Documento actual |
| Servicio elegido y preferencia al girar la pantalla | `services.js` | Hasta cambiar selección o recargar |
| Cita, turno, inventario y asesoría | Cierres en `service-examples.js` | Siguen vivos mientras se alternan los paneles |
| Pedidos, filtros y revisiones | `alerts.js` y controles del diálogo | Reiniciar devuelve el escenario inicial |
| Idea y texto de ejemplo generado | `#idea` y `generatedDraft` en `contact.js` | Visita actual, con limpieza confirmada o respuesta satisfactoria |
| Sección y distancia de lectura | `head.js` | Historial y `sessionStorage` de la pestaña |
| Contadores de «Acerca del sitio» | `main.js` | Se reinician al recargar, sin enviar analítica |

## 3. Ejemplo completo de Servicios a Contacto

```mermaid
flowchart TD
  A["Clic en Software a medida"] --> B["selectService(1)"]
  B --> C["Actualizar aria-expanded y hidden"]
  C --> D["placeExample usa el tema app"]
  D --> E["Reservar una cita ficticia"]
  D --> F["Clic en Definir mi sistema"]
  F --> G["dialogs.js lee data-talk"]
  G --> H["startInquiry"]
  H --> I{"¿Hay texto propio?"}
  I -->|Sí| J["Conservar la idea"]
  I -->|No| K["Completar ejemplo del catálogo"]
  J --> L["Navegar a Contacto"]
  K --> L
```

La fila se genera en `ServiceChoice.astro`. El botón `#svc1` señala a `#explain1` mediante `aria-controls`. Al abrirlo, el controlador cambia `aria-expanded`, alterna la clase `active` y quita `hidden` del detalle. Apretar el mismo botón de nuevo usa el índice interno `-1` para cerrar el catálogo.

En móvil, `host.append(serviceVisual)` **mueve el nodo existente**. El navegador conserva los manejadores de los botones y el estado de la cita. Clonarlo aquí dejaría dos elementos con el mismo ID y uno de ellos carecería de los eventos registrados.

La simulación de agenda usa el DOM para presentar horas y disponibilidad. El ejemplo de caja delega en `calculateSales` de `sales.js`. Su regla acepta pares de folio e importe, mantiene el primero y marca las repeticiones cuando se solicita limpiar. Puedes probar el cálculo sin navegador.

```powershell
node --input-type=module -e "import { calculateSales, shifts } from './src/scripts/sales.js'; console.log(calculateSales(shifts[0], true))"
```

Espera un total de 750, un importe excluido de 350 y tres folios distintos. Cambia `true` por `false` y comprueba el total de 1100.

## 4. Eventos, foco y comunicación

- **Registro directo.** Cada botón de servicio conoce su índice. `services.js` lo enlaza a `selectService` una vez.
- **Delegación.** `dialogs.js` escucha clics en el documento. `event.target.closest('button')` encuentra el botón aunque hayas pulsado su icono. `data-open` identifica un diálogo, `data-close` solicita su cierre y `data-talk` inicia una consulta.
- **Evento personalizado.** Al cambiar de sección `navigation.js` emite `nithos:section` con el ID en `detail`. `audio.js` lo escucha y ajusta el volumen. La navegación no necesita conocer el mezclador.
- **Eventos de estado.** `matchMedia` observa cambios de movimiento reducido. `visibilitychange` permite suspender el dibujo y el reproductor. `ResizeObserver` detecta cambios en cajas que pueden variar sin redimensionar toda la ventana.

Para ver los cambios de sección, ejecuta en la consola de desarrollo lo siguiente y luego desplázate.

```js
const showSection = event => console.log(event.detail);
document.addEventListener('nithos:section', showSection);
```

Al terminar usa `document.removeEventListener('nithos:section', showSection)`. La misma referencia permite quitar el manejador.

**Ejemplo del blog.** `articles.js` identifica la plantilla a partir de `data-story`. `template.content.cloneNode(true)` copia el fragmento con todos sus hijos. `replaceChildren` reemplaza el cuerpo anterior y `textContent` asigna el título como texto. Astro ya escapó el contenido. El botón final recibe una sola función `onclick`, que se reemplaza al abrir otra guía. Al pasar del artículo de alertas al mapa, `dialogs.js` conserva el botón original. Escape devuelve el foco a la tarjeta del blog.

## 5. Qué es asíncrono

Una promesa representa un resultado futuro. `await` permite que la función continúe cuando se resuelva, sin detener el resto de la página. Tres ejemplos tienen desenlaces distintos.

| Acción | Camino normal | Si algo falla |
| --- | --- | --- |
| `surface.loadPlanet()` | `fetch` obtiene un Blob. Se intenta el worker o se decodifica en la página. | Si WebGL no está disponible entra Canvas 2D. Si falta la textura permanece la imagen de respaldo. |
| `copyDraft` | `navigator.clipboard.writeText` copia el texto. | Selecciona el borrador e intenta la alternativa de compatibilidad. Si también falla permite copiarlo manualmente. |
| `sendInquiry` | `fetch` envía los campos y se comprueba `response.ok`. | Un fallo HTTP, de red o el límite de 20 segundos conserva los datos y vuelve a habilitar los controles. |

`requestAnimationFrame` programa una función antes de un repintado. `invalidate` marca trabajo pendiente y evita duplicar solicitudes. El mapa y la portada comparten el planificador. La recuperación de lectura de `head.js` usa una animación temporal distinta que termina al llegar al destino o recibir una intervención. La [guía de animaciones](GUIA-ANIMACIONES.md) explica la parte matemática.

## 6. Qué protege el formulario

La vista previa requiere una idea. Solicitar la consulta exige nombre, correo, servicio y proyecto. Si el campo de WhatsApp o presupuesto contiene texto, también debe ser válido. `inquiry.js` define las reglas y `contact.js` decide qué nodo comunica el error, a qué campo se envía el foco y cuándo pedir confirmación.

Al enviar con JavaScript se ejecuta `preventDefault()` y se rechaza una segunda solicitud mientras `sending` sea verdadero. Se crea `FormData` antes de deshabilitar el grupo, porque los controles deshabilitados no se incluyen. Si falta el campo `form-name` que debe insertar Netlify, el sitio local informa que no puede enviar. En la ruta procesada `URLSearchParams` codifica los campos. `finally` permite volver a usar el formulario. Un error no confirma la recepción. El código conserva la idea para no perderla.

Sin JavaScript queda el formulario nativo `method="POST"`. Verificar el marcado local no demuestra que el proveedor entregue un correo. Usa las pruebas que interceptan las solicitudes y datos ficticios.

## 7. Depura sin adivinar

1. En Fuentes pon un punto de interrupción dentro de `selectService`. Abre Automatización y comprueba el índice 2 y el tema `auto`.
2. Avanza a `placeExample` y revisa en Elementos el padre de `#serviceVisual`. Cambia de escritorio a móvil. Comprueba que solo haya uno.
3. En `startInquiry` mira la diferencia entre `idea.value` y `generatedDraft`. Escribe una frase propia y vuelve a elegir un servicio. Debe conservarse.
4. Abre el artículo de alertas, entra en la demo y pulsa Escape. Mira `document.activeElement` en la consola. Debe ser el botón que abrió la guía.
5. Repite `npm.cmd run test:interaction` después de compilar. El archivo de la prueba muestra los mismos pasos de forma reproducible.
