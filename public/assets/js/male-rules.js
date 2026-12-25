/* Malé's building rules in 3D, for code-male-rules.html. Everything is in metres; the street runs
   along x, the plot's front is at z = 0 and the building goes back to -z. The rules are plain
   functions at the top, so they can be read (and tested) without the drawing. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/* ---------- the rules ---------- */
const SQFT = 10.7639;
const FT = 3.28084;
const CAP = 30.48;
export const STOREY = 3;
// Table 1, clause 2.1.4 (1st amendment): road narrower than `to` metres
export const ROADS = [
  { to: 1.219, label: "Under 4 ft", h: 6, n: 1 },
  { to: 1.524, label: "4 to 5 ft", h: 9, n: 3 },
  { to: 1.829, label: "5 to 6 ft", h: 19.2, n: 6 },
  { to: 3.048, label: "6 to 10 ft", h: 25.2, n: 8 },
  { to: Infinity, label: "10 ft and over", h: CAP, n: 10 },
];
export function heightRule({ road, w, d }) {
  const r = ROADS.find((x) => road < x.to);
  const area = w * d;
  const co = area / Math.max(w, d); // 2.1.1: footprint / longest straight side
  let plot;
  let n = 10;
  let why;
  if (area < 9.291 || (area < 800 / SQFT && co < 1.829)) {
    plot = STOREY;
    n = 1;
    why = "2.1.3";
  } else if (area < 800 / SQFT) {
    // 2.1.2 (2nd amendment); the two formulas meet where co = 0.7 √area
    plot = 1.2 + 0.3875 * (co < 0.7 * Math.sqrt(area) ? (co / 0.7) ** 2 : area);
    why = "2.1.2";
  } else {
    plot = co < 3 ? 16.5 : CAP;
    why = "2.2.2";
  }
  plot = Math.min(plot, CAP);
  const h = Math.min(r.h, plot);
  const storeys = Math.max(1, Math.min(r.n, n, Math.floor(h / STOREY + 1e-6)));
  return {
    road: r,
    area,
    co,
    plot,
    why,
    h,
    storeys,
    by: Math.abs(r.h - plot) < 0.005 ? "both" : r.h < plot ? "road" : "plot",
  };
}
// Clause 3.1.2 (6th amendment): the least footprint, width and street front for each height
export const TALL = [
  { h: 33, area: 185.81, sqft: "2,000", co: 7.62, front: 6 },
  { h: 36, area: 185.81, sqft: "2,000", co: 9.144, front: 7.62 },
  { h: 39, area: 232.26, sqft: "2,500", co: 10.668, front: 9.144 },
  { h: 42, area: 278.71, sqft: "3,000", co: 12.192, front: 10.668 },
  { h: 45, area: 278.71, sqft: "3,000", co: 13.716, front: 12.192 },
];
const MAIN = 6.096; // 20 ft
export function tallRule({ road, w, d, signed }) {
  if (road < 4.572) return { h: CAP, why: "road", back: 0, side: 0, fw: w, fd: d, area: w * d, co: Math.min(w, d) };
  const back = Math.max(0, MAIN - road); // 3.1.4, 4.1.4: step back until the road is 20 ft
  // 45 to 60 m: section 4, with 1 m free on every side but the street
  const [tw, td] = [w - 2, d - back - 1];
  const twin = { back, side: 1, fw: tw, fd: td, area: tw * td, co: Math.min(tw, td) };
  if (w * d >= 371.61 && twin.area >= 278.71 && twin.co >= 13.716) return { h: 60, why: "60", ...twin };
  const fd = d - back;
  const one = { back, side: 0, fw: w, fd, area: w * fd, co: Math.min(w, fd) };
  const row = TALL.findLast((t) => one.area >= t.area && one.co >= t.co && w >= t.front);
  if (signed && one.area >= 185.81 && w >= 6) return { h: 45, why: row?.h === 45 ? "table" : "signed", ...one };
  if (row) return { h: row.h, why: "table", ...one };
  return { h: CAP, why: "plot", ...one, back: 0, fd: d, area: w * d, co: Math.min(w, d) };
}
/** Section 9 (3rd amendment): the parking a building needs, in m². */
export function parkingRule({ area, storeys, h, offices, walk }) {
  if (walk) return { need: 0, clause: "9.1.3" };
  if (h <= CAP) return { need: storeys >= 5 && area > 55.762 ? area * 0.1 : 0, clause: "9.1.1" };
  if (h <= 45) return { need: area * (offices ? 0.5 : 0.2), clause: offices ? "9.1.4.2" : "9.1.4.1" };
  return {
    need: Math.max(area * 0.5, area * storeys * (offices ? 0.1 : 0.05)),
    clause: offices ? "9.1.4.5" : "9.1.4.4",
  };
}
/** Clause 6.3 and 6.4: how far a building may project more than 20 ft above the pavement. */
export function projection(road) {
  if (road < 1.829) return { low: 0, high: 0, note: "6.4" };
  if (road < 3.048) return { low: 0.457, high: null, note: "6.3" };
  const high = road < 4.572 ? 0.457 : road < 6.096 ? 0.736 : road < 7.62 ? 0.965 : 1.219;
  return { low: 0.457, high, note: "6.3" };
}

/* ---------- the page ---------- */
const root = document.querySelector("[data-rules]");
const $ = (s) => root.querySelector(s);
const canvas = $("[data-canvas]");
const svg = $("[data-leaders]");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const S = {
  ch: "height",
  tw: 17,
  td: 27,
  troad: 7,
  signed: false,
  pst: 10,
  offices: false,
  road: 4.5,
  w: 9,
  d: 14,
  pitched: false,
  depth: 6.5,
  open: 12,
  balcony: 12,
  gap: 100,
  room: 4.6,
  share: 30,
  walk: false,
  storeys: 6,
};
const m = (v, k = 2) => `${v.toFixed(k)} m`;
const ft = (v) => `${(v * FT).toFixed(0)} ft`;
const slider = (key, label, min, max, step, show) => ({ key, label, min, max, step, show });
const ROAD = slider("road", "Road width", 1, 10, 0.1, (v) => `${m(v, 1)} · ${ft(v)}`);
const PW = slider("w", "Plot width", 2, 20, 0.5, (v) => m(v, 1));
const PD = slider("d", "Plot depth", 4, 30, 0.5, (v) => m(v, 1));

/* ---------- drawing ---------- */
const INK = 0x23262b;
let renderer;
let scene;
let camera;
let orbit;
let world = new THREE.Group();
let lines = new Map();
let seed = 1;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647 - 0.5;
};
const mats = new Map();
const mat = (color, opacity = 1) => {
  const k = `${color}/${opacity}`;
  if (!mats.has(k))
    mats.set(
      k,
      new THREE.MeshBasicMaterial({
        color,
        opacity,
        transparent: opacity < 1,
        side: THREE.DoubleSide,
        depthWrite: opacity === 1,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
  return mats.get(k);
};
/** A pen line, `weight` in pixels, drawn a little off and a little past its ends, as in the
    booklet; heavy lines get a second, thinner stroke. */
let fine = 1; // smaller drawings get a steadier hand
function pen(a, b, { color = INK, wob = 0.03, over = 0.12, twice = true, weight = 1 } = {}) {
  wob *= fine;
  over *= fine;
  const v = new THREE.Vector3().subVectors(b, a);
  const len = v.length() || 1;
  v.multiplyScalar(Math.min(over, len * 0.05) / len);
  for (let i = 0; i < (twice ? 2 : 1); i++) {
    const w = i ? Math.min(weight, 0.7) : weight;
    const k = `${color}/${w}`;
    if (!lines.has(k)) lines.set(k, { color, w, pts: [] });
    lines
      .get(k)
      .pts.push(
        a.x - v.x + rnd() * wob,
        a.y - v.y + rnd() * wob,
        a.z - v.z + rnd() * wob,
        b.x + v.x + rnd() * wob,
        b.y + v.y + rnd() * wob,
        b.z + v.z + rnd() * wob,
      );
  }
}
/* Lines wider than one pixel: each segment is a small quad that the shader turns to the screen. */
const view = { value: new THREE.Vector2(1, 1) };
const penMats = new Map();
function penMat(color, w) {
  const k = `${color}/${w}`;
  if (!penMats.has(k))
    penMats.set(
      k,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { view, w: { value: w }, c: { value: new THREE.Color(color).convertLinearToSRGB() } },
        vertexShader: `attribute vec3 a; attribute vec3 b; uniform vec2 view; uniform float w;
        void main() {
          vec4 p = projectionMatrix * modelViewMatrix * vec4(a, 1.0);
          vec4 q = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
          vec2 d = (q.xy / q.w - p.xy / p.w) * view;
          d = length(d) > 0.0001 ? normalize(d) : vec2(1.0, 0.0);
          vec4 o = mix(p, q, position.x);
          o.xy += vec2(-d.y, d.x) * position.y * w / view * o.w;
          gl_Position = o;
        }`,
        fragmentShader: "uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }",
      }),
    );
  return penMats.get(k);
}
function penMesh({ color, w, pts }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const data = new THREE.InstancedInterleavedBuffer(new Float32Array(pts), 6, 1);
  g.setAttribute("a", new THREE.InterleavedBufferAttribute(data, 3, 0));
  g.setAttribute("b", new THREE.InterleavedBufferAttribute(data, 3, 3));
  g.instanceCount = pts.length / 6;
  const mesh = new THREE.Mesh(g, penMat(color, w));
  mesh.frustumCulled = false;
  return mesh;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** A box from its corner. */
function box(x, y, z, w, h, d, o = {}) {
  const { fill = 0xffffff, opacity = 1, line = INK, wob, shade = true, weight = 1.1, over, twice } = o;
  const st = { color: line, wob, weight, over, twice };
  if (fill !== null) {
    const g = new THREE.BoxGeometry(w, h, d);
    const c = new THREE.Color(fill);
    const tone = (k) => mat(shade ? c.clone().multiplyScalar(k).getHex() : c.getHex(), opacity);
    const mesh = new THREE.Mesh(g, [tone(0.8), tone(0.95), tone(1), tone(0.7), tone(0.985), tone(0.86)]);
    mesh.position.set(x + w / 2, y + h / 2, z + d / 2);
    world.add(mesh);
  }
  if (line === null) return;
  const p = [V(x, y, z), V(x + w, y, z), V(x + w, y, z + d), V(x, y, z + d)];
  const q = p.map((v) => v.clone().setY(y + h));
  for (let i = 0; i < 4; i++) {
    pen(p[i], p[(i + 1) % 4], st);
    pen(q[i], q[(i + 1) % 4], st);
    pen(p[i], q[i], st);
  }
}
function quad(pts, color, opacity = 1) {
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  g.setIndex([0, 1, 2, 0, 2, 3]);
  world.add(new THREE.Mesh(g, mat(color, opacity)));
}
/** A dimension line with arrow heads, between two points, the heads in the plane of `side`. */
function dim(a, b, side, color = INK) {
  const u = new THREE.Vector3().subVectors(b, a).normalize();
  const k = Math.min(0.55, a.distanceTo(b) * 0.16);
  const o = { color, wob: 0, over: 0, twice: false, weight: 1.3 };
  pen(a, b, o);
  for (const [p, s] of [
    [a, 1],
    [b, -1],
  ])
    for (const t of [-0.4, 0.4])
      pen(
        p,
        p
          .clone()
          .addScaledVector(u, k * s)
          .addScaledVector(side, k * t),
        o,
      );
}
const labels = [];
/** Text that belongs to the drawing. */
const label = (at, text, big = false, anchor = "middle") => labels.push({ at, text, big, anchor });

const tone = () => new THREE.Color(getComputedStyle(root).getPropertyValue("--tone").trim()).getHex();
const tint = () => new THREE.Color(getComputedStyle(root).getPropertyValue("--tint").trim()).getHex();

const FAINT = 0xaeb4bd;
function ground(road, w, d, front = 0, side = 0) {
  const end = front + road;
  const x = Math.max(w * 0.9, 11);
  quad([V(-x, -0.03, -d - 2), V(x, -0.03, -d - 2), V(x, -0.03, end + 3), V(-x, -0.03, end + 3)], 0xf7f7f5);
  quad([V(-x, -0.02, front), V(x, -0.02, front), V(x, -0.02, end), V(-x, -0.02, end)], 0xe4e6e9);
  pen(V(-x, 0, front), V(x, 0, front), { weight: 1.2 });
  pen(V(-x, 0, end), V(x, 0, end), { weight: 1.2 });
  // the plots across the road and next door
  for (let i = -1; i <= 1; i++)
    pen(V(i * x * 0.55, 0, end), V(i * x * 0.55, 0, end + 3), { color: FAINT, twice: false });
  box(w / 2 + side + 0.05, 0, -d, Math.max(3, x - w / 2 - side), 3.4, d, {
    fill: 0xffffff,
    opacity: 0.45,
    line: FAINT,
    weight: 0.7,
    twice: false,
  });
}
/** The shadow of a block on the ground; the sun is in front and to the left. */
function shadow(w, d, h) {
  const L = Math.min(h * 0.45, 9);
  const c = 0xd3d6db;
  const y = 0.004;
  quad([V(w / 2, y, 0), V(w / 2 + L, y, -L * 0.45), V(w / 2 + L, y, -d - L * 0.45), V(w / 2, y, -d)], c);
  quad([V(-w / 2, y, -d), V(w / 2, y, -d), V(w / 2 + L, y, -d - L * 0.45), V(-w / 2 + L, y, -d - L * 0.45)], c);
}
/** The building, floor by floor: heavy outline, light floors, fine windows. */
function building(w, d, h, n, { windows = true, opacity = 1 } = {}) {
  const s = h / n;
  shadow(w, d, h);
  const paint = [0xd9dde3, 0xe9ebef, 0xc9ced6, tint()];
  for (let i = 0; i < n; i++) {
    box(-w / 2, i * s, -d, w, s, d, { opacity, line: null });
    if (i)
      for (const [a, b] of [
        [V(-w / 2, i * s, 0), V(w / 2, i * s, 0)],
        [V(w / 2, i * s, 0), V(w / 2, i * s, -d)],
      ])
        pen(a, b, { weight: 0.8, twice: false });
    if (!windows) continue;
    const bays = Math.max(1, Math.round(w / 3));
    const b = w / bays;
    for (let j = 0; j < bays; j++) {
      const x = -w / 2 + j * b + b * 0.22;
      const y0 = i === 0 ? 0.05 : i * s + s * 0.28;
      const hh = i === 0 ? s * 0.74 : s * 0.5;
      box(x, y0, 0.01, b * 0.56, hh, 0.03, {
        fill: paint[Math.floor((rnd() + 0.5) * 4) % 4],
        wob: 0.015,
        shade: false,
        weight: 0.8,
        twice: false,
        over: 0.05,
      });
      pen(V(x + b * 0.28, y0, 0.06), V(x + b * 0.28, y0 + hh, 0.06), {
        twice: false,
        over: 0,
        wob: 0.015,
        weight: 0.6,
      });
      if (i)
        quad(
          [
            V(x - 0.1, y0 - 0.02, 0.05),
            V(x + b * 0.56 + 0.1, y0 - 0.02, 0.05),
            V(x + b * 0.56 + 0.25, y0 - 0.2, 0.02),
            V(x + 0.05, y0 - 0.2, 0.02),
          ],
          0xdcdfe4,
        );
    }
    const side = Math.max(1, Math.round(d / 4));
    for (let j = 0; j < side && i > 0; j++)
      box(w / 2 + 0.01, i * s + s * 0.28, -d + (j + 0.3) * (d / side), 0.03, s * 0.5, (d / side) * 0.4, {
        fill: 0xb9bec7,
        wob: 0.015,
        shade: false,
        weight: 0.7,
        twice: false,
        over: 0.05,
      });
  }
  box(-w / 2, 0, -d, w, h, d, { fill: null, weight: 1.7 });
}
/* People: flat silhouettes that turn to face you, for scale. */
const people = [];
const mirror = (half) =>
  new THREE.Shape([...half, ...half.map(([x, y]) => [-x, y]).reverse()].map(([x, y]) => new THREE.Vector2(x, y)));
const head = (y, k) => {
  const c = new THREE.Shape();
  c.absellipse(0, y, 0.095 * k, 0.125 * k, 0, 6.2832);
  return c;
};
// right halves, from the feet up: a long dress and headscarf; a shirt and trousers
const DRESS = [
  mirror([
    [0, 0],
    [0.24, 0],
    [0.13, 0.86],
    [0.135, 1.02],
    [0.19, 0.74],
    [0.245, 0.76],
    [0.215, 1.18],
    [0.15, 1.3],
    [0.075, 1.36],
  ]),
  head(1.45, 1.15),
];
const SHIRT = [
  mirror([
    [0, 0.78],
    [0.045, 0],
    [0.15, 0],
    [0.165, 0.8],
    [0.165, 1.08],
    [0.205, 0.76],
    [0.26, 0.77],
    [0.245, 1.28],
    [0.19, 1.4],
    [0.05, 1.45],
    [0.05, 1.52],
  ]),
  head(1.6, 1),
];
const figures = [DRESS, SHIRT].map((s) => new THREE.ShapeGeometry(s, 10));
function person(x, z, y = 0, who = 0, size = 1) {
  const mesh = new THREE.Mesh(figures[who], mat(who ? 0x4a505a : tone()));
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(size);
  people.push(mesh);
  world.add(mesh);
}

let shownH = null;
let ball = null;

/* ---------- the chapters ---------- */
const card = (side, at, title, text, clause, off = false) => ({ side, at, title, text, clause, off });
const C = {
  height: {
    title: "Building height",
    controls: () => [ROAD, PW, PD, { key: "pitched", label: "Pitched roof", check: true }],
    draw() {
      const r = heightRule(S);
      const h = shownH ?? r.h;
      const { w, d } = S;
      ground(S.road, w, d);
      const T = tone();
      building(w, d, Math.min(h, r.storeys * STOREY), r.storeys);
      // the most the rules allow
      if (h > r.storeys * STOREY + 0.3)
        box(-w / 2, r.storeys * STOREY, -d, w, h - r.storeys * STOREY, d, { fill: tint(), opacity: 0.4, line: T });
      const x = -w / 2 - 1.3;
      dim(V(x, 0, 0), V(x, h, 0), V(1, 0, 0), T);
      pen(V(x - 0.4, h, 0), V(-w / 2, h, 0), { color: T, wob: 0, over: 0, twice: false });
      label(V(x - 0.4, h * 0.55, 0), m(r.h), true, "end");
      const lw = Math.min(3, w * 0.5);
      const ld = Math.min(4, d * 0.4);
      let top;
      if (S.pitched) {
        const a = [V(-w / 2, h, 0), V(w / 2, h, 0), V(w / 2, h, -d), V(-w / 2, h, -d)];
        const e = [V(0, h + 1.5, 0), V(0, h + 1.5, -d)];
        quad([a[0], e[0], e[1], a[3]], 0xffffff);
        quad([e[0], a[1], a[2], e[1]], 0xeceef1);
        quad([a[0], a[1], e[0], e[0]], 0xf7f8f9);
        for (const [p, q] of [
          [a[0], e[0]],
          [e[0], a[1]],
          [e[0], e[1]],
          [a[1], a[2]],
          [a[2], e[1]],
          [a[0], a[3]],
          [a[3], e[1]],
        ])
          pen(p, q);
        top = V(0, h + 1.5, 0);
      } else {
        box(w / 2 - lw, h, -d, lw, 4, ld, { weight: 1.5 });
        top = V(w / 2, h + 3.2, -d + ld);
      }
      person(-w / 2 - 2.2, Math.min(S.road * 0.5, 2));
      person(-w / 2 - 1.5, Math.min(S.road * 0.5, 2), 0, 1);
      const table = ROADS.map(
        (q) => `<tr class="${q === r.road ? "on" : ""}"><td>${q.label}</td><td>${q.h} m</td></tr>`,
      ).join("");
      const plotText = {
        "2.1.3": "A footprint under 100 sq ft, or a width under 6 ft, gets <em>one storey</em>.",
        "2.1.2": `Under 800 sq ft, height grows with the plot: this one gets <em>${m(r.plot)}</em>.`,
        "2.2.2": `From 800 sq ft: <em>16.5 m</em> if the width is under 3 m, otherwise <em>30.48 m</em>.`,
      }[r.why];
      return {
        h: h + 4,
        w: Math.max(w + 6, 14),
        d: d + S.road,
        cards: [
          card("l", V(-w / 2 - 0.6, 0.02, S.road * 0.6), "The road sets a limit", `<table>${table}</table>`, "2.1.4"),
          card(
            "l",
            V(-w / 2, h * 0.3, 0),
            "The plot sets one too",
            `${plotText}<br>Width coefficient: ${m(r.co)}`,
            `2.1.1, ${r.why}`,
          ),
          S.pitched
            ? card(
                "r",
                top,
                "A roof can rise a little more",
                "The ridge may be up to <em>1.5 m</em> above the limit.",
                "2.7",
              )
            : card(
                "r",
                top,
                "Stairs and lift can go higher",
                "Up to <em>4 m</em> above the limit, and only for the stair and the lift machine room.",
                "2.6",
              ),
          card(
            "r",
            V(w / 2, 0.2, -d * 0.3),
            "Building to the limit",
            "The foundation has to be checked and signed by a registered structural engineer.",
            "2.3",
          ),
        ],
        answer: [
          `${m(r.h)}, ${r.storeys} ${r.storeys === 1 ? "storey" : "storeys"}`,
          `The road allows ${m(r.road.h)} and the plot allows ${m(r.plot)}. The lower one wins${r.by === "both" ? "; here they agree" : `: the ${r.by}`}.${r.h === CAP ? " Bigger plots can go higher: see Taller buildings." : ""}`,
        ],
      };
    },
  },

  tall: {
    title: "Taller buildings",
    controls: () => [
      slider("troad", "Road width", 4, 12, 0.1, (v) => `${m(v, 1)} · ${ft(v)}`),
      slider("tw", "Plot width", 8, 30, 0.5, (v) => m(v, 1)),
      slider("td", "Plot depth", 14, 40, 0.5, (v) => m(v, 1)),
      { key: "signed", label: "Structure checked for 45 m", check: true },
    ],
    draw() {
      const r = tallRule({ road: S.troad, w: S.tw, d: S.td, signed: S.signed });
      const T = tone();
      const { fw, fd, back, side, h } = r;
      const n = Math.floor(h / STOREY + 1e-6);
      ground(S.troad, fw, fd, back, side);
      if (back) quad([V(-S.tw / 2, 0, 0), V(S.tw / 2, 0, 0), V(S.tw / 2, 0, back), V(-S.tw / 2, 0, back)], tint());
      if (side) {
        const [x, z] = [S.tw / 2, -fd - 1];
        for (const [a, b] of [
          [V(-x, 0.01, back), V(-x, 0.01, z)],
          [V(-x, 0.01, z), V(x, 0.01, z)],
          [V(x, 0.01, z), V(x, 0.01, back)],
        ])
          pen(a, b, { color: T, weight: 1.4, wob: 0, over: 0, twice: false });
      }
      building(fw, fd, n * STOREY, n);
      box(fw / 2 - 4, n * STOREY, -fd, 4, 3.5, Math.min(6, fd), { weight: 1.5 });
      // above 30.48 m only slim balconies and shades may reach out, over 75% of the front
      if (h > CAP)
        for (let i = 11; i < n; i++)
          box(-fw * 0.375, i * STOREY, 0.02, fw * 0.75, 0.9, 0.457, {
            fill: tint(),
            line: T,
            weight: 0.8,
            twice: false,
            over: 0,
          });
      const x = -S.tw / 2 - 1.5;
      dim(V(x, 0, 0), V(x, h, 0), V(1, 0, 0), T);
      for (const y of [CAP, 45, 60]) {
        if (y > h + 0.1) continue;
        pen(V(x - 1, y, 0), V(-fw / 2, y, 0), { color: T, wob: 0, over: 0, twice: false });
        label(V(x - 1.4, y, 0), `${y} m`, y === h, "end");
      }
      if (![CAP, 45, 60].includes(h)) label(V(x - 1.4, h, 0), `${h} m`, true, "end");
      for (const [px, who] of [
        [-3, 0],
        [-2.1, 1],
        [4, 1],
      ])
        person(px, back + Math.min(S.troad * 0.4, 2.5), 0, who);
      const rows = TALL.map(
        (t) =>
          `<tr class="${t.h === h ? "on" : ""}"><td>${t.sqft} sq ft</td><td>${t.co.toFixed(1)} m wide</td><td>${t.h} m</td></tr>`,
      ).join("");
      const next = h < 45 ? TALL.find((t) => t.h > h) : null;
      const say = {
        road: "The road is under 15 ft, so the ordinary limit stands.",
        plot: `For 33 m the building needs a footprint of 186 m² (2,000 sq ft), 7.6 m wide.`,
        signed:
          "With a structural design that has been checked and certified, the regulation allows up to 45 m on this plot.",
        table: next
          ? `For ${next.h} m, it needs ${Math.ceil(next.area)} m² and a width of ${next.co.toFixed(1)} m.`
          : `For 60 m, the plot needs 372 m² (4,000 sq ft) and 1 m free on three sides.`,
        60: "This is the top of the table. Above 60 m, the ministry sets rules for each site.",
      }[r.why];
      return {
        h: h + 4,
        w: S.tw + 9,
        d: S.td * 0.8,
        cards: [
          card(
            "l",
            V(-fw / 2, h * 0.45, 0),
            "The footprint sets the height",
            `<table>${rows}<tr class="${h === 60 ? "on" : ""}"><td>3,000 sq ft</td><td>13.7 m wide</td><td>60 m</td></tr></table>For 60 m, the plot itself has to be 4,000 sq ft.`,
            "3.1.2, 4.1",
          ),
          card(
            "l",
            V(-S.tw / 2 - 1, 0.02, back + S.troad * 0.5),
            "A 20 ft road",
            back
              ? `This road is narrower, so the building steps back <em>${m(back)}</em> to make up the width.`
              : "From 15 to 20 ft, the building steps back to make up the width. Under 15 ft, it can't go taller.",
            "3.1.3, 3.1.4",
          ),
          card(
            "r",
            V(fw * 0.375, h > CAP ? 34 : CAP * 0.8, 0.4),
            "Above 30.48 m",
            "Only balconies, shades and AC units reach over the road: <em>0.46 m</em>, along <em>75%</em> of the front.",
            "3.3, 4.2.3",
            h <= CAP,
          ),
          card(
            "r",
            V(S.tw / 2 - side / 2, 0.05, -fd * 0.35),
            "Air on every side",
            "Over 45 m, keep at least <em>1 m</em> clear on every side that doesn't face the main road.",
            "4.2.1",
            h < 60,
          ),
          h === 60
            ? card(
                "r",
                V(fw / 2, h * 0.5, -fd * 0.5),
                "Before you build to 60 m",
                "Boreholes, wind loads, a fire escape, a service entrance and a drop-off, and clearance from Civil Aviation.",
                "4.3, 4.4",
              )
            : card(
                "r",
                V(fw / 2, h * 0.5, -fd * 0.5),
                "Before you build to 45 m",
                "A certified foundation. If more than half is not homes, get planning approval first.",
                "3.1.7, 3.4",
                h <= CAP,
              ),
        ],
        answer: [`${h} m, ${n} storeys`, say],
      };
    },
  },

  air: {
    title: "Light and ventilation",
    controls: () => [
      slider("depth", "Room depth", 3, 9, 0.1, (v) => m(v, 1)),
      slider("open", "Opening, share of floor", 4, 20, 0.5, (v) => `${v}%`),
    ],
    draw() {
      const w = 5;
      const d = S.depth;
      const h = 2.7;
      const area = (w * d * S.open) / 100;
      const oh = Math.max(1.2, Math.min(2.3, area / (w - 0.4)));
      const ow = Math.min(w - 0.4, area / oh);
      const T = tone();
      const step = 0.5;
      let far = 0;
      for (let x = -w / 2; x < w / 2 - 0.01; x += step)
        for (let z = -d; z < -0.01; z += step) {
          const dz = Math.min(step, -z);
          const near = (px, pz) => Math.hypot(Math.max(0, Math.abs(px) - ow / 2), pz);
          const dist = near(Math.max(Math.abs(x), Math.abs(x + step)), z);
          far = Math.max(far, dist);
          const c = dist <= 6 ? 0xdcefd8 : dist <= 7.5 ? 0xfde3b3 : 0xf3b9b7;
          quad([V(x, 0.02, z), V(x + step, 0.02, z), V(x + step, 0.02, z + dz), V(x, 0.02, z + dz)], c);
        }
      // walls: back and left standing, the window wall see-through
      box(-w / 2, -0.15, -d, w, 0.15, d);
      box(-w / 2 - 0.15, 0, -d, 0.15, h, d);
      box(-w / 2, 0, -d - 0.15, w, h, 0.15);
      box(-w / 2, 0, 0, w, h, 0.15, { opacity: 0.18, weight: 1.6 });
      const sill = Math.max(0.1, Math.min(0.9, h - oh - 0.15));
      box(-ow / 2, sill, -0.02, ow, oh, 0.2, { fill: tint(), opacity: 0.55, line: T });
      dim(V(w / 2 + 0.5, 0, 0), V(w / 2 + 0.5, 0, -d), V(1, 0, 0), T);
      label(V(w / 2 + 1.1, 0, -d / 2), m(d, 1), true);
      if (d > 6) pen(V(-w / 2, 0.04, -6), V(w / 2, 0.04, -6), { color: T, wob: 0, over: 0, twice: false });
      person(-1.5, -d * 0.4);
      box(0.5, 0, -d + 0.2, 1.6, 0.45, 2, { wob: 0.02 });
      box(0.6, 0.45, -d + 0.25, 0.65, 0.12, 0.4, { wob: 0.01, twice: false });
      box(1.35, 0.45, -d + 0.25, 0.65, 0.12, 0.4, { wob: 0.01, twice: false });
      // a ventilation shaft beside the room
      box(w / 2 + 1.9, 0, -2.2, 0.6, h, 0.6, { fill: tint(), opacity: 0.4, line: T });
      const need = far > 6 ? 15 : 10;
      const ok = far <= 7.5 && S.open >= need;
      return {
        h: h + 0.6,
        w: 8.5,
        d: d * 0.8,
        high: true,
        cards: [
          card(
            "l",
            V(-ow / 2, sill + oh * 0.6, 0.1),
            "Openings sized to the floor",
            "Windows and vents that open: at least <em>10%</em> of the room's floor. Fixed glass and glass blocks don't count.",
            "5.1.1",
          ),
          card(
            "l",
            V(-w / 2 + 0.5, 0.05, -Math.min(6, d) + 0.3),
            "Close to a window",
            "Every point within <em>6 m</em> of an opening. Between 6 and 7.5 m, the openings go up to <em>15%</em>.",
            "5.1.2",
          ),
          card(
            "r",
            V(w / 2 + 2.2, h, -1.9),
            "Ventilation shafts",
            "At least <em>0.6 × 0.6 m</em>, or <em>0.75 × 0.75 m</em> beside a neighbour's plot.",
            "5.1.3",
          ),
          card(
            "r",
            V(1.9, h * 0.85, -d),
            "Headroom",
            "Rooms people live in need a ceiling at <em>2.7 m</em> or higher.",
            "11.4",
          ),
        ],
        answer:
          far > 7.5
            ? ["Too deep", `The far corner is ${m(far, 1)} from the opening. Past 7.5 m, a larger window can't fix it.`]
            : [
                ok ? "This room passes" : "Open it up more",
                `The far corner is ${m(far, 1)} from the opening, so the room needs ${need}%. It has ${S.open}%.`,
              ],
      };
    },
  },

  road: {
    title: "Over the road",
    controls: () => [ROAD],
    draw() {
      const w = 8;
      const d = 6;
      const p = projection(S.road);
      const T = tone();
      ground(S.road, w, d);
      building(w, d, 12, 4);
      const [a, b, top] = [2.743, 6.096, 12];
      const bar = (y0, y1, out) =>
        out && box(-w / 2, y0, 0.06, w, y1 - y0, out, { fill: 0xfbc97a, opacity: 0.55, line: T });
      bar(a, b, p.low);
      bar(b, top, p.high);
      for (const [y, t] of [
        [a, "9 ft"],
        [b, "20 ft"],
      ]) {
        pen(V(-w / 2 - 1.2, y, 0), V(-w / 2, y, 0), { color: T, wob: 0, over: 0, twice: false });
        label(V(-w / 2 - 1.4, y, 0), t, false, "end");
      }
      person(1.6, Math.min(0.9, S.road / 2));
      person(-1.4, Math.min(1.2, S.road / 2), 0, 1);
      const deep =
        p.high === null
          ? "The table starts at 10 ft, so the clause gives no depth for this road."
          : p.high === 0
            ? "Roads under 6 ft: <em>nothing</em> may project."
            : `For this road, up to <em>${m(p.high)}</em>.`;
      return {
        h: 12.5,
        w: 13,
        d: d,
        cards: [
          card(
            "l",
            V(-w / 2, 9.5, p.high ? p.high : 0.05),
            "Above 20 ft",
            `The wider the road, the further out you can go. ${deep}`,
            "6.3, 6.4",
          ),
          card(
            "l",
            V(-w / 2, 1.3, 0.05),
            "Up to 9 ft",
            "<em>Nothing</em> projects. This height belongs to people walking past.",
            "6.1",
          ),
          card(
            "r",
            V(w / 2, 4.6, p.low || 0.05),
            "9 to 20 ft",
            p.low
              ? "Slabs and shades up to <em>0.46 m</em>, left open. No walls, and no rooms."
              : "Roads under 6 ft: <em>nothing</em> may project.",
            "6.2, 6.5",
          ),
          card(
            "r",
            V(w * 0.3, 1.6, 0.06),
            "Doors and windows",
            "Below 12 ft, they can't swing out over the road.",
            "6.6",
          ),
          card(
            "r",
            V(w / 2 + 0.02, 9, -d * 0.5),
            "On a corner",
            "Each side of the plot follows the road it faces.",
            "11.11",
          ),
        ],
        answer:
          p.high === null
            ? [
                "Not in the table",
                `${m(S.road, 1)} (${ft(S.road)}) falls between clause 6.4 and the table in 6.3. Ask the ministry.`,
              ]
            : [
                p.high ? `${m(p.high)} over the road` : "Nothing over the road",
                p.high
                  ? `On a road ${m(S.road, 1)} wide, more than 20 ft up. Lower down, 0.46 m.`
                  : `The road is ${m(S.road, 1)} wide. Under 6 ft, the building stays inside its plot.`,
              ],
      };
    },
  },

  guard: {
    title: "Guardrails",
    controls: () => [
      slider("balcony", "Balcony height", 3, 30, 0.5, (v) => m(v, 1)),
      slider("gap", "Gap between bars", 60, 180, 5, (v) => `${v} mm`),
    ],
    draw() {
      const T = tone();
      const need = S.balcony > 21 ? 1.2 : 1;
      const w = 3;
      const d = 1.5;
      box(-w / 2 - 0.5, -0.4, -0.2, w + 1, 3.4, 0.2);
      box(-w / 2, -0.15, 0, w, 0.15, d);
      box(-w / 2 - 0.12, 0, 0, 0.12, 2, d, { fill: 0xffffff });
      box(-1.05, 0, 0, 0.85, 2.1, 0.03, { fill: 0xe6e9ee, wob: 0.015, shade: false });
      box(0.25, 1, 0, 0.9, 1.1, 0.03, { fill: 0xe6e9ee, wob: 0.015, shade: false });
      box(-w / 2, need - 0.05, d - 0.06, w, 0.05, 0.06, { wob: 0.008 });
      box(w / 2 - 0.06, need - 0.05, 0, 0.06, 0.05, d, { wob: 0.008 });
      const g = S.gap / 1000;
      const o = { fill: 0x3a3e45, line: null, shade: false };
      for (let x = -w / 2; x < w / 2; x += g + 0.016) box(x, 0, d - 0.04, 0.016, need, 0.016, o);
      for (let z = d - 0.04; z > 0; z -= g + 0.016) box(w / 2 - 0.04, 0, z, 0.016, need, 0.016, o);
      dim(V(w / 2 + 0.35, 0, d), V(w / 2 + 0.35, need, d), V(1, 0, 0), T);
      label(V(w / 2 + 0.75, need / 2, d), m(need, 1), true);
      person(-0.55, 0.75, 0, 0, 0.62);
      const passes = S.gap >= 125;
      ball = new THREE.Mesh(new THREE.SphereGeometry(0.0625, 24, 16), mat(T));
      const k = Math.ceil((w / 2 + 0.35) / (g + 0.016));
      ball.userData = { passes, x: -w / 2 + k * (g + 0.016) - g / 2, y: 0.0625, z0: 0.35, z1: d - 0.11 };
      ball.position.set(ball.userData.x, ball.userData.y, ball.userData.z1);
      world.add(ball);
      return {
        h: 2.9,
        w: 4.6,
        d: 1.6,
        y0: -0.45,
        cards: [
          card(
            "l",
            V(-w / 2 - 0.06, 1.7, d),
            "Beside a neighbour",
            "A balcony or terrace on the plot's edge needs a side wall <em>2 m</em> high.",
            "7.4",
          ),
          card(
            "l",
            V(-w / 2 + 0.4, need, d),
            "Rail height",
            "<em>1.0 m</em> up to 21 m above the street, <em>1.2 m</em> higher than that. Terraces are always 1.2 m.",
            "7.1 to 7.3",
          ),
          card(
            "r",
            V(1.15, 1.05, 0.03),
            "Windows that open",
            "More than 9 ft up, the opening starts at least <em>1.0 m</em> above the floor.",
            "7.7",
          ),
          card(
            "r",
            V(ball.userData.x, 0.12, d),
            "The ball test",
            "A <em>125 mm</em> ball must not fit between the bars. It stands in for a small child's head.",
            "7.1",
          ),
        ],
        answer: passes
          ? ["The ball gets out", `At ${S.gap} mm the bars are too far apart. Keep the gap under 125 mm.`]
          : [
              `Safe, with a ${need.toFixed(1)} m rail`,
              `The bars are ${S.gap} mm apart, and this balcony is ${m(S.balcony, 1)} above the street.`,
            ],
      };
    },
  },

  mezz: {
    title: "Mezzanine",
    controls: () => [
      slider("share", "Mezzanine, share of floor", 10, 60, 1, (v) => `${v}%`),
      slider("room", "Floor to ceiling", 3.6, 6, 0.1, (v) => m(v, 1)),
    ],
    draw() {
      const T = tone();
      const [w, d, h, t] = [9, 6, S.room, 0.2];
      const mw = (w * S.share) / 100;
      const under = (h - t) / 2;
      box(-w / 2, -0.15, -d, w, 0.15, d);
      box(-w / 2 - 0.15, 0, -d, 0.15, h, d);
      box(-w / 2, 0, -d - 0.15, w, h, 0.15);
      box(-w / 2, h, -d, w, 0.15, d, { opacity: 0.1 });
      box(-w / 2, under, -d, mw, t, d, { fill: tint(), line: T });
      const e = -w / 2 + mw;
      for (let z = -d; z <= 0.001; z += 0.3)
        pen(V(e, under + t, z), V(e, under + t + 1, z), { twice: false, wob: 0, over: 0 });
      pen(V(e, under + t + 1, -d), V(e, under + t + 1, 0));
      const steps = 10;
      for (let i = 0; i < steps; i++)
        box(e + (steps - i - 1) * 0.27, ((under + t) / steps) * i, -d + 0.1, 0.27, (under + t) / steps, 0.9, {
          wob: 0.02,
        });
      const x = -w / 2 + 0.25;
      dim(V(x, 0, 0.1), V(x, under, 0.1), V(1, 0, 0), T);
      dim(V(x, under + t, 0.1), V(x, h, 0.1), V(1, 0, 0), T);
      label(V(x + 0.75, under / 2, 0.1), m(under));
      label(V(x + 0.75, h - under / 2, 0.1), m(under));
      person(1.4, -1.6);
      person(e - 1.2, -3, under + t, 1);
      const okS = S.share <= 100 / 3;
      const okH = under >= 2.1 - 1e-9;
      return {
        h: h + 0.2,
        w: 9.4,
        d,
        cards: [
          card(
            "l",
            V(-w / 2 + mw * 0.3, h - 0.25, 0),
            "Room to stand, twice",
            "At least <em>2.1 m</em> clear below the mezzanine, and <em>2.1 m</em> above it.",
            "8.3",
          ),
          card(
            "l",
            V(-w / 2 + mw * 0.6, under + t / 2, 0),
            "A third at most",
            "All the mezzanines on a storey add up to no more than <em>one third</em> of its floor.",
            "8.2",
          ),
          card(
            "r",
            V(e, under + t + 0.95, -0.6),
            "A guardrail",
            "At least <em>1.0 m</em> high along the open edge.",
            "8.5",
          ),
          card(
            "r",
            V(e - 0.3, under + t + 0.02, -4.6),
            "What can't go up there",
            "No toilets, and no walkways through to other rooms.",
            "8.6",
          ),
        ],
        answer:
          okS && okH
            ? ["It works", `${S.share}% of the floor, with ${m(under)} above and below.`]
            : [
                okS ? "Too low" : "Too big",
                [
                  !okS && `${S.share}% is more than a third of the floor.`,
                  !okH && `Only ${m(under)} clear; both levels need 2.1 m.`,
                ]
                  .filter(Boolean)
                  .join(" "),
              ],
      };
    },
  },

  park: {
    title: "Parking",
    controls: () => [
      PW,
      PD,
      slider("pst", "Storeys", 1, 20, 1, (v) => `${v} · ${v * STOREY} m`),
      { key: "offices", label: "Mostly shops or offices", check: true },
      { key: "walk", label: "Pedestrian road only", check: true },
    ],
    draw() {
      const { w, d, pst } = S;
      const area = w * d;
      const h = pst * STOREY;
      const T = tone();
      const { need, clause } = parkingRule({ area, storeys: pst, h, offices: S.offices, walk: S.walk });
      ground(5, w, d);
      quad([V(-w / 2, 0.006, 0), V(w / 2, 0.006, 0), V(w / 2, 0.006, -d), V(-w / 2, 0.006, -d)], 0xffffff);
      // the storeys above, as an outline
      const floors = Math.ceil(need / area - 1e-6);
      const up = Math.min(pst, Math.max(2, floors));
      for (let i = 0; i <= up; i++)
        box(-w / 2, i * STOREY, -d, w, 0.001, d, {
          fill: i ? 0xffffff : null,
          opacity: 0.25,
          line: i ? FAINT : INK,
          weight: i ? 0.8 : 1.6,
        });
      const over = pst > up ? 1.2 : 0;
      for (const [x, z] of [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, -d],
        [-w / 2, -d],
      ])
        pen(V(x, 0, z), V(x, up * STOREY + over, z), { color: FAINT, twice: false });
      label(V(0, up * STOREY + 2, -d / 2), `${pst} ${pst === 1 ? "storey" : "storeys"}, ${h} m`);
      // the parking, floor after floor
      let left = need;
      let first = null;
      for (let i = 0; left > 0.01 && i < 3; i++) {
        const a = Math.min(left, area);
        const pd = a <= w * 5 ? Math.min(d, 5) : d;
        const pw = a / pd;
        first ??= { pw, pd };
        box(-w / 2, i * STOREY + 0.01, -pd, pw, 0.06, pd, { fill: 0xf0a9a6, opacity: i ? 0.75 : 1, line: T });
        for (let z = -0.4; z - 1.7 > -pd && i === 0; z -= 3.4)
          for (let x = 0.35; x + 0.5 < pw; x += 0.95) {
            const [bx, bz] = [-w / 2 + x, z - 1.7];
            box(bx, 0.4, bz, 0.35, 0.35, 1.5, { twice: false, weight: 0.8 });
            box(bx + 0.08, 0.06, bz - 0.1, 0.18, 0.55, 0.5, { fill: 0x3a3e45, twice: false, weight: 0.6 });
            box(bx + 0.08, 0.06, bz + 1.15, 0.18, 0.55, 0.5, { fill: 0x3a3e45, twice: false, weight: 0.6 });
          }
        left -= a;
      }
      person(w / 2 - 1.2, 1);
      const { pw, pd } = first ?? { pw: 2, pd: 4 };
      const rule =
        h <= CAP
          ? "Five storeys or more, on a footprint over 600 sq ft: <em>10%</em> of the footprint."
          : h <= 45
            ? "Over 30.48 m: <em>20%</em> of the footprint for homes, at least <em>half</em> of it for shops and offices."
            : "Over 45 m: <em>5%</em> of all the floor area for homes, <em>10%</em> for shops and offices, and at least half the footprint.";
      return {
        h: up * STOREY + 2.5,
        w: Math.max(w + 3, 11),
        d,
        cards: [
          card("l", V(-w / 2 + pw * 0.4, 0.1, -pd * 0.6), "How much", rule, clause, !need),
          card(
            "l",
            V(-w / 2 + pw * 0.7, 0.1, -0.2),
            "Reached from the road",
            "By a path or a ramp. The ramp itself doesn't count towards the area.",
            h <= CAP ? "9.1.2" : clause,
            !need,
          ),
          card(
            "r",
            V(w / 2, STOREY, -d * 0.4),
            "On any floor",
            h <= CAP
              ? "It can be split between floors, if each piece is at least <em>5%</em> of the footprint."
              : "It can be split between floors, if each piece is at least <em>1.5%</em> of the total floor area.",
            h <= CAP ? "9.1.2" : clause,
            !need,
          ),
          card(
            "r",
            V(w * 0.4, 0, -d * 0.1),
            "Or below ground",
            "A parking basement can lift the ground floor by up to <em>1.5 m</em>, and the building's limit rises with it.",
            "10.1",
            !need,
          ),
          card(
            "r",
            V(w * 0.45, 0.02, 3),
            "No way in, no parking",
            "Plots on roads that vehicles can't enter don't need any.",
            "9.1.3",
            !S.walk,
          ),
        ],
        answer: need
          ? [
              `${need.toFixed(need < 100 ? 1 : 0)} m² of parking`,
              `The footprint is ${area.toFixed(0)} m² (${Math.round(area * SQFT).toLocaleString("en")} sq ft). That holds about ${Math.floor(need / 1.8)} motorbikes at 1.8 m² each, before aisles.`,
            ]
          : S.walk
            ? ["No parking needed", "Vehicles can't reach this plot."]
            : ["No parking needed", pst < 5 ? "The rule starts at five storeys." : "The footprint is under 600 sq ft."],
      };
    },
  },

  other: {
    title: "Everything else",
    controls: () => [slider("storeys", "Storeys", 1, 10, 1, (v) => String(v))],
    draw() {
      const T = tone();
      const [w, d, n] = [10, 8, S.storeys];
      const h = n * STOREY;
      const lift = n > 5 || h > 16.5;
      const chute = n > 4 || h > 12.8;
      ground(5, w + 1.5, d);
      building(w, d, h, n, { opacity: 0.5, windows: false });
      for (let i = 1; i <= n; i++)
        pen(V(-w / 2, i * STOREY - 0.3, 0.02), V(w / 2, i * STOREY - 0.3, 0.02), { twice: false });
      if (lift) box(w / 2 - 2.6, 0, -2.6, 2, h + 1.6, 2, { fill: 0xfbc97a, opacity: 0.8, line: T });
      if (chute) box(-w / 2 + 0.8, 0, -1.7, 0.8, h + 0.8, 0.8, { fill: 0xfbc97a, opacity: 0.8, line: T });
      const x = -w / 2 - 0.5;
      dim(V(x, 0, 0), V(x, 2.7, 0), V(1, 0, 0), T);
      label(V(x - 0.3, 1.9, 0), "2.7 m", false, "end");
      dim(V(w / 2, 0.1, 0.5), V(w / 2 + 0.75, 0.1, 0.5), V(0, 0, 1), T);
      person(0, 1.6);
      person(0.8, 1.5, 0, 1);
      return {
        h: h + 2,
        w: 14,
        d,
        cards: [
          card(
            "l",
            V(-w / 2 + 1.2, h + 0.7, -0.9),
            "Somewhere for the waste",
            "Over <em>4 storeys</em> or 12.8 m: a rubbish chute, or a proper collection area.",
            "11.14",
            !chute,
          ),
          card(
            "l",
            V(-w / 2, 1.3, 0),
            "Ceiling height",
            "<em>2.7 m</em> to live in. Garages, study rooms and attics can go down to <em>2.1 m</em>.",
            "11.4",
          ),
          card(
            "r",
            V(w / 2 - 1.6, h + 1.2, -0.6),
            "A lift",
            "Over <em>5 storeys</em> or 16.5 m, it's required.",
            "11.8",
            !lift,
          ),
          card(
            "r",
            V(w / 2 + 0.37, 0.4, 0),
            "Room to clean",
            "If the building stops short of the neighbour's line, leave at least <em>0.75 m</em>.",
            "11.3",
          ),
          card(
            "r",
            V(w / 2, h, -d * 0.55),
            "Using the roof",
            "Up to <em>two thirds</em> of the terrace can be built on, no more than <em>4 m</em> high.",
            "11.2",
          ),
        ],
        answer: [
          lift ? "Lift and waste chute" : chute ? "Waste chute, no lift" : "Neither is required",
          `${n} ${n === 1 ? "storey" : "storeys"}, ${m(h, 0)} at 3 m each.${chute ? " A collection area can replace the chute." : ""}`,
        ],
      };
    },
  },
};

/* ---------- putting it on the page ---------- */
let current;
function controls() {
  const el = $("[data-controls]");
  el.replaceChildren(
    ...C[S.ch].controls().map((c) => {
      const l = document.createElement("label");
      if (c.check) {
        l.className = "ru-check";
        l.innerHTML = `<input type="checkbox">${c.label}`;
        const i = l.firstChild;
        i.checked = S[c.key];
        i.addEventListener("change", () => {
          S[c.key] = i.checked;
          update();
        });
        return l;
      }
      l.innerHTML = `<span>${c.label}<output></output></span><input type="range" min="${c.min}" max="${c.max}" step="${c.step}">`;
      const i = l.querySelector("input");
      const out = l.querySelector("output");
      const show = () => {
        out.value = c.show(S[c.key]);
        i.setAttribute("aria-valuetext", out.value);
      };
      i.value = S[c.key];
      show();
      i.addEventListener("input", () => {
        S[c.key] = Number(i.value);
        show();
        update();
      });
      return l;
    }),
  );
}
function build() {
  seed = 7;
  ball = null;
  labels.length = 0;
  lines = new Map();
  if (scene) scene.remove(world);
  world.traverse((o) => {
    if (o.geometry && !figures.includes(o.geometry)) o.geometry.dispose();
  });
  people.length = 0;
  world = new THREE.Group();
  fine = { guard: 0.35, air: 0.7, mezz: 0.8 }[S.ch] ?? 1;
  current = C[S.ch].draw();
  for (const l of lines.values()) world.add(penMesh(l));
  scene?.add(world);
}
function text() {
  for (const side of ["l", "r"]) {
    const box = $(side === "l" ? "[data-left]" : "[data-right]");
    const mine = current.cards.filter((c) => c.side === side);
    const html = mine
      .map(
        (c) =>
          `<article class="ru-card${c.off ? " is-off" : ""}" data-n="${current.cards.indexOf(c) + 1}"><b>${c.title}</b>${c.text}<small>Clause ${c.clause}</small></article>`,
      )
      .join("");
    if (box.dataset.html === html) continue;
    const tops = [...box.children].map((e) => e.style.top);
    box.innerHTML = html;
    box.dataset.html = html;
    [...box.children].forEach((e, i) => {
      e.style.top = tops[i] ?? "";
    });
  }
  const [big, small] = current.answer;
  const html = `<strong>${big}</strong><p>${small}</p>`;
  const a = $("[data-answer]");
  if (a.dataset.html !== html) {
    a.innerHTML = html;
    a.dataset.html = html;
  }
}
const goal = { pos: new THREE.Vector3(), look: new THREE.Vector3(), t: 1 };
function frame(jump) {
  if (!camera) return;
  const { h, w, d, high, y0 = 0 } = current;
  const wide = innerWidth > 900;
  const need = Math.max((h - y0) * 1.25, (w + d * 0.45) / Math.max(0.35, camera.aspect * (wide ? 0.52 : 0.95)));
  const dist = need / 2 / Math.tan((camera.fov * Math.PI) / 360) + d * 0.3;
  const dir = V(0.62, high ? 0.95 : 0.42, 1).normalize();
  goal.look.set(0, y0 + (h - y0) * (high ? 0.62 : 0.46), -d * 0.12);
  goal.pos.copy(goal.look).addScaledVector(dir, dist);
  goal.t = 0;
  place();
  if (jump || still) {
    camera.position.copy(goal.pos);
    orbit.target.copy(goal.look);
    goal.t = 1;
  }
}
/** Put each card level with the thing it describes, so its leader runs straight. */
const eye = new THREE.PerspectiveCamera();
function place() {
  const all = [...root.querySelectorAll(".ru-card")];
  if (innerWidth <= 900) {
    for (const c of all) c.style.top = "";
    return;
  }
  eye.copy(camera);
  eye.position.copy(goal.pos);
  eye.lookAt(goal.look);
  eye.updateMatrixWorld();
  const H = canvas.clientHeight;
  for (const side of ["l", "r"]) {
    const top = side === "l" ? 72 : 20;
    const list = current.cards
      .map((c, i) => ({ c, el: all.find((e) => e.dataset.n === String(i + 1)) }))
      .filter((o) => o.c.side === side)
      .map((o) => ({ ...o, h: o.el.offsetHeight, y: ((1 - o.c.at.clone().project(eye).y) / 2) * H }))
      .sort((a, b) => a.y - b.y);
    let y = top;
    for (const o of list) {
      o.t = Math.max(y, o.y - o.h / 2);
      y = o.t + o.h + 16;
    }
    let floor = H - 16;
    for (const o of list.reverse()) {
      o.t = Math.max(top, Math.min(o.t, floor - o.h));
      floor = o.t - 16;
      o.el.style.top = `${o.t}px`;
    }
  }
}
let size = 0;
function update() {
  const target = heightRule(S).h;
  if (shownH === null || still || S.ch !== "height") shownH = target;
  build();
  text();
  const z = Math.round((current.h + current.w + current.d) / 3);
  if (z !== size) {
    size = z;
    frame(false);
  } else if (camera) place(); // a card may have grown
}
function chapter(id, jump) {
  S.ch = id;
  const b = root.querySelector(`[data-ch="${id}"]`);
  for (const o of root.querySelectorAll("[data-ch]")) o.setAttribute("aria-pressed", String(o === b));
  root.dataset.tone = b.dataset.tone;
  $("[data-title]").textContent = C[id].title;
  shownH = heightRule(S).h;
  controls();
  update();
  frame(jump);
}
const NS = "http://www.w3.org/2000/svg";
const add = (tag, attrs, txt) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (txt) e.textContent = txt;
  svg.append(e);
};
function leaders() {
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  const off = canvas.getBoundingClientRect();
  const on = (v) => {
    const p = v.clone().project(camera);
    return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
  };
  const wide = innerWidth > 900;
  const T = getComputedStyle(root).getPropertyValue("--tone").trim();
  svg.replaceChildren();
  for (const l of labels) {
    const [x, y] = on(l.at);
    add(
      "text",
      {
        x,
        y,
        "text-anchor": l.anchor,
        style: `text-anchor:${l.anchor};font-size:${l.big ? 17 : 14}px;fill:${T};paint-order:stroke;stroke:#fff;stroke-width:5px;stroke-linejoin:round;dominant-baseline:middle`,
      },
      l.text,
    );
  }
  current.cards.forEach((c, i) => {
    if (c.off) return;
    const [ax, ay] = on(c.at);
    if (wide) {
      const r = root.querySelector(`.ru-card[data-n="${i + 1}"]`).getBoundingClientRect();
      const left = c.side === "l";
      const x0 = (left ? r.right : r.left) - off.left;
      const y0 = Math.min(Math.max(ay, r.top - off.top + 22), r.bottom - off.top - 22);
      if (left ? ax < x0 + 14 : ax > x0 - 14) return;
      const end = Math.abs(ay - y0) < 9;
      add("path", {
        d: end ? `M${x0} ${y0}H${ax + (left ? -6 : 6)}` : `M${x0} ${y0}H${ax}V${ay + (ay > y0 ? -6 : 6)}`,
      });
      add("circle", { cx: ax, cy: end ? y0 : ay, r: 6 });
    } else {
      add("circle", { cx: ax, cy: ay, r: 10 });
      add("text", { x: ax, y: ay + 4 }, String(i + 1));
    }
  });
}
function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  view.value.set(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  frame(true);
}
let seen = true;
let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (!seen) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S.ch === "height") {
    const target = heightRule(S).h;
    if (Math.abs(target - shownH) > 0.02) {
      shownH += (target - shownH) * Math.min(1, dt * 9);
      build();
    } else if (shownH !== target) {
      shownH = target;
      build();
    }
  }
  if (goal.t < 1) {
    goal.t = Math.min(1, goal.t + dt * 1.6);
    const k = 1 - Math.exp(-dt * 6);
    camera.position.lerp(goal.pos, goal.t === 1 ? 1 : k);
    orbit.target.lerp(goal.look, goal.t === 1 ? 1 : k);
  }
  if (ball && !still) {
    const u = ball.userData;
    const t = (now / 1000) % 3.2;
    const roll = Math.min(1, t / 1.1);
    let z = u.z0 + (u.z1 - u.z0) * roll;
    let y = u.y;
    if (t > 1.1 && u.passes) {
      const f = t - 1.1;
      z = u.z1 + f * 0.9;
      if (f > 0.22) y = u.y - 4.9 * (f - 0.22) ** 2;
    } else if (t > 1.1) z = u.z1 - Math.abs(Math.sin((t - 1.1) * 6)) * 0.12 * Math.exp(-(t - 1.1) * 3);
    ball.position.set(u.x, y, z);
  }
  orbit.update();
  for (const p of people) p.rotation.y = Math.atan2(camera.position.x - p.position.x, camera.position.z - p.position.z);
  renderer.render(scene, camera);
  leaders();
}

for (const b of root.querySelectorAll("[data-ch]")) b.addEventListener("click", () => chapter(b.dataset.ch, false));
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 600);
  orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enablePan: false, enableDamping: !still, maxPolarAngle: 1.52, minPolarAngle: 0.25 });
  orbit.enableZoom = false; // the wheel and a vertical swipe scroll the page
  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointerdown", () => {
    goal.t = 1;
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener("keydown", (e) => {
    const turn = { ArrowLeft: -0.12, ArrowRight: 0.12 }[e.key];
    if (!turn) return;
    e.preventDefault();
    goal.t = 1;
    camera.position
      .sub(orbit.target)
      .applyAxisAngle(V(0, 1, 0), turn)
      .add(orbit.target);
  });
  chapter("height", true);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
  }).observe(canvas);
  resize();
  requestAnimationFrame(tick);
} catch (e) {
  console.error(e);
  $("[data-fallback]").hidden = false;
  chapter("height", true);
}
