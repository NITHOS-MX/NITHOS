/**
 * Lienzos del diálogo de alertas. #geo muestra el mapa y #assembly solo las
 * partículas de entrada. El reloj de la escena llama a drawMap mientras el
 * diálogo está abierto. Aquí nunca se inicia un segundo requestAnimationFrame.
 */
import { easeBetween, TAU, lerp, cos, sin } from './math.js';
import { mapHeight, mapWidth } from './map-base.js';

const samplesPerRoute = 88;

function sampleRoutes(context, width, height) {
  // Incluir los extremos. El último punto de cada trayecto lleva una estrella.
  return context.standardRoutes.flatMap(path =>
    Array.from({ length: samplesPerRoute }, (_, sample) => {
      const [x, y] = context.pointOnRoute(path, sample / (samplesPerRoute - 1));
      return [(width * x) / mapWidth, (height * y) / mapHeight];
    }),
  );
}

function drawAssembly(context, layer, width, height, markers, reveal) {
  layer.save();
  layer.globalCompositeOperation = 'lighter';
  markers.forEach(([targetX, targetY], index) => {
    // Cada partícula converge a su destino mientras gira y reduce su radio.
    // La semilla individual desfasa los inicios y evita una llegada simultánea.
    const [phase, intensity, speed, delay] = context.particles[index];
    const progress = easeBetween(reveal, 0.15 * delay, 0.61 + 0.25 * speed);
    const angle = TAU * phase + progress * 2.3;
    const radius = (1 - progress) * 0.43 * (0.54 + 0.46 * intensity);
    const x = lerp(width * 0.5, targetX, progress) + width * radius * cos(angle);
    const y = lerp(height * 0.5, targetY, progress) + height * radius * sin(angle);
    layer.globalAlpha = (1 - easeBetween(reveal, 0.68, 0.97)) * (0.26 + 0.7 * intensity);
    if ((index + 1) % samplesPerRoute === 0) {
      context.star(layer, x, y, 3.9);
    } else {
      layer.fillStyle = speed > 0.23 ? '#ecfaff' : '#558aff';
      layer.fillRect(x, y, 1.4, 1.4);
    }
  });
  layer.restore();
}

export function createAlertMap(context, mapCanvas, assembly, controls, state) {
  let mapTime = 0;
  let reveal = 0;
  let background;
  let mapLayer;
  let particleLayer;
  let markers;
  let lastShipments;
  let lastRatio;
  let indexedShipments;
  let assemblyDirty = true;

  function prepareLayers(width, height) {
    // El tamaño CSS y el número de píxeles físicos pueden cambiar de forma
    // independiente al girar el móvil, cambiar de monitor o aplicar zoom.
    const ratio = context.pixelRatio;
    if (lastRatio === ratio && background?.width === Math.ceil(width * ratio) &&
        background.height === Math.ceil(height * ratio)) return;
    lastRatio = ratio;
    background = document.createElement('canvas');
    const base = context.resizeCanvas(background, width, height, ratio);
    context.drawMapBase(base, width, height);
    mapLayer = context.resizeCanvas(mapCanvas, width, height, ratio);
    particleLayer = context.resizeCanvas(assembly, width, height, ratio);
    markers = null;
    assemblyDirty = true;
  }

  function beginReveal() {
    // Preparar el fondo en el primer fotograma, después de abrir el diálogo.
    reveal = context.paused ? 1 : 0;
    assemblyDirty = true;
  }

  /** @param {number} deltaSeconds Tiempo desde la última actualización del mapa. */
  function drawMap(deltaSeconds) {
    const width = mapCanvas.clientWidth;
    const height = mapCanvas.clientHeight;
    if (width < 1 || height < 1) return;
    prepareLayers(width, height);

    // Tráfico y desvíos editan objetos existentes. Solo Reiniciar crea otra lista.
    if (lastShipments !== state.shipments) {
      lastShipments = state.shipments;
      indexedShipments = Array.from(lastShipments.entries());
    }
    mapLayer.drawImage(background, 0, 0, width, height);
    const positions = context.paintRoutes(
      mapLayer, width, height, indexedShipments, state.selectedOrder, mapTime,
      state.manualMode, state.threshold, state.reviewed, context.paused, state.hoveredOrder,
    );
    positions.forEach(([x, y], index) => {
      // Un botón HTML por unidad hace el mapa navegable con teclado.
      const point = controls[index].point;
      const transform = 'translate(' + x + 'px,' + y + 'px)';
      if (point.style.transform !== transform) point.style.transform = transform;
    });
    mapTime += deltaSeconds;

    // Cuando desaparece la última partícula, limpiar solo una vez y dejar el
    // segundo lienzo en reposo. Con movimiento reducido ni siquiera se muestrean rutas.
    if (!assemblyDirty) return;
    reveal = context.paused ? 1 : Math.min(1, reveal + deltaSeconds * 1.26);
    mapCanvas.style.opacity = 0.19 + 0.81 * easeBetween(reveal, 0.13, 0.84);
    particleLayer.clearRect(0, 0, width, height);
    assemblyDirty = reveal < 1;
    if (assemblyDirty) {
      markers ??= sampleRoutes(context, width, height);
      drawAssembly(context, particleLayer, width, height, markers, reveal);
    }
  }

  return { beginReveal, drawMap };
}
