/** Geometría de la portada, independiente del DOM y de Canvas. */
import { cos, easeBetween, lerp, sin } from '../math.js';

// Radios en múltiplos del radio del planeta, ángulos en radianes.
export const RING_RADII = [1.47, 1.79];
export const RING_ANGLES = [3.05, 2.44, 1.79, 1.18, 0.73, 3.68];
export const TRAIL_STAR = 1;

export function ringAngle(index, time) {
  return RING_ANGLES[index] + 0.052 * time + 0.035 * sin(0.4 * time + index * 0.51);
}

/** El mismo ángulo sirve para dibujar el destello y para iniciar el recorrido del cerro. */
export function starAngle(index, time, swing) {
  return ringAngle(index, time) + swing + 0.16 * sin(index * 2.3);
}

/**
 * @param {ReturnType<import('./state.js').createSceneState>} state
 * @param {number} progress Fracción recorrida de la portada, entre 0 y 1.
 * @param {object|null} override Cámara animada. Pasar null permite medir la meta de la intro.
 * @returns {{cx:number, cy:number, r:number, a:number, depth:number, swing:number}}
 * Centro y radio en píxeles CSS, orientación, profundidad y giro de los destellos.
 */
export function planetPose(state, progress, override = state.cameraOverride) {
  if (override) return { ...override, swing: 0 };
  const { planetRadius, planetX, planetY, heroWidth, heroHeight, compact, driftX, driftY } = state;
  const travel = easeBetween(progress, 0, 0.95);
  const angleDelta = 2.05 - ringAngle(TRAIL_STAR, state.time);
  // atan2(sin, cos) elige el arco corto aun cuando se cruza una vuelta completa.
  const swing = Math.atan2(sin(angleDelta), cos(angleDelta)) * easeBetween(progress, 0.05, 0.52);
  return {
    r: planetRadius * (1 + 0.27 * travel),
    cx: lerp(planetX, heroWidth * (compact ? 0.5 : 0.63), travel) + driftX * planetRadius * 0.025,
    cy: lerp(planetY, planetY + heroHeight * 0.16, travel) + driftY * planetRadius * 0.02,
    a: -0.403 + driftX * 0.039 + 0.24 * easeBetween(progress, 0.02, 0.81),
    depth: 0.314 + driftY * 0.022 + 0.038 * travel,
    swing,
  };
}

/** Calculamos seno y coseno una vez por anillo en lugar de repetirlos para cada grano. */
export function ringPose(pose, silver) {
  const angle = pose.a + (silver ? 0.049 : 0);
  const height = pose.depth + (silver ? 0.037 : 0);
  return {
    angle,
    cosine: cos(angle),
    sine: sin(angle),
    height,
    depth: Math.sqrt(1 - height * height),
  };
}

/**
 * Proyecta el círculo inclinado como una elipse. El signo de z decide qué parte
 * del anillo se dibuja delante del planeta. x e y ya son píxeles de la portada.
 */
export function projectRing(pose, ring, radius, angle) {
  const horizontal = cos(angle) * radius;
  const vertical = sin(angle) * radius;
  const projected = vertical * ring.height;
  return {
    x: pose.cx + pose.r * (horizontal * ring.cosine - projected * ring.sine),
    y: pose.cy + pose.r * (horizontal * ring.sine + projected * ring.cosine),
    z: vertical * ring.depth,
  };
}

/** La distancia al eje del sol en radios del planeta produce una penumbra suave. */
export function ringShade(x, y, z) {
  const sunlight = -0.732 * x - 0.678 * y - 0.065 * z;
  if (sunlight > 0) return 1;
  const distanceSquared = x * x + y * y + z * z - sunlight * sunlight;
  return 0.14 + 0.86 * easeBetween(distanceSquared, 0.89, 1.16);
}
