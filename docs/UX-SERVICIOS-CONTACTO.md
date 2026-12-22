# NITHOS · Elegir un servicio y preparar un borrador

> Nota histórica del prototipo. La implementación actual permite revisar y copiar un mensaje y, en una página procesada por Netlify Forms, solicitar una consulta. Los campos obligatorios y el flujo actual se describen en [GUIA-MANTENIMIENTO.md](GUIA-MANTENIMIENTO.md).

La referencia metodológica fue UI UX Pro Max, no la apariencia de su web. Se consultó la revisión `babcba7` en el dominio `ux` para validación junto al campo y tamaño de objetivos táctiles. Se mantuvieron los colores, la tipografía, las animaciones y la navegación del portafolio.

| Decisión | Motivo |
| --- | --- |
| Distinguir el servicio abierto mediante un borde lateral y una superficie de fondo. | La selección se reconoce por su forma además del color. Se mantiene `aria-expanded` en el botón. |
| Rotular la zona «Simulación» y mostrar datos de ejemplo. | El visitante puede elegir una opción, ver el resultado y cambiar su decisión. En móvil la prueba sigue al servicio seleccionado. |
| Colocar el proyecto antes de los datos personales. | Es el único dato necesario para producir un borrador útil. Nombre y correo opcionales se omiten del resultado si se dejan vacíos. |
| Usar «Revisar borrador» y «Borrar borrador». | Los verbos distinguen revisar, borrar y enviar. El prototipo no transmite información. |
| Mostrar errores junto al campo y enfocar el primer error al intentar revisar. | La instrucción se mantiene visible, se vincula con `aria-describedby` y no depende sólo de un borde de color. |
| Apilar los datos opcionales en pantallas estrechas y reservar al menos 44 px de alto para controles del formulario. | Evita campos estrechos y facilita la interacción táctil. |

## Qué puede probar el visitante

| Servicio | Acción y resultado |
| --- | --- |
| Páginas web | El tamaño del grupo determina qué cabaña se recomienda y cuál se abre en Bruma. |
| Software a medida | La cita de Ana ocupa una hora. Moverla libera la anterior y mantiene intacta la de Luis. |
| Automatización | El corte de cada turno identifica un ticket repetido, muestra el importe excluido y recalcula el total en pesos. |
| Conexión de sistemas | Una venta descuenta termos del inventario y suma unidades por empacar. El inventario inicial es de 12 termos. |
| Asesoría y soporte | La estimación multiplica los minutos diarios por 20 días de trabajo. Mide el tiempo dedicado a la tarea. El visitante puede preparar una consulta sin reemplazar su texto propio. |

Las simulaciones solo cambian el estado local de la página. Para comprobar los cinco recorridos en cinco anchos de pantalla, ejecuta `npm run build` y después `npm run test:services`.

## Comprobación

Con la compilación local de Astro, `npm.cmd run test:browser` recorrió el sitio en Chromium a 320, 390, 768, 1366 y 1920 px. A 390 y 1366 px se probó el proyecto vacío, el foco en el campo con error, el ejemplo de ayuda, el correo inválido, la revisión sin datos personales y la conservación de un texto propio. Se comprobó también el flujo previo de copiar y editar y la restauración de las seis secciones tras recargar. Son pruebas automatizadas, no sesiones con usuarios ni una certificación WCAG.
