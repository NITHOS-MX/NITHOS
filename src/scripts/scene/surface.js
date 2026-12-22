/**
 * Selección del motor de la esfera. La imagen de fondo de #sphere cubre la
 * espera inicial mientras se descarga la textura y se compila el shader.
 */
import { createCanvasSurface } from '../canvas-surface.js';
import { clamp } from '../math.js';
import { createPlanetRenderer } from '../webgl.js';

const TEXTURE_URL = '/images/planet-texture.webp';

export function createSurface({ sphere, surface }, state, invalidate) {
  const software = createCanvasSurface(sphere);
  let renderGL = null;

  function loadLocalPlanet(blob, useWebGL) {
    const texture = new Image();
    const url = blob ? URL.createObjectURL(blob) : TEXTURE_URL;
    function useCanvas() {
      renderGL = null;
      software.readTexture(texture);
      invalidate();
    }
    texture.onload = () => {
      if (blob) URL.revokeObjectURL(url);
      if (useWebGL) renderGL = createPlanetRenderer(surface, texture, useCanvas);
      if (renderGL) invalidate();
      else useCanvas();
    };
    texture.onerror = () => {
      // Si la textura falla, sigue visible la imagen de fondo del planeta.
      if (blob) URL.revokeObjectURL(url);
    };
    texture.src = url;
  }

  function startPlanetWorker(texture) {
    const worker = new Worker(new URL('../planet.worker.js', import.meta.url), { type: 'module' });
    let painted = false;
    let busy = false;
    let latest = null;

    function fallback() {
      worker.onmessage = worker.onerror = null;
      worker.terminate();
      renderGL = null;
      // Tras transferir #surface ya no podemos pedirle un contexto en la página.
      // El lienzo independiente #sphere sigue disponible para Canvas 2D.
      loadLocalPlanet(texture, false);
    }
    function draw(...pose) {
      // Al saturarse el trabajador retenemos solo la pose más reciente.
      // Incluye el último cambio de cámara aunque el usuario acabe de pausar.
      if (busy) latest = pose;
      else {
        busy = true;
        worker.postMessage(pose);
      }
      return painted;
    }
    worker.onerror = fallback;
    worker.onmessage = ({ data }) => {
      if (data === 'fallback') return fallback();
      if (data === 'ready') {
        renderGL = draw;
        invalidate();
        return;
      }
      busy = false;
      if (!painted) {
        painted = true;
        invalidate();
      }
      if (latest) {
        const pose = latest;
        latest = null;
        draw(...pose);
      }
    };
    try {
      const canvas = surface.transferControlToOffscreen();
      worker.postMessage({ canvas, texture }, [canvas]);
    } catch {
      fallback();
    }
  }

  async function loadPlanet() {
    let texture;
    try {
      const response = await fetch(TEXTURE_URL);
      if (!response.ok) return;
      texture = await response.blob();
    } catch {
      return loadLocalPlanet(null, false);
    }
    const useWebGL = !state.lowDetail;
    const canTransfer = surface.transferControlToOffscreen && window.Worker && window.createImageBitmap;
    const forceLocal = new URLSearchParams(location.search).has('full');
    if (useWebGL && canTransfer && !forceLocal) {
      try {
        return startPlanetWorker(texture);
      } catch {
        // El navegador puede exponer Worker y bloquear su creación por política de la página.
      }
    }
    loadLocalPlanet(texture, useWebGL);
  }

  /** Los dos motores comparten reloj, giro, posición y fundido con los anillos. */
  function paint(pose, opacity) {
    const { planetRadius, time, rotation, driftX, driftY, lowDetail, pixelRatio } = state;
    if (opacity > 0) {
      const density = lowDetail ? 1 : Math.max(1.23, pixelRatio);
      const size = Math.round(clamp(2 * planetRadius * density, 260, 1180));
      const painted = renderGL?.(size, time, rotation, driftX, driftY);
      sphere.hidden = Boolean(painted);
      surface.hidden = !painted;
      if (!painted) software.paintSurface(planetRadius, lowDetail, pixelRatio, time, rotation);

      // CSS escala una única textura. Así el acercamiento no realoca el búfer en cada cuadro.
      const x = pose.cx - planetRadius;
      const y = pose.cy - planetRadius;
      sphere.style.transform = `translate(${x}px,${y}px) scale(${pose.r / planetRadius})`;
      surface.style.transform = sphere.style.transform;
    }
    sphere.style.opacity = surface.style.opacity = opacity;
  }

  return { loadPlanet, paint };
}
