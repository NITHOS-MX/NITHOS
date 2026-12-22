/**
 * WebGL 2 dibuja únicamente el disco del planeta. El hilo principal y el worker
 * comparten el mismo programa. Los anillos se componen en dos lienzos independientes.
 */
import { TAU } from './math.js';

// Un triángulo sobredimensionado cubre el lienzo completo sin crear buffers de vértices.
const vertexShader = `#version 300 es
  out vec2 xy;
  void main() {
    xy = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
    gl_Position = vec4(xy, 0., 1.);
  }
`;

const fragmentShader = `#version 300 es
  precision highp float;
  in vec2 xy;
  out vec4 result;
  uniform sampler2D field;
  uniform vec2 drift;
  uniform float clock;
  uniform float rotation;
  const float pi = 3.14159265;
  const mat2 tilt = mat2(.91986, -.39225, .39225, .91986);

  // El relieve se repite de este a oeste. En los polos se limita la latitud.
  float land(vec2 uv) {
    return texture(field, vec2(uv.x, clamp(uv.y, 0.002, 0.998))).r;
  }

  void main() {
    float depthSquared = 1. - dot(xy, xy);
    if (depthSquared <= 0.) discard;
    float z = sqrt(depthSquared);
    vec3 normal = vec3(xy, z);
    vec3 axis = vec3(tilt * xy, z);
    float longitude = atan(axis.x, z);
    float latitude = asin(clamp(axis.y, -1., 1.));
    vec2 uv = vec2(.5 + longitude / (2. * pi) - rotation, .5 + latitude / pi);
    float mask = land(uv);

    // Las diferencias entre vecinos inclinan la normal para que el relieve reciba luz.
    vec2 pixel = 1. / vec2(textureSize(field, 0));
    vec2 slope = vec2(
      land(uv + vec2(pixel.x, 0.)) - land(uv - vec2(pixel.x, 0.)),
      land(uv + vec2(0., pixel.y)) - land(uv - vec2(0., pixel.y))
    );
    vec3 east = vec3(transpose(tilt) * vec2(cos(longitude), 0.), -sin(longitude));
    vec3 north = cross(normal, east);
    vec3 rough = normalize(normal - (east * slope.x + north * slope.y) * .39);
    vec3 sun = normalize(vec3(-.732 + .022 * drift.x, .678 + .022 * drift.y, -.065));
    float direct = dot(sun, normal);
    float light = pow(max(dot(rough, sun) + .145, 0.), 1.22);
    float sky = clamp(direct + .12, 0., 1.);
    vec3 base = mix(vec3(.008, .033, .112), vec3(.34, .619, .98), pow(mask, 1.56));
    base += vec3(.19, .16, .11) * smoothstep(.67, 1., mask);

    // Dos velocidades de viento y ondulaciones que varían con la latitud.
    vec2 flow = uv + vec2(.414 - clock * .00232 + .012 * sin(latitude * 16.), .014 * cos(latitude * 11.));
    float cloud = land(flow);
    float wisps = land(vec2(flow.x * 3. + clock * .0012 + .01 * cos(20. * latitude), flow.y * .81 + .076));
    float veil = smoothstep(.44, .8, .70 * cloud + .30 * wisps);

    // El agua refleja más luz cerca del horizonte y sólo en la cara diurna.
    float specular = pow(max(dot(reflect(-sun, rough), vec3(0., 0., 1.)), 0.), 26.);
    vec3 color = vec3(.008, .017, .055) + (.025 + 1.60 * light) * base;
    float grazing = 1. - z;
    float fresnel = .18 + .82 * grazing * grazing * grazing;
    color += vec3(.15, .27, .40) * specular * fresnel * smoothstep(0., .16, direct) * (1. - mask);
    color = mix(color, vec3(.73, .86, 1.) * (.05 + 1.08 * sky), veil * .56);

    // Las potencias altas concentran la luz en el borde de la atmósfera.
    float limb = pow(1. - z, 3.7);
    float dusk = pow(1. - z, 14.);
    color += vec3(.15, .50, 1.05) * limb * (.23 + 1.34 * sky);
    color += vec3(.53, .76, 1.) * dusk * (.16 + sky);
    color += vec3(.043, .078, .18) * exp(-abs(direct) * 7.) * (1. - z);
    result = vec4(color, 1.);
  }
`;

function attachShader(gl, program, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('No se pudo reservar el shader.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  gl.attachShader(program, shader);
  // El programa conserva su referencia hasta que dejemos de usarlo.
  gl.deleteShader(shader);
}

function uploadTexture(gl, image) {
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
  if (gl.getError() !== gl.NO_ERROR) {
    // Algunos controladores sólo aceptan la imagen completa, incluso si leemos un canal.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  if (gl.getError() !== gl.NO_ERROR) throw new Error('No se pudo preparar la textura.');
}

/**
 * Prepara el programa una vez y devuelve una función de dibujo, o null si hay
 * que usar Canvas 2D. Sólo se transfieren tamaño, tiempo, giro y puntero por cuadro.
 * @param {HTMLCanvasElement|OffscreenCanvas} canvas Superficie de salida.
 * @param {HTMLImageElement|ImageBitmap} image Textura local ya decodificada.
 * @param {() => void} onContextLost Activa la alternativa de software.
 */
export function createPlanetRenderer(canvas, image, onContextLost) {
  let gl, program, texture;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: !new URLSearchParams(location.search).has('full'),
    });
    if (!gl) return null;

    program = gl.createProgram();
    if (!program) return null;
    attachShader(gl, program, gl.VERTEX_SHADER, vertexShader);
    attachShader(gl, program, gl.FRAGMENT_SHADER, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || 'No se pudo enlazar el programa.');
    }
    gl.useProgram(program);

    texture = gl.createTexture();
    if (!texture) throw new Error('No se pudo reservar la textura.');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    uploadTexture(gl, image);
    gl.uniform1i(gl.getUniformLocation(program, 'field'), 0);
    const drift = gl.getUniformLocation(program, 'drift');
    const rotation = gl.getUniformLocation(program, 'rotation');
    const clock = gl.getUniformLocation(program, 'clock');

    let active = true;
    canvas.addEventListener('webglcontextlost', () => {
      active = false;
      onContextLost();
    }, { once: true });

    return function draw(size, seconds, angle, driftX, driftY) {
      if (!active) return false;
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      gl.uniform1f(clock, seconds);
      gl.uniform1f(rotation, angle / TAU);
      gl.uniform2f(drift, driftX, -driftY); // En WebGL el eje vertical apunta hacia arriba.
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    };
  } catch {
    // La alternativa usa otro lienzo. Libera cualquier reserva parcial antes de cambiar.
    if (texture) gl.deleteTexture(texture);
    if (program) {
      gl.useProgram(null);
      gl.deleteProgram(program);
    }
    return null;
  }
}
