/**
 * Acordeón de Servicios. Un solo panel de ejemplos conserva las simulaciones
 * al moverse entre la columna de escritorio y la opción abierta en móvil.
 */
import { findAll, find, setVisible } from './dom.js';
import { createServiceExamples } from './service-examples.js';

const closed = -1;
const easing = 'cubic-bezier(.22,.68,.24,1)';

function animateRows(rows, initialHeights) {
  // Si el usuario toca otra fila a mitad de la transición, partir de la altura
  // que vio y medir el destino sin la animación anterior. Agrupar las lecturas
  // evita recalcular la disposición entre cada escritura.
  for (const row of rows) {
    for (const animation of row.getAnimations()) {
      if (animation.id === 'service-height') animation.cancel();
    }
  }
  const finalHeights = rows.map(row => row.getBoundingClientRect().height);
  rows.forEach((row, index) => {
    if (Math.abs(initialHeights[index] - finalHeights[index]) < 1) return;
    row.animate([
      { height: initialHeights[index] + 'px', overflow: 'clip' },
      { height: finalHeights[index] + 'px', overflow: 'clip' },
    ], { id: 'service-height', duration: 390, easing });
  });
}

function revealExample(panel, detail) {
  const frames = [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }];
  const timing = { duration: 420, easing };
  panel.animate(frames, timing);
  detail.animate(frames, timing);
}

export function createServices(context) {
  const serviceButtons = findAll('.choice h3 button');
  const choices = serviceButtons.map(button => button.closest('.choice'));
  const details = serviceButtons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const topics = choices.map(row => row.querySelector('[data-talk]').dataset.talk);
  const serviceVisual = find('#serviceVisual');
  const showExample = createServiceExamples(context);
  const layout = find('.serve');
  let selectedService = 0;
  let preferredService = closed;

  function placeExample(index, compact) {
    const open = index !== closed;
    const host = compact && open ? choices[index] : layout;
    if (serviceVisual.parentNode !== host) host.append(serviceVisual);
    setVisible(serviceVisual, open || !compact);
    layout.classList.toggle('closed', !open);
    showExample(open ? topics[index] : 'closed');
  }

  function scrollToExample(index, compact) {
    const behavior = context.paused ? 'instant' : 'smooth';
    if (compact) {
      const buttonTop = serviceButtons[index].getBoundingClientRect().top;
      const margin = context.header.offsetHeight + 10;
      if (buttonTop < margin || buttonTop > innerHeight * 0.36) {
        window.scrollBy({ top: buttonTop - margin, behavior });
      }
      return;
    }

    const box = serviceVisual.getBoundingClientRect();
    const top = context.header.offsetHeight + 12;
    const bottom = innerHeight - 12;
    if (box.top >= top && box.bottom <= bottom) return;
    // Si no cabe todo el ejemplo, priorizar el inicio y los primeros controles.
    const alignTop = box.top < top || box.height > bottom - top;
    window.scrollBy({ top: alignTop ? box.top - top : box.bottom - bottom, behavior });
  }

  /**
   * @param {number} index Índice del catálogo, o -1 para cerrar todas las filas.
   * @param {boolean} userAction Distingue un clic de restaurar el diseño tras rotar la pantalla.
   */
  function selectService(index, userAction = true) {
    const compact = context.compactScreen.matches;
    const animate = userAction && !context.paused;
    const heights = animate && !compact ? choices.map(row => row.getBoundingClientRect().height) : null;

    if (userAction) {
      context.counters['Servicios explorados']++;
      if (index === selectedService) index = closed;
      preferredService = index;
    }
    selectedService = index;
    serviceButtons.forEach((button, position) => {
      const active = position === index;
      button.setAttribute('aria-expanded', String(active));
      choices[position].classList.toggle('active', active);
      setVisible(details[position], active);
    });
    placeExample(index, compact);

    if (userAction && index !== closed) scrollToExample(index, compact);
    if (heights) animateRows(choices, heights);
    if (animate && index !== closed) revealExample(serviceVisual, details[index]);
    context.invalidate();
  }

  function selectLinkedService(id) {
    const index = serviceButtons.findIndex(button => button.id === id);
    if (index === closed) return false;
    preferredService = index;
    selectService(index, false);
    return true;
  }

  serviceButtons.forEach((button, index) => {
    button.onclick = () => selectService(index);
  });
  context.compactScreen.addEventListener('change', () => {
    const defaultService = context.compactScreen.matches ? closed : 0;
    selectService(preferredService >= 0 ? preferredService : defaultService, false);
    if (context.menuOpen) context.setMenu(false);
  });

  return {
    get selectedService() { return selectedService; },
    get selectedTopic() { return topics[selectedService] ?? 'closed'; },
    get preferredService() { return preferredService; },
    set preferredService(value) { preferredService = value; },
    selectService,
    selectLinkedService,
  };
}
