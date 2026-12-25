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
export function tallRule({ road, w, d, signed, upTo = 60 }) {
  if (road < 4.572) return { h: CAP, why: "road", back: 0, side: 0, fw: w, fd: d, area: w * d, co: Math.min(w, d) };
  const back = Math.max(0, MAIN - road); // 3.1.4, 4.1.4: step back until the road is 20 ft
  // 45 to 60 m: section 4, with 1 m free on every side but the street
  const [tw, td] = [w - 2, d - back - 1];
  const twin = { back, side: 1, fw: tw, fd: td, area: tw * td, co: Math.min(tw, td) };
  if (upTo > 45 && w * d >= 371.61 && twin.area >= 278.71 && twin.co >= 13.716) return { h: 60, why: "60", ...twin };
  const fd = d - back;
  const one = { back, side: 0, fw: w, fd, area: w * fd, co: Math.min(w, fd) };
  const row = TALL.findLast((t) => one.area >= t.area && one.co >= t.co && w >= t.front);
  if (signed && one.area >= 185.81 && w >= 6) return { h: 45, why: row?.h === 45 ? "table" : "signed", ...one };
  if (row) return { h: row.h, why: "table", ...one };
  return { h: CAP, why: "plot", ...one, back: 0, fd: d, area: w * d, co: Math.min(w, d) };
}
/** The two together: the ordinary limit first, then the taller rules if the plot reaches them. */
export function limitRule({ road, w, d, signed, upTo = 60 }) {
  const low = heightRule({ road, w, d });
  const t = tallRule({ road, w, d, signed, upTo });
  if (upTo <= CAP || low.h < CAP || t.h <= CAP) return { ...low, tall: false, stop: t.why };
  return { ...t, tall: true, storeys: Math.floor(t.h / STOREY + 1e-6) };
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
  tw: 9,
  td: 14,
  road: 7,
  signed: false,
  pitched: false,
  offices: false,
  walk: false,
  depth: 6.5,
  open: 12,
  want: 10,
  gap: 100,
  room: 4.6,
  share: 30,
};
const m = (v, k = 2) => `${v.toFixed(k)} m`;
const exact = (v) => `${Number(v.toFixed(3))} m`; // 0.965 m, 60 m
const ft = (v) => `${(v * FT).toFixed(0)} ft`;
const slider = (key, label, min, max, step, show) => ({ key, label, min, max, step, show });
const ROAD = slider("road", "Road width", 1, 12, 0.1, (v) => `${m(v, 1)} · ${ft(v)}`);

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
function building(w, d, h, n, { base = 0 } = {}) {
  const s = h / n;
  shadow(w, d, base + h);
  const paint = [0xd9dde3, 0xe9ebef, 0xc9ced6, tint()];
  for (let i = 0; i < n; i++) {
    const y = base + i * s;
    const door = y === 0;
    box(-w / 2, y, -d, w, s, d, { line: null });
    if (i)
      for (const [a, b] of [
        [V(-w / 2, y, 0), V(w / 2, y, 0)],
        [V(w / 2, y, 0), V(w / 2, y, -d)],
      ])
        pen(a, b, { weight: 0.8, twice: false });
    const bays = Math.max(1, Math.round(w / 3));
    const b = w / bays;
    for (let j = 0; j < bays; j++) {
      const x = -w / 2 + j * b + b * 0.22;
      const y0 = door ? 0.05 : y + s * 0.28;
      const hh = door ? s * 0.74 : s * 0.5;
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
      if (!door)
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
    for (let j = 0; j < side && !door; j++)
      box(w / 2 + 0.01, y + s * 0.28, -d + (j + 0.3) * (d / side), 0.03, s * 0.5, (d / side) * 0.4, {
        fill: 0xb9bec7,
        wob: 0.015,
        shade: false,
        weight: 0.7,
        twice: false,
        over: 0.05,
      });
  }
  box(-w / 2, base, -d, w, h, d, { fill: null, weight: 1.7 });
}
/** A guardrail from a to b, `h` high, with a bar every `gap` metres. */
function rail(a, b, h, gap) {
  const up = V(0, h, 0);
  const n = Math.max(1, Math.round(a.distanceTo(b) / gap));
  for (let i = 0; i <= n; i++) {
    const p = a.clone().lerp(b, i / n);
    pen(p, p.clone().add(up), { twice: false, wob: 0, over: 0, weight: 0.8 });
  }
  pen(a.clone().add(up), b.clone().add(up), { weight: 1.7, wob: 0, over: 0, twice: false });
}
/** Motorbikes in rows, on a strip that starts at x, y, z and runs back `d`. */
function bikes(x, y, z, w, d) {
  let left = 36;
  for (let j = z - 0.4; j - 1.7 > z - d && left > 0; j -= 3.4)
    for (let i = x + 0.35; i + 0.5 < x + w && left > 0; i += 0.95, left--) {
      const o = { twice: false, weight: 0.6, over: 0 };
      box(i, y + 0.4, j - 1.7, 0.35, 0.35, 1.5, o);
      box(i + 0.08, y + 0.06, j - 1.8, 0.18, 0.55, 0.5, { ...o, fill: 0x3a3e45 });
      box(i + 0.08, y + 0.06, j - 0.55, 0.18, 0.55, 0.5, { ...o, fill: 0x3a3e45 });
    }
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

/* ---------- the chapters ---------- */
const card = (side, at, title, text, clause, off = false) => ({ side, at, title, text, clause, off });
const limit = (more) => limitRule({ road: S.road, w: S.tw, d: S.td, signed: S.signed, upTo: S.want * STOREY, ...more });
const built = (r) => Math.min(S.want, r.storeys);
const STOREYS = slider("want", "Storeys", 1, 20, 1, String);
const count = (n) => `${n} ${n === 1 ? "storey" : "storeys"}`;
function verdict(r, more) {
  const over = S.want > r.storeys;
  return [
    over ? `${count(r.storeys)} at most` : `${count(S.want)} fits`.replace("storeys fits", "storeys fit"),
    `The limit here is ${exact(Math.round(r.h * 100) / 100)}. ${more} ${parkingFor(r).say}`,
  ];
}
/** The parking for a building from limitRule, with a sentence for the answer. */
function parkingFor(r) {
  const area = r.fw ? r.fw * r.fd : r.area;
  const n = built(r);
  const p = parkingRule({ area, storeys: n, h: n * STOREY, offices: S.offices && r.tall, walk: S.walk });
  const size = p.need.toFixed(p.need < 100 ? 1 : 0);
  return { ...p, area, size, say: p.need ? `Parking: ${size} m².` : "No parking needed." };
}
function parkingCard(r, w, d) {
  const { need, clause, area } = parkingFor(r);
  const rule = S.walk
    ? "Plots on roads that vehicles can't enter don't need any."
    : !need
      ? `Needed from <em>five storeys</em>, on a footprint over 600 sq ft: ${built(r) < 5 ? "this one is lower" : "this one is smaller"}.`
      : built(r) * STOREY <= CAP
        ? "<em>10%</em> of the footprint."
        : built(r) * STOREY <= 45
          ? S.offices
            ? "At least <em>half</em> the footprint for shops and offices."
            : "<em>20%</em> of the footprint for homes."
          : `<em>${S.offices ? "10%" : "5%"}</em> of all the floor area, and at least half the footprint.`;
  const more = need
    ? ` Split it between floors if you like, in pieces of at least ${r.h <= CAP ? "5% of the footprint" : "1.5% of the floor area"}; the ramp doesn't count. A parking basement can lift the building <em>1.5 m</em>.`
    : "";
  const pd = need && need <= w * 5 ? Math.min(d, 5) : d;
  return card(
    "r",
    V(w / 2 - 0.2, 0.4, need ? -pd * 0.4 : -Math.min(d, area / w) * 0.3),
    "Parking",
    rule + more,
    need ? `${clause}, 9.1.2, 10.1` : clause,
  );
}
/** The cards and the answer up to 30.48 m. */
function lowText(r, top) {
  const { tw: w, td: d, road } = S;
  const table = ROADS.map(
    (q) => `<tr class="${q === r.road ? "on" : ""}"><td>${q.label}</td><td>${q.h} m</td></tr>`,
  ).join("");
  const plotText = {
    "2.1.3": "A footprint under 100 sq ft, or a width under 6 ft, gets <em>one storey</em>.",
    "2.1.2": `Under 800 sq ft, height grows with the plot: this one gets <em>${m(r.plot)}</em>.`,
    "2.2.2": "From 800 sq ft: <em>16.5 m</em> if the width is under 3 m, otherwise <em>30.48 m</em>.",
  }[r.why];
  const most = limit({ upTo: 60 }).h;
  const next =
    r.stop === "road"
      ? "To go higher, the road has to be at least 15 ft wide."
      : "To reach 33 m, the building needs a footprint of 186 m² (2,000 sq ft) and a width of 7.6 m.";
  return {
    cards: [
      card("l", V(-w / 2 - 0.6, 0.02, road * 0.6), "The road sets a limit", `<table>${table}</table>`, "2.1.4"),
      card(
        "l",
        V(-w / 2, r.h * 0.3, 0),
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
        V(w / 2, r.h * 0.6, -d * 0.4),
        "Past 30.48 m",
        "Up to <em>60 m</em>, on a road of 15 ft or more and a footprint of at least <em>2,000 sq ft</em>. Building to any limit takes a foundation signed by a registered engineer.",
        "2.3, 3.1, 4.1",
      ),
      parkingCard(r, w, d),
    ],
    answer: verdict(
      r,
      r.h === CAP
        ? most > CAP
          ? `Up to ${most} m is possible on this plot.`
          : next
        : `The road allows ${m(r.road.h)} and the plot allows ${m(r.plot)}. The lower one wins${r.by === "both" ? "; here they agree" : `: the ${r.by}`}.`,
    ),
  };
}
/** The cards and the answer from 33 to 60 m. */
function tallText(r) {
  const { h, why, back, fw, fd } = r;
  const rows = TALL.map(
    (t) =>
      `<tr class="${t.h === h ? "on" : ""}"><td>${t.sqft} sq ft</td><td>${t.co.toFixed(1)} m wide</td><td>${t.h} m</td></tr>`,
  ).join("");
  const next = h < 45 ? TALL.find((t) => t.h > h) : null;
  const say = {
    signed:
      "With a structural design that has been checked and certified, the regulation allows up to 45 m on this plot.",
    table: next
      ? `For ${next.h} m, it needs ${Math.ceil(next.area)} m² and a width of ${next.co.toFixed(1)} m.`
      : `For 60 m, the plot needs 372 m² (4,000 sq ft) and 1 m free on three sides.`,
    60: "This is the top of the table. Above 60 m, the ministry sets rules for each site.",
  }[why];
  return {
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
        V(-S.tw / 2 - 1, 0.02, back + S.road * 0.5),
        "A 20 ft road",
        back
          ? `This road is narrower, so the building steps back <em>${m(back)}</em> to make up the width.`
          : "From 15 to 20 ft, the building steps back to make up the width. Under 15 ft, it can't go taller.",
        "3.1.3, 3.1.4",
      ),
      card(
        "r",
        V(fw * 0.375, Math.min(34, h - 1), 0.4),
        "Above 30.48 m",
        "Only balconies, shades and AC units reach over the road: <em>0.46 m</em>, along <em>75%</em> of the front.",
        "3.3, 4.2.3",
      ),
      h === 60
        ? card(
            "r",
            V(fw / 2, h * 0.5, -fd * 0.5),
            "Before you build to 60 m",
            "Keep <em>1 m</em> clear on every side but the main road. Plan for boreholes, wind loads, a fire escape, a service entrance, a drop-off, and clearance from Civil Aviation.",
            "4.2 to 4.4",
          )
        : card(
            "r",
            V(fw / 2, h * 0.5, -fd * 0.5),
            "Before you build to 45 m",
            "A certified foundation. If more than half is not homes, get planning approval first.",
            "3.1.7, 3.4",
          ),
      parkingCard(r, fw, fd),
    ],
    answer: verdict(r, say),
  };
}

const C = {
  height: {
    title: "Height and parking",
    controls: () => [
      ROAD,
      slider("tw", "Plot width", 2, 30, 0.5, (v) => m(v, 1)),
      slider("td", "Plot depth", 4, 40, 0.5, (v) => m(v, 1)),
      STOREYS,
      { key: "pitched", label: "Pitched roof", check: true, showIf: () => !limit().tall },
      {
        key: "signed",
        label: "Structure certified for 45 m",
        check: true,
        showIf: () => limit({ signed: false }).h < 45 && limit({ signed: true }).h === 45,
      },
      { key: "offices", label: "Mostly shops or offices", check: true, showIf: () => limit().tall },
      { key: "walk", label: "No vehicle access", check: true },
    ],
    draw() {
      const r = limit();
      const T = tone();
      const h = shownH ?? r.h; // on its way to r.h while a slider moves
      const { road, tw, td } = S;
      const { back = 0, side = 0, fw: w = tw, fd: d = td } = r;
      const n = built(r);
      const roof = Math.min(h, n * STOREY);
      const deck = n < r.storeys ? roof : h; // what stands on top starts here
      ground(road, w, d, back, side);
      if (back) quad([V(-tw / 2, 0, 0), V(tw / 2, 0, 0), V(tw / 2, 0, back), V(-tw / 2, 0, back)], tint());
      if (side) {
        const [x, z] = [tw / 2, -d - 1];
        for (const [a, b] of [
          [V(-x, 0.01, back), V(-x, 0.01, z)],
          [V(-x, 0.01, z), V(x, 0.01, z)],
          [V(x, 0.01, z), V(x, 0.01, back)],
        ])
          pen(a, b, { color: T, weight: 1.4, wob: 0, over: 0, twice: false });
      }
      const park = parkingFor(r);
      const open = Math.min(n - 1, Math.ceil(park.need / (w * d) - 1e-6)); // floors given to parking
      const base = open * STOREY;
      building(w, d, Math.max(0.5, roof - base), n - open, { base });
      for (let i = 0; i < open; i++) {
        const a = Math.min(park.need - i * w * d, w * d);
        const pd = a <= w * 5 ? Math.min(d, 5) : d;
        const y = i * STOREY;
        box(-w / 2, y, -d, w, 0.02, d);
        box(w / 2 - a / pd, y + 0.03, -pd, a / pd, 0.05, pd, { fill: 0xa9c1ee, line: T, twice: false });
        bikes(w / 2 - a / pd, y + 0.03, 0, a / pd, pd);
        for (const [px, pz] of [
          [-w / 2, 0],
          [w / 2, 0],
          [w / 2, -d],
          [-w / 2, -d],
          [0, 0],
          [w / 2, -d / 2],
        ])
          pen(V(px, y, pz), V(px, y + STOREY, pz), { weight: 2, wob: 0, over: 0, twice: false });
      }
      // the most the rules allow
      if (h > roof + 0.3) box(-w / 2, roof, -d, w, h - roof, d, { fill: tint(), opacity: 0.4, line: T });
      // above 30.48 m only slim balconies and shades may reach out, over 75% of the front
      if (r.tall)
        for (let i = 11; i < n && i * STOREY < roof - 1; i++)
          box(-w * 0.375, i * STOREY, 0.02, w * 0.75, 0.9, 0.457, {
            fill: tint(),
            line: T,
            weight: 0.8,
            twice: false,
            over: 0,
          });
      const x = -tw / 2 - 1.3;
      dim(V(x, 0, 0), V(x, h, 0), V(1, 0, 0), T);
      pen(V(x - 0.4, h, 0), V(-w / 2, h, 0), { color: T, wob: 0, over: 0, twice: false });
      if (r.tall) {
        for (const y of [CAP, 45]) {
          if (r.h - y < 2) continue;
          pen(V(x - 0.4, y, 0), V(-w / 2, y, 0), { color: T, wob: 0, over: 0, twice: false });
          label(V(x - 0.8, y, 0), `${y} m`, false, "end");
        }
        label(V(x - 0.8, h, 0), `${r.h} m`, true, "end");
      } else label(V(x - 0.4, h * 0.55, 0), m(r.h), true, "end");
      let top;
      if (S.pitched && !r.tall) {
        const a = [V(-w / 2, deck, 0), V(w / 2, deck, 0), V(w / 2, deck, -d), V(-w / 2, deck, -d)];
        const e = [V(0, deck + 1.5, 0), V(0, deck + 1.5, -d)];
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
        top = V(0, deck + 1.5, 0);
      } else {
        const lw = Math.min(r.tall ? 4 : 3, w * 0.5);
        const ld = Math.min(r.tall ? 6 : 4, d * 0.4);
        box(w / 2 - lw, deck, -d, lw, r.tall ? 3.5 : 4, ld, { weight: 1.5 });
        top = V(w / 2, (n < r.storeys ? n * STOREY : r.h) + 3.2, -d + ld);
      }
      const pz = back + Math.min(road * 0.5, 2);
      person(-w / 2 - 2.2, pz);
      person(-w / 2 - 1.5, pz, 0, 1);
      return {
        h: r.h + 4,
        w: Math.max(tw + (r.tall ? 9 : 6), 14),
        d: r.tall ? td * 0.8 : d + road,
        ...(r.tall ? tallText(r) : lowText(r, top)),
      };
    },
  },

  edges: {
    title: "Balconies and mezzanines",
    controls: () => [
      ROAD,
      slider("gap", "Gap in the rail", 60, 180, 5, (v) => `${v} mm`),
      slider("share", "Mezzanine size", 10, 60, 1, (v) => `${v}%`),
      slider("room", "Shop height", 3.6, 6, 0.1, (v) => m(v, 1)),
    ],
    draw() {
      const T = tone();
      const [w, d, n, t] = [8, 6, 3, 0.2];
      const { road, gap, share, room } = S;
      const p = projection(road);
      const top = room + n * STOREY;
      const g = gap / 1000 + 0.016;
      ground(road, w, d);
      building(w, d, n * STOREY, n, { base: room });
      // the shop, with its front taken off
      const mw = (w * share) / 100;
      const e = -w / 2 + mw;
      const under = (room - t) / 2;
      box(-w / 2, 0, -d, w, 0.05, d);
      box(-w / 2, 0, -d, 0.15, room, d);
      box(-w / 2, 0, -d, w, room, 0.15);
      box(w / 2 - 0.15, 0, -d, 0.15, room, d);
      box(-w / 2 + 0.15, under, -d + 0.15, mw - 0.15, t, d - 0.15, { fill: 0xb9ddb4, line: T });
      rail(V(e, under + t, -d + 0.15), V(e, under + t, 0), 1, g * 1.5);
      const steps = 10;
      const rise = (under + t) / steps;
      for (let i = 0; i < steps; i++)
        box(e + (steps - i - 1) * 0.25, 0, -2.6, 0.25, rise * (i + 1), 0.9, { wob: 0.01, over: 0, twice: false });
      const x = -w / 2 + 0.4;
      dim(V(x, 0.05, 0.1), V(x, under, 0.1), V(1, 0, 0), T);
      dim(V(x, under + t, 0.1), V(x, room, 0.1), V(1, 0, 0), T);
      label(V(x + 0.9, under / 2, 0.1), m(under));
      label(V(x + 0.9, room - under / 2, 0.1), m(under));
      person(2.6, -1.4);
      person(e - 0.5, -2.2, under + t, 1);
      // how far the building may reach over the road
      const [a, b] = [2.743, 6.096];
      const zone = (y0, y1, out) =>
        out && box(-w / 2, y0, 0.06, w, y1 - y0, out, { fill: 0xb9ddb4, opacity: 0.22, line: T, twice: false });
      zone(Math.max(a, room), b, p.low);
      zone(b, top, p.high);
      for (const [y, l] of [
        [a, "9 ft"],
        [b, "20 ft"],
      ]) {
        pen(V(-w / 2 - 1.2, y, 0), V(-w / 2, y, 0), { color: T, wob: 0, over: 0, twice: false });
        label(V(-w / 2 - 1.4, y, 0), l, false, "end");
      }
      // balconies on the two upper floors, beside a neighbour on the left
      const [bx, bw] = [-w / 2, 5.2];
      const out = p.high || 0.06;
      for (let i = 1; i < n; i++) {
        const y = room + i * STOREY;
        if (p.high) {
          box(bx, y - 0.15, 0, bw, 0.15, out);
          box(bx, y, 0, 0.12, 2, out);
          rail(V(bx + bw, y, 0), V(bx + bw, y, out), 1, g);
        }
        rail(V(bx, y, out), V(bx + bw, y, out), 1, g);
      }
      if (p.high > 0.7) person(-1.4, out * 0.5, room + STOREY);
      // the roof terrace
      box(-w / 2, top, -d, w * 0.55, 3, d * 0.8, { weight: 1.4 });
      rail(V(-w / 2, top, 0), V(w / 2, top, 0), 1.2, g);
      rail(V(w / 2, top, 0), V(w / 2, top, -d), 1.2, g);
      person(1.8, -1.6, top, 1);
      person(1.6, Math.min(1.6, road / 2));
      const okG = gap < 125;
      const okS = share <= 100 / 3;
      const okH = under >= 2.1 - 1e-9;
      const fix = [
        !okG && "The ball fits between the bars: keep the gap under 125 mm.",
        !okS && `The mezzanine takes ${share}% of the floor, more than a third.`,
        !okH && `It leaves ${m(under)} clear; both levels need 2.1 m.`,
      ].filter(Boolean);
      const reach =
        p.high === null
          ? `A ${ft(road)} road falls between clauses 6.4 and 6.3, so ask the ministry how far the balcony can reach.`
          : p.high
            ? `Balconies can reach ${exact(p.high)} over this road.`
            : "The road is under 6 ft, so nothing reaches over it.";
      return {
        h: top + 3.6,
        w: 13,
        d,
        cards: [
          card(
            "l",
            V(-w / 2, top - 1.4, p.high || 0.05),
            "Above 20 ft",
            `${p.high ? `Over this road, reach out up to <em>${exact(p.high)}</em>.` : p.high === 0 ? "Roads under 6 ft: <em>nothing</em> reaches out." : "The table starts at 10 ft, so it gives no depth for this road."} On a corner, each side follows its own road.`,
            "6.3, 6.4, 11.11",
          ),
          card(
            "l",
            V(-w / 2, b - 0.4, p.low || 0.05),
            "Below 20 ft",
            `${p.low ? "Open slabs and shades up to <em>0.46 m</em>, and nothing" : "<em>Nothing</em>"} below 9 ft. Doors and windows under 12 ft can't swing out over the road.`,
            "6.1, 6.2, 6.5, 6.6",
          ),
          card(
            "l",
            V(-w / 2 + mw * 0.7, under + t / 2, 0),
            "The mezzanine",
            "At most <em>a third</em> of the floor, with <em>2.1 m</em> clear above and below and a 1.0 m rail. No toilets, and no way through to other rooms.",
            "8.2 to 8.6",
          ),
          card(
            "r",
            V(w / 2 - 1.2, top + 0.05, -2.4),
            "The roof terrace",
            "Up to <em>two thirds</em> can be built on, no more than <em>4 m</em> high. The rail is <em>1.2 m</em>.",
            "7.1 to 7.3, 11.2",
          ),
          card(
            "r",
            V(bx + bw, room + 2 * STOREY + 0.9, out),
            "Guardrails",
            "<em>1.0 m</em> high up to 21 m above the street, then 1.2 m. Beside a neighbour, a <em>2 m</em> wall. Windows that open start 1.0 m above the floor.",
            "7.1 to 7.4, 7.7",
          ),
          card(
            "r",
            V(bx + bw - 0.4, room + STOREY + 0.4, out),
            "The ball test",
            `A <em>125 mm</em> ball, about a small child's head, must not fit between the bars.${bars(gap)}`,
            "7.1",
          ),
        ],
        answer: fix.length
          ? [fix.length > 1 ? `${fix.length} things to fix` : "One thing to fix", fix.join(" ")]
          : ["This one passes", `${reach} The rail is safe and the mezzanine fits.`],
      };
    },
  },

  rooms: {
    title: "Rooms and services",
    controls: () => [
      slider("depth", "Room depth", 3, 9, 0.1, (v) => m(v, 1)),
      slider("open", "Window size", 4, 20, 0.5, (v) => `${v}%`),
      STOREYS,
    ],
    draw() {
      const T = tone();
      const [w, d, h, cx] = [5, S.depth, 2.7, -1.8];
      const [x0, x1] = [cx - w / 2, cx + w / 2];
      const area = (w * d * S.open) / 100;
      const oh = Math.max(1.2, Math.min(2.3, area / (w - 0.4)));
      const ow = Math.min(w - 0.4, area / oh);
      const step = 0.5;
      let far = 0;
      for (let x = -w / 2; x < w / 2 - 0.01; x += step)
        for (let z = -d; z < -0.01; z += step) {
          const dz = Math.min(step, -z);
          const px = Math.max(Math.abs(x), Math.abs(x + step));
          const dist = Math.hypot(Math.max(0, px - ow / 2), z);
          far = Math.max(far, dist);
          const c = dist <= 6 ? 0xdcefd8 : dist <= 7.5 ? 0xfde3b3 : 0xf3b9b7;
          const X = cx + x;
          quad([V(X, 0.02, z), V(X + step, 0.02, z), V(X + step, 0.02, z + dz), V(X, 0.02, z + dz)], c);
        }
      // walls: back and left standing, the window wall see-through
      box(x0, -0.15, -d, w, 0.15, d);
      box(x0 - 0.15, 0, -d, 0.15, h, d);
      box(x0, 0, -d - 0.15, w, h, 0.15);
      box(x0, 0, 0, w, h, 0.15, { opacity: 0.18, weight: 1.6 });
      const sill = Math.max(0.1, Math.min(0.9, h - oh - 0.15));
      box(cx - ow / 2, sill, -0.02, ow, oh, 0.2, { fill: tint(), opacity: 0.55, line: T });
      dim(V(x1 - 0.25, 0.04, 0), V(x1 - 0.25, 0.04, -d), V(1, 0, 0), T);
      label(V(x1 - 0.75, 0.04, -d * 0.3), m(d, 1), true);
      if (d > 6) pen(V(x0, 0.04, -6), V(x1, 0.04, -6), { color: T, wob: 0, over: 0, twice: false });
      person(cx - 1.5, -d * 0.4);
      box(cx + 0.5, 0, -d + 0.2, 1.6, 0.45, 2, { wob: 0.02 });
      box(cx + 0.6, 0.45, -d + 0.25, 0.65, 0.12, 0.4, { wob: 0.01, twice: false });
      box(cx + 1.35, 0.45, -d + 0.25, 0.65, 0.12, 0.4, { wob: 0.01, twice: false });
      // beside the room, what runs up through every floor
      const n = built(limit());
      const tall = n * STOREY;
      const lift = n > 5 || tall > 16.5;
      const chute = n > 4 || tall > 12.8;
      const sx = x1 + 0.9;
      const deep = 5.4;
      const sw = 2.3;
      box(sx - 0.1, -0.15, -deep, sw, 0.15, deep);
      const shaft = (x, z, a, b, on) =>
        box(x, 0, z, a, h + 0.7, b, {
          fill: on ? 0xf0a9a6 : 0xffffff,
          opacity: on ? 0.75 : 0.3,
          line: on ? T : FAINT,
          twice: on,
        });
      shaft(sx + 0.1, -deep + 0.2, 1.9, 1.9, lift);
      shaft(sx + 0.1, -2.5, 0.8, 0.8, chute);
      shaft(sx + 0.1, -0.9, 0.6, 0.6, true);
      // the neighbour's wall, across the gap
      const nx = sx - 0.1 + sw;
      box(nx + 0.75, 0, -deep, 0.15, 1.6, deep, { line: FAINT, twice: false });
      dim(V(nx, 0.05, 0.3), V(nx + 0.75, 0.05, 0.3), V(0, 0, 1), T);
      label(V(nx + 0.4, 0, 0.9), "0.75 m");
      const need = far > 6 ? 15 : 10;
      const ok = far <= 7.5 && S.open >= need;
      const services = `At ${n} ${n === 1 ? "storey" : "storeys"}, ${lift ? "a lift and a way to collect waste are required" : chute ? "a way to collect waste is required, but no lift" : "no lift or waste chute is required"}.`;
      return {
        h: h + 1.2,
        w: 9.6,
        d: Math.max(d, deep) * 0.8,
        high: true,
        cards: [
          card(
            "l",
            V(x0 + 0.02, h * 0.75, -d * 0.55),
            "Headroom",
            "Rooms people live in need <em>2.7 m</em>. Garages, study rooms and attics can go down to <em>2.1 m</em>.",
            "11.4",
          ),
          card(
            "l",
            V(x0 + 0.5, 0.05, -Math.min(6, d) + 0.3),
            "Close to a window",
            "Every point within <em>6 m</em> of an opening. Between 6 and 7.5 m, the openings go up to <em>15%</em>.",
            "5.1.2",
          ),
          card(
            "l",
            V(cx - ow / 2, sill + oh * 0.6, 0.1),
            "Openings sized to the floor",
            "Windows and vents that open: at least <em>10%</em> of the room's floor. Fixed glass and glass blocks don't count.",
            "5.1.1",
          ),
          card(
            "r",
            V(sx + 1.6, h + 0.7, -deep + 1.1),
            "A lift",
            "Over <em>5 storeys</em> or 16.5 m, it's required.",
            "11.8",
            !lift,
          ),
          card(
            "r",
            V(sx + 0.8, h + 0.7, -2.1),
            "Somewhere for the waste",
            "Over <em>4 storeys</em> or 12.8 m: a rubbish chute, or a proper collection area.",
            "11.14",
            !chute,
          ),
          card(
            "r",
            V(sx + 0.7, h * 0.7, -0.6),
            "Ventilation shafts",
            "At least <em>0.6 × 0.6 m</em>, or <em>0.75 × 0.75 m</em> beside a neighbour's plot.",
            "5.1.3",
          ),
          card(
            "r",
            V(nx + 0.6, 0.05, 0.3),
            "Room to clean",
            "If the building stops short of the neighbour's line, leave at least <em>0.75 m</em>.",
            "11.3",
          ),
        ],
        answer:
          far > 7.5
            ? ["Too deep", `The far corner is ${m(far, 1)} from the opening, past the 7.5 m limit. ${services}`]
            : [
                ok ? "This room passes" : "Open it up more",
                `The far corner is ${m(far, 1)} from the opening, so it needs ${need}% and has ${S.open}%. ${services}`,
              ],
      };
    },
  },
};
/** The ball against the bars, drawn to scale inside its card. */
function bars(gap) {
  const step = gap + 16;
  let out = "";
  for (let x = 250 - gap / 2 - 16 - step * 3; x < 500; x += step)
    out += `<rect x="${x}" y="0" width="16" height="135" fill="#3a3e45"/>`;
  const ball = `<circle cx="250" cy="72" r="62.5" fill="var(--tone)"/>`;
  return `<svg viewBox="0 0 500 135" aria-hidden="true">${gap < 125 ? ball + out : out + ball}</svg>`;
}

/* ---------- the list ---------- */
const m2 = (v) => `${v < 100 ? v.toFixed(1) : Math.round(v)} m²`;
/** Every rule on the page that applies to this building, with its numbers worked out. */
function ruleList() {
  const r = limit();
  const n = built(r);
  const h = n * STOREY;
  const over = projection(S.road);
  const park = parkingFor(r);
  const { area } = park;
  const tall = r.tall && h > CAP;
  const parts = r.h <= CAP ? "5% of the footprint" : "1.5% of the floor area";
  return [
    [
      "Height and plot",
      [
        [
          "Height limit",
          `${exact(Math.round(r.h * 100) / 100)}, ${count(r.storeys)}`,
          tall ? (h > 45 ? "4.1" : "3.1.2") : "2.1 to 2.2",
        ],
        ["Footprint used here", m2(area), "2.1.1"],
        r.back && ["Set back from the road", m(r.back), h > 45 ? "4.1.4" : "3.1.4"],
        r.side && ["Clear space at the sides and back", "1 m", "4.2.1"],
        !tall && ["Stair and lift room, above the limit", "4 m", "2.6"],
        !tall && ["Pitched roof, above the limit", "1.5 m", "2.7"],
        !r.side && ["Gap, if you stop short of the neighbour", "0.75 m", "11.3"],
        ["Building on the roof terrace", `up to ${m2((area * 2) / 3)}, 4 m high`, "11.2"],
      ],
    ],
    [
      "Before you build",
      [
        ["Foundation", "Signed by a registered engineer", tall ? (h > 45 ? "4.4" : "3.1.7") : "2.3"],
        r.why === "signed" && ["Structural design", "Checked and certified", "3.1.2"],
        tall && h <= 45 && S.offices && ["Mostly not homes", "Planning approval first", "3.4"],
        h > 45 && ["Studies", "Boreholes and wind loads", "4.4"],
        h > 45 && ["Fire", "Fire escape and safety systems", "4.3.3"],
        h > 45 && ["Access", "Service entrance and drop-off", "4.3.1"],
        h > 45 && ["Clearance", "Civil Aviation", "4.3.2"],
      ],
    ],
    [
      "Lift, waste and parking",
      [
        ["Lift", n > 5 || h > 16.5 ? "Required" : "Not required", "11.8"],
        ["Waste chute or collection area", n > 4 || h > 12.8 ? "Required" : "Not required", "11.14"],
        ["Parking", park.need ? m2(park.need) : "None needed", park.clause],
        park.need && ["Smallest piece of parking", parts, r.h <= CAP ? "9.1.2" : park.clause],
      ],
    ],
    [
      "Over the road",
      [
        ["Up to 9 ft", "Nothing", "6.1"],
        ["9 to 20 ft", over.low ? "0.46 m, open slabs and shades" : "Nothing", "6.2, 6.5"],
        h > 6.1 && [
          tall ? "20 ft to 30.48 m" : "Above 20 ft",
          over.high === null ? "Not stated: ask the ministry" : over.high ? exact(over.high) : "Nothing",
          "6.3, 6.4",
        ],
        tall && ["Above 30.48 m", "0.46 m, along 75% of the front", h > 45 ? "4.2.3" : "3.3"],
        ["Doors and windows below 12 ft", "Can't swing out", "6.6"],
      ],
    ],
    [
      "Rails and edges",
      [
        ["Balcony rail", h > 21 ? "1.0 m, and 1.2 m from 21 m up" : "1.0 m", "7.1 to 7.3"],
        ["Roof terrace rail", "1.2 m", "7.1 to 7.3"],
        ["Gap between bars", "Under 125 mm", "7.1"],
        ["Wall beside a neighbour's plot", "2 m", "7.4"],
        ["Opening windows above 9 ft", "Start 1.0 m above the floor", "7.7"],
      ],
    ],
    [
      "Rooms",
      [
        ["Ceiling, in rooms people live in", "2.7 m", "11.4"],
        ["Ceiling, in garages, study rooms and attics", "2.1 m", "11.4"],
        ["Windows and vents that open", "10% of the floor", "5.1.1"],
        ["Furthest point from an opening", "6 m, or 7.5 m with 15%", "5.1.2"],
        ["Ventilation shaft", "0.6 × 0.6 m, or 0.75 × 0.75 m by a neighbour", "5.1.3"],
        ["Mezzanine", "A third of the floor, 2.1 m above and below", "8.2, 8.3"],
      ],
    ],
  ];
}
function list() {
  const el = document.querySelector("[data-list]");
  const r = limit();
  const n = built(r);
  const use = r.tall ? (S.offices ? ", mostly shops or offices" : ", mostly homes") : "";
  const html = `<p>${count(n)}${use}, on a ${m(S.tw, 1)} × ${m(S.td, 1)} plot and a ${m(S.road, 1)} road.${S.want > r.storeys ? ` You asked for ${S.want}; this plot doesn't allow it.` : ""}</p><div>${ruleList()
    .map(
      ([title, rows]) =>
        `<section><h3>${title}</h3><dl>${rows
          .filter(Boolean)
          .map(([k, v, c]) => `<div><dt>${k}<small>Clause ${c}</small></dt><dd>${v}</dd></div>`)
          .join("")}</dl></section>`,
    )
    .join("")}</div>`;
  if (el.dataset.html === html) return;
  el.innerHTML = html;
  el.dataset.html = html;
}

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
        l.showIf = c.showIf;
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
  labels.length = 0;
  lines = new Map();
  if (scene) scene.remove(world);
  world.traverse((o) => {
    if (o.geometry && !figures.includes(o.geometry)) o.geometry.dispose();
  });
  people.length = 0;
  world = new THREE.Group();
  fine = { rooms: 0.7, edges: 0.7 }[S.ch] ?? 1;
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
  const target = limit().h;
  if (shownH === null || still || S.ch !== "height") shownH = target;
  for (const l of $("[data-controls]").children) if (l.showIf) l.style.display = l.showIf() ? "" : "none";
  build();
  text();
  list();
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
  shownH = limit().h;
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
    const target = limit().h;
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
