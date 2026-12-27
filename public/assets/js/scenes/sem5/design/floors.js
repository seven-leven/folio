/**
 * The three floors, resolved. The model has boards above and below each floor and six beams out from the core, but
 * little between them, so here each floor gets joists across its boards at 450 mm, a second ring beam to halve
 * their span, a trimmed stair opening, and, upstairs, bearers so the floor rests on its beams.
 */
import * as T from "three";
import { members } from "./steel.js";

const STEP = 0.45;
const CORE = 0.46;
const SPOKES = 6;

// the solid filler the model has between the boards upstairs: its underside and its top
const UNDER = [2.7715, 5.8465, 5.8715];
const OVER = [2.8715, 5.9465, 5.9715];

/** Clears the model's floors: a stray face on the deck, joists that ran along the boards, and the filler upstairs. */
export function clearDeck(geometry) {
  const positions = geometry.attributes.position;
  const old = geometry.index.array;
  // the ground deck's slab, its joists and the landing stage: deck.js lays them again
  const slab = new Set();
  for (const m of members(geometry)) {
    let [low, high, wide] = [99, -99, 0];
    for (const i of m) {
      low = Math.min(low, positions.getY(i));
      high = Math.max(high, positions.getY(i));
      wide = Math.max(wide, Math.hypot(positions.getX(i), positions.getZ(i)));
    }
    if (low > -0.305 && high < 0.002 && wide > 6.3) for (const i of m) slab.add(i);
  }
  const keep = [];
  for (let i = 0; i < old.length; i += 3) {
    if (slab.has(old[i])) continue;
    const v = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(positions, old[i + k]));
    const y = v.map((q) => q.y);
    const x = v.map((q) => q.x);
    const [low, high] = [Math.min(...y), Math.max(...y)];
    const down = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).y < 0;
    const stray = low > -0.002 && high < 0.002 && down;
    const inside = low > -0.125 && high < -0.025;
    const joist = inside && (high - low > 0.01 || Math.max(...x) - Math.min(...x) < 0.07);
    const flat = (levels) => levels.some((l) => Math.abs(low - l) < 0.001 && Math.abs(high - l) < 0.001);
    const filler = down ? flat(UNDER) : flat(OVER);
    if (!stray && !joist && !filler) keep.push(old[i], old[i + 1], old[i + 2]);
  }
  geometry.setIndex(keep);
}

// the stretches of a line at z that lie on a floor made of discs, less the holes in it
function spans(z, discs, holes) {
  const reach = (list, x) => list.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
  const out = [];
  let from = null;
  for (let x = -7; x <= 7; x += 0.02) {
    const on =
      reach(discs, x) &&
      !holes.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) &&
      Math.hypot(x, z) > CORE;
    if (on && from === null) from = x;
    if (!on && from !== null) {
      if (x - from > 0.12) out.push([from, x - 0.02]);
      from = null;
    }
  }
  return out;
}

export function floors({ house, solid, timber }) {
  const parts = [];
  const put = (g) => parts.push(g.index ? g.toNonIndexed() : g);
  const joist = (x0, x1, z, y0, y1, w = 0.045) =>
    put(new T.BoxGeometry(x1 - x0, y1 - y0, w).translate((x0 + x1) / 2, (y0 + y1) / 2, z));
  const ring = (r, y0, y1, w = 0.07) => {
    const shape = new T.Shape().absarc(0, 0, r + w / 2, 0, Math.PI * 2, false);
    shape.holes.push(new T.Path().absarc(0, 0, r - w / 2, 0, Math.PI * 2, true));
    const g = new T.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 40 });
    put(g.rotateX(-Math.PI / 2).translate(0, y0, 0));
  };
  // a joist round the edge of each disc, where that edge is open
  const rim = (discs, y0, y1, holes = []) => {
    for (const d of discs) {
      const [cx, cz, r] = d;
      const n = Math.round(r * 24);
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        const [x, z] = [cx + (r + 0.01) * Math.cos(a), cz + (r + 0.01) * Math.sin(a)];
        if (discs.some((o) => o !== d && Math.hypot(x - o[0], z - o[1]) < o[2])) continue;
        if (holes.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
        const long = (2 * Math.PI * r) / n + 0.004;
        put(new T.BoxGeometry(0.045, y1 - y0, long).rotateY(-a).translate(x, (y0 + y1) / 2, z));
      }
    }
  };
  const lay = (discs, y0, y1, holes = []) => {
    for (let i = -15; i <= 15; i++) for (const [a, b] of spans(i * STEP, discs, holes)) joist(a, b, i * STEP, y0, y1);
  };

  // the deck, over the hull
  lay([[0, 0, 6.4]], -0.131, -0.029);
  ring(6.41, -0.131, -0.029, 0.04);
  ring(3.5, -0.131, -0.029, 0.12); // under the wall
  ring(2.1, -0.25, -0.152);
  ring(5.05, -0.25, -0.152);
  // the living floor
  lay([[0, 0, 3.7]], 2.7725, 2.8705);
  rim([[0, 0, 3.71]], 2.7725, 2.8705);
  ring(2.1, 2.63, 2.739);
  // the rooms: one disc in the middle and one under each room, with the stair coming up through it
  const pods = [0, 1, 2].map((i) => {
    const a = (i * 2 * Math.PI) / 3;
    return [4.39 * Math.sin(a), 4.39 * Math.cos(a), 2.6];
  });
  const stair = [-0.28, 1.62, -3.32, -1.98];
  lay([[0, 0, 3.7], ...pods], 5.8475, 5.9455, [stair]);
  rim([[0, 0, 3.71], ...pods], 5.8475, 5.9455, [stair]);
  const [x0, x1, z0, z1] = stair;
  for (const x of [x0 - 0.03, x1 + 0.03])
    put(new T.BoxGeometry(0.06, 0.093, z1 - z0).translate(x, 5.8985, (z0 + z1) / 2));
  joist(x0 - 0.06, x1 + 0.06, z1 + 0.03, 5.852, 5.945, 0.06);
  ring(2.1, 5.64, 5.82);
  ring(4.82, 5.77, 5.843, 0.2);
  for (let i = 0; i < SPOKES; i++) {
    const a = (i * Math.PI) / 3;
    put(new T.BoxGeometry(4.25, 0.082, 0.1).translate(2.6, 5.779, 0).rotateY(a));
  }

  const geometry = new T.BufferGeometry();
  for (const [name, size] of /** @type {[string, number][]} */ ([
    ["position", 3],
    ["normal", 3],
  ]))
    geometry.setAttribute(
      name,
      new T.Float32BufferAttribute(
        parts.flatMap((q) => [...q.attributes[name].array]),
        size,
      ),
    );
  return solid(geometry, timber, house);
}
