/** Around the design: ground, soil, park. */
/** @import { Point } from "types/kit.ts" */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { COLS, bar, box, dress, footings, hexa, strip } from "./design/parts.js";
import { at } from "./design/rooms.js";
import { park as drawPark } from "./context/trees.js";
import { MARK, mark, handFrom } from "./look/pen.js";

/**
 * The ground, and what is under it
 * @param {Made} made
 */
export function ground({ group, add, join }) {
  handFrom(0, 5000);
  // the Rhino model, turned so the stair is at the back of the cut
  group("ground");
  add("ground", MARK.grass, dress(new T.CircleGeometry(330, 96).rotateX(-Math.PI / 2)), { shade: false });
  group("under");
  group("soil");
  add("soil", MARK.soil, box(28, 3.9, 28, 0, -1.955, 0), { prio: 1, shade: false });
  {
    let y = -0.004;
    const th = [0.055, 0.075, 0.014, 0.25],
      ms = [MARK.terrazzo, MARK.screed, MARK.membrane, MARK.gravel];
    th.forEach((t, i) => {
      add("soil", ms[i], hexa(6.46, y - t, y - 0.0005, Math.PI / 6), { prio: 2 + i, shade: false });
      y -= t;
    });
  }
  {
    const feet = footings(),
      walls = [];
    for (let i = 0; i < 6; i++)
      for (const e of [-1, 1]) {
        const a = at(i, e * 0.05, 6.25),
          b = at(i, e * 1.78, 5.32),
          c = at(i, e * 1.78, 4.35);
        walls.push(
          strip(a[0], a[1], b[0], b[1]),
          strip(b[0], b[1], c[0], c[1]),
          // they stop a centimetre under the ground: level with it, the two would flicker
          bar([a[0], -0.245, a[1]], [b[0], -0.245, b[1]], 0.15, 0.47, [0, 1, 0]),
          bar([b[0], -0.245, b[1]], [c[0], -0.245, c[1]], 0.15, 0.47, [0, 1, 0]),
        );
      }
    add("under", MARK.gravel, join(feet.bed), { prio: 11, shade: false });
    add("under", MARK.concrete, join(feet.conc), { prio: 12, shade: false });
    add("under", MARK.concrete, join(walls), { prio: 13, shade: false });
    add("under", MARK.steel, join([...feet.steel, ...COLS.map(([x, z]) => box(0.1, 0.2, 0.1, x, -0.06, z))]), {
      prio: 16,
      shade: false,
    });
  }
}

/**
 * Trees and bushes
 * @param {Made} made
 */
export function park({ groups, group, tex, firstFloor }) {
  handFrom(187, 9235);
  const parkT = tex(drawPark());
  group("park");
  const trees = [],
    treeQ = dress(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0));
  [
    [-14, -9, 0, 8.5],
    [-19, -3, 1, 9.5],
    [-10, -16, 2, 9],
    [-3, -19, 0, 10],
    [6, -18, 3, 9.5],
    [12, -13, 1, 9],
    [18, -10, 2, 10],
    [20, 0, 0, 8.5],
    [21, 6, 3, 8],
    [-17, 7, 3, 9],
    [-23, -13, 1, 11],
    [25, -18, 0, 11],
    [0, -27, 1, 11],
    [-14, -25, 3, 11],
    [13, -26, 2, 12],
    [-24, 4, 2, 9],
  ].forEach(([x, z, k, h], i) => {
    const paint = mark(MARK.sprite, { pic: parkT, cell: [k, 0, 1 / 6, 1] });
    groups.park.userData.m.push(paint);
    const mesh = new T.Mesh(treeQ, paint);
    mesh.position.set(x, 0, z);
    mesh.scale.set(h * (i % 2 ? -1 : 1), h, h);
    mesh.frustumCulled = false;
    groups.park.add(mesh);
    trees.push({ o: mesh, i });
  });
  const plants = firstFloor.plants.map((p, i) => {
    const paint = mark(MARK.sprite, { pic: parkT, cell: [i % 3, 0, 1 / 6, 1] });
    groups.things.userData.m.push(paint);
    const mesh = new T.Mesh(treeQ, paint);
    mesh.position.set(.../** @type {Point} */ (p));
    mesh.scale.set(1.25 * (i % 2 ? -1 : 1), 1.25, 1);
    mesh.frustumCulled = false;
    groups.things.add(mesh);
    return mesh;
  });
  return { parkT, trees, treeQ, plants };
}
