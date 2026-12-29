/**
 * The lagoon's waves, once for the drawing code and once for what floats. The houses lie west of Thulusdhoo's harbour,
 * and two seas meet there:
 *
 * - Swell. The ocean's breaks on the reef and again on the sand bank, which lets through only what its depth can carry,
 *   so it comes and goes with the tide and stops when the bank dries. Breaking splits a long wave into shorter ones, at
 *   a half and a third of its period.
 * - Chop, which the wind makes on the lagoon itself: its height and period from the wind's speed and the water it has
 *   to blow over (the JONSWAP measurements, less what the lagoon is too shallow for).
 *
 * Each is a handful of plain waves, all running at the speed that water 4.6 m deep gives their length (Airy's theory,
 * which is right for waves as low as these).
 */
import { WATERLINE } from "./measures.js";

const G = 9.81;
/** What the sea is worked out from: metres, seconds. The wind, the bank and what is lost on the flat are assumptions. */
export const SEA = {
  depth: 4.6, // as the seabed is drawn
  tide: 0.3, // either side of the middle
  bank: 0.3, // water over the sand bank at mid tide: none at low
  breaks: 0.4, // the highest wave that water can carry, as a share of its depth
  crosses: 0.5, // what is left of it after the flat and the seagrass
  period: 11, // of the ocean's swell
  wind: 6, // a fresh day's breeze, m/s
  fetch: 1100, // lagoon the wind blows over before the houses
};
/** How high the tide is. It is quick, for show: a day's goes by in two minutes. */
export const tideAt = (t) => SEA.tide * Math.sin(t * 0.11);
/** How much of the high-tide swell gets over the bank. */
const over = (t) => Math.max(0, SEA.bank + tideAt(t)) / (SEA.bank + SEA.tide);

/** How far a wave's angle turns in a metre, from how far it turns in a second. */
function perMetre(turn) {
  let k = (turn * turn) / G;
  for (let i = 0; i < 60; i++) k = (k + (turn * turn) / G / Math.tanh(k * SEA.depth)) / 2;
  return k;
}
const scatter = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
/** From periods, shares of the energy, and ways they run (degrees from x), scaled to a height from trough to crest. */
const trains = (height, tidal, list) => {
  const all = list.reduce((sum, [, share]) => sum + share, 0);
  return list.map(([period, share, way], i) => {
    const turn = (2 * Math.PI) / period;
    const k = perMetre(turn);
    const a = (way * Math.PI) / 180;
    const high = (height / 4) * Math.sqrt((2 * share) / all); // the height that counts is four times the spread
    return { high, turn, k, x: k * Math.cos(a), z: k * Math.sin(a), from: 2 * Math.PI * scatter(i + 1), tidal };
  });
};

export const SWELL_HEIGHT = SEA.breaks * SEA.crosses * (SEA.bank + SEA.tide); // at high tide
const T1 = SEA.period;
const SWELL = trains(SWELL_HEIGHT, true, [
  [T1 * 1.14, 0.18, 196],
  [T1, 0.26, 205],
  [T1 * 0.88, 0.16, 214],
  [T1 / 1.88, 0.14, 199],
  [T1 / 2.06, 0.13, 211],
  [T1 / 2.8, 0.07, 194],
  [T1 / 3.1, 0.06, 217],
]);

const far = (G * SEA.fetch) / SEA.wind ** 2;
export const CHOP_HEIGHT = 0.0016 * Math.sqrt(far) * (SEA.wind ** 2 / G);
const peak = ((3.5 * G) / SEA.wind) * far ** -0.33; // the commonest, in waves a second
export const CHOP_PERIOD = 1 / peak;
function jonswap(f) {
  const near = Math.exp(-((f / peak - 1) ** 2) / (2 * (f > peak ? 0.09 : 0.07) ** 2));
  const deep = Math.tanh(perMetre(2 * Math.PI * f) * SEA.depth) ** 2; // the shallow-water part: next to nothing here
  return f ** -5 * Math.exp(-1.25 * (peak / f) ** 4) * 3.3 ** near * deep;
}
// unevenly apart, as evenly spaced ones would come in bursts: how often against the commonest, and the way off the wind's
const CHOP = trains(
  CHOP_HEIGHT,
  false,
  [
    [0.83, 4],
    [0.91, -22],
    [0.965, 30],
    [1.02, -9],
    [1.09, 16],
    [1.17, -36],
    [1.29, 9],
    [1.41, -15],
    [1.58, 24],
    [1.77, 44],
  ].map(([often, way], i, all) => {
    const wide = (all[Math.min(i + 1, 9)][0] - all[Math.max(i - 1, 0)][0]) / (i % 9 ? 2 : 1);
    return [1 / (peak * often), jonswap(peak * often) * wide, way];
  }),
);
export const TRAINS = [...SWELL, ...CHOP];

/** The water's height above its level, here and now. */
export function swell(x, z, t) {
  const share = over(t);
  let h = 0;
  for (const w of TRAINS) h += w.high * (w.tidal ? share : 1) * Math.sin(w.x * x + w.z * z - w.turn * t + w.from);
  return h;
}

/** Each wave as it passes here: its size now, and its sine and cosine. */
export function passing(x, z, t, each) {
  const share = over(t);
  TRAINS.forEach((w, i) => {
    const phase = w.x * x + w.z * z - w.turn * t + w.from;
    each(w, i, w.high * (w.tidal ? share : 1), Math.sin(phase), Math.cos(phase));
  });
}

/** How the water moves at this place, in metres a second: round and round, less and less towards the bed. */
export function current(at, t, out) {
  const share = over(t);
  const below = Math.max(0, WATERLINE - at.y);
  out.set(0, 0, 0);
  for (const w of TRAINS) {
    if (w.k * below > 3.5) continue; // too short to be felt this far down
    const phase = w.x * at.x + w.z * at.z - w.turn * t + w.from;
    const up = Math.max(0, SEA.depth - below) * w.k;
    const speed = (w.high * (w.tidal ? share : 1) * w.turn) / Math.sinh(w.k * SEA.depth);
    const on = (speed * Math.cosh(up) * Math.sin(phase)) / w.k;
    out.x += on * w.x;
    out.z += on * w.z;
    out.y -= speed * Math.sinh(up) * Math.cos(phase);
  }
  return out;
}

const n = (x) => x.toFixed(4);
const angle = (w) => `p.x*${n(w.x)}+p.y*${n(w.z)}-t*${n(w.turn)}+${n(w.from)}`;
const sum = (list) => list.map((w) => `${n(w.high)}*sin(${angle(w)})`).join("+");
/**
 * The same as drawing code: a function of this name, of a place seen from above. With `fade`, for the sea's own
 * mesh, the chop is left out further off, and its shortest waves everywhere: the mesh is too coarse to carry them, and
 * a pen line along the cut would only look torn.
 */
export const waveCode = (name, fade = false) => `float ${name}(vec2 p){
  float share=max(0.,${n(SEA.bank)}+${n(SEA.tide)}*sin(t*.11))/${n(SEA.bank + SEA.tide)};
  return share*(${sum(SWELL)})+${fade ? "(1.-smoothstep(12.,26.,length(p)))*" : ""}(${sum(fade ? CHOP.filter((w) => w.k < 3.9) : CHOP)});
}`;
/** How fast the swell pushes the water to and fro at the bed, in metres a second along x and z: what the grass feels. */
export const pushCode = `vec2 push(vec2 p){
  float share=max(0.,${n(SEA.bank)}+${n(SEA.tide)}*sin(t*.11))/${n(SEA.bank + SEA.tide)};
  return share*(${SWELL.map((w) => {
    const speed = (w.high * w.turn) / Math.sinh(w.k * SEA.depth) / w.k;
    return `vec2(${n(speed * w.x)},${n(speed * w.z)})*sin(${angle(w)})`;
  }).join("+")});
}`;
/** How steep the chop is along x and z, for the light on it. */
export const chopCode = `vec2 chop(vec2 p){
  return ${CHOP.map((w) => `vec2(${n(w.high * w.x)},${n(w.high * w.z)})*cos(${angle(w)})`).join("+")};
}`;
