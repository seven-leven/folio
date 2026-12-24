/**
 * Looks for the 3D model viewer: each draws the live model in the style of its project's killer image.
 *
 *   watercolour   Semester 1: washes that pool and granulate, under loose ink lines
 *   ink           Semester 2: hand-drawn pen lines on white paper, a flat blue sky
 *   daynight      Semester 3: day on one side of a diagonal, night on the other
 *
 * How it works: the model is first rendered into textures (its surfaces' directions and depths, and its
 * colours or light), then one full-screen shader draws the picture from them. Lines come from where the
 * direction or depth jumps. Paint and paper are anchored to the model, so they turn with it.
 *
 * createLook(name, viewer) returns { render, resize, setSplit, setLean, setNight, drift }; model-viewer.js calls render() in place of
 * renderer.render(). The section cut works in every look, because all the passes use its planes.
 */

// What each surface is painted with, by the model's material names: [name, colour, opacity].
// The first match wins; anything else, or a null colour, keeps its own. A fourth value is a fixed material number, for the shader.
const PALETTES = {
  ink: [
    [/ink mark/i, "#1d1d20", 1, 90], // drawn solid: the strokes on the glass, the paths
    [/context/i, "#ffffff", 1, 91], // the park and its neighbours, in a lighter pen
  ],
  watercolour: [
    [/led strip/i, "#fff0cf", 1, 95], // lit at night
    [/^air$/i, "#ffffff", 0.62], // the fan's breeze, in white
    [/blade|petal|flower eye/i, null, 1, 92], // the garden: paint only, no pen
    [/leaf|bark/i, null, 1, 96], // the tree: brush dabs, no pen
    [/^book /i, null, 1, 97], // the books: colour alone
    [/glass/i, "#86cde3", 0.2],
    [/floor dark/i, "#a9553a", 1, 94], // the outer bands: swirling grain,
    [/floor light/i, "#dcb25f", 1, 94],
    [/^\*2$/, "#dcb25f"],
    [/^\*3$/, "#a9553a"],
    [/parquet|cherry/i, "#c08a45"],
    [/color i03/i, "#c3c6cc", 1, 93], // the bean bag: an outline, no creases,
    [/quartz/i, "#e9e6df"],
    [/aluminum/i, "#aab2b9"],
    [/material_10/i, "#4a4744"],
  ],
  daynight: [
    [/^material_2$/i, "#f3f4f8"],
    [/glass/i, "#cfe0ea", 0.22],
    [/wood/i, "#c08a4c"],
    [/gravel/i, "#a08c78"],
    [/brick 07/i, "#f3f4f8"],
    [/iron|aluminum/i, "#3d424c"],
  ],
};

const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    return 0.5 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.15 * noise(p * 4.1 + 3.7) + 0.08 * noise(p * 8.3 + 1.9);
  }
  // Two independent wobbles, about -0.5 to 0.5
  vec2 wobble(vec2 p, float seed) {
    return vec2(noise(vec3(p, seed)), noise(vec3(p + 41.7, seed + 9.2))) - 0.5;
  }`;

// Shared by every look: reading the geometry texture and finding the lines
const COMMON = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tInfo;   // xy: direction the surface faces (view space), z: material number, w: 1 / distance
  uniform sampler2D tPaint;  // the look's own colour pass
  uniform sampler2D tMirror; // the model upside down under a mirror floor, and its geometry
  uniform sampler2D tMirrorInfo;
  uniform sampler2D tLight;  // the look's second pass (light, or night)
  uniform vec2 uSize;        // in the drawing's own pixels (see resize), so lines keep their weight on every screen
  uniform mat4 uUnproject;
  uniform mat4 uCamera;
  uniform vec3 uCentre;      // middle of the model, on the ground
  uniform float uSpan;
  uniform float uHeight;
  uniform float uSplit;
  uniform float uCut;
  uniform vec4 uBase;        // the building's footprint: middle x and z, half its width and depth
  uniform float uRipple;     // how far tipping slides the pen's wobble
  uniform float uNight;      // 0 day to 1 night
  uniform float uTime;       // seconds; the washes drift with it
  uniform vec2 uLean;        // how far the sheet is tipped: x to the right, y towards the top, -1 to 1
  ${NOISE}

  vec3 toScreen(vec3 c) { // linear to sRGB
    c = clamp(c, 0.0, 1.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }
  vec3 facing(vec4 g) { return vec3(g.xy, sqrt(max(0.0, 1.0 - dot(g.xy, g.xy)))); }
  vec3 viewRay(vec2 uv) {
    vec4 v = uUnproject * vec4(uv * 2.0 - 1.0, 1.0, 1.0);
    return v.xyz / -v.z;
  }
  vec3 worldAt(vec2 uv, float inv) { return (uCamera * vec4(viewRay(uv) / inv, 1.0)).xyz; }
  vec3 worldRay(vec2 uv) { return normalize((uCamera * vec4(viewRay(uv), 0.0)).xyz); }

  // How strongly a line runs through this point: 0 none, 1 a crease or an outline. 1 / distance changes
  // evenly across any flat surface, so only a real step in depth shows, however steeply it's seen.
  float lineIn(sampler2D t, vec2 uv, float radius) {
    vec2 px = radius / uSize;
    vec4 c = texture2D(t, uv);
    float line = 0.0;
    vec3 n = facing(c);
    for (int i = 0; i < 4; i++) {
      vec2 d = i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(0.707, 0.707) : vec2(0.707, -0.707);
      vec4 a = texture2D(t, uv + d * px), b = texture2D(t, uv - d * px);
      float top = max(c.w, max(a.w, b.w));
      if (top == 0.0) continue;
      vec3 id = abs(vec3(a.z, b.z, c.z));
      // A line belongs to whatever is nearest; the garden, the tree and the books are painted without any
      float whose = a.w == top ? id.x : b.w == top ? id.y : id.z;
      if (abs(whose - 92.0) < 0.5 || abs(whose - 96.5) < 0.9) continue;
      float jump = abs(a.w + b.w - 2.0 * c.w) / top;
      line = max(line, smoothstep(0.006, 0.02, jump));
      // In ink, also where one material meets another (a window in its wall), except round solid ink
      if (uRipple > 0.0) {
        if (max(abs(id.x - id.z), abs(id.y - id.z)) > 0.5 && all(greaterThan(abs(id - 90.0), vec3(0.5)))) line = 1.0;
      }
      if (c.w > 0.0 && a.w > 0.0 && b.w > 0.0 && abs(id.z - 93.0) > 0.5)
        line = max(line, smoothstep(0.12, 0.4, 1.0 - min(dot(n, facing(a)), dot(n, facing(b)))));
    }
    return line;
  }

  float lineAt(vec2 uv, float radius) { return lineIn(tInfo, uv, radius); }

  // A pen stroke: the line, drawn by an unsteady hand, thinner and drier in places
  float stroke(vec2 px, float width, float shake, float seed) {
    // Tipping the sheet slides the wave that shakes the pen, so the lines ripple while the model stays put
    vec2 wave = uLean * uRipple;
    float swell = 1.0 + 0.9 * length(uLean) * step(0.001, uRipple);
    vec2 at = px + wobble(px / 75.0 + wave, seed) * shake * swell + wobble(px / 13.0 + wave * 1.7, seed + 3.0) * shake * 0.28;
    float press = 0.72 + 0.56 * noise(vec3(px / 46.0, seed + 5.0));
    // lighter where lines crowd together, or small parts fill in black
    float crowd = 0.25 * (lineAt((at + vec2(5, 0)) / uSize, 0.8) + lineAt((at - vec2(5, 0)) / uSize, 0.8) +
      lineAt((at + vec2(0, 5)) / uSize, 0.8) + lineAt((at - vec2(0, 5)) / uSize, 0.8));
    float ink = lineAt(at / uSize, width * press * mix(0.52, 0.3, crowd)) * mix(1.0, 0.7, crowd);
    float dry = noise(vec3(px * 0.9, seed)) * 0.6 + noise(vec3(px / 21.0, seed + 8.0)) * 0.55;
    return ink * smoothstep(0.02, 0.3, dry);
  }

  // Is a surface with this material number here, or a few pixels away?
  bool beside(vec2 px, float id) {
    for (int i = 0; i < 5; i++) {
      vec2 d = i == 0 ? vec2(3, 0) : i == 1 ? vec2(-3, 0) : i == 2 ? vec2(0, 3) : i == 3 ? vec2(0, -3) : vec2(0);
      if (abs(abs(texture2D(tInfo, (px + d) / uSize).z) - id) < 0.5) return true;
    }
    return false;
  }

  // Where the view meets the ground: distance from the model's middle in model widths, or a large number
  float groundAt(vec3 ray, out vec3 at) {
    float t = (uCentre.y - cameraPosition.y) / ray.y;
    at = cameraPosition + ray * t;
    return ray.y < -0.0005 ? length((at - uCentre).xz) / uSpan : 1e3;
  }`;

const DRAW = {
  ink: /* glsl */ `
    void main() {
      vec2 px = vUv * uSize;
      vec2 loose = px + wobble(px / 60.0 + uLean * 2.0, 2.0) * 3.0;
      vec4 g = texture2D(tInfo, loose / uSize);
      vec3 paper = vec3(0.995 - 0.018 * noise(vec3(px * 0.8, 1.0)));
      vec3 col = paper;

      // The sky: one flat blue behind the building, with white paper left round the sheet and on the ground
      if (g.w == 0.0) {
        vec3 at, ray = worldRay(loose / uSize);
        float away = groundAt(ray, at);
        float edge = 1.12 + 0.1 * (fbm(vec3(normalize((at - uCentre).xz + 1e-4) * 2.2, 4.0)) - 0.5);
        vec2 margin = min(loose, uSize - loose);
        if (away > edge && min(margin.x, margin.y) > 14.0) col = vec3(0.722, 0.851, 0.937) * (0.985 + 0.02 * noise(vec3(px * 0.5, 6.0)));
      }

      // Cut through, the solid parts are hatched, as in the project's section
      if (uCut > 0.5 && g.z < 0.0) {
        float across = dot(px + wobble(px / 30.0, 12.0) * 3.0, vec2(0.6, 0.8));
        float hatch = 1.0 - smoothstep(0.55, 1.25, abs(mod(across, 6.0) - 3.0));
        col = mix(col, vec3(0.13), hatch * 0.85);
      }

      float ink = stroke(px, 2.5, 4.4, 1.0);
      ink = max(ink, 0.6 * stroke(px + 1.3, 1.3, 7.5, 17.0)); // the hand goes over some lines twice
      vec4 here = texture2D(tInfo, vUv);
      if (abs(abs(here.z) - 91.0) < 0.5 || (g.w == 0.0 && here.w == 0.0 && ink > 0.0 && beside(px, 91.0))) ink *= 0.42;
      if (abs(abs(g.z) - 90.0) < 0.5) ink = max(ink, 0.9);
      gl_FragColor = vec4(mix(col, vec3(0.115, 0.115, 0.125), ink * 0.94), 1.0);
    }`,

  watercolour: /* glsl */ `
    // A wash of one pigment: more of it makes the colour deeper, none leaves the paper
    vec3 wash(vec3 pigment, float amount) { return pow(max(pigment, 0.004), vec3(max(amount, 0.0))); }

    // A loose patch of wash: full inside, with the darker rim a drying puddle leaves
    float patchOf(float n, float level) {
      float inside = smoothstep(level, level + 0.035, n);
      return inside * (0.62 + 0.75 * (1.0 - smoothstep(level, level + 0.09, n)));
    }

    // Tipping the sheet turns the washes about the model, which stays where it is
    vec3 tip(vec3 p, float turn) {
      vec2 a = uLean * turn;
      p.xy = mat2(cos(a.x), sin(a.x), -sin(a.x), cos(a.x)) * p.xy;
      p.yz = mat2(cos(a.y), sin(a.y), -sin(a.y), cos(a.y)) * p.yz;
      return p;
    }

    // The sky, in layers, as a painter would: a graded wash, deep overhead and pale low down; then blues laid
    // over it wet, each drying with its own edge; a little rose near the horizon; and clouds lifted out
    vec3 skyWash(vec3 ray, float grain) {
      float high = smoothstep(-0.38, 0.42, ray.y);
      vec3 p = tip(ray, 0.45) * vec3(2.6, 5.2, 2.6) + uTime * vec3(0.022, 0.006, 0.012);
      vec3 curl = vec3(fbm(p + 1.7), fbm(p + 8.3), fbm(p + 15.1)) - 0.5;
      float first = fbm(p + curl * 3.0), next = fbm(p * 1.5 + curl.yzx * 4.2 + 21.0), last = fbm(p * 2.3 + curl.zxy * 3.4 + 37.0);
      float cloud = smoothstep(0.46, 0.7, fbm(p * vec3(0.9, 1.3, 0.9) + curl * 2.2 + uTime * 0.01 + 52.0) + 0.05);
      float gran = 0.82 + 0.36 * grain;
      vec3 c = wash(vec3(0.56, 0.8, 0.93), (0.4 + 0.75 * high + 0.5 * first) * gran);
      c *= wash(vec3(0.4, 0.58, 0.9), patchOf(first, 0.53 - 0.12 * high) * (0.16 + 0.5 * high) * gran);
      c *= wash(vec3(0.42, 0.8, 0.86), patchOf(next, 0.52) * 0.34 * gran);
      c *= wash(vec3(0.5, 0.52, 0.86), patchOf(last, 0.58) * 0.3 * high * gran);
      c *= wash(vec3(0.97, 0.79, 0.76), patchOf(1.0 - next, 0.54) * 0.55 * (1.0 - high));
      c = mix(c, vec3(0.995, 0.99, 0.985), cloud * (0.9 - 0.2 * high));
      if (uNight < 0.001) return c;

      // Night: the same layers in indigo and violet, the clouds thin and moonlit
      vec3 n = wash(vec3(0.2, 0.27, 0.52), (0.85 + 0.55 * high + 0.45 * first) * gran);
      n *= wash(vec3(0.42, 0.4, 0.72), patchOf(first, 0.5) * 0.55 * gran);
      n *= wash(vec3(0.35, 0.55, 0.72), patchOf(next, 0.52) * 0.4 * gran);
      n += vec3(0.1, 0.09, 0.13) * (1.0 - high) * (0.4 + next);
      // A river of faint light across it, and the clouds
      vec3 r = normalize(tip(ray, 0.2));
      float river = exp(-pow(dot(r, normalize(vec3(0.55, 0.72, 0.42))) + 0.06 + 0.35 * curl.x, 2.0) * 22.0);
      n += vec3(0.2, 0.2, 0.32) * river * (0.35 + 0.9 * last);
      n = mix(n, vec3(0.36, 0.4, 0.58), cloud * 0.42);
      // Stars: flecks of white flicked off the brush, a few bigger and warmer, some twinkling
      for (int k = 0; k < 2; k++) {
        float many = k == 0 ? 26.0 : 60.0;
        vec3 cell = floor(r * many);
        vec3 h = vec3(hash(cell + 1.3), hash(cell + 5.9), hash(cell + 9.1));
        vec3 star = normalize((cell + 0.2 + 0.6 * h) / many);
        float size = (k == 0 ? 0.0034 : 0.0017) * (0.45 + 0.9 * h.y);
        float lit = step(k == 0 ? 0.8 : 0.72 - 0.25 * river, h.x) * smoothstep(size, size * 0.35, length(r - star));
        float twinkle = 0.7 + 0.3 * sin(uTime * (0.8 + 2.4 * h.z) + h.y * 40.0);
        n = mix(n, mix(vec3(1.0), vec3(1.0, 0.86, 0.66), step(0.7, h.z)), lit * twinkle * (1.0 - 0.8 * cloud));
      }
      // The moon: bare paper, with a ring where the wash was lifted round it
      vec3 moon = normalize(vec3(0.64, -0.13, -0.76));
      float off = length(ray - moon) + 0.004 * (fbm(ray * 40.0) - 0.5);
      n += vec3(0.34, 0.36, 0.42) * exp(-off * 9.0) + vec3(0.16, 0.16, 0.2) * smoothstep(0.02, 0.0, abs(off - 0.105));
      float seas = fbm(ray * 34.0 + 4.0);
      n = mix(n, vec3(0.99, 0.97, 0.9) - 0.2 * smoothstep(0.5, 0.66, seas), smoothstep(0.05, 0.047, off));
      return mix(c, n, uNight);
    }

    // The nook's LED strips: how much of their light reaches a point facing n. Metres, from the middle of the floor.
    // A strip runs under the inner edge of each shelf, round all four sides but the door's half of the front.
    float strips(vec3 m, vec3 n) {
      const float EDGE = 0.945;
      float sum = 0.0;
      for (int s = 0; s < 4; s++) {
        vec3 out3 = s == 0 ? vec3(1, 0, 0) : s == 1 ? vec3(-1, 0, 0) : s == 2 ? vec3(0, 0, -1) : vec3(0, 0, 1);
        float r = dot(m, out3), along = s < 2 ? m.z : m.x;
        float run = smoothstep(1.12, 0.9, abs(along)) * (s == 3 && m.y < 1.73 ? smoothstep(0.2, 0.0, along) : 1.0) * smoothstep(1.2, 1.15, r);
        if (run <= 0.0) continue;
        for (int k = 0; k < 6; k++) {
          vec2 d = vec2(r - EDGE, m.y - (0.348 + 0.33 * float(k)));
          float shelf = smoothstep(-0.03, 0.0, d.x); // among the books, or out in the room
          float reach = smoothstep(0.012, -0.004, d.y) * mix(0.3, smoothstep(-0.35, -0.31, d.y), shelf);
          vec3 way = normalize(-out3 * d.x + vec3(0.0, -d.y, 0.0) - out3 * 0.05);
          sum += run * reach * (0.4 + 0.75 * max(dot(n, way), 0.0)) * 0.085 / (dot(d, d) + 0.045);
        }
      }
      return sum;
    }

    // Is this seen from outside through the nook's translucent walls? At night the whole box glows, as in the 2023
    // night view: its idea was a bedside lamp and a stack of books. Gives how strongly, 0 to 1
    float lantern(vec3 ray, float depthAlong) {
      vec3 eye = cameraPosition - vec3(uBase.x, uCentre.y, uBase.y);
      vec3 half3 = vec3(1.203, 1.2, 1.203);
      vec3 near = (-sign(ray) * half3 - (eye - vec3(0.0, 1.2, 0.0))) / ray;
      vec3 far = (sign(ray) * half3 - (eye - vec3(0.0, 1.2, 0.0))) / ray;
      float t = max(near.x, max(near.y, near.z));
      if (t < 0.0 || t > min(far.x, min(far.y, far.z)) || depthAlong < t + 0.012) return 0.0;
      vec3 m = eye + ray * t;
      bool open = m.z > 1.19 && m.x > 0.05 && m.x < 0.885 && m.y < 2.07; // the doorway
      return open ? 0.0 : m.y > 2.39 ? 0.35 : 1.0;
    }

    // A painted colour seen by night: moonlight, and the strips' warm light where it falls
    vec3 byNight(vec3 c, vec3 m, vec3 n, float moonlit) {
      float indoors = smoothstep(1.21, 1.17, max(abs(m.x), abs(m.z))) * step(m.y, 2.5);
      vec3 cool = c * mix(vec3(0.16, 0.19, 0.35), vec3(0.36, 0.42, 0.62), moonlit);
      float warm = indoors * (0.24 + 1.45 * strips(m, n));
      vec3 glow = pow(c, vec3(0.92)) * vec3(1.0, 0.8, 0.5) * warm;
      return 1.0 - (1.0 - min(cool, 1.0)) * (1.0 - min(glow, 1.0));
    }

    // Wood grain that runs along the bands and curls into spirals, turning very slowly. p in metres
    float swirl(vec2 p) {
      const vec2 CELL = vec2(0.46, 0.33);
      vec2 q = p, home = floor(p / CELL);
      for (int i = -1; i <= 1; i++)
        for (int j = -1; j <= 1; j++) {
          vec2 cell = home + vec2(i, j);
          vec3 r = vec3(hash(vec3(cell, 3.0)), hash(vec3(cell, 7.0)), hash(vec3(cell, 13.0)));
          vec2 eye = (cell + 0.2 + 0.6 * r.xy) * CELL;
          float size = mix(0.07, 0.15, r.z);
          vec2 d = p - eye;
          float turn = (r.x > 0.5 ? 1.0 : -1.0) * (5.2 + 0.9 * sin(uTime * 0.25 + r.y * 6.3) + uLean.x) * exp(-dot(d, d) / (size * size));
          q += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d - d;
        }
      float grain = q.y * 15.0 + 2.6 * fbm(vec3(q * vec2(1.6, 5.0), 4.0));
      return abs(fract(grain) - 0.5) * 2.0; // 0 to 1, a line every few centimetres
    }

    void main() {
      vec2 px = vUv * uSize;
      // The brush doesn't follow the pen exactly
      vec2 brush = px + wobble(px / 38.0, 3.0) * 6.0 + wobble(px / 9.0, 5.0) * 2.0 - uLean * 4.0;
      vec2 uv = brush / uSize;
      vec4 g = texture2D(tInfo, uv);
      vec4 paint = texture2D(tPaint, uv);
      float grain = noise(vec3(px * 0.75, 1.0)) * 0.6 + noise(vec3(px * 0.33, 2.0)) * 0.4;
      vec3 col = vec3(1.0);
      vec3 ray = worldRay(uv);

      // The ground first: one lawn, all of a piece, so the building has something to stand on; then bare
      // paper past its far edge, then the sky. They show through the glass.
      vec3 at;
      float away = groundAt(ray, at);
      float brushed = fbm(vec3(normalize((at - uCentre).xz + 1e-4) * 3.0, 2.0)) - 0.5;
      float lawn = away < 1e2 ? 1.0 - smoothstep(0.0, 0.025, away - 1.45 - 0.5 * brushed) : 0.0;
      float beyond = smoothstep(1.5 + 0.5 * brushed, 2.1 + 0.9 * brushed, away);
      if (lawn < 1.0 && paint.a < 0.98) col = mix(mix(vec3(1.0), vec3(0.3, 0.33, 0.52), uNight), skyWash(ray, grain), beyond * (1.0 - lawn));

      if (lawn > 0.0) {
        // Distance out from the building's footprint, in metres; negative is indoors
        vec2 d2 = abs(at.xz - uBase.xy) - uBase.zw;
        float d = length(max(d2, 0.0)) + min(max(d2.x, d2.y), 0.0);
        float shade = min(texture2D(tLight, uv).a / 0.16, 1.0) * step(g.w, 0.0);
        float rimmed = 0.45 * smoothstep(0.13, 0.0, 1.45 + 0.5 * brushed - away);
        float blades = fbm(vec3(at.xz / uSpan * 5.0 + uTime * 0.03, 2.0 + uTime * 0.05));
        // Deeper right where the building touches down, then its shadow
        float touch = exp(-max(d, 0.0) / (0.055 * uSpan));
        vec3 grass = wash(vec3(0.5, 0.74, 0.42), 0.26 + 0.72 * blades + 0.3 * (grain - 0.5) + rimmed + 0.95 * touch + 0.5 * shade);
        grass *= wash(vec3(0.62, 0.66, 0.78), 0.75 * shade * (0.6 + 0.5 * grain));
        vec4 room = vec4(0.0);
        // Indoors the floor is a mirror: the room again, upside down, in thinner paint, with the sky past it
        vec2 still = uv + wobble(px / 24.0 + uTime * 0.12, 31.0) * 3.0 / uSize;
        room = texture2D(tMirror, still);
        vec3 slab = d < 0.0 && paint.a < 0.98 ? skyWash(vec3(ray.x, -ray.y, ray.z), grain) : vec3(1.0);
        if (room.a > 0.02) {
          vec3 pigment = toScreen(room.rgb / room.a);
          slab = mix(slab, vec3(1.0), room.a * 0.85) * wash(pigment, (0.38 + 0.6 * fbm(at * 6.0 / uSpan + uTime * 0.04)) * mix(0.8, 1.0, room.a));
        }
        slab *= wash(vec3(0.8, 0.86, 0.9), 0.55 + 0.5 * exp(d / (0.04 * uSpan)) + 0.35 * shade); // silver, darker at the walls
        if (uNight > 0.001) {
          vec3 m = vec3(at.x - uBase.x, 0.0, at.z - uBase.y);
          // Light through the glass, and the doorway's own patch on the lawn
          float through = m.z > uBase.w ? uBase.w / m.z : 0.0;
          float door = smoothstep(0.0, 0.1, m.x * through - 0.04) * smoothstep(0.9, 0.78, m.x * through) * step(0.01, through) * exp(-max(d, 0.0) / 1.25);
          float spill = 0.5 * exp(-max(d, 0.0) / 0.5) + 0.95 * door;
          vec3 dark = pow(grass, vec3(0.7)) * mix(vec3(0.27, 0.36, 0.5), vec3(0.14, 0.19, 0.33), shade) + pow(grass, vec3(0.8)) * vec3(1.0, 0.78, 0.44) * spill;
          grass = mix(grass, dark, uNight);
          if (room.a > 0.02) {
            vec4 under = texture2D(tMirrorInfo, still);
            if (under.w > 0.0) {
              vec3 there = worldAt(uv, under.w) - vec3(uBase.x, uCentre.y, uBase.y);
              vec3 way = normalize((uCamera * vec4(facing(under), 0.0)).xyz);
              slab = mix(slab, byNight(slab, vec3(there.x, -there.y, there.z), vec3(way.x, -way.y, way.z), 0.4), uNight);
            }
          }
        }
        col = mix(col, d < 0.0 ? slab : grass, lawn);
      }

      if (paint.a > 0.02) {
        vec3 pigment = toScreen(paint.rgb / paint.a);
        // Colour gathers where a wash ends
        vec3 around = vec3(0.0);
        float cover = 0.0;
        for (int i = 0; i < 8; i++) {
          float t = float(i) * 0.785;
          vec4 s = texture2D(tPaint, uv + vec2(cos(t), sin(t)) * 5.0 / uSize);
          around += toScreen(s.rgb / max(s.a, 0.01)) * s.a;
          cover += s.a;
        }
        float rim = length(around / max(cover, 0.01) - pigment) + (1.0 - cover / 8.0) * 0.8;

        // Tipped, the wet paint runs to the low side of each patch and leaves the high side thin
        float run = 0.0;
        if (dot(uLean, uLean) > 1e-4) {
          vec4 low = texture2D(tPaint, uv + uLean * 13.0 / uSize), high = texture2D(tPaint, uv - uLean * 13.0 / uSize);
          run = (length(toScreen(low.rgb / max(low.a, 0.01)) - pigment) + abs(low.a - paint.a)) -
            0.7 * (length(toScreen(high.rgb / max(high.a, 0.01)) - pigment) + abs(high.a - paint.a));
        }

        float inv = max(g.w, texture2D(tInfo, vUv).w);
        vec3 on = inv > 0.0 ? worldAt(uv, inv) / uSpan : ray * 2.0;
        float bloom = fbm(tip(on, 1.1) * 7.0 + uTime * vec3(0.05, -0.09, 0.06));
        float light = texture2D(tLight, uv).r;
        float amount = 0.3 + 0.85 * bloom + 0.3 * (grain - 0.5) + 0.75 * min(rim, 0.9) + 0.75 * (1.0 - clamp(light, 0.0, 1.0)) + 1.1 * clamp(run, -0.45, 0.8);
        if (abs(abs(g.z) - 92.0) < 0.5) amount = 0.55 + 0.5 * bloom + 0.25 * (1.0 - clamp(light, 0.0, 1.0)); // the garden, quietly
        if (abs(abs(g.z) - 94.0) < 0.5) {
          vec3 out3 = normalize((uCamera * vec4(facing(g), 0.0)).xyz);
          vec3 metres = on * uSpan;
          float curl = swirl(vec2(dot(metres.xz, normalize(vec2(-out3.z, out3.x) + 1e-5)), metres.y));
          // The brush leaves a dark line of pigment and a pale one beside it
          amount += 0.36 * smoothstep(0.5, 1.0, curl) - 0.12 * smoothstep(0.5, 0.1, curl);
        }
        // Bare paper left as highlights, on the glass most of all
        float glassy = 1.0 - paint.a;
        float bare = smoothstep(0.6 - 0.2 * glassy, 0.66 - 0.18 * glassy, fbm(tip(on, 1.7) * vec3(9.0, 4.0, 9.0) + 11.0 + uTime * vec3(0.07, 0.03, -0.05)));
        amount *= 1.0 - bare * (0.45 + 0.6 * glassy) * step(0.4, light);
        float body = smoothstep(0.9, 1.0, paint.a);
        vec3 stain = wash(pigment, amount * mix(0.8, 1.0, paint.a));
        vec3 day = mix(col, vec3(1.0), paint.a * mix(0.85, 1.0, body)) * stain;
        if (uNight > 0.001) {
          // Solid things take the light; clear glass only tints the dark behind it
          vec3 way = normalize((uCamera * vec4(facing(g), 0.0)).xyz);
          vec3 lamp = g.w > 0.0 ? byNight(day, on * uSpan - vec3(uBase.x, uCentre.y, uBase.y), way, clamp(light, 0.0, 1.0)) : col * mix(vec3(1.0), stain, 0.6) + vec3(0.05, 0.04, 0.025);
          if (abs(abs(g.z) - 95.0) < 0.5) lamp = vec3(1.0, 0.95, 0.8);
          float seen = g.w > 0.0 ? length(worldAt(uv, g.w) - cameraPosition) : 1e3;
          float lit = lantern(ray, seen);
          if (lit > 0.0) {
            vec3 glow3 = vec3(1.0, 0.83, 0.4) * (0.72 + 0.4 * bloom);
            lamp = mix(lamp, glow3 * (0.62 + 0.38 * dot(lamp, vec3(0.333)) * 2.0), 0.66 * lit);
          }
          day = mix(day, lamp, uNight);
        }
        col = day;
      }

      col *= 1.0 - 0.05 * (1.0 - grain);
      float ink = stroke(px, 2.7, 3.2, 1.0);
      ink = max(ink, 0.35 * stroke(px + 1.0, 1.4, 6.0, 23.0));
      // The base line, where the walls meet the ground
      vec4 here0 = texture2D(tInfo, vUv);
      vec3 foot;
      bool ground = groundAt(worldRay((px + wobble(px / 75.0, 1.0) * 3.2) / uSize), foot) < 1.6;
      vec2 f2 = abs(foot.xz - uBase.xy) - uBase.zw;
      float f = abs(length(max(f2, 0.0)) + min(max(f2.x, f2.y), 0.0));
      float across = max(fwidth(f), 1e-5) * float(textureSize(tInfo, 0).x) / uSize.x; // metres in a CSS pixel
      // The mirror's lines are fainter and shakier
      if (ground && here0.w == 0.0 && max(f2.x, f2.y) < 0.0)
        ink = max(ink, 0.5 * lineIn(tMirrorInfo, (px + wobble(px / 30.0 + uTime * 0.12, 31.0) * 6.0) / uSize, 0.9));
      if (ground && g.w == 0.0) ink = max(ink, 0.85 * (1.0 - smoothstep(0.7, 1.7, f / across)));
      col = mix(col, mix(vec3(0.16, 0.155, 0.16), vec3(0.035, 0.04, 0.09), uNight), ink * 0.86);
      if (uNight > 0.001) {
        // A halo round the strips, bled into the wet paper
        float halo = 0.0;
        for (int i = 0; i < 24; i++) {
          float t = float(i) * 2.4, r = 2.0 + 1.35 * float(i);
          vec4 s = texture2D(tInfo, (px + vec2(cos(t), sin(t)) * r) / uSize);
          halo += abs(abs(s.z) - 95.0) < 0.5 ? exp(-r / 15.0) : 0.0;
        }
        col = 1.0 - (1.0 - col) * (1.0 - vec3(1.0, 0.74, 0.4) * min(halo * 0.16, 0.55) * uNight);
      }
      gl_FragColor = vec4(col, 1.0);
    }`,

  daynight: /* glsl */ `
    void main() {
      vec2 px = vUv * uSize;
      vec4 g = texture2D(tInfo, vUv);
      vec4 dayT = texture2D(tPaint, vUv) * vec4(vec3(0.78), 1.0), nightT = texture2D(tLight, vUv);
      vec3 sheet = vec3(0.992, 0.953, 0.973);
      // The neighbours and the street are material 0: a plain white model by day, a navy one by night
      bool context = g.w > 0.0 && abs(g.z) < 1.5;
      vec3 day = mix(sheet, toScreen(dayT.rgb / max(dayT.a, 0.01)), dayT.a);
      vec3 night = mix(sheet, toScreen(nightT.rgb / max(nightT.a, 0.01)), nightT.a);
      float line = lineAt(vUv, 0.9);

      if (context) {
        vec3 at = worldAt(vUv, g.w);
        vec3 up = normalize((uCamera * vec4(facing(g), 0.0)).xyz);
        float shade = dot(toScreen(dayT.rgb), vec3(0.333));
        day = mix(vec3(0.83, 0.85, 0.9), vec3(0.985, 0.985, 0.995), smoothstep(0.45, 0.95, shade));
        float moon = dot(toScreen(nightT.rgb), vec3(0.333));
        bool street = at.y - uCentre.y < 0.7;
        night = street
          ? mix(vec3(0.17, 0.14, 0.3), vec3(0.5, 0.41, 0.6), smoothstep(0.05, 0.6, moon))
          : mix(vec3(0.09, 0.11, 0.27), vec3(0.17, 0.2, 0.42), smoothstep(0.05, 0.6, moon));
        if (street && up.y > 0.8) { // paving
          vec2 p = at.xz / vec2(0.9, 0.45);
          p.x += 0.5 * mod(floor(p.y), 2.0);
          vec2 joint = abs(fract(p) - 0.5);
          float near = smoothstep(0.02, 0.05, g.w);
          night *= 1.0 - 0.22 * near * smoothstep(0.44, 0.49, max(joint.x, joint.y));
        }
        day = mix(day, vec3(0.58, 0.58, 0.6), line * 0.9);
        night = mix(night, vec3(0.62, 0.63, 0.7), line * 0.8);
      } else if (g.w > 0.0) {
        day = mix(day, vec3(0.12, 0.13, 0.17), line * 0.45);
        night = mix(night, vec3(0.05, 0.05, 0.13), line * 0.4);
      }

      // The diagonal, at the killer image's angle: a thin card edge, its shadow falling on the night side
      float side = (px.x - uSplit * uSize.x) - (px.y - 0.5 * uSize.y) * 0.667;
      side /= 1.2;
      bool inside = g.w > 0.0 || dayT.a > 0.03;
      vec3 col = side < 0.0 ? day : night;
      if (inside) {
        col *= side > 0.0 ? 1.0 - 0.4 * exp(-side / 9.0) : 1.0;
        col = mix(col, vec3(0.86, 0.88, 0.84), 1.0 - smoothstep(0.9, 1.9, abs(side)));
      }
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export const LOOKS = Object.keys(DRAW);

export function createLook(name, { THREE, renderer, scene, camera, model, ground, sun, planes, box, span, core }) {
  const palette = PALETTES[name] ?? [];
  const meshes = [];
  model.traverse((o) => o.isMesh && meshes.push(o));
  const paintOf = (m) => palette.find(([match]) => match.test(m.name));

  // --- The geometry pass: direction, material number and 1 / distance -------------------
  const infoMaterial = (id) =>
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      clipping: true,
      clippingPlanes: id === 91 ? [] : planes,
      uniforms: { uId: { value: id } },
      vertexShader: /* glsl */ `
        #include <clipping_planes_pars_vertex>
        varying vec3 vView;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vView = mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
          #include <clipping_planes_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <clipping_planes_pars_fragment>
        varying vec3 vView;
        uniform float uId;
        void main() {
          #include <clipping_planes_fragment>
          vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
          if (n.z < 0.0) n = -n;
          gl_FragColor = vec4(n.xy, gl_FrontFacing ? uId : -uId, -1.0 / vView.z);
        }`,
    });

  // --- The colour passes -----------------------------------------------------------------
  const seen = new Map();
  for (const mesh of meshes) {
    const own = mesh.material;
    const entry = paintOf(own);
    const context = name === "daynight" && entry === palette[0];
    const seeThrough = name !== "ink" && (own.transparent || (entry?.[2] ?? 1) < 1);
    const colour = entry?.[1] ? new THREE.Color(entry[1]) : own.color.clone();
    const set = { own, seeThrough, info: infoMaterial(entry?.[3] ?? (context ? 1 : 2 + seen.size)) };
    const common = { side: THREE.DoubleSide, clippingPlanes: planes };
    if (name === "watercolour") {
      set.paint = new THREE.MeshBasicMaterial({
        ...common,
        color: colour,
        transparent: seeThrough,
        opacity: entry?.[2] ?? 1,
        depthWrite: !seeThrough,
      });
    } else if (name === "daynight") {
      set.paint = own.clone();
      Object.assign(set.paint, common);
      if (entry && !own.map) set.paint.color.copy(colour);
      if (/wood|gravel/i.test(own.name)) set.paint.roughness = 0.8;
      if (seeThrough)
        Object.assign(set.paint, { transparent: true, opacity: entry?.[2] ?? own.opacity, depthWrite: false });
    }
    seen.set(mesh, set);
  }
  const light = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, clippingPlanes: planes });
  const wear = (kind) => {
    for (const [mesh, set] of seen) {
      mesh.material = kind === "light" ? light : set[kind];
      mesh.visible = !(set.seeThrough && (kind === "info" || kind === "light"));
    }
  };

  // Night: warm lamps on every floor, a violet moon
  const lamps = [];
  if (name === "daynight") {
    const height = box.max.y - box.min.y;
    const floors = Math.max(2, Math.round(height / 3.4));
    for (let i = 0; i < floors; i++) {
      const lamp = new THREE.PointLight(0xffc98a, 0, 9, 1.7);
      lamp.position.set(core.x, box.min.y + 2.3 + (i * height) / floors, core.z);
      lamps.push(lamp);
      scene.add(lamp);
    }
  }
  const hemi = scene.children.find((o) => o.isHemisphereLight);

  // --- Targets and the drawing -------------------------------------------------------------
  const target = (options) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, ...options });
  const crisp = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  // Full precision where the device has it, or far flat surfaces speckle
  const fine = renderer.extensions.has("EXT_color_buffer_float") ? { type: THREE.FloatType } : {};
  const info = target({ ...crisp, ...fine });
  const paint = name === "ink" ? null : target({ samples: 4 });
  const second = name === "ink" ? null : target({ samples: 4 });
  const mirror = name === "watercolour" ? target({ samples: 4 }) : null;
  const mirrorInfo = name === "watercolour" ? target({ ...crisp, ...fine }) : null;
  const sheet = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: COMMON + DRAW[name],
    uniforms: {
      tInfo: { value: info.texture },
      tPaint: { value: paint?.texture ?? null },
      tLight: { value: second?.texture ?? null },
      tMirror: { value: mirror?.texture ?? null },
      tMirrorInfo: { value: mirrorInfo?.texture ?? null },
      uSize: { value: new THREE.Vector2(1, 1) },
      uUnproject: { value: camera.projectionMatrixInverse },
      uCamera: { value: camera.matrixWorld },
      uCentre: { value: new THREE.Vector3(core.x, box.min.y, core.z) },
      uSpan: { value: span },
      uHeight: { value: box.max.y - box.min.y },
      uSplit: { value: 0.5 },
      uCut: { value: 0 },
      uBase: {
        value: new THREE.Vector4(
          (box.min.x + box.max.x) / 2,
          (box.min.z + box.max.z) / 2,
          (box.max.x - box.min.x) / 2,
          (box.max.z - box.min.z) / 2,
        ),
      },
      uRipple: { value: name === "ink" ? 2.6 : 0 },
      uLean: { value: new THREE.Vector2() },
      uTime: { value: 0 },
      uNight: { value: 0 },
      cameraPosition: { value: camera.position },
    },
  });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sheet);
  page.frustumCulled = false;
  const pageScene = new THREE.Scene().add(page);

  const into = (to, kind) => {
    wear(kind);
    renderer.setRenderTarget(to);
    renderer.clear();
    renderer.render(scene, camera);
  };

  // The model's own passes are only drawn again when the view or the section cut has moved, so a
  // drifting wash costs one full-screen drawing a frame
  let drawn = "";
  let shadowed = null;
  function render() {
    camera.updateMatrixWorld();
    const cuts = planes.flatMap((p) => [...p.normal.toArray(), p.constant]);
    const asked = [
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
      ...cuts,
      info.width,
      info.height,
      model.userData.shape ?? 0,
    ].join();
    if (asked !== drawn) drawModel();
    drawn = asked;

    sheet.uniforms.uCut.value = planes.length ? 1 : 0;
    renderer.setRenderTarget(null);
    renderer.render(pageScene, camera);
    // The section cut's outline, over the drawing
    camera.layers.set(1);
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
    camera.layers.enable(0);
  }

  function drawModel() {
    const kept = { shadows: renderer.shadowMap.autoUpdate, env: scene.environmentIntensity, ground: ground.visible };
    // What moves is small: the shadows are only worked out again when the section cut changes
    const cut = planes.map((p) => p.normal.toArray().join() + p.constant).join();
    renderer.shadowMap.autoUpdate = false;
    if (cut !== shadowed) renderer.shadowMap.needsUpdate = true;
    shadowed = cut;
    camera.layers.set(0);

    if (name === "watercolour") {
      ground.visible = false;
      into(paint, "paint");
      ground.visible = true;
      // Light on white surfaces; the ground's shadow is kept in alpha
      into(second, "light");
    } else if (name === "daynight") {
      into(paint, "paint");
      const was = {
        sun: sun.color.getHex(),
        power: sun.intensity,
        sky: hemi.color.getHex(),
        low: hemi.groundColor.getHex(),
        fill: hemi.intensity,
      };
      sun.color.set(0x8a86e0);
      sun.intensity = 0.7;
      hemi.color.set(0x4a4f9a);
      hemi.groundColor.set(0x3a2a55);
      hemi.intensity = 0.8;
      scene.environmentIntensity = 0.06;
      for (const lamp of lamps) lamp.intensity = 9;
      into(second, "paint");
      for (const lamp of lamps) lamp.intensity = 0;
      sun.color.set(was.sun);
      sun.intensity = was.power;
      hemi.color.set(was.sky);
      hemi.groundColor.set(was.low);
      hemi.intensity = was.fill;
      scene.environmentIntensity = kept.env;
    }

    renderer.shadowMap.autoUpdate = false;
    ground.visible = false;
    into(info, "info");
    if (mirror) {
      // The mirror floor: the whole model turned over about the floor, seen from the same place. The
      // section cut's planes turn over with it.
      const floor = box.min.y;
      const turnOver = () => {
        for (const p of planes) {
          p.constant += 2 * floor * p.normal.y;
          p.normal.y *= -1;
        }
        model.scale.y *= -1;
        model.position.y = model.scale.y < 0 ? 2 * floor : 0;
        model.updateMatrixWorld(true);
      };
      turnOver();
      into(mirror, "paint");
      into(mirrorInfo, "info");
      turnOver();
    }
    wear("own");
    for (const mesh of meshes) mesh.visible = true;
    ground.visible = kept.ground;
    renderer.shadowMap.autoUpdate = kept.shadows;
  }

  function resize(width, height) {
    const ratio = renderer.getPixelRatio();
    // Washes are soft, so the watercolour's can be painted small; only the pen's texture needs every dot
    const wash = name === "watercolour" ? Math.min(1, Math.max(0.55, 1000 / (width * ratio))) : 1;
    for (const [t, scale] of [
      [info, 1],
      [paint, wash],
      [second, wash],
      [mirror, wash],
      [mirrorInfo, Math.max(wash, 0.75)],
    ])
      t?.setSize(Math.round(width * ratio * scale), Math.round(height * ratio * scale));
    // The pen and brush are sized for a sheet about 950 wide; a smaller picture is the same drawing, shrunk
    const shrink = Math.min(2.4, Math.max(1, 950 / width));
    sheet.uniforms.uSize.value.set(width * shrink, height * shrink);
  }

  const setLean =
    name === "daynight"
      ? null
      : (x, y) => {
          lean.set(x, y);
          sheet.uniforms.uLean.value.set(x + sway.x, y + sway.y);
        };
  // Wet paint is never quite still: the sheet rocks a little on its own, and tipping it adds to that
  const lean = new THREE.Vector2();
  const sway = new THREE.Vector2();
  const drift =
    name === "watercolour"
      ? (seconds) => {
          sheet.uniforms.uTime.value = seconds;
          sway.set(0.26 * Math.sin(seconds * 0.31), 0.2 * Math.sin(seconds * 0.23 + 1.3));
          sheet.uniforms.uLean.value.set(lean.x + sway.x, lean.y + sway.y);
        }
      : null;
  const setNight = name === "watercolour" ? (x) => (sheet.uniforms.uNight.value = x) : null;
  return { render, resize, setLean, setNight, drift, setSplit: (x) => (sheet.uniforms.uSplit.value = x) };
}
