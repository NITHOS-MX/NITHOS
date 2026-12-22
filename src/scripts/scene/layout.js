/** Mide el DOM y adapta la escena. Los eventos agrupan sus cambios en el siguiente cuadro. */
import { find } from '../dom.js';
import { heroGeometry } from '../geometry.js';
import { clamp } from '../math.js';
import { resizeCanvas } from './canvas.js';
import { createScrollEffects } from './scroll.js';
import { drawSky } from './sky.js';

export function findSceneElements() {
  return {
    hero: find('#inicio'),
    pitch: find('.pitch'),
    spin: find('#spin'),
    mist: find('#mist'),
    valley: find('#valley'),
    sky: find('#sky'),
    rear: find('#rear'),
    sphere: find('#sphere'),
    surface: find('#surface'),
    front: find('#front'),
    bridge: find('#bridge'),
    stars: find('#stardust'),
    services: find('#servicios'),
    serviceStar: find('#servicios .kicker i'),
    hologram: find('#hologram'),
    hands: find('#hands'),
  };
}

/** El presupuesto de 3.1 millones de píxeles limita el coste en pantallas de alta densidad. */
function measureHero(elements, state, compact) {
  const width = elements.hero.clientWidth;
  const height = elements.hero.clientHeight;
  if (!width || !height) return false;
  const pitchBottom = elements.pitch.getBoundingClientRect().bottom - elements.hero.getBoundingClientRect().top;
  const geometry = heroGeometry(width, height, pitchBottom, compact);
  const densityLimit = Math.max(1, Math.sqrt(3_100_000 / (width * height)));
  Object.assign(state, {
    compact,
    viewportHeight: window.innerHeight,
    heroWidth: width,
    heroHeight: height,
    pixelRatio: Math.min(window.devicePixelRatio || 1, compact ? 2 : 1.65, densityLimit),
    ridgeScaleX: geometry.unitX,
    ridgeScaleY: geometry.unitY,
    ridgeLeft: geometry.valleyX,
    ridgeTop: geometry.valleyY,
    planetRadius: geometry.rad,
    planetX: geometry.ox,
    planetY: geometry.oy,
    serviceX: elements.serviceStar.getBoundingClientRect().left + 8,
    serviceY: height + parseFloat(getComputedStyle(elements.services).paddingTop) + 9,
  });
  return true;
}

function placeHero(elements, state) {
  const { planetRadius, planetX, planetY, heroWidth, heroHeight, viewportHeight, pixelRatio } = state;
  Object.assign(elements.valley.style, {
    width: 1350 * state.ridgeScaleX + 'px',
    height: 355 * state.ridgeScaleY + 'px',
    left: state.ridgeLeft + 'px',
  });
  const diameter = 2 * planetRadius + 'px';
  for (const canvas of [elements.sphere, elements.surface]) {
    canvas.style.width = canvas.style.height = diameter;
  }
  Object.assign(elements.spin.style, {
    width: diameter,
    height: diameter,
    left: planetX - planetRadius + 'px',
    top: planetY - planetRadius + 'px',
  });
  resizeCanvas(elements.front, heroWidth, heroHeight, pixelRatio);
  resizeCanvas(elements.rear, heroWidth, heroHeight, pixelRatio);
  const bridgeHeight = state.serviceY + 28;
  elements.bridge.style.height = bridgeHeight + 'px';
  resizeCanvas(elements.bridge, heroWidth, bridgeHeight, Math.min(1.58, pixelRatio));
  resizeCanvas(elements.stars, heroWidth, viewportHeight, Math.min(1.4, pixelRatio));
}

export function createLayout({ elements, state, compactScreen, motionPreference, navigation, intro }) {
  const effects = createScrollEffects();
  let skyLayout;

  function measureLayout() {
    if (!measureHero(elements, state, compactScreen.matches)) return;
    placeHero(elements, state);
    intro.introState.dirty = true;
    const { heroWidth, heroHeight, pixelRatio, compact, planetX, planetY, planetRadius } = state;
    const skyKey = [heroWidth, heroHeight, pixelRatio, compact, planetX, planetY, planetRadius].join('/');
    if (skyLayout !== skyKey) {
      drawSky(elements.sky, state);
      skyLayout = skyKey;
    }
    state.layoutDirty = false;
    state.scrollDirty = true;
    state.dirty = true;
  }

  function measureScroll() {
    state.scrollDirty = false;
    navigation.updateNavigation();
    const { viewportHeight, heroHeight, paused } = state;
    state.heroTop = elements.hero.getBoundingClientRect().top;
    state.heroVisible = state.heroTop > -heroHeight - 5;
    const hands = elements.hands.getBoundingClientRect();
    const visibleHeight = Math.min(viewportHeight, hands.bottom) - Math.max(0, hands.top);
    state.handsVisible = hands.height > 0 && visibleHeight >= Math.min(hands.height, viewportHeight) * 0.25;
    const still = paused || motionPreference.matches;
    effects.updateReveals(viewportHeight, still);
    const hologram = elements.hologram.getBoundingClientRect();
    state.hologramVisible = hologram.height > 0 && hologram.top < viewportHeight + 18 && hologram.bottom > -25;
    effects.updateSteps(viewportHeight, still);
    state.heroProgress = paused ? 0 : clamp(-state.heroTop / (heroHeight * 0.95));
    if (intro.introActive && window.scrollY > 4) intro.skipIntro();
  }

  function observe({ requestFrame, invalidate }, mapCanvas) {
    function remeasure() {
      state.layoutDirty = true;
      invalidate();
    }
    window.addEventListener('resize', () => {
      if (navigation.menuOpen && window.innerWidth > 940) navigation.setMenu(false);
      remeasure();
    }, { passive: true });
    window.addEventListener('pageshow', remeasure);
    document.fonts.ready.then(remeasure);

    window.addEventListener('scroll', () => {
      // Un salto puede sacar la portada del ciclo de dibujo antes de limpiar la intro.
      if (intro.introActive && window.scrollY > 4) intro.skipIntro();
      state.scrollDirty = true;
      requestFrame();
    }, { passive: true });

    const observer = new ResizeObserver(entries => {
      if (entries.some(({ target }) => target === elements.hero || target === elements.pitch)) {
        state.layoutDirty = true;
      }
      invalidate();
    });
    for (const node of [
      elements.hero, elements.pitch, find('.serve'), elements.hologram, elements.hands, mapCanvas, document.body,
    ]) observer.observe(node);
  }

  return { measureLayout, measureScroll, observe };
}
