/** Controles de la escena. Los eventos solo actualizan el estado y solicitan un cuadro. */
import { find, icon, root, setPressed } from '../dom.js';
import { dragVelocity, orbitSpeed } from '../geometry.js';
import { clamp, PI, TAU } from '../math.js';

const ROTATION_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Home', 'End'];

/** Finaliza transiciones pendientes para que el contenido quede legible al pausar. */
function finishTransitions() {
  for (const animation of document.getAnimations()) {
    if (animation.playState !== 'running' || animation.effect?.getTiming().iterations === Infinity) continue;
    try {
      animation.finish();
    } catch {
      // Algunas animaciones carecen de un tiempo final accesible.
      animation.cancel();
    }
  }
}

function bindMotion(state, intro, preference, invalidate) {
  const button = find('#pause');

  function setPaused(paused, initializing = false) {
    state.paused = paused;
    root.classList.toggle('still', paused);
    setPressed(button, paused);
    button.title = paused ? 'Reanudar animaciones' : 'Pausar animaciones';
    button.setAttribute('aria-label', button.title);
    button.innerHTML = icon(paused ? 'play' : 'pause');
    if (paused) {
      // Al recargar, la bienvenida estática puede seguir pendiente de restaurar la lectura.
      if (!initializing) intro.skipIntro();
      finishTransitions();
    }
    invalidate();
  }

  button.addEventListener('click', () => setPaused(!state.paused));
  preference.addEventListener('change', event => setPaused(event.matches));
  find('#restart').addEventListener('click', () => {
    if (state.paused) setPaused(false);
    if (location.hash) {
      try {
        history.pushState(null, '', '#inicio');
      } catch {
        // Repetir sigue siendo posible si el navegador restringe el historial.
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    intro.startIntro(true);
  });
  setPaused(state.paused, true);
}

function bindSpin({ spin, hero }, state, intro, invalidate) {
  function resetPointer() {
    state.pointerX = state.pointerY = 0;
    state.cursorX = state.cursorY = null;
  }

  spin.addEventListener('pointerdown', event => {
    if (state.drag || event.isPrimary === false || event.button !== 0 || !state.planetRadius) return;
    intro.skipIntro();
    state.drag = { x: event.clientX, y: event.clientY, time: performance.now(), id: event.pointerId };
    state.angularSpeed = 0;
    spin.setPointerCapture(event.pointerId);
    invalidate();
  });

  spin.addEventListener('pointermove', event => {
    const { drag, planetRadius } = state;
    if (!drag || drag.id !== event.pointerId || !planetRadius) return;
    const deltaX = event.clientX - drag.x;
    const now = performance.now();
    // Dividir por el radio permite el mismo giro relativo en una pantalla pequeña.
    state.rotation += (deltaX * 1.16) / planetRadius;
    state.angularSpeed = dragVelocity(state.angularSpeed, deltaX, planetRadius, now - drag.time);
    drag.x = event.clientX;
    drag.time = now;
    if (!state.paused) state.pointerY = clamp((event.clientY - drag.y) / planetRadius, -1, 1);
    invalidate();
  });

  function finishDrag(event) {
    if (state.drag?.id !== event.pointerId) return;
    // Soltar tras una pausa cancela la inercia del último movimiento.
    if (performance.now() - state.drag.time > 120) state.angularSpeed = orbitSpeed;
    state.drag = null;
    resetPointer();
    invalidate();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    spin.addEventListener(type, finishDrag);
  }

  spin.addEventListener('keydown', event => {
    const { key } = event;
    if (!ROTATION_KEYS.includes(key)) return;
    event.preventDefault();
    intro.skipIntro();
    if (key === 'Home') state.rotation = 0;
    else if (key === 'End') state.rotation = TAU - 0.001;
    else {
      const direction = key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : 1;
      state.rotation += (direction * PI) / 12;
    }
    state.angularSpeed = orbitSpeed;
    invalidate();
  });

  hero.addEventListener('pointermove', event => {
    if (state.paused || event.pointerType !== 'mouse') return;
    state.cursorX = event.clientX;
    state.cursorY = event.clientY - state.heroTop;
    state.pointerX = (2 * event.clientX) / state.heroWidth - 1;
    if (!state.drag) state.pointerY = (2 * state.cursorY) / state.heroHeight - 1;
  }, { passive: true });
  hero.addEventListener('pointerleave', resetPointer);
}

/** Se enlaza una vez al cargar la página. Repetir la intro reutiliza los mismos manejadores. */
export function bindControls(elements, state, intro, motionPreference, invalidate) {
  bindMotion(state, intro, motionPreference, invalidate);
  bindSpin(elements, state, intro, invalidate);
}
