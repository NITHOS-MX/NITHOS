# Verificación de la migración modular

> Estas mediciones corresponden a la primera migración. Para la estructura y las pruebas posteriores consulta [REFACTORIZACION.md](REFACTORIZACION.md).

Referencia visual y funcional: `NITHOS-Prototipo-9.5.html` (3 851 992 bytes, SHA-256 `6d3b27245707bd53f3828c1b3b93de8b0a7c60c2f21ea2f91f8418f41f2cd319`). Para el peso de archivos se comparó contra el proyecto Astro anterior, no contra el HTML autónomo.

| Medición local | Antes | Después |
| --- | ---: | ---: |
| JavaScript principal servido, sin compresión HTTP | 961 228 bytes | 72 162 bytes |
| Textura del planeta | Base64 dentro del JavaScript | WebP independiente de 659 826 bytes |
| Distancias y ángulos del mapa | Cálculo al consultar posiciones | Cálculo inicial por ruta, reutilizado al dibujar |

La reducción del 92,5 % corresponde al **código JavaScript transferido**, no a toda la página ni al tiempo de carga. El navegador todavía carga la textura. No se midieron FPS ni tiempos de carga en dispositivos físicos.

## Pruebas reproducibles

- `npm.cmd run build`: generó la página estática y compiló los módulos de cliente.
- `npm.cmd test`: cinco pruebas de estructura, datos, umbrales, coreografía e interpolación.
- `npm.cmd run check`: cero errores, cero advertencias y once sugerencias.
- `npm.cmd run test:browser`: Chromium Headless Shell 161.0.8219.4, Windows, servidor local. A 390 y 1366 px se prueban servicios, demos, filtros, revisión, reinicio, foco y borrador. A 320, 768 y 1920 px se comprueban estructura, desbordamiento horizontal, silencio inicial y acceso directo a Contacto. También se prueban Canvas 2D y lectura sin JavaScript.
- El recorrido de la compilación no permite solicitudes fuera del servidor local ni métodos distintos de GET. La prueba usa únicamente datos ficticios.

## Comparación de la intro

Se usó el mismo Chromium y el mismo reloj simulado en ambas versiones, con `?lite`, a 390 × 844 y 1366 × 768. Se compararon los canales RGB de capturas completas. El umbral fue una diferencia mayor a 16 niveles en algún canal:

| Instante desde el inicio del reloj | 390 × 844 | 1366 × 768 |
| --- | ---: | ---: |
| 240 ms, palabra | 0 píxeles | 0 píxeles |
| 1264 ms, partículas | 0 píxeles | 0 píxeles |
| 2944 ms, llegada | 18 píxeles | 16 píxeles |

Las capturas del recorrido con reloj real también incluyen portada, servicios, cabañas, alertas y contacto; las animaciones no son comparables píxel por píxel si se toman en instantes distintos. No se verificaron Safari, Firefox, gestos en hardware táctil ni calidad acústica. No se publicó el sitio.
