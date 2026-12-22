import { find, findAll } from './dom.js';

/**
 * Enlaza cada tarjeta con el <template> que Astro generó para su identificador.
 * El orden visual se puede cambiar sin alterar el destino del botón final.
 */
export function createArticles(context) {
  const title = find('#artTitle');
  const content = find('#articleText');
  const action = find('#articleAction');
  const actionLabel = action.querySelector('span');

  for (const card of findAll('[data-story]')) {
    const template = document.getElementById(`story-${card.dataset.story}`);
    const { action: label, dialog, topic } = template.dataset;
    card.addEventListener('click', () => {
      context.counters['Artículos leídos']++;
      title.textContent = card.querySelector('strong').textContent;
      // Mover el original vaciaría la plantilla para la próxima lectura.
      content.replaceChildren(template.content.cloneNode(true));
      actionLabel.textContent = label;

      // El diálogo se reutiliza. Reemplazar la acción evita registrar un
      // manejador adicional cada vez que el visitante abre una guía.
      action.onclick = () => {
        if (dialog) {
          context.openDialog(dialog, card);
          return;
        }
        context.closeDialog(false);
        context.startInquiry(topic);
      };
      context.openDialog('article', card);
    });
  }
}
