/**
 * Composición de la portada de atrás hacia delante. El cielo fijo queda en su
 * propio lienzo y el planeta se intercala entre las dos mitades de los anillos.
 */
import { cos, easeBetween, sin } from '../math.js';
import { planetPose, ringPose } from './camera.js';
import { glow } from './canvas.js';
import { drawRings } from './rings.js';
import { drawHeroStars, drawMeteor } from './sky.js';
import { createTrail } from './trail.js';

function drawAtmosphere(context, pose) {
  const radius = pose.r;
  context.save();
  context.translate(pose.cx, pose.cy);
  // El primer halo se desplaza hacia el sol. El segundo rodea toda la silueta.
  const rim = context.createRadialGradient(
    0, 0, radius * 0.994, -radius * 0.151, -radius * 0.148, radius * 1.208,
  );
  rim.addColorStop(0, '#effafffa');
  rim.addColorStop(0.023, '#bef0ffe5');
  rim.addColorStop(0.055, '#72bbff95');
  rim.addColorStop(0.14, '#5297fa54');
  rim.addColorStop(0.34, '#326cf625');
  rim.addColorStop(0.67, '#1e4abe09');
  rim.addColorStop(1, '#153cc200');
  context.fillStyle = rim;
  context.fillRect(-1.37 * radius, -1.37 * radius, radius * 2.45, radius * 2.45);

  const halo = context.createRadialGradient(0, 0, radius * 0.988, 0, 0, radius * 1.38);
  halo.addColorStop(0, '#629cffbe');
  halo.addColorStop(0.043, '#357cf975');
  halo.addColorStop(0.15, '#2157d844');
  halo.addColorStop(0.5, '#1537ac14');
  halo.addColorStop(1, '#1331a800');
  context.fillStyle = halo;
  context.fillRect(-1.4 * radius, -1.4 * radius, radius * 2.8, radius * 2.8);
  context.globalCompositeOperation = 'lighter';
  glow(context, -0.654 * radius, -0.762 * radius, 0.6 * radius, '#4c96ffb5');
  context.restore();
}

function drawSun(rear, front, pose, state, opacity) {
  const angle = -2.398 + state.driftX * 0.019 + state.driftY * 0.013;
  const radius = pose.r;
  const x = pose.cx + cos(angle) * radius * 1.004;
  const y = pose.cy + sin(angle) * radius * 1.004;
  rear.save();
  rear.globalCompositeOperation = 'lighter';
  glow(rear, x, y, radius * 0.66, '#426fd8a4', 0.7);
  glow(rear, x, y, radius * 0.225, '#5dbeffff', 0.67);
  glow(rear, x, y, radius * 0.104, '#fff4dcff', 0.53);
  rear.translate(x, y);
  rear.scale(1, 0.0065);
  glow(rear, 0, 0, radius * 0.79, '#e2fdffe0', 0.42);
  rear.restore();

  // Una copia del destello atraviesa el borde de la esfera en la capa frontal.
  front.save();
  front.globalCompositeOperation = 'lighter';
  front.globalAlpha = opacity * 0.86;
  glow(front, x, y, radius * 0.112, '#adf4ffed');
  front.translate(x, y);
  front.scale(1, 0.015);
  glow(front, 0, 0, radius * 0.33, '#a6dcfff5', 0.51);
  front.restore();
}

function updateBackground({ sky, mist }, { heroProgress, driftX, driftY }) {
  sky.style.opacity = 1 - easeBetween(heroProgress, 0.17, 0.93);
  sky.style.transform = `translate(${driftX * 1.8}px,${driftY * 0.9}px)`;
  const shift = `translate3d(${driftX * 5.5}px,${driftY * 4.5}px,0)`;
  const transform = `${shift} scale(${1 + 0.115 * heroProgress})`;
  if (mist.style.transform !== transform) mist.style.transform = transform;
}

export function createPlanet(elements, state, surface, { particles, ringDust }) {
  const rear = elements.rear.getContext('2d');
  const front = elements.front.getContext('2d');
  const bridge = elements.bridge.getContext('2d');
  const drawTrail = createTrail(state, particles);

  return function drawPlanet() {
    const { heroWidth, heroHeight, heroProgress } = state;
    const pose = planetPose(state, heroProgress);
    const rings = [ringPose(pose, false), ringPose(pose, true)];
    const opacity = 1 - easeBetween(heroProgress, 0.14, 0.79);
    rear.clearRect(0, 0, heroWidth, heroHeight);
    front.clearRect(0, 0, heroWidth, heroHeight);
    bridge.clearRect(0, 0, heroWidth, state.serviceY + 30);
    updateBackground(elements, state);
    if (opacity > 0) {
      drawHeroStars(rear, state, particles, opacity);
      drawAtmosphere(rear, pose);
      drawSun(rear, front, pose, state, opacity);
      if (!state.paused && !state.cameraOverride && heroProgress < 0.028) drawMeteor(rear, state);
    }
    surface.paint(pose, opacity);
    drawRings(rear, front, state, pose, rings, ringDust, opacity);
    drawTrail(bridge, pose, rings[0]);
  };
}
