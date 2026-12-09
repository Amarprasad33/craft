// GLSL for the block page's dither field (DitherField.tsx). WebGL 1 / GLSL ES
// 1.0 so it runs anywhere Chrome has a GPU context. Kept in its own module so
// the design-sync harness can compile it outside React.

// One triangle that covers the screen.
export const VERT = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Per pixel: which 4px cell am I in, how "on" is that cell (warped, drifting
// fbm + ripples + pointer, masked away from the text column), and does the
// Bayer 8x8 threshold for that cell let it through. Output is premultiplied.
export const FRAG = `
precision highp float;

uniform vec2 u_res;          // canvas size, device px
uniform float u_cell;        // dot pitch, device px
uniform float u_gap;         // gap between dots, device px
uniform float u_scale;       // noise frequency per cell
uniform float u_phase;       // accumulated drift
uniform float u_energy;      // 1 restless, ~0.3 calm
uniform vec3 u_color;        // dot colour (0..1)
uniform float u_alpha;       // overall opacity (fades in)
uniform vec4 u_clear;        // clear ellipse: centre xy, radii zw (device px)
uniform vec3 u_pointer;      // xy (device px), z strength 0..1
uniform vec4 u_pulses[4];    // xy origin (device px), z age (s), w alive
uniform vec3 u_ripple;       // speed (device px/s), width (device px), life (s)
uniform float u_pointerRadius;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

// Ordered dither thresholds in [0, 1).
float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 cell = floor(px / u_cell);
  vec2 centre = (cell + 0.5) * u_cell;

  // Domain-warped noise drifting upward: slow blobs with soft edges.
  vec2 q = cell * u_scale;
  vec2 w = vec2(fbm(q + vec2(0.0, u_phase)), fbm(q + vec2(5.2, 1.3 - u_phase * 0.7)));
  float n = fbm(q + 1.6 * w + vec2(u_phase * 0.3, -u_phase));

  // Contrast: defined blobs (solid cores, dithered edges, empty space between).
  // Calm raises the floor, so fewer cells switch on.
  float shape = smoothstep(0.42 + (1.0 - u_energy) * 0.12, 0.78, n);

  // Keep the text column clear, and the header and footer bands, so every
  // line of copy sits on plain ground; the field gathers at edges and bottom.
  float edge = smoothstep(0.85, 1.4, length((centre - u_clear.xy) / u_clear.zw));
  float floorFade = smoothstep(0.45, 1.0, centre.y / u_res.y);
  float bands = smoothstep(u_cell * 14.0, u_cell * 26.0, centre.y)
              * smoothstep(u_cell * 14.0, u_cell * 26.0, u_res.y - centre.y);
  float mask = max(edge, floorFade * 0.85) * bands;
  float v = shape * mask * mix(0.7, 1.1, u_energy);

  // Keystroke ripples: a crisp ring that fades as it travels.
  for (int i = 0; i < 4; i++) {
    vec4 p = u_pulses[i];
    if (p.w < 0.5) continue;
    float life = clamp(1.0 - p.z / u_ripple.z, 0.0, 1.0);
    float r = distance(centre, p.xy);
    float ring = exp(-pow((r - p.z * u_ripple.x) / u_ripple.y, 2.0));
    // Softer inside the clear column, so text never sits on a full ring.
    v += ring * life * life * 0.9 * bands * mix(0.2, 1.0, edge);
  }

  // The pointer brightens what's already there; it doesn't draw on clear ground.
  float pd = distance(centre, u_pointer.xy);
  v += u_pointer.z * 0.35 * (1.0 - smoothstep(0.0, u_pointerRadius, pd)) * mask;

  // Small bias so an empty field (v = 0) draws nothing, not a 32px grid.
  float on = step(bayer8(cell) + 0.004, v);
  vec2 f = px - cell * u_cell;
  float square = step(u_gap, f.x) * step(u_gap, f.y);
  float a = on * square * u_alpha * (0.45 + 0.55 * clamp(v, 0.0, 1.0));
  gl_FragColor = vec4(u_color * a, a);
}
`;
