/** Revelado reversible de secciones y avance de la línea de trabajo de Nosotros. */
import { find, findAll, root } from '../dom.js';
import { clamp, easeBetween } from '../math.js';

const REVEAL_SELECTOR = '.section .intro,.choice,.project,.story,.contactGrid>.intro,form';

export function createScrollEffects() {
  const steps = find('.steps');
  const milestones = Array.from(steps.children);
  const reveals = findAll(REVEAL_SELECTOR).map(element => ({
    element,
    service: element.matches('.choice'),
    cover: element.matches('.project') ? element.querySelector('.cover') : null,
    offset: 0,
    progress: null,
  }));

  // Adelantar la decodificación evita bloquear el primer desplazamiento a Proyectos.
  for (const image of findAll('.project .cover img')) {
    image.decode?.().catch(() => {
      // Si el navegador descarta la imagen, el elemento vuelve a cargarla al pintarse.
    });
  }

  function updateSteps(viewportHeight, still) {
    const tops = milestones.map(row => row.getBoundingClientRect().top);
    const radius = milestones[0].firstElementChild.offsetHeight / 2;
    const range = clamp(viewportHeight * 0.30, 156, 254);
    // El umbral sube con cada paso. La luz precede al texto y se solapa con la línea.
    const travel = tops.map((top, index) => viewportHeight * (0.84 - index * 0.055) - top);
    let line = 0;
    milestones.forEach((row, index) => {
      const progress = still ? 1 : clamp(travel[index] / range);
      row.style.setProperty('--light', easeBetween(progress, 0, 0.9));
      row.style.setProperty('--copy', easeBetween(progress, 0.21, 1));
      if (index + 1 < milestones.length) {
        const gap = travel[index] - travel[index + 1];
        const advance = still ? 1 : easeBetween(travel[index] - range * 0.34, 0, gap);
        line += (tops[index + 1] - tops[index]) * advance;
      }
    });
    const length = tops.at(-1) - tops[0];
    steps.style.setProperty('--line-start', radius + 'px');
    steps.style.setProperty('--line-length', length + 'px');
    steps.style.setProperty('--line-progress', length > 0 ? line / length : 1);
  }

  function updateReveals(viewportHeight, still) {
    // Medir en bloque y descontar la traslación previa impide que el propio
    // efecto altere el cálculo del cuadro siguiente al invertir el desplazamiento.
    const positions = reveals.map(({ element, offset }) => element.getBoundingClientRect().top - offset);
    const remaining = root.scrollHeight - viewportHeight - window.scrollY;
    reveals.forEach((item, index) => {
      const { element, cover, service } = item;
      const start = viewportHeight * (service ? 0.98 : 0.91);
      const distance = viewportHeight * (service ? 0.22 : 0.32);
      const top = Math.min(positions[index], start - distance + remaining);
      const progress = still || element.matches(':focus-within')
        ? 1 : easeBetween(start - top, 0, distance);
      if (progress === item.progress) return;
      item.progress = progress;
      if (service) {
        element.style.setProperty('--entry', progress);
        return;
      }
      const hidden = 1 - progress;
      const target = cover || element;
      const shift = hidden * (cover ? 48 : 32);
      item.offset = cover ? 0 : shift;
      target.style.translate = hidden ? `0 ${shift}px` : '';
      target.style.opacity = hidden ? 1 - hidden * 0.85 : '';
      if (cover) {
        cover.style.clipPath = hidden ? `inset(${hidden * 13}% round ${16 + hidden * 24}px)` : '';
      }
    });
  }

  return { updateSteps, updateReveals };
}
