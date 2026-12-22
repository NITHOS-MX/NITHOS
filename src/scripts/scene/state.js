/**
 * Datos compartidos entre las mediciones, la interacción y el dibujo.
 * Cada página tiene una sola instancia. Los datos del formulario y las
 * demostraciones pertenecen a sus propios componentes.
 */
import { orbitSpeed } from '../geometry.js';

export function createSceneState({ paused = false, lowDetail = false } = {}) {
  return {
    paused,
    lowDetail,
    // Los eventos marcan trabajo pendiente. El reloj lo consume una vez por cuadro.
    layoutDirty: true,
    scrollDirty: true,
    dirty: true,

    // Medidas expresadas en píxeles CSS. Solo los búferes usan el pixelRatio.
    pixelRatio: 1,
    compact: false,
    viewportHeight: 0,
    heroWidth: 0,
    heroHeight: 0,
    heroTop: 0,
    heroProgress: 0,
    heroVisible: true,
    handsVisible: false,
    hologramVisible: false,
    planetRadius: 0,
    planetX: 0,
    planetY: 0,
    ridgeLeft: 0,
    ridgeTop: 0,
    ridgeScaleX: 1,
    ridgeScaleY: 1,
    serviceX: 0,
    serviceY: 0,

    // Tiempo en segundos y ángulos en radianes. La intro solo sustituye la cámara.
    time: 0,
    rotation: 0,
    angularSpeed: orbitSpeed,
    cameraOverride: null,
    drag: null,
    // El cursor atrae polvo en píxeles. El paralaje persigue un objetivo de −1 a 1.
    cursorX: null,
    cursorY: null,
    pointerX: 0,
    pointerY: 0,
    driftX: 0,
    driftY: 0,
  };
}
