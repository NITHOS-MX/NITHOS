# Guía de CSS con la portada de NITHOS

Empieza con el botón **Ver servicios**. Abre `src/components/Inicio.astro` y localiza el enlace con `class="btn blue"`. Astro escribe ese enlace en el HTML. El navegador lo coloca, lo pinta y responde al puntero con reglas de varias hojas. Para seguir el ejemplo, abre el sitio con `npm.cmd run dev`, pulsa F12 y usa el selector de elementos sobre el botón.

## 1. Qué regla pinta cada parte

En `src/pages/index.astro` aparece `import '../styles/nithos.css'`. Ese archivo ordena 19 importaciones. Vite las procesa al compilar. Las carpetas ayudan a encontrar el código y no añaden prioridad a las reglas. El CSS de `noscript.css` se inserta aparte en el HTML para las visitas sin JavaScript.

| Pregunta sobre «Ver servicios» | Dónde mirar en `src/styles/` | Efecto |
| --- | --- | --- |
| ¿De dónde sale el azul? | `base/theme.css`, `:root` | Define `--primary-button` |
| ¿Por qué se alinean texto y flecha? | `layout/page.css`, `.btn` | Aplica `inline-flex` y centra en el eje transversal |
| ¿Cómo cambio el alto y el relleno? | `components/buttons.css`, `.btn` | Define `min-height` y `padding` |
| ¿Cómo se iluminan los bordes? | `components/buttons.css`, `.blue` y `.blue:hover` | Aplica el degradado y varias sombras, incluidas las interiores |
| ¿Qué mueve la flecha? | `sections/home.css`, `.pitch .blue:hover svg` | Traslada el icono 3 px hacia abajo |
| ¿Cómo sé dónde está el teclado? | `base/defaults.css`, `:focus-visible` | Pinta un contorno separado del borde |
| ¿Qué ocurre al pausar? | `base/accessibility.css`, `:root.still` | Detiene las animaciones y transiciones de los descendientes |

Una regla tiene un selector y declaraciones. En `.blue { background: var(--primary-button); }`, el selector busca una clase, la propiedad es `background` y el valor se obtiene de una variable. Cambiar `.blue` afecta también al botón de Contacto. Para experimentar solo en Inicio, añade temporalmente en `sections/home.css` lo siguiente.

```css
.pitch .btn.blue {
  --primary-button: linear-gradient(108deg, #365fcd, #1641aa);
}
```

El cambio local gana porque el enlace ya tiene un valor propio para la variable. El valor definido en `:root` sigue disponible en el resto del documento.

## 2. Cómo decide el navegador

1. **Filtra** las reglas cuyo selector coincide y cuyas condiciones `@media` están activas.
2. **Compara origen, importancia y capas**. Las hojas del sitio pertenecen al mismo origen de autor y no usan `@layer`. Una declaración normal pierde ante una importante del mismo origen. También existen reglas del navegador y del usuario.
3. **Compara especificidad** entre las declaraciones que siguen empatadas. Se cuentan ID, clases/atributos/pseudoclases y etiquetas/pseudoelementos, en ese orden.
4. **Resuelve el empate por orden**. Si todo lo anterior coincide, manda la última declaración. Importa la propiedad que se compara. Una regla posterior que solo cambia `gap` deja intacta una definición anterior de `padding`.

| Selector | Especificidad | Cómo leerlo |
| --- | --- | --- |
| `h1` | 0,0,1 | Cualquier encabezado de primer nivel |
| `.btn` | 0,1,0 | Un elemento con esa clase |
| `.btn.blue` | 0,2,0 | Ambas clases en el mismo elemento |
| `.choice h3 button` | 0,1,2 | Un botón dentro de un h3 descendiente de .choice |
| `.story > svg` | 0,1,1 | Solo el SVG hijo directo, sin tocar el de la miniatura |
| `#message .fields` | 1,1,0 | La cuadrícula de este formulario |
| `.steps::after` | 0,1,1 | Una caja que genera CSS al final de la lista |

`.btn.blue` ilustra la diferencia con `.btn .blue`, que exige un descendiente. `:hover`, `:focus-visible` y `:focus-within` describen estados. `:is(:hover, :focus-visible)` usa la mayor especificidad de sus argumentos. `::before` y `::after` crean cajas para el adorno. Evita poner instrucciones importantes en `content`, porque los lectores de pantalla pueden tratarlas de manera distinta.

**Ejemplo de empate real.** En `components/buttons.css`, el grupo `.headCTA, .btn` fija `gap: 0.78em`. Más abajo `.btn` fija `gap: 15px`. A 1366 × 768 gana el valor de 15 px en el enlace principal. Al reducir a 390 × 844 el valor calculado pasa a 8 px. La acción de cabecera conserva su propio valor mientras otra regla aplicable no lo cambie.

En DevTools abre **Estilos** para ver declaraciones tachadas. Luego revisa **Calculado** y despliega `gap`. Si aparece una regla distinta de la que esperabas, revisa primero el ancho, la orientación y la clase del elemento. Añadir `!important` puede impedir una adaptación móvil. Aquí se reserva, entre otros usos, para `[hidden]` y las preferencias de accesibilidad.

## 3. Herencia, caja y unidades

El texto hereda normalmente el color y la familia tipográfica. El ancho, borde, margen y relleno no se heredan de esa forma. En `base/defaults.css` los controles usan `font: inherit` y `color: inherit` para mantener la tipografía familiar incluso en un botón nativo. La propiedad abreviada `font` puede reiniciar otros ajustes. Si solo quieres cambiar el tamaño, usa `font-size`.

En `base/theme.css`, `--font-body` es Manrope, `--font-brand` es Michroma y `--font-label` es Exo. Las reglas `@font-face` asocian las familias y pesos con archivos de `public/fonts`. Una ruta que empieza por `/fonts/` parte de la raíz pública. Con `font-display: swap` puede verse primero la fuente de respaldo. Cambiar de fuente modifica el ancho de las palabras y el destino de las partículas de la intro.

`box-sizing: border-box` incluye el borde y el relleno dentro del ancho declarado. El margen queda fuera. Si una tarjeta con ancho de 300 px tiene 20 px de relleno y un borde de 1 px por lado, le quedan 258 px para el contenido. Un `box-shadow` puede sobresalir sin ocupar espacio adicional.

| Unidad | Uso en NITHOS |
| --- | --- |
| `px` | Contornos, separaciones pequeñas y medidas que se comparten con Canvas. Un píxel CSS puede cubrir varios píxeles físicos. |
| `rem` | Se calcula con el tamaño de la raíz. Con la raíz actual de 16 px, `4.25rem` equivale a 68 px. |
| `em` | En el tamaño de un icono depende de la fuente del propio elemento. En `font-size` se refiere a la fuente del padre. |
| `%` | Depende de la propiedad. Un ancho suele tomar como referencia el bloque contenedor. |
| `vw`, `vh`, `svh` | Una centésima del ancho, altura de referencia o altura pequeña de la ventana. `svh` reduce saltos causados por las barras móviles. |
| `fr` | Fracción del espacio disponible de una cuadrícula después de descontar los huecos. |

## 4. Leer las fórmulas

```css
/* layout/page.css */
.wrap {
  margin-inline: auto;
  width: min(100% - var(--gutter) * 2, 1510px);
}

/* sections/home.css, regla general */
h1 {
  font-size: clamp(4.25rem, min(6.58vw, 10.25svh), 8rem);
}
```

- `min()` elige el valor menor. En una ventana ancha el contenido deja de crecer a 1510 px y `margin-inline: auto` reparte el sobrante.
- `max()` impone un piso. En `#inicio`, `min-height: max(685px, 100svh)` permite que la sección ocupe la altura pequeña de la pantalla sin bajar de 685 px en la regla general.
- `clamp(mínimo, preferido, máximo)` acota un valor fluido. A 1366 × 768, el ancho propone unos 89.9 px y la altura unos 78.7 px. Gana 78.7, que está entre 68 y 128 px. Una regla móvil puede reemplazar toda la fórmula.
- `calc()` combina medidas compatibles. En `.choice`, `opacity: calc(0.46 + 0.54 * var(--entry, 1))` convierte un avance de 0.5 en una opacidad de 0.73. Si JavaScript no define la variable, el valor de respaldo 1 deja todo legible.

## 5. Flexbox y Grid en la página

**Flexbox** distribuye elementos sobre un eje principal. En `layout/header.css`, `.rail` usa `justify-content: space-between` para separar marca, menú y herramientas. `align-items: center` en `layout/page.css` alinea su altura. En `.actions` el ajuste `flex-wrap: wrap` permite pasar una acción a otra línea. Si usas `flex-direction: column`, cambia la dirección de ambos ejes.

**Grid** controla filas y columnas. En `sections/projects.css` la galería usa `repeat(2, minmax(0, 1fr))`. El cero permite que la pista se encoja aunque la imagen mida más. `aspect-ratio: 1.66` reserva la proporción de la portada. En la vista compacta la galería tiene una columna y la proporción pasa a 1.78.

Contacto tiene dos cuadrículas. La exterior `.contactGrid` reparte el texto y el formulario en `0.87fr 1.13fr` con un hueco de 5%. La interior `.fields` ordena los campos. A 940 px sus campos pasan a una columna. En modo compacto el formulario ya ocupa el ancho completo y recupera dos columnas. A 570 px los campos vuelven a una. Este es un buen ejemplo de por qué hay que leer las reglas en orden.

## 6. Posición, profundidad y movimiento

`#head` usa `position: fixed` y `z-index: 21`. `--bar` reserva espacio al navegar mediante `scroll-padding-top`. En la portada, `#inicio` usa `position: relative` y `isolation: isolate`. Su fondo `#space` se coloca con `position: absolute`, `inset: 0` y `z-index: -1`. El aislamiento mantiene ese valor negativo dentro de la portada. Los niveles de contextos de apilamiento distintos no se comparan directamente. Un `dialog` abierto con `showModal()` entra en la capa superior del navegador.

Dentro de `#space`, `#rear` queda detrás del disco y `#front` delante. El usuario interactúa con `#spin`, una zona transparente que acepta puntero y teclado. Las medidas de los lienzos las asigna también `scene/layout.js`. Editar solo el ancho CSS puede desalinear el planeta y el área de arrastre.

Una **transición** responde a un cambio de estado. Al pasar el cursor sobre `.project`, la imagen cambia de escala durante 0.98 s con `var(--ease)`. Una **animación** tiene una secuencia propia. Busca `@keyframes glide` en `sections/home.css`, `bars` en `layout/header.css` y `open` en `components/dialogs.css`. Un tercer mecanismo es el desplazamiento. En `scene/scroll.js`, `updateSteps` escribe `--light` y `--copy`. `sections/about.css` convierte esos valores en brillo y posición. El resultado se puede recorrer en ambos sentidos.

`prefers-reduced-motion: reduce` y la clase `.still` cubren los efectos de CSS. El reloj de JavaScript consulta además `state.paused`. Cambiar solo una de las dos capas puede dejar una animación activa.

## 7. Diseño adaptable y organización

La consulta `(max-width: 780px), (max-width: 940px) and (orientation: portrait)` acepta cualquiera de las dos ramas. Un dispositivo de 820 × 1180 es compacto y uno de 820 × 600 no lo es para esta regla. La cabecera tiene además su propio corte a 940 px. Si cambias la definición del modo compacto, revisa también `compactScreen` en `src/scripts/main.js`. Prueba un píxel a cada lado del corte.

Los estilos siguen siendo globales. Las clases `.btn` y `.section` se comparten, JavaScript mueve el panel `#serviceVisual` entre dos padres y los estados de `html` afectan a muchos componentes. Pasar este conjunto a estilos locales de Astro alteraría qué elementos coinciden y cómo se resuelven los empates. Un componente futuro, autocontenido, puede usar su propio `<style>` si ninguna regla cruzada depende de esos selectores.

Para encontrar el resto de hojas, consulta el [mapa de módulos](ARQUITECTURA.md). Modifica el archivo de la sección y sus consultas al final. Si el cambio afecta a todo el sitio, empieza por `base/theme.css` o el componente compartido.

## 8. Prácticas con resultado comprobable

1. **Aísla un color.** Prueba la variable local del principio en DevTools. Comprueba que «Solicitar consulta» conserva su degradado y que Tab sigue mostrando el contorno.
2. **Predice una regla.** Selecciona `.fields` a 1024, 820 vertical y 390 px. Activa la superposición Grid y cuenta las columnas. Espera dos, dos y una. Cambia el tamaño de 820 × 1180 a 820 × 600. El ancho permanece igual, la orientación cambia y ahora aparece una sola columna.
3. **Observa la herencia.** Cambia temporalmente `--font-label` por `Arial` en `:root`. Compara las etiquetas con el cuerpo del texto y el logotipo.
4. **Sigue una animación.** Inspecciona `.steps li`. Desplázate lentamente, observa `--light` y `--copy` y activa la pausa. Busca la línea que escribe cada valor en `updateSteps`.
5. **Verifica la versión móvil.** Ensaya una variación de `gap` en `.pitch .actions`. Revisa 320 y 390 px, orientación horizontal y zoom. Revierte el experimento antes de comparar contra la referencia.

Recargar descarta los cambios hechos solo en DevTools. Si editaste archivos, guarda primero tu trabajo y revierte únicamente tus líneas de práctica. Para automatizar la comparación, sigue el [procedimiento de mantenimiento](GUIA-MANTENIMIENTO.md).
