# Refactorización de nithos.com.mx

**Corte del 22 de diciembre de 2026 · NIT-2026-001**

Se trabajó en el repositorio existente, rama `main`, con `HEAD` inicial `3afb64d`. La referencia de comportamiento fue el árbol de trabajo que encontró la auditoría. El prototipo 9.5 sirvió para contrastar la intención visual. Se conservaron las modificaciones posteriores del sitio, incluida la integración de Contacto con Netlify Forms. No se publicó, no se enviaron solicitudes reales y no se hicieron commits ni push.

## Qué se encontró y cómo se trató

| Área | Hallazgo inicial | Decisión y consecuencia |
| --- | --- | --- |
| Estado local | Git solo conocía `.gitignore`, `README.md` y `docs/PRUEBA.md`. El README tenía cambios y el resto de las fuentes estaba sin seguimiento. | Se guardaron el estado inicial, los archivos y las primeras pruebas antes de reorganizarlos. El estado de Git por sí solo no permite reconstruir el punto de partida. |
| Entrada del navegador | `main.js` incluía estado, medidas, puntero, cámara, dibujo, reloj y composición. Las variables abreviadas dificultaban identificar unidades y dueños. | Se extrajeron 13 módulos en `src/scripts/scene/`. `main.js` crea las instancias y les entrega las funciones necesarias. Se conservan nombres matemáticos breves en coordenadas y vectores con contexto. |
| Astro | Los enlaces de sección, controles de sonido y cabeceras de diálogo se repetían. Editar un artículo exigía sincronizar marcado y JavaScript. | Se compartieron tres componentes y se trasladaron datos a catálogos. Astro genera tarjetas y plantillas. El navegador copia fragmentos y asigna texto sin interpretar el contenido de usuario como HTML. |
| CSS | La base mezclaba responsabilidades y los ajustes de pantalla estaban a cientos de líneas del selector afectado. Había valores repetidos y excepciones de prioridad. | Un manifiesto global ordena los estilos. Cada sección conserva sus adaptaciones de ancho, altura y orientación. Se centralizaron fuentes, color de botón y valores compartidos. Las preferencias de accesibilidad se aplican al final. |
| Formularios y ejemplos | Validación, presentación y acciones comerciales estaban entrelazadas. El README describía solo el borrador. | `inquiry.js` prepara los datos y errores. `contact.js` controla eventos, estado de envío y tiempo de espera. `sales.js` y `shipments.js` separan cálculos de las simulaciones. Se conservan confirmación, copia y envío nativo. |
| Eventos y foco | Los cambios de diálogo, una recarga y los controles que necesitan JavaScript debían conservar un destino de teclado válido. | Se unificó el cierre y retorno de foco, se permite omitir la espera de recarga y las tarjetas interactivas se habilitan al conectar sus controladores. Sin JavaScript se leen las descripciones y permanece el formulario HTML. |
| Dibujo | El hilo auxiliar puede seguir ocupado al llegar una pose nueva. En caso de fallo, un lienzo ya transferido no puede recuperarse desde el documento. | Se conserva la última pose pendiente y se usa un lienzo independiente para Canvas 2D en la recuperación. Se cierra el mapa de bits transferido tras subir la textura y se evita acumular fotogramas ocultos. |
| Geometría | La preparación de las manos repetía cálculo trigonométrico y la trayectoria por el cerro repetía muestreo. | Se reutilizan 101 muestras transversales, se prepara una mano a la vez y se guarda el perfil proyectado mientras las medidas sigan vigentes. El mapa separa terreno, rutas y estado de alertas. |
| Verificación | Las pruebas originales dependían de abrir un puerto local. Las capturas podían adelantarse a la decodificación de una portada. | Playwright sirve los archivos de `dist/` por interceptación, con historial y origen estables. Las vistas esperan fuentes e imágenes. Se añadieron recorridos de teclado y motores, reglas puras y comparación de capturas. |

Se mantuvo la cascada global porque la portada, la entrada, el pie, los diálogos y los estados de `html` comparten selectores o clases entre componentes. Convertir todo a estilos encapsulados de Astro cambiaría las coincidencias y la especificidad. Un componente futuro con estilos exclusivamente internos puede usar encapsulación tras verificar los estados compartidos. Tampoco se añadió un gestor de estado ni una biblioteca de animación. La navegación sigue siendo un documento estático y los controladores viven tanto como ese documento.

## Inventario frente al respaldo inicial

La comparación por ruta y contenido da **57 archivos nuevos, 55 modificados, 28 intactos y 10 hojas de estilo antiguas redistribuidas**. El punto de partida tenía 93 archivos y el resultado 140. El ZIP inicial incluye además dos entradas de directorios vacíos. El conteo incluye fuentes, configuración, documentación y recursos, y excluye dependencias, salida de compilación, cachés y metadatos de Git. Las rutas nuevas en esta comparación no coinciden con todos los archivos que Git marca como nuevos.

| Bloque | Cambios principales |
| --- | --- |
| Documentación | Actualización de `README.md` y seis guías en `docs/`. Se conservaron los cuatro documentos anteriores. |
| Componentes y contenido | Nuevos `DialogHeader.astro`, `SectionLinks.astro`, `SoundButton.astro`, `articles.json`, `projects.json`, `navigation.ts` y `bruma.ts`. Se actualizaron la página, `services.json` y 19 componentes. `Nosotros.astro` conservó su contenido. |
| JavaScript | Se revisaron los 22 módulos previos. Se añadieron `alert-map.js`, `map-base.js`, `sales.js`, `inquiry.js`, `hand-paths.js`, `hand-geometry.js` y los 13 módulos de escena. El [mapa de arquitectura](ARQUITECTURA.md) indica la función de cada uno. |
| CSS | Se mantuvieron `nithos.css` y `noscript.css` como puntos de entrada. Las reglas de `base.css`, `light-and-controls.css`, `hero.css`, `sections.css`, `responsive.css`, `dialogs.css`, `service-examples.css`, `opening.css`, `bruma.css` y `footer.css` se redistribuyeron en 19 hojas. |
| Herramientas | Se ajustaron los scripts de `package.json` y ocho archivos de `scripts/`. Se añadieron `models.test.mjs`, `test-site.mjs`, `views.mjs`, `compare-views.mjs`, `reading.mjs` e `interaction.mjs`. |
| Sin cambios | Configuración de Astro, TypeScript y Netlify, `package-lock.json`, recursos de `public/` y los dos WebP de respaldo de `src/styles/`. No se añadieron dependencias. |

## Mediciones de estructura

Líneas físicas de fuente, incluidos comentarios y saltos internos. Reglas y declaraciones contadas con el analizador de PostCSS en todos los CSS, incluido `noscript.css`, sin volver a expandir importaciones.

| Indicador | Inicial | Final |
| --- | ---: | ---: |
| Líneas de `main.js` | 1,295 | 122 |
| Líneas de `responsive.css` | 1,028 | Distribuidas en sus hojas |
| Módulos de `src/scripts/` | 22 | 41 |
| Líneas JS de esa carpeta | 4,629 | 5,555 |
| Componentes de `src/components/` | 20 | 23 |
| Hojas CSS del proyecto | 12 | 21 |
| Líneas CSS | 3,808 | 4,555 |
| Reglas CSS | 858 | 819 |
| Declaraciones CSS | 2,235 | 2,181 |
| Declaraciones con `!important` | 14 | 8 |
| Bloques `@media` | 37 | 74 |
| Casos de Node | 7 | 19 |
| Sugerencias de Astro | 10 | 1 |

Hay más líneas de fuente por el formato, las explicaciones y los límites entre módulos. El número de bloques `@media` creció porque distintas hojas contienen su propia adaptación para un mismo ancho. No equivale a duplicar los puntos de corte. La contrapartida es que las condiciones compartidas, en particular la de composición compacta, requieren revisar CSS y JavaScript al mismo tiempo.

## Peso de la compilación

Se registró el tamaño real de cada archivo en `dist/`. La estimación gzip del módulo principal procede de Vite. El HTML contiene también código temprano y estilos de respaldo.

| Recurso | Inicial | Final | Cambio |
| --- | ---: | ---: | ---: |
| HTML | 53,328 B | 58,243 B | +4,915 B |
| CSS compilado | 118,665 B | 118,061 B | −604 B |
| JS principal | 79,493 B | 85,783 B | +6,290 B |
| JS principal con gzip | 35.39 kB | 37.07 kB | +1.68 kB |
| Worker del planeta | 4,268 B | 5,318 B | +1,050 B |

Vite pasó de transformar 21 módulos de cliente a 40. El resultado conserva una entrada de JavaScript y un worker independiente. Los datos del blog se entregan en plantillas HTML y la recuperación gráfica y del formulario exige código adicional. En conjunto hay más bytes de código. No se midió una reducción de tiempo de descarga ni de memoria de toda la página. El audio de 1,153,112 B continúa bajo activación del visitante. La textura de 659,826 B se precarga y los cinco archivos de fuente se mantienen. Estos recursos son candidatos para una futura medición de red.

## Método y resultados de las pruebas

Windows, Node.js 26.15.0, npm 11.21.3, Astro 5.18.2, Playwright Core 1.66.1 y Edge Chromium 159.0.4402.72. Se usaron datos ficticios.

**Referencia inicial.** `build`, `test` y `check` finalizaron correctamente. Los cuatro comandos originales de navegador fallaron al abrir `127.0.0.1` con `ERR_NETWORK_ACCESS_DENIED`. Se repitieron sus recorridos usando los archivos originales compilados, con un adaptador temporal de interceptación y las mismas comprobaciones. Los cuatro terminaron correctamente. También se ejecutó el recorrido independiente del HTML 9.5. La prueba del primer dibujo y la del paisaje ya existían como scripts y se ejercitaron en el control inicial.

**Resultado final.** Los siguientes once comandos terminaron con código de salida cero. En PowerShell se usó `npm.cmd`.

| Comando | Resultado observado |
| --- | --- |
| `npm run build` | Una página estática y sus recursos en `dist/`. |
| `npm test` | 19 de 19 casos correctos, ninguno omitido. Incluye geometría, manos incrementales, órbitas, reglas, formularios, catálogos y anclas. |
| `npm run check` | 83 archivos, cero errores, cero advertencias y una sugerencia por la API obsoleta de copia de respaldo. |
| `npm run test:browser` | Seis anchos, entrada y repetición, pausa, estado del audio, navegación, menú, ejemplos, demostraciones, recarga, movimiento reducido y lectura sin JavaScript. |
| `npm run test:contact` | 390 y 1366 px. Modo local, validación, HTML nativo, fallo HTTP 503, interrupción de red, reintento con 200 y protección frente al doble envío. POST interceptados. |
| `npm run test:services` | Cinco servicios a 320, 390, 768, 820, 1024, 1366 y 1920 px. |
| `npm run test:scroll` | Nueve recorridos en tres anchos con desviación de posición cero. |
| `npm run test:interaction` | Teclado y foco a 390 y 1366 px, apertura y cierre de artículos, servicios, cambio de orientación, recarga y giro. WebGL 2 observado en página y worker, Canvas 2D ante ausencia de WebGL y recuperación tras pérdida forzada del contexto local. |
| `npm run test:views` | 36 vistas con fuentes e imágenes listas. Sin errores de página ni desbordamiento horizontal detectado por la prueba. |
| `npm run test:paint` | Cinco casos de entrada, imagen de respaldo y página sin JavaScript. |
| `npm run test:city` | Siete configuraciones, entre ellas 844 × 390 horizontal y 3840 × 2160 sin JS. Incluye pruebas de colores forzados. |

La prueba de motores simula cuatro hilos lógicos para poder ejercer WebGL con independencia de la detección de detalle bajo. Una comprobación adicional con escala visual 2 en Chromium dejó áreas visibles de 195 y 683 px en ventanas de 390 y 1366 px. El contenido medía 380 y 1356 px respectivamente, con canal de desplazamiento estable. Se verificó que el documento no excediera su ancho. Esta emulación de ampliación táctil no sustituye el zoom de escritorio con redistribución de texto ni una prueba física.

Se probaron también dos ejercicios de la guía de CSS directamente en el navegador. Al redefinir `--primary-button` solo en «Ver servicios» cambió su fondo y se conservó el de Contacto. La cuadrícula de campos mostró una columna a 390 × 844 y 820 × 600, y dos a 820 × 1180, 1024 × 768 y 1366 × 768.

## Comparación visual

Se capturaron las secciones de Inicio, Servicios, Proyectos, Nosotros, Blog y Contacto en **320 × 640, 390 × 844, 768 × 1024, 1024 × 768, 1366 × 768 y 1920 × 1080**. Para las vistas de reposo se usaron `?lite` y movimiento reducido. La métrica compara los tres canales RGB de cada píxel y registra aparte cualquier diferencia superior a 16 sobre 255 en algún canal. El comparador exige geometría idéntica y deja la valoración de los colores a quien revisa.

**Primera comparación.** Se compararon 36 vistas y seis instantes de la intro con la compilación previa. Coincidieron exactamente 32 de 42 imágenes. Las diferencias en reposo se concentraban en Proyectos. En 1366 px se contaron 115,987 píxeles por encima del umbral. La captura inicial mostraba una portada que todavía no se había dibujado por completo. Esperar a que termine la actividad de red no basta para asegurar la decodificación.

**Control con imágenes listas.** Se volvió a ejecutar la serie estática con el HTML compilado original, los CSS y módulos originales recuperados del respaldo y ensamblados en memoria, y los mismos recursos gráficos. En ambos lados se esperó a `document.fonts.ready` e `image.decode()`. Es una reconstrucción de control de las fuentes anteriores. La compilación final se probó directamente desde `dist/`.

- Las 36 medidas de posición, tamaño y desbordamiento coincidieron.
- **33 de 36 capturas coincidieron exactamente en RGB.** Ninguna de las 36 tuvo un píxel con diferencia superior a 16 niveles.
- Las tres diferencias restantes estuvieron en Proyectos. Variaron 223 píxeles a 390 px, 104 a 1024 px y 507 a 1920 px, todos bajo el límite o en él.
- La comprobación visual incluyó la composición de la portada de escritorio y la separación entre manos, texto y formulario a 390 px.

La intro se comparó por separado con el reloj simulado, tomando la referencia de la primera compilación. Los valores siguientes son píxeles por encima del umbral, no porcentajes.

| Ancho | Palabra a 240 ms | Partículas a 1,264 ms | Llegada a 2,944 ms |
| --- | ---: | ---: | ---: |
| 390 px | 0 | 10 | 14 |
| 1366 px | 12 | 40 | 0 |

Los fotogramas animados no son idénticos píxel por píxel. El resultado descarta cambios de geometría en las medidas comparadas. No garantiza coincidencia en todos los instantes, motores o pantallas. El procedimiento para repetir las capturas está en [GUIA-MANTENIMIENTO.md](GUIA-MANTENIMIENTO.md).

## Rendimiento medido

**Preparación de las manos.** En Node con `--expose-gc` se creó cada instancia, se solicitó la recolección antes de cronometrar y se midió solo `warmHands(Infinity)`. Se alternó el orden de las dos versiones, se descartó una pareja de calentamiento y se conservaron nueve mediciones por versión. La mediana bajó de **323.4 a 187.3 ms**, un 42.1 % menos de tiempo para esta operación. Los intervalos observados fueron 271.7–379.6 ms y 160.8–208.9 ms.

En una verificación aislada con lienzo simulado coincidieron los 12 resúmenes SHA-256 de los búferes RGBA de puntos. Se usaron tamaños 390 × 240, 1366 × 360 y 1920 × 520 y avances 0.1, 0.45, 0.67 y 1. Los resplandores externos y la composición de la página se verifican por separado en navegador. El ahorro de la preparación no representa una reducción equivalente del tiempo de carga del sitio.

**Primera bajada a Proyectos.** `test:scroll` mide el intervalo entre fotogramas. El percentil 95 es el tiempo por debajo del cual queda aproximadamente el 95 % de las muestras. Los datos de la tabla están en milisegundos.

| Ancho | p95 inicial → final | Pico inicial → final | Pico al entrar la miniatura del mapa inicial → final |
| --- | ---: | ---: | ---: |
| 390 px | 17 → 17 | 50 → 33 | 17 → 17 |
| 1366 px | 33 → 33 | 50 → 50 | 33 → 33 |
| 1920 px | 17 → 17 | 33 → 17 | 17 → 17 |

En las subidas y segundas bajadas se registraron 17 ms en los tres indicadores y desviación cero. El percentil 95 permaneció igual. Hay dos picos menores en esta ejecución y sigue existiendo uno de 50 ms a 1366 px. Una ejecución por versión no permite atribuir estos cambios a una sola modificación ni establecer una velocidad garantizada.

## Evaluación crítica y próximos controles

**Mantenibilidad.** Es más sencillo localizar el origen de una regla o un cálculo y probarlo de manera aislada. La relación entre las claves de los catálogos, los ID y los atributos del DOM sigue siendo un punto de riesgo. El orden de los servicios aún forma parte de sus anclas públicas. Si el catálogo empieza a reordenarse, conviene planear identificadores estables y conservar los enlaces antiguos. Los controladores suponen una sola inicialización por documento. Una navegación futura que reutilice el documento necesitaría desmontar observadores, eventos y recursos gráficos.

**Calidad de la interfaz.** Los recorridos confirman comportamiento en Chromium, teclado, foco, movimiento reducido, colores forzados y lectura básica sin JavaScript. Falta validación en Safari/iOS, Firefox, dispositivos físicos, lector de pantalla y escucha real del audio. Los controles, estado y carga de sonido sí se comprobaron en el navegador. La copia usa Clipboard API y mantiene `document.execCommand('copy')` como respaldo obsoleto antes de permitir copia manual. Esa decisión explica la sugerencia de Astro.

**Rendimiento.** Priorizar un perfil de la primera bajada a 1366 px en un equipo físico y medir carga de fuentes, textura y decodificación en una conexión móvil. El JS creció y la batería, memoria sostenida y uso de GPU no se midieron de forma concluyente. Conservar la ruta 2D y comprobar ambos motores al ajustar la calidad gráfica.

**Publicación.** La integración de Netlify se comprobó con interceptación local. La detección del formulario en el proveedor, recepción y correo real siguen sin validarse. Se conservaron `noindex,nofollow`, las redes sociales sin destinos habilitados y el año 2027 del pie. Conviene revisarlos antes de autorizar la publicación. No se efectuó una auditoría externa de dependencias o infraestructura.

## Evidencias y recuperación

Durante la sesión se utilizó la carpeta temporal `%TEMP%\nithos-20261221-refactor`. Contiene `fuentes-iniciales.zip`, `git-before.txt`, las carpetas `antes`, `control-original` y `despues`, los registros de cada prueba, `comparacion.log`, `diff-control.log` y `perf-hands.txt`. Son evidencias locales temporales, sujetas a limpieza del sistema. El ZIP conserva fuentes, documentación, configuración, recursos y archivos iniciales sin seguimiento. No contiene la base de datos de Git, dependencias ni la salida regenerable de Astro.

Para inspeccionar el respaldo sin tocar el repositorio, extrae **en una carpeta temporal nueva** y compara el archivo de interés.

```powershell
$backup = Join-Path $env:TEMP 'nithos-20261221-refactor\fuentes-iniciales.zip'
$review = Join-Path $env:TEMP ('nithos-revision-' + [guid]::NewGuid())
Expand-Archive -LiteralPath $backup -DestinationPath $review
git diff --no-index -- (Join-Path $review 'src\scripts\main.js') 'src\scripts\main.js'
```

`git diff --no-index` devuelve 1 si encuentra diferencias. Recupera solo las rutas revisadas y considera el conjunto de importaciones relacionado. No uses una limpieza global para recuperar el árbol inicial. Al terminar esa refactorización, gran parte del trabajo local seguía sin seguimiento. La preparación posterior para GitHub se realizó sobre las fuentes del sitio. El respaldo, los registros y las capturas permanecen fuera del repositorio. Para repetir las comprobaciones actuales basta con los comandos de [README.md](../README.md).
