# Renderizado inicial de NITHOS

## Reproducción y diagnóstico

Se sirvió la compilación estática de Astro en `localhost`. En un contexto de navegador nuevo se dejó pasar el HTML y el CSS y se retuvieron el módulo JavaScript, las fuentes y las imágenes externas. Así se pudo inspeccionar la portada antes del montaje, sin suponer que un retraso fijo coincidía con el fotograma defectuoso.

| Recorrido | Evidencia anterior | Resultado esperado y comprobado |
| --- | --- | --- |
| Visita con intro | El SVG contiene N, I, T, H y S. La O dependía de `scene-6.webp`. A 390 px, en una captura del cuadrante iluminado de la O, la desviación del canal azul era 0,87: solo se veía el fondo. | El planeta y sus anillos ya tienen detalle sin descargar ninguna imagen externa. La misma prueba comprueba que la desviación supera 8. |
| Visita con movimiento reducido | Con el módulo detenido, el canvas de la esfera era visible en (0, 0) con su tamaño HTML predeterminado, 300 × 150. El valle medía 1270 × 720, igual que toda la portada. | El título y el planeta estático son visibles; el canvas inicial está oculto y el valle queda anclado abajo, al 31 % de la altura. |
| Escena montada | Las posiciones definitivas solo se asignan desde JavaScript. | Después del dibujo desaparece el respaldo y queda un único disco visible, circular, ya situado en su posición. |

El fallo se reprodujo **después** de aplicar el CSS. Tampoco hacía falta un cambio de fuente: el logotipo usa trazados SVG y el problema de proporciones aparecía antes de ejecutar el módulo. No se cambió `font-display`, no se añadió una pantalla de espera ni se modificaron los tiempos de la coreografía.

## Corrección

- `opening.css`: incorpora al CSS una miniatura de `scene-6.webp` (224 × 137, 10 736 bytes antes de codificar). Conserva el planeta original y su transparencia sin otra petición para el primer fotograma.
- `Inicio.astro`, `hero.css` y `main.js`: la portada dispone de una representación estática antes del montaje. La clase `planetPainted` se establece después de `drawPlanet()`, no al descargar el módulo. El estado de la intro impide superponer el planeta de portada al logotipo.
- `noscript.css`: si JavaScript está deshabilitado, se mantiene el planeta estático en resolución original.

## Repetir la prueba

Desde `nithos.com.mx`, con las dependencias instaladas:

```powershell
npm.cmd run build
node node_modules/playwright-core/cli.js install chromium webkit
npm.cmd run preview -- --host 127.0.0.1 --port 4517
```

En otra terminal, en el mismo directorio:

```powershell
node scripts/first-paint.mjs chromium webkit
```

La prueba retiene recursos, inspecciona los píxeles del logotipo o las dimensiones de portada, libera las descargas y verifica la composición final y la ausencia de excepciones. `NITHOS_URL` permite cambiar la URL del servidor. También acepta `firefox` si puede iniciar su perfil local.

**Alcance:** Chromium 161 y WebKit 27.2 para Windows, ventanas de 390 × 844 y 1366 × 768. Son pruebas de motores y tamaños de pantalla, no de hardware móvil ni de Safari en iOS. No se obtuvo un resultado de Firefox porque el entorno restringió el acceso a su perfil. La prueba general de Edge también registró un tiempo de espera en la restauración del scroll (`scripts/browser.mjs:98`), ya observado antes de esta corrección; no se cuenta como una verificación aprobada.

**Resultado:** 10/10 escenarios de primer fotograma aprobados (cuatro con recursos retenidos y uno sin JavaScript por motor). La suite general `npm.cmd run test:browser` pasó completa con Chromium 161, incluidas las recargas y las vistas de 320, 390, 768, 1366 y 1920 px. La compilación y las siete pruebas unitarias pasaron; `astro check` informó 0 errores y 0 advertencias.
