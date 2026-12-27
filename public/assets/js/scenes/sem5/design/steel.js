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
export function members(geometry) {
  const positions = geometry.attributes.position;
  const seen = new Map();
  const up = Array.from({ length: positions.count }, (_, i) => i);
  const root = (i) => {
    let a = i;
    while (up[a] !== a) {
      up[a] = up[up[a]];
      a = up[a];
    }
    return a;
  };
  for (let i = 0; i < positions.count; i++) {
    const [x, y, z] = [positions.getX(i), positions.getY(i), positions.getZ(i)].map(
      (v) => Math.round(v * 2000) + 20000,
    );
    const key = (x * 40000 + y) * 40000 + z;
    if (seen.has(key)) up[i] = seen.get(key);
    else seen.set(key, i);
  }
  const ix = geometry.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    up[root(ix[i])] = root(ix[i + 1]);
    up[root(ix[i + 1])] = root(ix[i + 2]);
  }
  const out = new Map();
  for (let i = 0; i < positions.count; i++) {
    const r = root(i);
    if (!out.has(r)) out.set(r, []);
    out.get(r).push(i);
  }
  return [...out.values()];
}

/** Eases the arches onto the grid: crowns and feet at 30, 90, 150 degrees and so on. */
export function trueUp(geometry) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  for (const member of members(geometry)) {
    let [low, high] = [99, -99];
    for (const i of member) {
      low = Math.min(low, positions.getY(i));
      high = Math.max(high, positions.getY(i));
    }
    // how far the feet have to move, in degrees: the middle arches open out, the roof's close in
    const give = near(low, 2.667) && near(high, 5.517) ? 2.9 : high > 8.9 && low > 5.7 ? -3 : low < -0.47 ? 0.3 : null;
    if (give === null) continue;
    const angle = (i) => Math.atan2(positions.getX(i), positions.getZ(i)) / RAD;
    const first = angle(member[0]);
    const turned = member.map((i) => wrap(angle(i) - first));
    const [from, to] = [Math.min(...turned), Math.max(...turned)];
    const mid = first + (from + to) / 2;
    const half = (to - from) / 2;
    const grid = give < 0 ? Math.round(mid / 120) * 120 : Math.round((mid - 90) / 120) * 120 + 90;
    member.forEach((i, k) => {
      const d = turned[k] - (from + to) / 2;
      const by = (wrap(grid - mid) + Math.sign(d) * give * (d / half) ** 2) * RAD;
      const [c, s] = [Math.cos(by), Math.sin(by)];
      const [x, z, nx, nz] = [positions.getX(i), positions.getZ(i), normals.getX(i), normals.getZ(i)];
      positions.setXYZ(i, x * c + z * s, positions.getY(i), z * c - x * s);
      normals.setXYZ(i, nx * c + nz * s, normals.getY(i), nz * c - nx * s);
    });
  }
  geometry.computeBoundingSphere();
}

/** Brings the three stems in the hull under the points where the lower arches meet, and up to meet them. */
export function plantStems(geometry) {
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  for (const member of members(geometry)) {
    const mean = (get) => member.reduce((sum, i) => sum + get.call(positions, i), 0) / member.length;
    const heights = member.map((i) => positions.getY(i));
    const [low, high] = [Math.min(...heights), Math.max(...heights)];
    const [x, z] = [mean(positions.getX), mean(positions.getZ)];
    const [radius, angle] = [Math.hypot(x, z), Math.atan2(x, z) / RAD];
    if (low > -1.5 || high > 0.1 || radius < 3 || radius > 4.5) continue;
    const turn = wrap(Math.round((angle - 30) / 120) * 120 + 30 - angle) * RAD;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    for (const i of member) {
      const [px, pz, nx, nz] = [positions.getX(i), positions.getZ(i), normals.getX(i), normals.getZ(i)];
      const out = STEM / radius - 1;
      const [tx, tz] = [px + x * out, pz + z * out];
      positions.setXYZ(
        i,
        tx * cos + tz * sin,
        positions.getY(i) > (low + high) / 2 ? -0.153 : PIER,
        tz * cos - tx * sin,
      );
      normals.setXYZ(i, nx * cos + nz * sin, normals.getY(i), nz * cos - nx * sin);
    }
  }
  geometry.computeBoundingSphere();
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
      const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
      add(plates, new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, z));
    };
    const disc = (x, y, z, r, h) => add(plates, new T.CylinderGeometry(r, r, h, 28).translate(x, y + h / 2, z));
    // a plate standing on the radius, its outline as radius and height
    const fin = (pts, thick, x = 0) => {
      const shape = new T.Shape(pts.map(([z, y]) => new T.Vector2(z, y)));
      const geometry = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
      add(plates, geometry.rotateY(-Math.PI / 2).translate(x + thick / 2, 0, 0));
    };
    // a round bar lying across
    const rod = (x, y, z, r, long) =>
      add(plates, new T.CylinderGeometry(r, r, long, 16).rotateZ(Math.PI / 2).translate(x, y, z));
    // a washer and a hexagon head, facing out or, with `flat`, up (1), down (-1) or in (2)
    const bolt = (x, y, z, flat = 0) => {
      for (const [r, h, n, list] of /** @type {[number, number, number, any[]][]} */ ([
        [0.036, 0.008, 14, plates],
        [0.025, 0.03, 6, bolts],
      ])) {
        const geometry = new T.CylinderGeometry(r, r, h, n).translate(0, h / 2, 0);
        if (!flat) geometry.rotateX(Math.PI / 2);
        else if (flat < 0) geometry.rotateX(Math.PI);
        else if (flat === 2) geometry.rotateX(-Math.PI / 2);
        add(list, geometry.translate(x, y, z));
      }
    };
    return { box, sheet, disc, fin, rod, bolt };
  };
  const done = ({ house, solid, steel, dark }) => {
    for (const [list, material] of [
      [plates, steel],
      [bolts, dark],
    ]) {
      const geometry = new T.BufferGeometry();
      for (const name of ["position", "normal"])
        geometry.setAttribute(
          name,
          new T.Float32BufferAttribute(
            list.flatMap((b) => [...b.attributes[name].array]),
            3,
          ),
        );
      solid(geometry, material, house);
    }
  };
  return { at, done };
}

export function joints(to) {
  const { at, done } = bench();

  for (const bearing of [30, 150, -90]) {
    // the feet, where two lower arches come down through the deck: a base plate, a fin between them
    const frame = at(bearing);
    frame.box(0, 0.011, 4.02, 1.0, 0.022, 0.42);
    frame.sheet(
      [
        [-0.2, 0.02],
        [0.2, 0.02],
        [0.27, 0.34],
        [-0.27, 0.34],
      ],
      4.01,
      0.02,
    );
    for (const x of [-0.45, 0, 0.45]) for (const z of [3.86, 4.18]) frame.bolt(x, 0.022, z, 1);
    for (const x of [-0.12, 0.12]) frame.bolt(x, 0.22, 4.03);
    // below the deck the arches land on the stem: a plate on each face, and at its foot a base bolted to the footing
    for (const z of [STEM - 0.16, STEM + 0.14]) {
      frame.sheet(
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
      frame.bolt(x, y, STEM + 0.16);
    frame.box(0, PIER + 0.012, STEM, 0.46, 0.024, 0.4);
    for (const x of [-0.16, 0.16]) for (const z of [STEM - 0.14, STEM + 0.14]) frame.bolt(x, PIER + 0.024, z, 1);
    // under the upper ring, where two middle arches meet: an end plate and a gusset over both
    frame.box(0, 5.505, 4.8, 0.78, 0.024, 0.34);
    frame.sheet(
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
    frame.box(0, 5.43, 4.87, 0.5, 0.1, 0.17);
    for (const x of [-0.33, -0.11, 0.11, 0.33]) frame.bolt(x, 5.67, 4.975);
    for (const x of [-0.2, 0, 0.2]) frame.bolt(x, 5.43, 4.975);
  }
  for (const bearing of [90, -30, -150]) {
    // on the lower ring, crown to crown: one plate over the arch below, the ring and the arch above
    const frame = at(bearing);
    const [y, w, h] = [2.64, 0.36, 0.3];
    frame.sheet(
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
    frame.box(0, y - 0.2, 3.92, 0.4, 0.16, 0.15);
    frame.box(0, y + 0.2, 3.92, 0.4, 0.16, 0.15);
    for (const x of [-0.28, -0.1, 0.1, 0.28]) frame.bolt(x, y, 4.015);
    for (const x of [-0.13, 0.13]) for (const s of [-1, 1]) frame.bolt(x, y + s * 0.2, 4.015);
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
