/**
 * The lagoon's waves, once for the drawing code and once for what floats. The houses lie west of Thulusdhoo's harbour:
 * the ocean swell breaks on the reef, crosses the sand bank and is mostly gone, so what is left is small, about 0.17 m
 * high all together, and much of it the wind's own chop. Each runs at the speed water that deep gives its length.
 */
import { WATERLINE } from "./measures.js";

const DEPTH = 4.6; // as the seabed is drawn
/** Height either side of level, metres; and how far its angle turns per metre along x and z (its sign is its way). */
const TRAINS = [
  { high: 0.045, x: 0.42, z: 0, way: 1 },
  { high: 0.03, x: 0.2, z: 0.55, way: -1 },
  { high: 0.025, x: 1.3, z: 0.9, way: 1 },
].map((w) => {
  const k = Math.hypot(w.x, w.z);
  return { ...w, turn: w.way * Math.sqrt(9.81 * k * Math.tanh(k * DEPTH)), k };
});

/** The water's height above its level, here and now. */
export const swell = (x, z, t) => TRAINS.reduce((sum, w) => sum + w.high * Math.sin(w.x * x + w.z * z + w.turn * t), 0);

/** How the water moves at this place, in metres a second: round and round, less and less towards the bed. */
export function current(at, t, out) {
  out.set(0, 0, 0);
  for (const w of TRAINS) {
    const phase = w.x * at.x + w.z * at.z + w.turn * t;
    const speed = w.high * Math.abs(w.turn);
    const up = Math.max(0, DEPTH + Math.min(0, at.y - WATERLINE)) * w.k;
    const deep = Math.sinh(w.k * DEPTH);
    const on = (-Math.sign(w.turn) * speed * Math.cosh(up) * Math.sin(phase)) / deep;
    out.x += (on * w.x) / w.k;
    out.z += (on * w.z) / w.k;
    out.y += (w.high * w.turn * Math.sinh(up) * Math.cos(phase)) / deep;
  }
  return out;
}

/** The same as drawing code: a function of this name, of a place seen from above. */
export const waveCode = (name) =>
  `float ${name}(vec2 p){return ${TRAINS.map(
    (w) => `${w.high.toFixed(4)}*sin(p.x*${w.x.toFixed(3)}+p.y*${w.z.toFixed(3)}+t*(${w.turn.toFixed(4)}))`,
  ).join("+")};}`;
