# Cómo se anima NITHOS

Abre Inicio, pausa el movimiento y gira el planeta con las flechas. Su superficie cambia, pero las letras y la ciudad permanecen en su sitio. El truco para entender el código es separar **el reloj** (cuándo cambia algo), **la geometría** (dónde está) y **el dibujo** (cómo se ve). Las rutas de esta guía parten de `src/scripts/` salvo que se indique otra ubicación.

## 1. Seguir un fotograma

`main.js` conecta los objetos que crea. `scene/state.js` guarda la posición del puntero, el giro, las medidas de la portada y tres marcas de trabajo. `layoutDirty` pide volver a medir el diseño, `scrollDirty` pide calcular la posición de lectura y `dirty` solicita una actualización visual, incluso en pausa.

`scene/loop.js` solicita un fotograma mediante `requestAnimationFrame`. Si llegan cinco movimientos de puntero antes de que se pueda pintar, `requestFrame()` conserva una única solicitud. `renderFrame(now)` recibe tiempo en milisegundos. Primero lee las medidas pendientes. Si hay un diálogo, da paso únicamente al mapa cuando corresponda. En el resto de los casos comprueba qué escenas necesitan dibujo. Al ocultar la pestaña cancela el fotograma y al volver reinicia las referencias de tiempo.

| Dibujo | Condición habitual para actualizar |
| --- | --- |
| Planeta y anillos | Inicio visible. Con detalle bajo se espacian los dibujos unos 30 ms cuando no hay arrastre ni cambios forzados. |
| Cielo de las secciones | Al asomar el fondo y tras unos 45 ms. Se limpia una vez al volver a Inicio. |
| Holograma | Maqueta visible y más de 32 ms desde el dibujo anterior. |
| Manos | Contacto visible y más de 43 ms, o 65 ms con detalle bajo. |
| Mapa | Diálogo de alertas activo y más de 31 ms, salvo actualización explícita. |

Son condiciones para evitar trabajo. La frecuencia real depende del navegador y del equipo. Una petición explícita puede adelantar un dibujo. En pausa sigue siendo posible actualizar una vista tras desplazarla o girar la esfera con el teclado.

**Tres unidades que conviene distinguir.** El reloj recibe milisegundos. La simulación usa segundos. La geometría usa píxeles CSS y convierte a píxeles de imagen al preparar el lienzo. Para el planeta, 16 ms equivalen a 0.016 segundos. `renderPlanet` limita el salto a 0.08 segundos para que un bloqueo largo no lance la esfera hacia delante.

Un lienzo de 400 × 300 a densidad 2 almacena 800 × 600 píxeles, cuatro veces el trabajo. `scene/layout.js` limita la densidad según el tamaño y la composición. `scene/canvas.js` ajusta el búfer y la transformación para que los dibujantes sigan pensando en píxeles CSS. Asignar `canvas.width` reinicia su contexto. Evita hacerlo en cada vuelta.

## 2. La bienvenida y el primer dibujo

`src/pages/index.astro` inserta `head.js` antes de que termine de construirse el cuerpo. El script distingue una visita al inicio, una llegada por enlace profundo y una recarga. `src/components/Opening.astro` aporta el logotipo SVG y la caja `#letterO`. El CSS ya puede mostrar una esfera inmóvil mientras llegan el módulo, la textura y el primer dibujo. La clase `planetPainted` permite retirar la imagen de respaldo de la portada.

1. `intro.js → measureIntro()` usa `getBoundingClientRect()` para obtener centro y radio de la O real. El logotipo puede cambiar de tamaño sin obligarnos a fijar otra trayectoria por dispositivo.
2. `rasterizeWord()` convierte los trazados de las demás letras en píxeles de un lienzo auxiliar. `samplePixels()` recoge muestras donde hay suficiente opacidad. Se evita generar partículas en toda la caja vacía.
3. `sampleDestinations()` recorre nodos de texto y usa rangos del DOM para ubicar la marca, el título y los botones según los saltos de línea reales. `pairDots()` empareja puntos por columnas. La semilla 5271 vuelve reproducible la dispersión para unas mismas medidas.
4. `drawLetterDust()` anima la salida de cada punto con un pequeño desfase. El presupuesto es de 730 puntos en detalle bajo, 1,120 en composición compacta y hasta 2,800 en escritorio. `introCamera()` mueve a la vez la O hacia el centro de la esfera final.
5. `updateIntro()` convierte el tiempo transcurrido a segundos y `applyTimeline()` actualiza la presentación. Al terminar, `skipIntro()` libera la entrada y el foco.

Los tiempos están en `geometry.js → introTimeline()`. Varios canales se solapan. Sumar sus duraciones daría un total incorrecto.

| Canal | Inicio y fin en segundos | Resultado |
| --- | --- | --- |
| `city` | 0.75 a 2.34 | Aparece Monterrey. |
| `sky` | 0.92 a 2.49 | Entra el cielo de fondo. |
| `word` | 1.04 a 1.46 | Se desvanece la palabra. |
| `camera` | 1.10 a 2.70 | El planeta pasa de la O a Inicio. |
| `tools` | 1.44 a 1.84 | Desaparecen los controles de entrada. |
| `heading` | 1.58 a 2.20 | Se revela el título. |
| `page` | 1.67 a 2.27 | Entra el resto de la interfaz. |

La intro solo se muestra en la primera visita: `head.js` guarda `nithos:intro:v1` en `localStorage`. En recarga usa el registro de sesión `nithos:lectura:v1` para reconocer la sección y la distancia desde ella, y restaura la posición directo, sin repetir la bienvenida. Escape, rueda o gesto permiten omitir la espera. El movimiento reducido, un enlace a otra sección y la repetición explícita merecen pruebas separadas. Para cambiar la duración comprueba también `end`, los temporizadores de `head.js` y `intro.js`, y el momento de devolver el foco.

## 3. Matemáticas de la cámara y el giro

`math.js` contiene tres operaciones que vuelven a aparecer en todas las escenas.

- `clamp(value, 0, 1)` limita una cantidad. Si ya pasaste la sección y calculaste 1.4, usarás 1.
- `lerp(start, end, p)` equivale a `start + (end - start) * p`. De 100 a 300 con `p = 0.25` resulta 150.
- `easeBetween(time, start, end)` normaliza el tiempo, limita el resultado y aplica `p²(3 − 2p)`. En el primer cuarto avanza solo 0.15625. A mitad llega a 0.5. Termina suavemente porque la pendiente vuelve a cero.

La trayectoria de introducción añade un arco mediante `sin(πp)`. En los extremos vale cero y a mitad vale uno. Así puede elevarse durante el viaje sin despegarse de los puntos inicial y final. Para calcular la meta se llama a `planetPose(state, 0, null)`. Ese `null` pide la cámara normal aunque la introducción esté sustituyéndola.

`geometry.js → heroGeometry()` recibe ancho, alto, final del texto y modo compacto. En móvil calcula el espacio libre entre botones y pico. Con 250 px libres y 390 px de ancho compara `250 × 0.424 = 106` con `390 × 0.279 = 108.81`. El radio elegido es 106 px. Hay un mínimo de 61 px. Si el título crece, vuelve a medir antes de atribuir el cambio a WebGL.

`scene/camera.js → planetPose()` devuelve centro `cx, cy`, radio `r`, inclinación `a`, profundidad y giro de los destellos `swing`. El movimiento del cursor introduce un desplazamiento pequeño y suavizado. El recorrido por la portada incrementa el radio hasta un factor de 1.27. El fundido de la esfera ocurre antes de terminar ese recorrido. Para girar hacia el ángulo vecino, `atan2(sin(Δ), cos(Δ))` toma el arco corto. Pasar de 359° a 1° requiere 2°.

### Por qué el giro se mide en segundos

Una vuelta vale `TAU = 2π` radianes. En `geometry.js` la velocidad base es `TAU / 64`, es decir, 5.625° por segundo. En dos segundos ideales gira 11.25°. La regla se mantiene en pantallas de distinta frecuencia porque `advanceOrbit()` multiplica por el tiempo real.

`scene/controls.js` traduce el arrastre a ángulo en función del radio. Desplazar 50 px sobre un radio de 100 px produce unos `50 / 100 × 1.16 = 0.58` radianes. Al soltar, la diferencia respecto a la velocidad base se multiplica por `exp(−2.65 × segundos)`. Cada cuarto de segundo queda aproximadamente el 52 % del exceso. La fórmula integra también el ángulo para que el frenado sea uniforme. Las flechas permiten pasos de 15° sin arrastre.

**Ejercicio.** Cambia temporalmente 64 por 96 en `orbitSpeed`. Predice el nuevo giro de 3.75° por segundo, observa la esfera y vuelve a 64. El ciclo de los meteoritos también dura 64 segundos y tiene una constante independiente.

## 4. Construir el planeta por capas

Lee `src/components/Inicio.astro`, `src/styles/sections/home.css` y `scene/planet.js → drawPlanet()` juntos. El HTML coloca los lienzos. El CSS decide qué superficie puede tapar a cuál. JavaScript limpia y vuelve a pintar los píxeles necesarios.

| Parte | Responsabilidad |
| --- | --- |
| Cielo y bruma | `updateBackground()` desplaza cada fondo con una amplitud diferente. Eso produce paralaje. |
| Lienzo trasero | Estrellas de la portada, meteorito, atmósfera, parte del sol y mitad lejana de los anillos. |
| `#sphere` o `#surface` | Superficie redonda, mapa de textura, lado iluminado y sombra. Solo se muestra el motor que está listo. |
| Lienzo delantero | Parte cercana del polvo y los anillos, destellos y la franja solar que atraviesa el borde. |
| `#bridge` | Trayectoria de la estrella que continúa hacia el cerro y Servicios. |

`drawAtmosphere()` compone dos gradientes radiales. Uno abraza el contorno y otro se desplaza hacia el sol. `drawSun()` reutiliza un resplandor y aplasta el eje vertical para formar un destello fino. En Canvas 2D, `save()` y `restore()` delimitan traslaciones, opacidad, color y composiciones como `lighter`, que suma luz. Si olvidas restaurar el estado, la siguiente figura puede acabar aplastada o demasiado brillante.

### WebGL, el hilo auxiliar y la alternativa 2D

`scene/surface.js → loadPlanet()` carga `public/images/planet-texture.webp`. WebGL 2 ejecuta un pequeño programa de sombreado por píxel. Cuando se puede transferir el lienzo, `planet.worker.js` lo administra mediante `OffscreenCanvas`. El hilo principal conserva los eventos y la cámara.

```mermaid
flowchart TD
  Texture["Textura disponible"] --> Detail{"¿Detalle bajo?"}
  Detail -->|Sí| Software["Canvas 2D en sphere"]
  Detail -->|No| Transfer{"¿Lienzo transferible y sin full?"}
  Transfer -->|Sí| Worker["WebGL 2 en el worker"]
  Transfer -->|No| Local["WebGL 2 en la página"]
  Worker -->|Falla tras transferir| Software
  Local -->|No disponible o contexto perdido| Software
  Worker -->|Primer dibujo| Surface["Mostrar surface"]
  Local -->|Primer dibujo| Surface
```

El mensaje `ready` indica que el motor está listo. La primera confirmación de dibujo permite cambiar de lienzo sin descubrir una superficie vacía. Si llegan diez posiciones mientras el hilo está ocupado, solo se conserva la última. Tras transferir un lienzo, la página necesita el otro para recuperarse. Si la textura no llega, la imagen estática de CSS permite conservar el planeta.

En `webgl.js` imagina la cara visible de una esfera de radio uno.

1. Para cada píxel se calculan coordenadas centradas `x, y`. Si `x² + y² > 1` cae fuera del disco.
2. La profundidad visible es `z = √(1 − x² − y²)`. En el centro vale 1. En `(0.6, 0)` vale 0.8. Cerca del borde tiende a cero.
3. La posición tridimensional permite calcular longitud con `atan` de dos argumentos y latitud con `asin`. Con el giro se elige la columna del mapa. Se consulta el canal rojo de la textura para obtener el relieve aparente.
4. El producto escalar `dot(normal, sun)` mide cuánto mira la superficie hacia la luz. Con vectores unitarios alineados vale 1, perpendiculares vale 0. El programa combina ese dato con irregularidades, brillo especular y luz de borde. El halo externo sigue a cargo del lienzo trasero.

`canvas-surface.js` obtiene colores mediante una paleta y reutiliza las coordenadas de proyección. Cambia la columna de textura con el giro. Esta ruta funciona sin contexto WebGL. En ambos motores el acercamiento de la cámara usa una transformación CSS compartida. Redimensionar la textura en cada acercamiento descartaría trabajo ya hecho.

**Para aislar un fallo**, prueba `/?lite` para la ruta de software, `/?full` para evitar el hilo auxiliar y `/` para selección normal. `full` no obliga a usar WebGL cuando el equipo está en detalle bajo. Una imagen correcta por sí sola no identifica el motor activo. `npm run test:interaction` comprueba el contexto observado y su recuperación.

## 5. Anillos, partículas, cielo y meteoritos

Los radios de `scene/camera.js → RING_RADII` son 1.47 y 1.79 veces el radio del planeta. `ringPose()` calcula seno y coseno una vez por anillo. `projectRing()` proyecta un círculo inclinado. Antes del giro final en la pantalla, para un ángulo `θ`, radio `R` y factor de altura `h`, las coordenadas son

```js
const x = R * Math.cos(theta);
const y = R * Math.sin(theta) * h;
const z = R * Math.sin(theta) * Math.sqrt(1 - h * h);
```

Con `R = 100` y `h = 0.3`, a 90° el punto queda 30 px debajo del centro y delante de la esfera. A 270° queda 30 px arriba y detrás. En pantalla el eje Y crece hacia abajo. El signo de `z` elige el lienzo, así que el arco lejano desaparece al cruzar el disco.

`scene/rings.js` divide cada medio trazo en 32 segmentos y cambia su luz con `ringShade()`. La función estima la distancia al eje de la sombra del planeta. Una transición suave evita un corte duro en la penumbra. `STROKES` guarda la anchura y el color de los trazos. Los seis destellos comparten sus ángulos con la cámara.

`scene/particles.js` genera 1,180 muestras compartidas y 8,200 granos orbitales, 6,500 del primer anillo y 1,700 del segundo. La velocidad `0.134 × (1.47 / radio)^1.5` hace que el polvo interior adelante al exterior. Se recorre una parte del conjunto según el nivel de detalle. La semilla 117 mantiene la distribución entre dibujos. Generar nuevas posiciones aleatorias en cada fotograma provocaría parpadeo.

`scene/sky.js` separa las estrellas de la portada de las que quedan detrás de las secciones. Varían el brillo con el tiempo conservando posiciones. `geometry.js → meteorAt()` usa un ciclo de 64 segundos, con salidas en 4.25, 15.5, 28.75, 39.7 y 55.05 segundos. Para cada vuelo calcula `p = (tiempo − inicio) / duración`. Fuera de [0, 1] busca otro vuelo. A mitad, `sin(πp)^1.7` da la intensidad máxima. `drawMeteor()` pinta la estela solo al principio de la portada, sin pausa ni cámara de entrada.

## 6. Del Cerro de la Silla a Servicios

El paisaje de `#valley` usa `monterrey-noche.webp`. Para que la estrella roce la cima aunque cambie la pantalla, `heroGeometry()` calcula la escala y el desplazamiento de un espacio de referencia de 1350 × 355. `ridgeHeight()` busca las muestras vecinas del perfil y estima la altura intermedia. `scene/trail.js → prepareRidge()` prepara puntos de recorrido entre 489 y −393 a intervalos de dos unidades.

El avance depende de `heroProgress`, la fracción recorrida de la portada. Si vuelves hacia arriba, la estrella recorre el camino inverso.

| Fracción | Qué sucede |
| --- | --- |
| 0.025 a 0.241 | La estrella indicada por `TRAIL_STAR` sale del anillo y se acerca al perfil. |
| 0.226 a 0.662 | La punta luminosa recorre los puntos proyectados sobre la montaña. |
| 0.648 a 0.951 | Desciende hacia el destino de Servicios calculado al medir la página. |

El solapamiento oculta el cambio de tramo. Si sustituyes la foto o su recorte, revisa también las muestras y escalas. Cambiar solo el fondo puede dejar el trazo en el cielo.

`scene/scroll.js → updateReveals()` descuenta la traslación anterior al medir cada bloque. Esto evita que una animación use su propio desplazamiento para calcular el siguiente. Escribe `--entry` en el elemento. `updateSteps()` calcula en Nosotros `--light`, `--copy` y el inicio, longitud y avance de la línea. CSS convierte esos valores en posición y opacidad. Para depurar, observa el atributo `style` de un paso al bajar y subir lentamente.

## 7. Hologramas, rutas y manos

**Servicios.** `hologram.js → drawHologram()` sitúa el origen en el centro y usa `min(ancho / 465, alto / 266)`. En 310 × 266 la escala es 2/3 y el diseño cabe sin deformarse. El desplazamiento vertical `4 × sin(segundos × 0.77)` crea una oscilación de cuatro unidades. `motifs` elige pantalla, software, automatización, integración o brújula según `topic`. Las órbitas y partículas se comparten. Reordenar el catálogo no debe cambiar la figura de cada tema.

**Alertas.** `map-base.js` dibuja el terreno, `routes.js` aprovecha distancias y ángulos de los segmentos para ubicar las unidades y `alert-map.js` combina capas y partículas. `shipments.js` decide el retraso a partir de los datos. Una unidad puede permanecer inmóvil en pausa y conservar el mismo resultado comercial.

**Contacto.** Las manos se construyen en tres pasos.

1. `hand-paths.js` describe contornos. `hand-geometry.js` interpola las muestras vecinas con curvas de Catmull-Rom, que suavizan la dirección al atravesar cada punto. Hay 96 pasos por tramo. Cada corte reutiliza las muestras de una semicircunferencia para generar volumen. Una cuadrícula de 920 × 520 ayuda a descartar puntos ocultos.
2. `warmHandsInBackground()` reparte la preparación en intervalos ociosos. Si el visitante llega directamente a Contacto, el dibujo puede terminar la preparación pendiente. Se reutiliza la geometría al cambiar el avance.
3. `hands.js → drawHand()` gira cada punto y aplica perspectiva. Para una profundidad ya rotada `z`, la escala es `1520 / (1520 − z)`. A profundidad cero la escala es 1. Con `z = 152` se acerca a 1.11. `addLight()` acumula luz y `drawFlash()` dibuja el destello entre los dedos.

`contactProgress(top, height)` limita a [0, 1] la expresión `(0.95 × height − top) / (0.65 × height)`. Con una ventana de 1,000 px y el lienzo a 625 px del borde superior, el resultado es 0.5. En pausa se dibuja el estado final para que el visitante no necesite movimiento para ver la composición.

## 8. Probar una modificación de manera aislada

1. Obtén capturas de referencia con el procedimiento de [mantenimiento](GUIA-MANTENIMIENTO.md). Prueba primero un único valor, por ejemplo la amplitud vertical del holograma.
2. Revisa Inicio por carga directa, omisión, repetición, recarga y entrada por `/#contacto`. Comprueba arrastre, flechas, pausa, movimiento reducido y cambio de pestaña.
3. En las herramientas del navegador graba el mismo recorrido en Rendimiento. Distingue tiempo de JavaScript, recálculo de estilos, pintura y carga de imágenes. Un cuadro de 16.7 ms es el presupuesto aproximado a 60 Hz, no una garantía.
4. Ejecuta la compilación y las pruebas de geometría, interacción, paisaje, primer dibujo y desplazamiento. Para comparar una secuencia usa la misma hora del reloj simulado. Un segundo de diferencia mueve la cámara, los destellos y el polvo.
5. Devuelve el valor original si era un ejercicio. Anota en tus palabras qué cambió, qué función lo causó y qué prueba detectaría un error.

Para los estados de audio y la comunicación entre controladores, sigue la [guía de JavaScript](GUIA-JAVASCRIPT.md). Los efectos de botones, diálogos y textos se explican en la [guía de CSS](GUIA-CSS.md).
