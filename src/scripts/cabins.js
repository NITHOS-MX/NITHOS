/** Bruma simula una estancia dentro de #website sin cambiar la URL del portafolio. */
import { findAll, setPressed, find } from './dom.js';

export function createCabins(context) {
  const lightOptions = findAll('.timePicker button');
  const landscape = find('.webView');
  const cards = findAll('#website [data-cabin]');
  const summary = find('#cabinInfo');
  const result = find('#br-result');
  const nights = find('#br-nights');

  lightOptions.forEach((button, index) => {
    button.onclick = () => {
      lightOptions.forEach(option => setPressed(option, option === button));
      // El CSS interpreta 0, 1 y 2 como mañana, atardecer y noche.
      landscape.dataset.light = String(index);
    };
  });

  function clearPreview() {
    result.textContent = '';
  }

  for (const card of cards) {
    card.onclick = () => {
      cards.forEach(item => setPressed(item, item === card));
      summary.textContent = card.dataset.cabin + ' · Hasta ' + card.dataset.guests + ' huéspedes';
      clearPreview();
    };
  }

  for (const button of findAll('#website [data-br-go]')) {
    button.onclick = () => {
      // El foco sigue el recorrido de teclado dentro del diálogo.
      const section = document.getElementById(button.dataset.brGo);
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start', behavior: context.paused ? 'instant' : 'smooth' });
    };
  }

  nights.onchange = clearPreview;
  find('#br-preview').onclick = () => {
    const stay = summary.textContent + ' · ' + nights.selectedOptions[0].textContent;
    result.textContent = 'Tu plan: ' + stay + '. No se ha realizado ninguna reserva.';
  };
  return {};
}
