/**
 * Único reloj de las escenas. La hora que entrega requestAnimationFrame está
 * en milisegundos. Cada simulación recibe segundos y limita los saltos al volver.
 */
import { root } from '../dom.js';
import { advanceOrbit } from '../geometry.js';
import { contactProgress } from '../hands.js';
import { clamp, TAU } from '../math.js';
import { fitCanvas } from './canvas.js';
import { drawStars } from './sky.js';

function advancePlanet(state, seconds) {
  state.time += seconds;
  if (!state.drag) {
    [state.rotation, state.angularSpeed] = advanceOrbit(state.rotation, state.angularSpeed, seconds);
  }
  // Acercamiento exponencial independiente de la frecuencia de actualización.
  const response = 1 - Math.exp(-seconds * 5.4);
  state.driftX += (state.pointerX - state.driftX) * response;
  state.driftY += (state.pointerY - state.driftY) * response;
}

export function createLoop({
  state, elements, layout, intro, dialogs, alerts, services, hologram, hands, particles, drawPlanet,
}) {
  let frameRequest = null;
  let lastPlanetMs = 0;
  let lastStarsMs = 0;
  let lastHologramMs = 0;
  let lastHandsMs = 0;
  let lastMapMs = 0;
  let lastProgress = -1;
  let slowFrames = 0;
  let hologramTime = 0;
  let handsTime = 0;
  let starsTime = 0;
  let starsVisible = false;

  function requestFrame() {
    if (frameRequest === null && !document.hidden) {
      frameRequest = requestAnimationFrame(renderFrame);
    }
  }

  /** Fuerza un último dibujo incluso en pausa, por ejemplo al rotar con el teclado. */
  function invalidate() {
    state.dirty = true;
    requestFrame();
  }

  function renderMap(now, dirty) {
    if (dialogs.activeDialog !== alerts.demoDialog) return;
    if (dirty || now - lastMapMs > 31) {
      alerts.drawMap(state.paused ? 0 : Math.min(0.085, (now - lastMapMs) / 1000));
      lastMapMs = now;
    }
    if (!state.paused) requestFrame();
  }

  function renderHologram(now, dirty) {
    if (!state.hologramVisible || (!dirty && now - lastHologramMs <= 32)) return;
    const canvas = elements.hologram;
    fitCanvas(canvas, state.pixelRatio);
    if (!state.paused) hologramTime += Math.min(0.08, (now - lastHologramMs) * 0.001);
    hologram.drawHologram(
      canvas.getContext('2d'), canvas.clientWidth, canvas.clientHeight, services.selectedTopic, hologramTime, 1,
    );
    lastHologramMs = now;
  }

  function renderHands(now, dirty) {
    const interval = state.lowDetail ? 65 : 43;
    if (!state.handsVisible || (!dirty && now - lastHandsMs <= interval)) return;
    const canvas = elements.hands;
    fitCanvas(canvas, Math.min(state.pixelRatio, 1.34));
    const progress = state.paused ? 1 : contactProgress(canvas.getBoundingClientRect().top, state.viewportHeight);
    if (!state.paused) handsTime += Math.min(0.07, (now - lastHandsMs) * 0.001);
    hands.drawHands(canvas.getContext('2d'), canvas.clientWidth, canvas.clientHeight, progress, handsTime);
    lastHandsMs = now;
  }

  function renderStars(now, dirty) {
    if (!dirty && now - lastStarsMs <= 45) return;
    if (!state.paused) starsTime += Math.min(0.095, (now - lastStarsMs) * 0.001);
    // Limpiar el lienzo una sola vez al regresar a Inicio y conservar la fase del centelleo.
    const visible = state.heroTop + state.heroHeight < state.viewportHeight - 10;
    if (visible || starsVisible) drawStars(elements.stars, state, particles, starsTime);
    starsVisible = visible;
    lastStarsMs = now;
  }

  function renderPlanet(now, dirty) {
    if (!state.heroVisible) return;
    const elapsed = now - lastPlanetMs;
    if (!dirty && !state.drag) {
      if (state.paused || (state.heroProgress === 1 && lastProgress === 1)) return;
      if (state.lowDetail && elapsed < 30) return;
    }

    // Una pausa larga no es evidencia de una GPU lenta. Reducir el polvo solo
    // después de varios fotogramas costosos y descontar los que fueron fluidos.
    if (elapsed > 47 && elapsed < 130) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 19) state.lowDetail = true;
    if (!state.paused) advancePlanet(state, lastPlanetMs ? clamp(elapsed * 0.001, 0, 0.08) : 0);
    lastPlanetMs = now;

    // Actualizar primero la cámara evita un salto al terminar la intro.
    intro.updateIntro(now);
    drawPlanet();
    if (!root.classList.contains('planetPainted')) root.classList.add('planetPainted');
    lastProgress = state.heroProgress;
    if (document.activeElement === elements.spin) {
      const turns = ((state.rotation / TAU) % 1 + 1) % 1;
      elements.spin.setAttribute('aria-valuenow', String(Math.round(turns * 360)));
    }
  }

  function renderFrame(now) {
    frameRequest = null;
    if (document.hidden) return;
    if (state.layoutDirty) layout.measureLayout();
    if (!state.heroWidth || !state.heroHeight) return;
    if (state.paused && state.scrollDirty) state.dirty = true;
    if (state.scrollDirty || state.dirty) layout.measureScroll();

    // Consumir la marca antes de dibujar conserva una nueva invalidación producida
    // por la intro, los controles o la pérdida de contexto durante este fotograma.
    const dirty = state.dirty;
    state.dirty = false;
    if (dialogs.activeDialog) return renderMap(now, dirty);
    renderHologram(now, dirty);
    renderHands(now, dirty);
    renderStars(now, dirty);
    renderPlanet(now, dirty);
    if (!state.paused) requestFrame();
  }

  // Restablecer los tiempos evita que el fondo acumule segundos de una pestaña oculta.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (frameRequest !== null) cancelAnimationFrame(frameRequest);
      frameRequest = null;
      return;
    }
    lastPlanetMs = 0;
    lastMapMs = lastHologramMs = lastStarsMs = lastHandsMs = performance.now();
    invalidate();
  });

  return { requestFrame, invalidate };
}

/** Preparar las manos en intervalos breves. drawHands completa lo pendiente si hace falta. */
export function warmHandsInBackground(hands) {
  function schedule() {
    if (document.hidden) document.addEventListener('visibilitychange', schedule, { once: true });
    else if ('requestIdleCallback' in window) window.requestIdleCallback(pump, { timeout: 120 });
    else window.setTimeout(pump, 32);
  }
  function pump(idle) {
    if (document.hidden) return schedule();
    const budget = idle && !idle.didTimeout ? Math.min(4, idle.timeRemaining()) : 2;
    if (!hands.warmHands(performance.now() + budget)) schedule();
  }
  schedule();
}
