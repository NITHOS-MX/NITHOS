/**
 * Punto de entrada de index.astro. Conecta controles, ejemplos y escenas una vez.
 * Los módulos registrados aquí viven tanto como la página y comparten un reloj.
 */
import { createAlerts } from './alerts.js';
import { createArticles } from './articles.js';
import { createAudio } from './audio.js';
import { createCabins } from './cabins.js';
import { createContact } from './contact.js';
import { createDialogs } from './dialogs.js';
import { find, findAll, root } from './dom.js';
import { createHands } from './hands.js';
import { createHologram } from './hologram.js';
import { createIntro } from './intro.js';
import { createNavigation } from './navigation.js';
import { createRoutes } from './routes.js';
import { createServices } from './services.js';
import { planetPose } from './scene/camera.js';
import { glow, resizeCanvas, star } from './scene/canvas.js';
import { bindControls } from './scene/controls.js';
import { createLayout, findSceneElements } from './scene/layout.js';
import { createLoop, warmHandsInBackground } from './scene/loop.js';
import { createParticles } from './scene/particles.js';
import { createPlanet } from './scene/planet.js';
import { createSceneState } from './scene/state.js';
import { createSurface } from './scene/surface.js';

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const compactScreen = matchMedia('(max-width:780px),(max-width:940px) and (orientation:portrait)');
const state = createSceneState({
  paused: motionPreference.matches,
  lowDetail: (navigator.hardwareConcurrency || 6) <= 2 || new URLSearchParams(location.search).has('lite'),
});
const elements = findSceneElements();
const header = find('#head');
const playNote = createAudio(find('#sound'), find('#audioMsg'));
const { particles, ringDust } = createParticles();
const drawing = { particles, star, glow };
const counters = {
  'Servicios explorados': 0,
  'Sitio de ejemplo': 0,
  'Demo de software': 0,
  'Artículos leídos': 0,
  'Borradores revisados': 0,
};

// Los callbacks se ejecutan al interactuar, cuando todos los controladores ya
// existen. Los getters consultan el valor vigente después de cada cambio.
const invalidate = () => loop.invalidate();
const skipIntro = () => intro.skipIntro();
const startInquiry = (topic, text) => contact.startInquiry(topic, text);
const fitToScene = (canvas, width, height, ratio = state.pixelRatio) =>
  resizeCanvas(canvas, width, height, ratio);

const navigation = createNavigation({
  header, menuToggle: find('#toggle'), hero: elements.hero, skipIntro, compactScreen,
  get paused() { return state.paused; },
  get selectedService() { return services.selectedService; },
  get preferredService() { return services.preferredService; },
  set preferredService(value) { services.preferredService = value; },
  get selectLinkedService() { return services.selectLinkedService; },
  get selectService() { return services.selectService; },
});
const dialogs = createDialogs({
  invalidate, counters, skipIntro, startInquiry, setMenu: navigation.setMenu,
  get menuOpen() { return navigation.menuOpen; },
  get openDemo() { return alerts.openDemo; },
});
const services = createServices({
  header, compactScreen, counters, playNote, startInquiry, invalidate, setMenu: navigation.setMenu,
  get menuOpen() { return navigation.menuOpen; },
  get paused() { return state.paused; },
});
const { openDialog, closeDialog } = dialogs;
createArticles({ counters, openDialog, closeDialog, startInquiry });
createCabins({ get paused() { return state.paused; } });
const contact = createContact({
  counters, navigate: navigation.navigate, openDialog, closeDialog,
  get threshold() { return alerts.threshold; },
});
const alerts = createAlerts({
  ...createRoutes(), particles, star, playNote, invalidate, resizeCanvas: fitToScene,
  get paused() { return state.paused; },
  get pixelRatio() { return state.pixelRatio; },
});

const intro = createIntro({
  ...drawing, header, invalidate, resizeCanvas: fitToScene,
  planetPose: (progress, override) => planetPose(state, progress, override),
  get cameraOverride() { return state.cameraOverride; },
  set cameraOverride(value) { state.cameraOverride = value; },
  get activeDialog() { return dialogs.activeDialog; },
  get paused() { return state.paused; },
  get compact() { return state.compact; },
  get pixelRatio() { return state.pixelRatio; },
  get lowDetail() { return state.lowDetail; },
  get heroWidth() { return state.heroWidth; },
  get viewportHeight() { return state.viewportHeight; },
});
const layout = createLayout({ elements, state, compactScreen, motionPreference, navigation, intro });
const surface = createSurface(elements, state, invalidate);
const hands = createHands(drawing);
const loop = createLoop({
  elements, state, layout, intro, dialogs, services, alerts, particles, hands,
  hologram: createHologram(drawing),
  drawPlanet: createPlanet(elements, state, surface, { particles, ringDust }),
});

// Hasta que los controladores estén listos, las tarjetas son contenido legible.
// Sin JavaScript los botones inactivos quedan fuera del recorrido con Tab.
for (const button of findAll('button[data-requires-js]')) button.disabled = false;

// Resolver el enlace antes de medir. En móvil, abrir un servicio cambia la altura de la página.
const openLinkedService = () => services.selectLinkedService(location.hash.slice(1));
if (!openLinkedService()) services.selectService(compactScreen.matches ? -1 : 0, false);
window.addEventListener('hashchange', openLinkedService);
layout.observe(loop, alerts.mapCanvas);
layout.measureLayout();
surface.loadPlanet();
warmHandsInBackground(hands);
bindControls(elements, state, intro, motionPreference, invalidate);
if (root.classList.contains('arriving')) intro.startIntro();

// Los enlaces de las fichas solo pueden abrir las dos demos publicadas.
// Reutilizar el botón real permite devolverle el foco al cerrar con Escape.
if (location.hash === '#proyectos') {
  const requested = new URLSearchParams(location.search).get('demo');
  const trigger = findAll('.project[data-open]').find(button => button.dataset.open === requested);
  if (trigger) openDialog(trigger.dataset.open, trigger);
}
