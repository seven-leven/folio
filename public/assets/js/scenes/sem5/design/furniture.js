/** The rooms' furniture, from the measured plans. */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { TINT } from "../palette.js";

/**
 * The rooms, furnished from the measured plans
 * @param {Made} made
 */
export function rooms({ house, look, solid, vec, pic, rope }) {
  // ---- the rooms, furnished from the measured plans: positions are plan metres (x right, z down), each floor turned to match the model
  Object.assign(look, {
    linen: ["paper", 0.9, ...TINT.linen],
    cloth: ["paper", 1.4, ...TINT.cloth],
    oak: ["wood", 0.9, ...TINT.oak],
    walnut: ["wood", 0.9, ...TINT.walnut],
    china: ["paper", 0.5, ...TINT.china],
    moss: ["paper", 1.1, ...TINT.moss],
    navy: ["paper", 1.1, ...TINT.navy],
  });
  function room(y, turn) {
    const group = new T.Group();
    group.position.y = y;
    group.rotation.y = turn;
    house.add(group);
    const bag = {};
    const put = (g, k, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
      g = g.index ? g.toNonIndexed() : g;
      g.applyMatrix4(
        new T.Matrix4().compose(
          vec(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
          vec(1, 1, 1),
        ),
      );
      (bag[k] ??= []).push(g);
    };
    const pieces = {
      at: group,
      put,
      box: (k, x, y, z, w, h, d, ry = 0) => put(new T.BoxGeometry(w, h, d), k, x, y + h / 2, z, ry),
      cyl: (k, x, y, z, r, h, r2 = r) => put(new T.CylinderGeometry(r2, r, h, 20), k, x, y + h / 2, z),
      // a soft block: rounded edges
      soft: (k, x, y, z, w, h, d, ry = 0, rx = 0) => {
        const b = Math.min(w, h, d) * 0.28,
          shape = new T.Shape(),
          a = w / 2 - b,
          c = d / 2 - b;
        shape.moveTo(-a, -c);
        shape.lineTo(a, -c);
        shape.lineTo(a, c);
        shape.lineTo(-a, c);
        const geometry = new T.ExtrudeGeometry(shape, {
          depth: h - 2 * b,
          bevelThickness: b,
          bevelSize: b,
          bevelSegments: 3,
        });
        geometry.rotateX(-Math.PI / 2);
        geometry.translate(0, b - h / 2, 0);
        put(geometry, k, x, y + h / 2, z, ry, rx);
      },
      // part of a ring, for what is built against the round wall
      arc: (k, r0, r1, a0, a1, y, h) => {
        const shape = new T.Shape();
        shape.absarc(0, 0, r1, -a1, -a0, false);
        shape.absarc(0, 0, r0, -a0, -a1, true);
        const geometry = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 28 });
        geometry.rotateX(-Math.PI / 2);
        put(geometry, k, 0, y, 0);
      },
      // a piece cut from the plan, laid flat; corners as in prep-tops.py
      top: (file, y, corners) => {
        const picture = pic("top_" + file, 1, 1, group, { lit: 0.95 }),
          geometry = new T.BufferGeometry(),
          STEPS = 8,
          points = [],
          uvs = [],
          mix = (a, b, t) => a + (b - a) * t;
        for (let i = 0; i < STEPS; i++)
          for (let j = 0; j < STEPS; j++)
            for (const [u, v] of [
              [i, j],
              [i, j + 1],
              [i + 1, j + 1],
              [i, j],
              [i + 1, j + 1],
              [i + 1, j],
            ].map((p) => p.map((t) => t / STEPS))) {
              points.push(
                mix(mix(corners[0][0], corners[1][0], u), mix(corners[3][0], corners[2][0], u), v),
                y,
                mix(mix(corners[0][1], corners[1][1], u), mix(corners[3][1], corners[2][1], u), v),
              );
              uvs.push(u, 1 - v);
            }
        geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
        /** @type {AnyMesh} */ (picture).geometry = geometry;
        picture.castShadow = false;
        return picture;
      },
      legs: (k, x, z, w, d, h, ry = 0, t = 0.05) => {
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const a = i * (w / 2 - t),
            b = j * (d / 2 - t),
            cos = Math.cos(ry),
            sin = Math.sin(ry);
          pieces.box(k, x + a * cos + b * sin, 0, z - a * sin + b * cos, t, h, t, ry);
        }
      },
      table: (k, x, z, w, d, h, ry = 0) => {
        pieces.box(k, x, h - 0.05, z, w, 0.05, d, ry);
        pieces.legs(k, x, z, w, d, h - 0.05, ry);
      },
      chair: (x, z, ry, k = "walnut", seat = "cloth") => {
        const cos = Math.cos(ry),
          sin = Math.sin(ry),
          p = (a, b) => [x + a * cos + b * sin, z - a * sin + b * cos];
        pieces.legs(k, x, z, 0.44, 0.44, 0.42, ry, 0.04);
        pieces.soft(seat, x, 0.41, z, 0.46, 0.08, 0.46, ry);
        for (const a of [-0.2, 0.2]) {
          const [u, v] = p(a, -0.21);
          pieces.box(k, u, 0.45, v, 0.035, 0.42, 0.035, ry);
        }
        for (const h of [0.62, 0.74]) {
          const [u, v] = p(0, -0.21);
          pieces.box(k, u, h, v, 0.4, 0.06, 0.03, ry);
        }
      },
      wc: (x, z, ry) => {
        const cos = Math.cos(ry),
          sin = Math.sin(ry);
        pieces.box("china", x - 0.24 * sin, 0.0, z - 0.24 * cos, 0.38, 0.8, 0.17, ry);
        const geometry = new T.CylinderGeometry(0.19, 0.13, 0.4, 24);
        geometry.scale(1, 1, 1.3);
        pieces.put(geometry, "china", x + 0.05 * sin, 0.2, z + 0.05 * cos, ry);
        const l = new T.CylinderGeometry(0.2, 0.2, 0.03, 24);
        l.scale(1, 1, 1.3);
        pieces.put(l, "linen", x + 0.05 * sin, 0.42, z + 0.05 * cos, ry);
      },
      basin: (x, z) => {
        pieces.cyl("oak", x, 0, z, 0.2, 0.72, 0.2);
        pieces.cyl("china", x, 0.72, z, 0.16, 0.14, 0.23);
        pieces.cyl("steel", x, 0.86, z - 0.17, 0.015, 0.2);
      },
      shower: (x, z) => {
        pieces.cyl("steel", x, 0, z, 0.018, 2.15);
        pieces.cyl("steel", x + 0.1, 2.1, z, 0.12, 0.03);
        pieces.cyl("steel", x + 0.3, 0.005, z + 0.1, 0.08, 0.01);
      },
      lamp: (x, z, y = 0.45) => {
        pieces.cyl("steel", x, y, z, 0.05, 0.16, 0.02);
        pieces.cyl("linen", x, y + 0.15, z, 0.12, 0.17, 0.08);
      },
      done: () => {
        for (const [k, l] of Object.entries(bag)) {
          const geometry = new T.BufferGeometry();
          for (const n of ["position", "normal"]) {
            const a = new Float32Array(l.reduce((s, q) => s + q.attributes[n].array.length, 0));
            let o = 0;
            for (const q of l) {
              a.set(q.attributes[n].array, o);
              o += q.attributes[n].array.length;
            }
            geometry.setAttribute(n, new T.BufferAttribute(a, 3));
          }
          solid(geometry, k, group);
        }
      },
    };
    return pieces;
  }
  const rad = (d) => (d * Math.PI) / 180;
  {
    const workshop = room(0, Math.PI / 2); // workshop: oysters, sink, desk, crates, ropes, paddle board
    workshop.arc("oak", 2.3, 3.25, rad(163), rad(199), 0.8, 0.06);
    for (const a of [165, 181, 197])
      for (const q of [2.38, 3.12])
        workshop.box("oak", Math.cos(rad(a)) * q, 0, Math.sin(rad(a)) * q, 0.07, 0.8, 0.07, rad(-a));
    workshop.top("oyster_table", 0.866, [
      [-3.12, -1.02],
      [-2.3, -0.85],
      [-2.3, 0.8],
      [-3.12, 0.95],
    ]);
    workshop.box("china", -1.93, 0, 2.04, 1.8, 0.86, 0.9, rad(-39));
    workshop.top("sink", 0.866, [
      [-2.35, 1.13],
      [-0.95, 2.26],
      [-1.5, 2.93],
      [-2.9, 1.8],
    ]);
    workshop.table("oak", 0.665, 2.25, 0.8, 1.68, 0.74, rad(21));
    workshop.top("desk", 0.746, [
      [0.01, 1.61],
      [0.75, 1.32],
      [1.32, 2.89],
      [0.58, 3.17],
    ]);
    workshop.box("iron", 0.95, 0.75, 2.35, 0.035, 0.36, 0.6, rad(21));
    workshop.chair(0.12, 2.55, rad(111), "iron", "iron");
    for (const [x, z, size, turn] of [
      [2.57, 1.05, 0.58, 0],
      [2.1, 1.7, 0.6, -17],
    ]) {
      for (const [i, j, w, d] of [
        [0, -1, size, 0.03],
        [0, 1, size, 0.03],
        [-1, 0, 0.03, size],
        [1, 0, 0.03, size],
      ]) {
        const c = Math.cos(rad(turn)),
          n = Math.sin(rad(turn)),
          u = (i * size) / 2,
          v = (j * size) / 2;
        for (const h of [0.02, 0.16, 0.3])
          workshop.box("walnut", x + u * c + v * n, h, z - u * n + v * c, w, 0.11, d, rad(turn));
      }
      workshop.box("walnut", x, 0, z, size, 0.03, size, rad(turn));
    }
    for (let i = 0; i < 9; i++) {
      const a = rad(-122 + i * 7.2);
      workshop.box("oak", Math.cos(a) * 2.72, 0.1, Math.sin(a) * 2.72, 0.8, 0.04, 0.2, -a);
    }
    workshop.arc("oak", 2.45, 2.52, rad(-124), rad(-62), 0, 0.1);
    workshop.arc("oak", 2.95, 3.02, rad(-124), rad(-62), 0, 0.1);
    workshop.box("walnut", -0.65, 0.14, -2.7, 0.86, 0.42, 0.68, rad(9));
    workshop.box("walnut", 0.55, 0.14, -2.68, 0.8, 0.42, 0.6, rad(35));
    workshop.box("walnut", -0.6, 0.56, -2.7, 0.6, 0.3, 0.5, rad(-6));
    workshop.soft("linen", -0.93, 0, -1.43, 1.5, 0.13, 0.84);
    workshop.top("board", 0.136, [
      [-1.68, -1.85],
      [-0.18, -1.85],
      [-0.18, -1.01],
      [-1.68, -1.01],
    ]);
    for (let j = 0; j < 4; j++)
      rope(
        Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * 6.283 * 1,
            q = 0.4 - 0.05 * (j % 2) + 0.05 * Math.sin(i * 2.4 + j);
          return vec(-1.85 + Math.sin(a) * q, 0.07 + j * 0.085 + 0.02 * Math.sin(i * 1.7 + j), 2.15 + Math.cos(a) * q);
        }),
        0.05,
        true,
      );
    workshop.done();
  }
  {
    const living = room(2.9, Math.PI / 2); // living: curved sofa, table for six, kitchen along the wall, planter round the core
    living.arc("cloth", 2.35, 3.08, rad(172), rad(208), 0.06, 0.24);
    living.arc("linen", 2.33, 2.95, rad(173.5), rad(189.6), 0.3, 0.14);
    living.arc("linen", 2.33, 2.95, rad(190.2), rad(206.5), 0.3, 0.14);
    living.arc("cloth", 2.9, 3.12, rad(172), rad(208), 0.06, 0.72);
    living.arc("cloth", 2.35, 3.1, rad(169.5), rad(172.5), 0.06, 0.52);
    living.arc("cloth", 2.35, 3.1, rad(207.5), rad(210.5), 0.06, 0.52);
    for (const [a, k] of [
      [178, "moss"],
      [185, "walnut"],
      [202, "linen"],
    ])
      living.soft(k, Math.cos(rad(a)) * 2.78, 0.45, Math.sin(rad(a)) * 2.78, 0.14, 0.36, 0.4, rad(-a), 0);
    living.table("walnut", -0.115, -1.88, 1.95, 0.92, 0.75);
    living.top("table", 0.757, [
      [-1.08, -2.32],
      [0.85, -2.32],
      [0.85, -1.44],
      [-1.08, -1.44],
    ]);
    for (const [x, z, a] of [
      [-0.55, -2.5, 0],
      [0.3, -2.5, 0],
      [-1.3, -1.85, 90],
      [1.07, -1.85, -90],
      [-0.55, -1.27, 180],
      [0.27, -1.27, 180],
    ])
      living.chair(x, z, rad(a), "oak", "walnut");
    living.arc("walnut", 2.52, 3.08, rad(-45), rad(47), 0.08, 0.76);
    living.arc("iron", 2.58, 3.08, rad(-45), rad(47), 0, 0.08);
    living.arc("china", 2.46, 3.1, rad(-46), rad(48), 0.84, 0.05);
    for (let a = -34; a < 47; a += 11.5) living.arc("oak", 2.505, 2.52, rad(a), rad(a + 0.35), 0.1, 0.72);
    living.box("iron", 2.75, 0.88, -0.12, 0.5, 0.02, 0.72);
    living.top("hob", 0.903, [
      [2.51, -0.47],
      [2.99, -0.47],
      [2.99, 0.23],
      [2.51, 0.23],
    ]);
    living.cyl("steel", 2.65, 0.91, -0.28, 0.13, 0.17);
    living.cyl("steel", 2.65, 1.08, -0.28, 0.135, 0.015, 0.12);
    living.cyl("iron", 2.86, 0.91, 0.08, 0.11, 0.05);
    living.box("steel", 2.08, 0.885, 1.75, 0.42, 0.012, 0.5, rad(-40));
    living.cyl("steel", 2.28, 0.89, 1.92, 0.018, 0.28);
    living.box("oak", 2.35, 0.89, -1.35, 0.3, 0.025, 0.42, rad(30));
    for (const [x, z, q] of [
      [2.2, -1.85, 0.09],
      [2.35, -1.68, 0.07],
      [2.6, 1.0, 0.07],
    ])
      living.cyl("china", x, 0.89, z, q * 0.6, 0.1, q);
    living.done();
  }
  {
    const bedrooms = room(5.98, Math.PI / 2); // three rooms, each with its own bath
    // the double room
    bedrooms.box("walnut", -4.55, 0.08, 0.34, 1.22, 0.2, 1.24);
    bedrooms.soft("linen", -4.52, 0.27, 0.34, 1.16, 0.24, 1.16);
    bedrooms.top("bed1", 0.516, [
      [-5.05, -0.2],
      [-3.98, -0.2],
      [-3.98, 0.88],
      [-5.05, 0.88],
    ]);
    bedrooms.box("walnut", -5.15, 0, 0.34, 0.06, 0.8, 1.24);
    for (const z of [0.05, 0.63]) bedrooms.soft("linen", -4.12, 0.5, z, 0.26, 0.13, 0.46);
    bedrooms.box("oak", -3.73, 0, 0.25, 0.34, 2.05, 3.05);
    for (let i = 0; i < 6; i++) bedrooms.box("walnut", -3.91, 0.1, -1.02 + i * 0.51, 0.012, 1.85, 0.012);
    for (const z of [-0.5, 1.12]) {
      bedrooms.box("walnut", -4.12, 0, z, 0.36, 0.45, 0.34);
      bedrooms.lamp(-4.12, z);
    }
    bedrooms.table("walnut", -4.85, -1.08, 0.78, 0.42, 0.74, rad(33));
    bedrooms.box("iron", -4.87, 0.76, -1.13, 0.3, 0.02, 0.2, rad(33));
    bedrooms.chair(-4.6, -0.78, rad(213), "oak");
    bedrooms.box("oak", -2.45, 0, -1.5, 0.75, 0.1, 0.26, rad(-33));
    bedrooms.box("oak", -2.45, 0.28, -1.5, 0.75, 0.03, 0.26, rad(-33));
    bedrooms.basin(-2.3, 0.24);
    bedrooms.wc(-2.2, 0.76, rad(-90));
    bedrooms.shower(-3.2, 1.45);
    bedrooms.box("steel", -2.65, 0, 1.1, 1.05, 1.9, 0.02);
    // the blue room
    bedrooms.box("walnut", 1.45, 0.06, -4.52, 1.24, 0.2, 0.86, rad(30));
    bedrooms.soft("navy", 1.45, 0.25, -4.52, 1.2, 0.24, 0.82, rad(30));
    bedrooms.soft("linen", 1.86, 0.49, -4.76, 0.26, 0.12, 0.56, rad(30));
    bedrooms.box("walnut", 1.17, 0, -3.68, 0.38, 0.45, 0.36, rad(30));
    bedrooms.lamp(1.17, -3.68);
    bedrooms.soft("moss", 2.15, 0, -3.8, 0.9, 0.32, 0.5, rad(22));
    bedrooms.table("walnut", 3.18, -3.95, 0.42, 0.86, 0.74);
    bedrooms.box("iron", 3.22, 0.76, -3.95, 0.2, 0.02, 0.3);
    bedrooms.chair(2.82, -3.95, rad(90), "oak");
    bedrooms.box("oak", 3.25, 0, -2.8, 0.4, 2.05, 1.18);
    bedrooms.box("walnut", 3.045, 0.1, -2.8, 0.012, 1.85, 0.012);
    bedrooms.wc(0.42, -2.22, rad(150));
    bedrooms.basin(0.93, -2.1);
    bedrooms.shower(0.15, -3.45);
    // the guitar room
    bedrooms.box("walnut", 3.07, 0.06, 3.13, 0.76, 0.2, 1.42);
    bedrooms.soft("linen", 3.07, 0.25, 3.13, 0.72, 0.24, 1.38);
    bedrooms.top("bed3", 0.496, [
      [2.74, 2.47],
      [3.4, 2.47],
      [3.4, 3.78],
      [2.74, 3.78],
    ]);
    bedrooms.box("walnut", 3.07, 0, 2.4, 0.76, 0.8, 0.05);
    bedrooms.soft("linen", 3.07, 0.48, 2.62, 0.5, 0.12, 0.26);
    bedrooms.box("walnut", 2.52, 0, 2.72, 0.34, 0.45, 0.34);
    bedrooms.lamp(2.52, 2.72);
    bedrooms.box("oak", 0.55, 0, 4.05, 1.15, 2.05, 0.42, rad(-37));
    bedrooms.box("walnut", 0.68, 0.1, 3.87, 0.012, 1.85, 0.012);
    bedrooms.table("walnut", 1.48, 4.68, 0.8, 0.44, 0.74, rad(-20));
    bedrooms.box("iron", 1.46, 0.76, 4.7, 0.3, 0.02, 0.2, rad(-20));
    bedrooms.chair(1.62, 4.32, rad(-20), "oak");
    bedrooms.basin(1.24, 1.85);
    bedrooms.wc(1.7, 1.48, rad(25));
    bedrooms.shower(2.75, 1.65);
    // balconies: loungers, a ball, a drying rack, a chair
    for (const z of [-1.72, -1.24]) {
      bedrooms.box("oak", -5.66, 0.16, z, 0.84, 0.04, 0.32, rad(8));
      bedrooms.legs("oak", -5.66, z, 0.8, 0.3, 0.16, rad(8), 0.04);
      bedrooms.put(new T.BoxGeometry(0.4, 0.03, 0.32), "oak", -6.18, 0.31, z + 0.07, rad(8), 0, rad(-42));
    }
    bedrooms.put(new T.SphereGeometry(0.17, 20, 14), "linen", 4.05, 0.17, -2.85);
    bedrooms.chair(1.52, 5.62, rad(160), "oak");
    for (const x of [-5.72, -4.95]) bedrooms.box("steel", x, 0, 1.72, 0.02, 0.95, 0.5, rad(-20));
    for (let i = 0; i < 4; i++) bedrooms.box("steel", -5.33, 0.92, 1.54 + i * 0.12, 0.8, 0.012, 0.012, rad(-20));
    for (const [x, k] of /** @type {[number, string][]} */ ([
      [-5.6, "navy"],
      [-5.35, "linen"],
      [-5.1, "moss"],
    ]))
      bedrooms.box(k, x, 0.5, 1.72 + (x + 5.33) * 0.36, 0.2, 0.43, 0.02, rad(-20));
    bedrooms.done();
  }
  return { room, rad };
}
