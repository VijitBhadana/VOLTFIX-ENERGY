// A silk handkerchief in WebGL that is drawn out of one point and spreads until it covers the screen.
// It is a fine grid of points. Every point travels from the source to its own place on the screen, the
// top edge first and the bottom edge last, so the cloth stays gathered at the source while it opens.
// What has not spread yet is folded into pleats that overlap in layers. At progress 1 it lies exactly
// flat: the picture it wears is then pixel for pixel on the screen.

const COLS = 200, ROWS = 110;

const VERT = `#version 300 es
precision highp float;
in vec2 uv;
uniform float p, t;
uniform vec2 size, src;
uniform float pleats;
out vec2 vUv; out vec3 vPos, vNormal; out float vSilk, vDepth;
const float TAU = 6.2831853;

vec3 cloth(vec2 q, out float fold, out float depth) {
  float side = abs(q.x * 2.0 - 1.0);
  float late = 0.62 * q.y + 0.16 * side * side;       // when this part leaves the source
  float k = clamp(p * 1.78 - late, 0.0, 1.0);
  float rise = smoothstep(0.0, 1.0, k);
  float open = smoothstep(0.03, 1.0, k);
  float shut = 1.0 - open;
  float out_ = smoothstep(0.0, 0.3, k);
  float loose = 1.0 - smoothstep(0.76, 1.0, p);       // everything settles flat at the end
  vec3 c = vec3(mix(src.x, q.x * size.x, open), mix(src.y, q.y * size.y, rise), 0.0);

  // pleats: the cloth that has not spread is folded, and the folds lie over each other
  float th = TAU * pleats * q.x + 1.7 * sin(q.y * 4.6 + t * 0.45) + 0.9 * sin(q.x * 9.0 + q.y * 3.0);
  float w = (size.x * open + size.y * 0.05 * out_) / (TAU * pleats);
  float body = pow(shut, 0.75) * out_;
  c.x += w * 1.75 * body * cos(th);
  c.z += w * 2.9 * body * sin(th);
  c.y += w * 0.7 * body * sin(th * 0.5 + 1.0);

  // it sways as it is pulled out, and long soft waves run over it until it lies flat
  c.x += size.x * 0.035 * shut * out_ * sin(q.y * 4.0 - p * 9.0 + t * 0.9);
  float wave = sin(q.x * 7.0 + q.y * 5.5 + t * 1.2 - p * 10.0) + 0.6 * sin(q.x * -4.0 + q.y * 10.0 - t * 0.9 + p * 6.0);
  c.z += size.y * 0.042 * loose * out_ * wave;
  c.xy += size.y * 0.012 * loose * out_ * vec2(sin(q.y * 11.0 + t), sin(q.x * 13.0 + t * 1.3));

  fold = max(body, loose * 0.55);
  depth = body * sin(th);
  c.xy = mix(c.xy, size * 0.5 + (c.xy - size * 0.5) * (1.0 + c.z / (size.y * 1.8)), 1.0); // nearer is larger
  return c;
}

void main() {
  float f, d, x0, x1;
  vec3 a = cloth(uv, f, d);
  vec2 e = vec2(0.0025, 0.0045);
  vec3 dx = cloth(uv + vec2(e.x, 0.0), x0, x1) - cloth(uv - vec2(e.x, 0.0), x0, x1);
  vec3 dy = cloth(uv + vec2(0.0, e.y), x0, x1) - cloth(uv - vec2(0.0, e.y), x0, x1);
  vNormal = normalize(cross(dx, dy) + vec3(0.0, 0.0, 1e-4));
  vUv = uv; vPos = a; vSilk = f; vDepth = d;
  gl_Position = vec4(a.x / size.x * 2.0 - 1.0, 1.0 - a.y / size.y * 2.0, -a.z / (size.y * 2.0), 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vPos, vNormal; in float vSilk, vDepth;
uniform sampler2D face;
uniform float p;
uniform vec2 size, src;
out vec4 color;
void main() {
  vec3 n = normalize(vNormal);
  bool back = n.z < 0.0;
  if (back) n = -n;
  float silk = clamp(vSilk, 0.0, 1.0), loose = 1.0 - smoothstep(0.86, 1.0, p);
  vec3 print = texture(face, vUv).rgb;
  vec3 dye = vec3(0.035, 0.235, 0.125);
  vec3 c = back ? dye * 0.8 : mix(print, print * 0.92 + dye, silk * loose);

  // light from the upper left; a flat cloth facing the viewer keeps its colours exactly
  vec3 l = normalize(vec3(-0.45, -0.55, 0.8));
  float lit = 0.18 + 0.82 * clamp(dot(n, l) / l.z, 0.0, 1.45);
  lit *= mix(1.0, 0.62 + 0.38 * smoothstep(-1.0, 0.4, vDepth), loose); // darker down in the folds
  c *= mix(1.0, lit, loose);
  float sheen = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);
  c += vec3(0.25, 0.75, 0.45) * sheen * 0.34 * silk * loose;

  // the green light it comes out of
  vec3 s = vec3(src, size.y * 0.12) - vPos;
  float near = 1.0 / (1.0 + dot(s, s) / (size.y * size.y * 0.035));
  c += vec3(0.16, 0.85, 0.42) * near * (0.25 + 0.75 * max(dot(n, normalize(s)), 0.0)) * 0.75 * loose;

  // a sewn hem along the edge
  vec2 m = min(vUv, 1.0 - vUv) * size;
  float d = min(m.x, m.y);
  c += vec3(0.30, 0.85, 0.52) * (0.55 * (1.0 - smoothstep(2.0, 5.0, d)) + 0.22 * (1.0 - smoothstep(1.0, 2.5, abs(d - 13.0)))) * loose;
  color = vec4(c, 1.0);
}`;

/** Resolves to null when the browser has no WebGL 2. */
export async function createCloth(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true });
  if (!gl) return null;
  let u = null, count = 0, texture = null, picture = null, lost = false;

  // Compiling takes a while on a phone. Where the browser can do it in the background, wait for it there
  // (asking for LINK_STATUS too early would freeze the page until it is done).
  const background = gl.getExtension('KHR_parallel_shader_compile');
  const compile = () => {
    const shader = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, 'uv');
    gl.linkProgram(prog);
    return prog;
  };
  const build = (prog) => {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    u = Object.fromEntries(['p', 't', 'size', 'src', 'pleats'].map((n) => [n, gl.getUniformLocation(prog, n)]));

    const points = new Float32Array((COLS + 1) * (ROWS + 1) * 2), index = new Uint16Array(COLS * ROWS * 6);
    for (let y = 0, i = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) { points[i++] = x / COLS; points[i++] = y / ROWS; }
    for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const a = y * (COLS + 1) + x, b = a + COLS + 1;
      index.set([a, b, a + 1, a + 1, b, b + 1], i); i += 6;
    }
    count = index.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);

    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 10, 9, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const soft = gl.getExtension('EXT_texture_filter_anisotropic');
    if (soft) gl.texParameterf(gl.TEXTURE_2D, soft.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(soft.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    if (picture) wear(picture);
    return true;
  };
  function wear(source) {
    picture = source;
    if (lost) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  const program = compile();
  while (background && !gl.isContextLost() && !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR)) await new Promise((r) => { setTimeout(r, 16); });
  if (gl.isContextLost() || !build(program)) return null;

  const onLost = (e) => { e.preventDefault(); lost = true; };
  const onBack = () => { lost = false; build(compile()); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onBack);

  return {
    maxSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    /** The picture on the cloth (a canvas with the proportions of the screen). */
    wear,
    /** progress 0..1, time in seconds, the screen and the source point in CSS pixels. */
    draw(progress, time, width, height, x, y) {
      if (lost) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (progress <= 0) return;
      gl.uniform1f(u.p, progress);
      gl.uniform1f(u.t, time);
      gl.uniform2f(u.size, width, height);
      gl.uniform2f(u.src, x, y);
      gl.uniform1f(u.pleats, width < 640 ? 5 : 8);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
    // The context itself goes with the canvas: React may run the effect again on the same one.
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onBack);
      gl.deleteTexture(texture);
      picture = null;
    },
  };
}
