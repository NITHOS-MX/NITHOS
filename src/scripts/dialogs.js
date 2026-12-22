/**
 * Un único diálogo modal activo para el portafolio. El <dialog> nativo hace
 * inerte el resto del documento. Guardamos el disparador también cuando un
 * segundo diálogo sustituye al primero (artículo → demo, por ejemplo).
 */
import { root, find, findAll } from './dom.js';

function renderCounters(counters) {
  const stats = find('#stats');
  stats.replaceChildren();
  for (const [label, count] of Object.entries(counters)) {
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = label;
    value.textContent = String(count);
    stats.append(term, value);
  }
}

export function createDialogs(context) {
  let activeDialog = null;
  let previousFocus = null;

  function closeDialog(restoreFocus = true) {
    if (!activeDialog) return;
    const dialog = activeDialog;
    activeDialog = null;
    dialog.close();
    root.classList.remove('locked');
    if (restoreFocus && previousFocus?.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }
    previousFocus = null;
    context.invalidate();
  }

  function openDialog(id, trigger) {
    const dialog = document.getElementById(id);
    if (!(dialog instanceof HTMLDialogElement) || dialog === activeDialog) return;
    if (context.menuOpen) context.setMenu(false);
    const focusTarget = previousFocus || trigger || document.activeElement;
    if (activeDialog) closeDialog(false);
    context.skipIntro();
    if (id === 'about') renderCounters(context.counters);

    dialog.showModal();
    activeDialog = dialog;
    previousFocus = focusTarget;
    root.classList.add('locked');
    dialog.querySelector('.modalBody').scrollTop = 0;
    dialog.querySelector('[data-close]')?.focus({ preventScroll: true });
    if (id === 'demo') {
      context.counters['Demo de software']++;
      context.openDemo();
    }
    if (id === 'website') context.counters['Sitio de ejemplo']++;
    context.invalidate();
  }

  for (const dialog of findAll('dialog')) {
    // Escape y clic en el fondo comparten la limpieza y la devolución del foco.
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeDialog();
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      const { clientX, clientY } = event;
      if (clientX < left || clientX > right || clientY < top || clientY > bottom) {
        closeDialog();
      }
    });
  }

  // La delegación funciona también cuando el clic cae sobre el SVG de un botón.
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.open) openDialog(button.dataset.open, button);
    if (button.hasAttribute('data-close')) closeDialog();
    if (button.dataset.talk) {
      closeDialog(false);
      context.startInquiry(button.dataset.talk);
    }
  });

  return {
    get activeDialog() { return activeDialog; },
    closeDialog,
    openDialog,
  };
}
