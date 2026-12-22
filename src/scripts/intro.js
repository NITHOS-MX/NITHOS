/**
 * Introducción de NITHOS. La palabra del SVG se disuelve hacia el texto de Inicio.
 * La posición del planeta se calcula en geometry.js y se dibuja en la escena común.
 * Este módulo nunca arranca un segundo reloj de animación.
 */
import { find, findAll, root } from './dom.js';
import { createRandom, sin, easeBetween, PI, lerp } from './math.js';
import { introTimeline, introCamera } from './geometry.js';

/** Muestrea el centro de píxeles con opacidad suficiente y devuelve sus coordenadas escaladas. */
function samplePixels(canvas, step, scaleX, scaleY) {
  const { width, height } = canvas;
  const reader = canvas.getContext('2d', { willReadFrequently: true });
  const rgba = reader.getImageData(0, 0, width, height).data;
  const points = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (rgba[(y * width + x) * 4 + 3] > 75) {
        points.push([(x + 0.5) * scaleX, (y + 0.5) * scaleY]);
      }
    }
  }
  return points;
}

function rasterizeWord(wordmark) {
  const canvas = document.createElement('canvas');
  const box = wordmark.querySelector('svg').viewBox.baseVal;
  canvas.width = Math.ceil(box.width);
  canvas.height = box.height;
  const brush = canvas.getContext('2d', { willReadFrequently: true });
  brush.fill(new Path2D(find('#glyphs').getAttribute('d')));
  // Al guardar fracciones de la palabra, el mismo muestreo sirve al girar el teléfono.
  const points = samplePixels(canvas, 2, 1 / box.width, 1 / box.height);
  canvas.width = canvas.height = 1;
  return points;
}

function sampleDestinations(width, height) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, Math.sqrt(520000 / (width * height)));
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const brush = canvas.getContext('2d', { willReadFrequently: true });
  const range = document.createRange();
  brush.scale(scale, scale);
  brush.fillStyle = '#fff';
  brush.textBaseline = 'middle';

  // Un Range mide cada palabra en su línea real, incluso si cambia la fuente o el ancho.
  for (const element of findAll('#head .brand,.pitch h1,.pitch .kicker,.pitch .actions a')) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const style = getComputedStyle(node.parentElement);
      brush.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      if ('letterSpacing' in brush) {
        brush.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      }
      for (const match of node.data.matchAll(/\S+/gu)) {
        const word = match[0];
        range.setStart(node, match.index);
        range.setEnd(node, match.index + word.length);
        const bounds = range.getBoundingClientRect();
        if (bounds.width <= 1 || bounds.height <= 1) continue;
        const label = style.textTransform === 'uppercase' ? word.toUpperCase() : word;
        brush.fillText(label, bounds.left, bounds.top + bounds.height * 0.51, bounds.width);
      }
    }
  }
  const points = samplePixels(canvas, 2, 1 / scale, 1 / scale);
  canvas.width = canvas.height = 1;
  return points;
}

function pairDots(source, destination, box, count) {
  if (!source.length || !destination.length) return [];
  const random = createRandom(5271);
  // Emparejar de izquierda a derecha evita que todas las trayectorias se crucen en el centro.
  function sampleByColumn(points) {
    return Array.from({ length: count }, () => points[Math.floor(random() * points.length)])
      .sort((first, second) => first[0] - second[0]);
  }
  const origins = sampleByColumn(source);
  const targets = sampleByColumn(destination);
  return origins.map(([column, row], index) => ({
    startX: box.left + box.width * column,
    startY: box.top + box.height * row,
    endX: targets[index][0],
    endY: targets[index][1],
    delay: random(),
    drift: random(),
    lift: random(),
    brightness: random(),
    column,
  }));
}

function drawBackdrop(brush, stage, timeline, scene) {
  const { box, w: width, h: height } = stage;
  const count = scene.compact ? 121 : 340;
  for (let index = 0; index < count; index++) {
    const [u, v, size, brightness, phase] = scene.particles[index * 2 + 1];
    const x = width * u;
    const y = v * height * 0.91;
    if (x > box.left - 6 && x < box.right + 6 && y > box.top && y < box.bottom) continue;
    const pulse = 0.76 + 0.24 * sin(timeline.time * 2.1 + phase * 11);
    brush.globalAlpha = (1 - timeline.sky) * (0.22 + 0.45 * brightness) * pulse;
    if (index % 39 === 7) {
      scene.star(brush, x, y, 1.63 + size * 1.8);
    } else {
      const side = 0.42 + size * 1.15;
      brush.fillStyle = brightness > 0.42 ? '#bddaff' : '#679cff';
      brush.fillRect(x, y, side, side);
    }
  }
}

function drawHighlight(brush, stage, time, scene) {
  const progress = easeBetween(time, 0.02, 1.03);
  const pulse = Math.pow(sin(PI * progress), 1.55);
  const x = stage.box.left + stage.box.width * (0.014 + 0.66 * progress);
  const y = stage.y - stage.box.height * 0.26;
  brush.globalAlpha = 0.47 * pulse;
  scene.glow(brush, x, y, stage.r * 1.12, '#5493ffa6', 0.42);
  brush.globalAlpha = 0.94 * pulse;
  scene.star(brush, x, y, Math.min(5.5, stage.r * 0.084));
}

function drawLetterDust(brush, stage, dots, time, scene) {
  const scatter = 1 - easeBetween(time, 0, 0.52);
  const release = easeBetween(time, 0.95, 1.36);
  if (scatter <= 0 && release <= 0) return;
  const size = scene.compact ? 0.9 : 1.18;
  const spreadX = Math.min(stage.w * 0.135, 197);
  const spreadY = Math.min(stage.h * 0.213, 185);
  for (let index = 0; index < dots.length; index += scatter > 0 ? 7 : 1) {
    const { startX, startY, endX, endY, delay, drift, lift, brightness, column } = dots[index];
    const start = 1 + 0.082 * column + 0.185 * delay;
    const end = 1.8 + 0.38 * drift + 0.055 * column;
    const progress = easeBetween(time, start, end);
    const opacity = (0.38 + 0.61 * brightness)
      * (1 - easeBetween(time, 1.87 + 0.22 * drift, 2.36))
      * (scatter > 0.001 ? 0.42 * scatter : release);
    if (opacity < 0.014) continue;

    // El seno curva el recorrido sin mover sus extremos. El primer destello usa
    // sólo una de cada siete partículas y se desvanece antes de la disolución.
    const arc = sin(PI * progress);
    const x = lerp(startX, endX, progress)
      + arc * spreadX * ((drift - 0.5) * 0.98 + 0.15 * sin(column * 9))
      + scatter * spreadX * (delay - 0.5) * 1.5;
    const y = lerp(startY, endY, progress)
      + arc * spreadY * ((lift - 0.5) * 1.08 - 0.46 * sin(delay * 2.1 + column * 5.2))
      + scatter * spreadY * (lift - 0.5) * 1.24;

    brush.globalAlpha = opacity * (1 - 0.22 * arc);
    if (index % 89 === 0) {
      scene.star(brush, x, y, size * (1.08 + 1.55 * drift));
      continue;
    }
    brush.fillStyle = brightness > 0.78 ? '#d1ecff' : brightness > 0.33 ? '#88bdff' : '#467dff';
    const side = size * (0.59 + 0.8 * brightness);
    brush.fillRect(x, y, side, side);
    if (arc > 0.01 && index % 10 === 0 && !scene.lowDetail) {
      brush.globalAlpha *= 0.32;
      brush.strokeStyle = '#84bbff';
      brush.lineWidth = 0.77;
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x - (endX - startX) * arc * 0.041, y - (endY - startY) * arc * 0.041);
      brush.stroke();
    }
  }
}

/**
 * Registra los controles una sola vez. La escena marca introState.dirty al cambiar
 * las dimensiones y llama a updateIntro con el tiempo de requestAnimationFrame.
 */
export function createIntro(scene) {
  const wordmark = find('#initials');
  const letterO = find('#letterO');
  const dustCanvas = find('#letterDust');
  const introControls = find('#entryControls');
  const introAudio = find('#hearIntro');
  const skipButton = find('#passIntro');
  const soundButton = find('#sound');
  const heroBase = find('.heroBase');
  const nightfall = find('#nightfall');
  const horizon = find('#horizonShade');
  const foreground = find('.foreground');
  const layers = [wordmark, nightfall, horizon, scene.header, heroBase, foreground, introControls];
  let introActive = false;
  const introState = {
    start: null,
    dirty: true,
    dots: [],
    stage: null,
    source: null,
    context: null,
    done: false,
    hiddenAt: null,
  };

  function measureIntro() {
    const box = wordmark.getBoundingClientRect();
    const planet = letterO.getBoundingClientRect();
    if (!planet.width || !box.height) return false;
    const { heroWidth: width, viewportHeight: height, lowDetail, compact } = scene;
    const ratio = Math.min(
      scene.pixelRatio,
      lowDetail ? 1.1 : 1.6,
      Math.max(1, Math.sqrt(2050000 / (width * height))),
    );
    introState.context = scene.resizeCanvas(dustCanvas, width, height, ratio);
    const radius = planet.width * 0.5;
    introState.stage = {
      x: planet.left + radius,
      y: planet.top + radius,
      r: radius,
      box,
      w: width,
      h: height,
    };
    introState.source ??= rasterizeWord(wordmark);
    const targets = sampleDestinations(width, height);
    const count = lowDetail ? 730 : compact ? 1120 : Math.min(2800, Math.round(1.83 * width));
    introState.dots = pairDots(introState.source, targets, box, count);
    introState.dirty = false;
    return true;
  }

  function drawIntroDust(timeline) {
    const { stage, context: brush, dots } = introState;
    brush.clearRect(0, 0, stage.w, stage.h);
    if (timeline.time > 2.45) return;
    brush.save();
    brush.globalCompositeOperation = 'lighter';
    if (timeline.sky < 1) drawBackdrop(brush, stage, timeline, scene);
    if (timeline.word > 0) drawHighlight(brush, stage, timeline.time, scene);
    drawLetterDust(brush, stage, dots, timeline.time, scene);
    brush.restore();
  }

  function releaseIntroFocus() {
    if (introState.done) return;
    introState.done = true;
    const focused = document.activeElement;
    if (introControls.contains(focused)) {
      const keepSoundFocus = focused === introAudio && focused.matches(':focus-visible');
      const target = keepSoundFocus ? soundButton : find('#head .brand');
      target.focus({ preventScroll: true });
    }
    introControls.setAttribute('aria-hidden', 'true');
  }

  // La recarga con movimiento reducido tiene una bienvenida estática sin cámara activa.
  function showingIntro() {
    return introActive || root.classList.contains('arriving');
  }

  function skipIntro() {
    if (!showingIntro()) return;
    clearTimeout(window.openingTimeout);
    introActive = false;
    scene.cameraOverride = null;
    root.classList.remove('arriving', 'readyToUse', 'hasOrbit');
    for (const layer of layers) layer.style.removeProperty('opacity');
    releaseIntroFocus();
    introControls.removeAttribute('aria-hidden');
    dustCanvas.width = dustCanvas.height = 1;
    introState.stage = introState.context = introState.source = null;
    introState.dots = [];
    window.finishReloadIntro?.();
    scene.invalidate();
  }

  function startIntro(focusSkip = false) {
    clearTimeout(window.openingTimeout);
    if (scene.paused && root.classList.contains('resuming')) {
      window.openingTimeout = setTimeout(skipIntro, 2700);
      return;
    }
    if (scene.paused || scrollY > 4 || scene.activeDialog) return skipIntro();
    root.classList.add('arriving');
    introState.start = introState.hiddenAt = null;
    introState.dirty = true;
    introState.done = false;
    introActive = true;
    scene.cameraOverride = null;
    if (focusSkip) skipButton.focus({ preventScroll: true });
    scene.invalidate();
  }

  function applyTimeline(timeline) {
    // La pose de destino se consulta sin la cámara de la intro para evitar realimentación.
    const target = scene.planetPose(0, null);
    scene.cameraOverride = introCamera(timeline, introState.stage, target, scene.compact);
    root.classList.add('hasOrbit');
    if (timeline.heading > 0.01) root.classList.add('readyToUse');
    wordmark.style.opacity = timeline.word;
    nightfall.style.opacity = 1 - timeline.sky;
    horizon.style.opacity = 1 - timeline.city;
    scene.header.style.opacity = timeline.heading;
    foreground.style.opacity = timeline.page;
    heroBase.style.opacity = easeBetween(timeline.time, 1.94, 2.43);
    introControls.style.opacity = timeline.tools;
    if (timeline.tools <= 0.002) releaseIntroFocus();
  }

  function updateIntro(nowMs) {
    if (!introActive) return;
    if (scene.paused || scene.activeDialog || scrollY > 4) return skipIntro();
    introState.start ??= nowMs;
    try {
      const timeline = introTimeline(Math.max(0, nowMs - introState.start) * 0.001);
      if (timeline.end || (introState.dirty && !measureIntro())) return skipIntro();
      applyTimeline(timeline);
      drawIntroDust(timeline);
    } catch {
      // Un SVG o lienzo que no admita muestreo nunca debe bloquear el acceso al sitio.
      skipIntro();
    }
  }

  skipButton.onclick = skipIntro;
  for (const event of ['wheel', 'touchmove']) {
    window.addEventListener(event, skipIntro, { passive: true });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && showingIntro()) {
      event.preventDefault();
      skipIntro();
    }
  });
  document.addEventListener('focusin', (event) => {
    if (showingIntro() && !introControls.contains(event.target) && !introState.done) skipIntro();
  });
  document.addEventListener('visibilitychange', () => {
    if (!introActive || introState.start === null) return;
    // Descuenta el tiempo en segundo plano para volver al fotograma que se estaba viendo.
    if (document.hidden) {
      introState.hiddenAt = performance.now();
    } else if (introState.hiddenAt !== null) {
      introState.start += performance.now() - introState.hiddenAt;
      introState.hiddenAt = null;
    }
  });

  return {
    introState,
    skipIntro,
    startIntro,
    updateIntro,
    get introActive() { return introActive; },
  };
}
