/**
 * The steel frame, set out and joined. In the model nine arches stand on two ring beams, but they were placed by
 * hand and their ends miss each other by up to 0.7 m. Here each is eased round onto the same six points, 60 degrees
 * apart, keeping its curve; and every joint gets its plates and bolts, which the model does not have.
 */
import * as T from "three";

const RAD = Math.PI / 180;
const STEM = 4.0; // from the axis: under the arches' feet, over the ballast ring's wall
export const PIER = -1.58; // the top of the piers they stand on
const near = (a, b) => Math.abs(a - b) < 0.05;
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

// the separate members of a part, as lists of points, by joining triangles that share a place
export function members(g) {
  const p = g.attributes.position;
  const seen = new Map();
  const up = Array.from({ length: p.count }, (_, i) => i);
  const root = (i) => {
    let a = i;
    while (up[a] !== a) {
      up[a] = up[up[a]];
      a = up[a];
    }
    return a;
  };
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2000) + 20000);
    const key = (x * 40000 + y) * 40000 + z;
    if (seen.has(key)) up[i] = seen.get(key);
    else seen.set(key, i);
  }
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    up[root(ix[i])] = root(ix[i + 1]);
    up[root(ix[i + 1])] = root(ix[i + 2]);
  }
  const out = new Map();
  for (let i = 0; i < p.count; i++) {
    const r = root(i);
    if (!out.has(r)) out.set(r, []);
    out.get(r).push(i);
  }
  return [...out.values()];
}

/** Eases the arches onto the grid: crowns and feet at 30, 90, 150 degrees and so on. */
export function trueUp(g) {
  const p = g.attributes.position;
  const q = g.attributes.normal;
  for (const m of members(g)) {
    let [low, high] = [99, -99];
    for (const i of m) {
      low = Math.min(low, p.getY(i));
      high = Math.max(high, p.getY(i));
    }
    // how far the feet have to move, in degrees: the middle arches open out, the roof's close in
    const give = near(low, 2.667) && near(high, 5.517) ? 2.9 : high > 8.9 && low > 5.7 ? -3 : low < -0.47 ? 0.3 : null;
    if (give === null) continue;
    const angle = (i) => Math.atan2(p.getX(i), p.getZ(i)) / RAD;
    const first = angle(m[0]);
    const turned = m.map((i) => wrap(angle(i) - first));
    const [from, to] = [Math.min(...turned), Math.max(...turned)];
    const mid = first + (from + to) / 2;
    const half = (to - from) / 2;
    const grid = give < 0 ? Math.round(mid / 120) * 120 : Math.round((mid - 90) / 120) * 120 + 90;
    m.forEach((i, k) => {
      const d = turned[k] - (from + to) / 2;
      const by = (wrap(grid - mid) + Math.sign(d) * give * (d / half) ** 2) * RAD;
      const [c, s] = [Math.cos(by), Math.sin(by)];
      const [x, z, nx, nz] = [p.getX(i), p.getZ(i), q.getX(i), q.getZ(i)];
      p.setXYZ(i, x * c + z * s, p.getY(i), z * c - x * s);
      q.setXYZ(i, nx * c + nz * s, q.getY(i), nz * c - nx * s);
    });
  }
  g.computeBoundingSphere();
}

/** Brings the three stems in the hull under the points where the lower arches meet, and up to meet them. */
export function plantStems(g) {
  const p = g.attributes.position;
  const q = g.attributes.normal;
  for (const m of members(g)) {
    const mean = (get) => m.reduce((sum, i) => sum + get.call(p, i), 0) / m.length;
    const ys = m.map((i) => p.getY(i));
    const [low, high] = [Math.min(...ys), Math.max(...ys)];
    const [x, z] = [mean(p.getX), mean(p.getZ)];
    const [r, a] = [Math.hypot(x, z), Math.atan2(x, z) / RAD];
    if (low > -1.5 || high > 0.1 || r < 3 || r > 4.5) continue;
    const by = wrap(Math.round((a - 30) / 120) * 120 + 30 - a) * RAD;
    const [c, s] = [Math.cos(by), Math.sin(by)];
    for (const i of m) {
      const [px, pz, nx, nz] = [p.getX(i), p.getZ(i), q.getX(i), q.getZ(i)];
      const out = STEM / r - 1;
      const [tx, tz] = [px + x * out, pz + z * out];
      p.setXYZ(i, tx * c + tz * s, p.getY(i) > (low + high) / 2 ? -0.153 : PIER, tz * c - tx * s);
      q.setXYZ(i, nx * c + nz * s, q.getY(i), nz * c - nx * s);
    }
  }
  g.computeBoundingSphere();
}

/** Somewhere to make plates and bolts: `at(angle)` gives the tools for one place, `done` fixes it all to the house. */
export function bench() {
  const plates = [];
  const bolts = [];
  // each piece is made facing out along z, then swung round to its place
  const at = (deg) => {
    const add = (list, g) => list.push((g.index ? g.toNonIndexed() : g).rotateY(deg * RAD));
    const box = (x, y, z, w, h, d) => add(plates, new T.BoxGeometry(w, h, d).translate(x, y, z));
    const sheet = (pts, z, thick) => {
      const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
      add(plates, new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, z));
    };
    const disc = (x, y, z, r, h) => add(plates, new T.CylinderGeometry(r, r, h, 28).translate(x, y + h / 2, z));
    // a plate standing on the radius, its outline as radius and height
    const fin = (pts, thick, x = 0) => {
      const s = new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y)));
      const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
      add(plates, g.rotateY(-Math.PI / 2).translate(x + thick / 2, 0, 0));
    };
    // a round bar lying across
    const rod = (x, y, z, r, long) =>
      add(plates, new T.CylinderGeometry(r, r, long, 16).rotateZ(Math.PI / 2).translate(x, y, z));
    // a washer and a hexagon head, facing out or, with `flat`, up (1), down (-1) or in (2)
    const bolt = (x, y, z, flat = 0) => {
      for (const [r, h, n, list] of [
        [0.036, 0.008, 14, plates],
        [0.025, 0.03, 6, bolts],
      ]) {
        const b = new T.CylinderGeometry(r, r, h, n).translate(0, h / 2, 0);
        if (!flat) b.rotateX(Math.PI / 2);
        else if (flat < 0) b.rotateX(Math.PI);
        else if (flat === 2) b.rotateX(-Math.PI / 2);
        add(list, b.translate(x, y, z));
      }
    };
    return { box, sheet, disc, fin, rod, bolt };
  };
  const done = ({ house, solid, steel, dark }) => {
    for (const [list, material] of [
      [plates, steel],
      [bolts, dark],
    ]) {
      const g = new T.BufferGeometry();
      for (const name of ["position", "normal"])
        g.setAttribute(
          name,
          new T.Float32BufferAttribute(
            list.flatMap((b) => [...b.attributes[name].array]),
            3,
          ),
        );
      solid(g, material, house);
    }
  };
  return { at, done };
}

export function joints(to) {
  const { at, done } = bench();

  for (const a of [30, 150, -90]) {
    // the feet, where two lower arches come down through the deck: a base plate, a fin between them
    const f = at(a);
    f.box(0, 0.011, 4.02, 1.0, 0.022, 0.42);
    f.sheet(
      [
        [-0.2, 0.02],
        [0.2, 0.02],
        [0.27, 0.34],
        [-0.27, 0.34],
      ],
      4.01,
      0.02,
    );
    for (const x of [-0.45, 0, 0.45]) for (const z of [3.86, 4.18]) f.bolt(x, 0.022, z, 1);
    for (const x of [-0.12, 0.12]) f.bolt(x, 0.22, 4.03);
    // below the deck the arches land on the stem: a plate on each face, and at its foot a base bolted to the footing
    for (const z of [STEM - 0.16, STEM + 0.14]) {
      f.sheet(
        [
          [-0.1, -0.78],
          [0.1, -0.78],
          [0.34, -0.42],
          [0.34, -0.17],
          [-0.34, -0.17],
          [-0.34, -0.42],
        ],
        z,
        0.02,
      );
    }
    for (const [x, y] of [
      [-0.25, -0.27],
      [0, -0.27],
      [0.25, -0.27],
      [-0.2, -0.41],
      [0.2, -0.41],
      [0, -0.52],
      [0, -0.68],
    ])
      f.bolt(x, y, STEM + 0.16);
    f.box(0, PIER + 0.012, STEM, 0.46, 0.024, 0.4);
    for (const x of [-0.16, 0.16]) for (const z of [STEM - 0.14, STEM + 0.14]) f.bolt(x, PIER + 0.024, z, 1);
    // under the upper ring, where two middle arches meet: an end plate and a gusset over both
    f.box(0, 5.505, 4.8, 0.78, 0.024, 0.34);
    f.sheet(
      [
        [-0.42, 5.75],
        [-0.42, 5.52],
        [-0.3, 5.34],
        [0.3, 5.34],
        [0.42, 5.52],
        [0.42, 5.75],
      ],
      4.955,
      0.02,
    );
    f.box(0, 5.43, 4.87, 0.5, 0.1, 0.17);
    for (const x of [-0.33, -0.11, 0.11, 0.33]) f.bolt(x, 5.67, 4.975);
    for (const x of [-0.2, 0, 0.2]) f.bolt(x, 5.43, 4.975);
  }
  for (const a of [90, -30, -150]) {
    // on the lower ring, crown to crown: one plate over the arch below, the ring and the arch above
    const f = at(a);
    const [y, w, h] = [2.64, 0.36, 0.3];
    f.sheet(
      [
        [-w, y - h * 0.5],
        [-w * 0.6, y - h],
        [w * 0.6, y - h],
        [w, y - h * 0.5],
        [w, y + h * 0.5],
        [w * 0.6, y + h],
        [-w * 0.6, y + h],
        [-w, y + h * 0.5],
      ],
      3.995,
      0.02,
    );
    f.box(0, y - 0.2, 3.92, 0.4, 0.16, 0.15);
    f.box(0, y + 0.2, 3.92, 0.4, 0.16, 0.15);
    for (const x of [-0.28, -0.1, 0.1, 0.28]) f.bolt(x, y, 4.015);
    for (const x of [-0.13, 0.13]) for (const s of [-1, 1]) f.bolt(x, y + s * 0.2, 4.015);
  }
  for (let i = 0; i < 6; i++) {
    // the roof arches' feet, on the floor of the rooms
    const f = at(30 + i * 60);
    f.box(0, 5.999, 4.8, 0.44, 0.016, 0.4);
    for (const x of [-0.17, 0.17]) for (const z of [4.66, 4.94]) f.bolt(x, 6.006, z, 1);
    // splices, where the rings are rolled in lengths
    const s = at(i * 60);
    s.box(0, 5.645, 4.965, 0.56, 0.19, 0.018);
    for (const x of [-0.21, -0.08, 0.08, 0.21]) for (const y of [5.6, 5.69]) s.bolt(x, y, 4.974);
    if (i % 2 === 0) continue;
    const r = at(i * 60 - 30);
    r.box(0, 2.64, 4.003, 0.5, 0.15, 0.016);
    for (const x of [-0.18, -0.06, 0.06, 0.18]) r.bolt(x, 2.64, 4.011);
  }

  done(to);
}
