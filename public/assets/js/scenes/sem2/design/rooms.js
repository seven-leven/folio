// The ground floor by zone, from the plan: painting, clay, paper and drawing, exhibition, store, lobby; the studio in
// the middle with the park path through it; benches outside for parents; artists upstairs.
import * as T from "three";
import { dress, bar, box } from "./parts.js";
import { ART, CRAYONS } from "./art.js";
import { FRAMES } from "../life/drawings.js";
import { KIDS, ROW } from "../life/poses.js";

const cyl = (r, h, x, y, z, n = 14, r2 = r) => dress(new T.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z));

export const BAY = [-90, -30, 30, 90, 150, 210].map((a) => (a * Math.PI) / 180); // lobby, store, exhibition, paper, clay, painting

export const at = (i, s, d) => {
  const a = BAY[i],
    cos = Math.cos(a),
    sin = Math.sin(a);
  return [cos * d - sin * s, sin * d + cos * s];
}; // s along the bay, d out from the middle

export const ZONES = /** @type {[name: string, side: number, along: number, out: number][]} */ ([
  ["Lobby and stair", 0, 0, 4.4],
  ["Store", 1, 0, 5],
  ["Exhibition", 2, 0, 5],
  ["Paper and drawing", 3, 0, 5],
  ["Clay", 4, 0, 5],
  ["Painting", 5, 0, 5],
]);

export const BOARD = [-3.3, -2.25],
  AXIS = Math.atan2(0.565, 0.825);

export const CLASS = /** @type {[radius: number, turns: number[]][]} */ ([
  [1.7, [-30, -7, 16]],
  [2.6, [-27, -11, 5, 21]],
  [3.5, [-19, -7, 5, 17]],
]).flatMap(([r, list], i) =>
  list.map((d, j) => {
    const a = AXIS + (d * Math.PI) / 180;
    return { x: BOARD[0] + Math.cos(a) * r, z: BOARD[1] + Math.sin(a) * r, a, kid: (i * 4 + j) % 5 !== 3 };
  }),
);

export function furnish() {
  const w = [],
    timber = [],
    pots = CRAYONS.map(() => []),
    sheets = [],
    easels = [],
    turnOf = (i) => -BAY[i];
  const put = (i, s, d, ww, h, dd, y = 0, list = w) => {
    const [x, z] = at(i, s, d);
    list.push(box(dd, h, ww, x, y + h / 2, z, turnOf(i)));
  };
  const legs = (i, s, d, ww, h, dd) => {
    for (const a of [-1, 1])
      for (const b of [-1, 1]) put(i, s + a * (ww / 2 - 0.04), d + b * (dd / 2 - 0.04), 0.045, h, 0.045);
  };
  const stool = (i, s, d, h = 0.32) => {
    const [x, z] = at(i, s, d);
    timber.push(cyl(0.15, 0.04, x, h, z));
    for (const [a, b] of [
      [0.09, 0.09],
      [-0.09, 0.09],
      [0, -0.12],
    ])
      w.push(bar([x + a, 0, z + b], [x + a * 0.7, h, z + b * 0.7], 0.026, 0.026));
  };
  const shelf = (i, s, d, ww, h, n) => {
    for (const e of [-1, 1]) put(i, s + (e * ww) / 2, d, 0.035, h, 0.32);
    for (let k = 0; k < n; k++) put(i, s, d, ww, 0.03, 0.32, (k * (h - 0.05)) / (n - 1), timber);
  };
  // painting: three easels, a paint trolley, a drying line
  for (const [side, depth, y] of [
    [-1.05, 4.75, 0.55],
    [0.05, 5.25, 0.62],
    [1.1, 4.7, 0.55],
  ]) {
    const [x, z] = at(5, side, depth),
      outward = [Math.cos(BAY[5]), Math.sin(BAY[5])];
    for (const e of [-1, 1]) {
      const n = [-outward[1] * e, outward[0] * e];
      w.push(bar([x + n[0] * 0.24, 0, z + n[1] * 0.24], [x + n[0] * 0.06, 1.35, z + n[1] * 0.06], 0.03, 0.03));
    }
    w.push(bar([x + outward[0] * 0.4, 0, z + outward[1] * 0.4], [x, 1.3, z], 0.03, 0.03));
    easels.push({
      p: [x - outward[0] * 0.05, y + 0.34, z - outward[1] * 0.05],
      a: Math.atan2(-outward[0], -outward[1]),
      w: 0.6,
      h: 0.68,
      k: easels.length,
    });
  }
  put(5, -0.5, 3.95, 0.5, 0.03, 0.34, 0.5, timber);
  legs(5, -0.5, 3.95, 0.5, 0.5, 0.34);
  for (let k = 0; k < 5; k++) {
    const [x, z] = at(5, -0.68 + k * 0.09, 3.95);
    pots[k].push(cyl(0.035, 0.09, x, 0.53, z, 8));
  }
  // clay: two wheels, shelves of pots, kiln, sink
  for (const s of [-0.7, 0.75]) {
    const [x, z] = at(4, s, 4.75);
    w.push(cyl(0.24, 0.42, x, 0, z), cyl(0.2, 0.03, x, 0.44, z));
    pots[s < 0 ? 2 : 0].push(cyl(0.07, 0.17, x, 0.47, z, 12, 0.11));
    stool(4, s, 4.2, 0.3);
  }
  shelf(4, 1.15, 5.45, 0.9, 1.5, 4);
  for (let k = 0; k < 11; k++) {
    const [x, z] = at(4, 0.8 + (k % 4) * 0.23, 5.45);
    const y = 0.03 + (1 + Math.floor(k / 4)) * 0.483 - (k > 7 ? 0 : 0);
    pots[(k * 5) % 6].push(cyl(0.05 + (k % 3) * 0.015, 0.14 + (k % 2) * 0.07, x, y, z, 10, 0.045 + (k % 2) * 0.035));
  }
  {
    const [x, z] = at(4, -1.05, 5.4);
    w.push(cyl(0.3, 0.95, x, 0, z, 16), cyl(0.33, 0.07, x, 0.95, z, 16));
  }
  // paper and drawing: a low six-sided table, stools, rolls of paper, scissors shelf
  {
    const [x, z] = at(3, 0, 4.9);
    timber.push(cyl(0.78, 0.05, x, 0.46, z, 6));
    for (let side = 0; side < 6; side++) {
      const angle = (side * Math.PI) / 3;
      w.push(
        bar(
          [x + Math.cos(angle) * 0.6, 0, z + Math.sin(angle) * 0.6],
          [x + Math.cos(angle) * 0.55, 0.46, z + Math.sin(angle) * 0.55],
          0.045,
          0.045,
        ),
      );
      if (side !== 4) {
        const X = x + Math.cos(angle + 0.5) * 0.98,
          Z = z + Math.sin(angle + 0.5) * 0.98;
        timber.push(cyl(0.14, 0.27, X, 0, Z));
      }
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.5;
      sheets.push({
        p: [x + Math.cos(a) * 0.48, 0.518, z + Math.sin(a) * 0.48],
        flat: a,
        w: 0.27,
        h: 0.27,
        k: (k * 3) % ART.length,
      });
    }
  }
  for (let k = 0; k < 4; k++) {
    const [x, z] = at(3, 1.32, 4.55 + k * 0.17);
    w.push(cyl(0.06, 0.85 + (k % 2) * 0.2, x, 0, z, 9));
  }
  // exhibition: plinths with what they made, a rail bench
  [
    [-1, 4.6, 0.8],
    [0, 5.2, 1.0],
    [1, 4.6, 0.65],
  ].forEach(([side, depth, h], kind) => {
    put(2, side, depth, 0.42, h, 0.42);
    const [x, z] = at(2, side, depth);
    if (kind === 0) {
      for (let j = 0; j < 3; j++)
        pots[j].push(
          dress(
            new T.BoxGeometry(0.2 - j * 0.05, 0.13, 0.2 - j * 0.05).applyMatrix4(
              new T.Matrix4().makeRotationY(j).setPosition(x, h + 0.07 + j * 0.13, z),
            ),
          ),
        );
    } else if (kind === 1) {
      pots[4].push(dress(new T.TorusGeometry(0.17, 0.05, 6, 16).translate(x, h + 0.24, z)));
      pots[1].push(dress(new T.IcosahedronGeometry(0.075, 1).translate(x, h + 0.24, z)));
    } else {
      pots[3].push(cyl(0.11, 0.34, x, h, z, 8, 0.01));
      pots[0].push(dress(new T.IcosahedronGeometry(0.06, 1).translate(x, h + 0.39, z)));
    }
  });
  // store and lobby
  shelf(1, -0.95, 5.3, 1.1, 2.1, 6);
  shelf(1, 0.95, 5.3, 1.1, 2.1, 6);
  for (let k = 0; k < 16; k++)
    put(
      1,
      (k % 2 ? 0.95 : -0.95) + ((k * 0.37) % 0.8) - 0.4,
      5.3,
      0.16 + (k % 3) * 0.05,
      0.22,
      0.24,
      0.03 + (k % 5) * 0.41,
    );
  put(1, 0.55, 4.0, 1.5, 0.95, 0.5);
  put(1, 0.55, 4.0, 1.62, 0.05, 0.6, 0.95, timber);
  // the classroom: child-size desks and chairs in arcs round the artist's canvas
  for (const { x, z, a: facing, kid } of CLASS) {
    const forward = [Math.cos(facing), Math.sin(facing)],
      across = [-forward[1], forward[0]],
      turn = -facing,
      onDesk = (u, v) => [x + forward[0] * u + across[0] * v, z + forward[1] * u + across[1] * v],
      deskBox = (u, v, y, w1, h1, d1, l) => {
        const [X, Z] = onDesk(u, v);
        l.push(box(w1, h1, d1, X, y, Z, turn));
      };
    deskBox(0, 0, 0.5, 0.4, 0.035, 0.58, timber);
    for (const i of [-0.16, 0.16]) for (const j of [-0.25, 0.25]) deskBox(i, j, 0.24, 0.028, 0.48, 0.028, w);
    deskBox(0.42, 0, 0.3, 0.3, 0.03, 0.32, timber);
    deskBox(0.57, 0, 0.51, 0.025, 0.17, 0.32, timber);
    for (const i of [0.3, 0.56])
      for (const j of [-0.14, 0.14]) deskBox(i, j, i > 0.5 ? 0.24 : 0.145, 0.026, i > 0.5 ? 0.48 : 0.29, 0.026, w);
    if (kid) {
      const [X, Z] = onDesk(0, 0);
      sheets.push({
        p: [X, 0.521, Z],
        flat: facing,
        w: 0.24,
        h: 0.24,
        k: Math.floor(Math.abs(x * 7 + z * 13)) % ART.length,
      });
    }
  }
  // the lobby, closed off as on the plan: glass from the stair bay across to the store, with a door and card reader
  const steel = [],
    glass = [],
    corners = [at(0, -1.8, 4.3), [-1.8, -2.62], [1.15, -2.62], at(1, 1.8, 4.3)],
    TOP = 2.95,
    pane = (a, b, y0, y1) =>
      glass.push(
        dress(
          new T.PlaneGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]), y1 - y0).applyMatrix4(
            new T.Matrix4()
              .makeRotationY(-Math.atan2(b[1] - a[1], b[0] - a[0]))
              .setPosition((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2),
          ),
        ),
      );
  const wall = (start, end, door) => {
    const long = Math.hypot(end[0] - start[0], end[1] - start[1]),
      at2 = (d) => [start[0] + ((end[0] - start[0]) * d) / long, start[1] + ((end[1] - start[1]) * d) / long],
      cuts = [0];
    if (door) cuts.push(door, door + 0.95);
    const from = cuts.at(-1),
      count = Math.max(1, Math.round((long - from) / 0.95));
    for (let k = 1; k <= count; k++) cuts.push(from + ((long - from) * k) / count);
    for (const c of cuts) {
      const p = at2(c);
      steel.push(bar([p[0], 0, p[1]], [p[0], TOP, p[1]], 0.045, 0.045));
    }
    for (const y of [0.03, 2.12, TOP - 0.02]) {
      if (door && y < 1) {
        const p = at2(door),
          q = at2(door + 0.95);
        steel.push(
          bar([start[0], y, start[1]], [p[0], y, p[1]], 0.045, 0.05, [0, 1, 0]),
          bar([q[0], y, q[1]], [end[0], y, end[1]], 0.045, 0.05, [0, 1, 0]),
        );
      } else steel.push(bar([start[0], y, start[1]], [end[0], y, end[1]], 0.045, 0.05, [0, 1, 0]));
    }
    if (door) {
      const h = at2(door),
        ang = Math.atan2(end[1] - start[1], end[0] - start[0]) + 0.6,
        doorEnd = [h[0] + Math.cos(ang) * 0.9, h[1] + Math.sin(ang) * 0.9];
      for (const y of [0.05, 2.06])
        steel.push(bar([h[0], y, h[1]], [doorEnd[0], y, doorEnd[1]], 0.05, 0.06, [0, 1, 0]));
      steel.push(
        bar([doorEnd[0], 0.02, doorEnd[1]], [doorEnd[0], 2.09, doorEnd[1]], 0.05, 0.05),
        bar(
          [h[0] + (doorEnd[0] - h[0]) * 0.88, 0.8, h[1] + (doorEnd[1] - h[1]) * 0.88],
          [h[0] + (doorEnd[0] - h[0]) * 0.88, 1.25, h[1] + (doorEnd[1] - h[1]) * 0.88],
          0.05,
          0.16,
        ),
      );
      const handle = at2(door + 1.12);
      steel.push(box(0.1, 0.2, 0.1, handle[0], 1.12, handle[1]));
      pane(h, doorEnd, 0.05, 2.06);
      pane(start, h, 0, TOP);
      pane(at2(door + 0.95), end, 0, TOP);
      pane(h, at2(door + 0.95), 2.12, TOP);
    } else pane(start, end, 0, TOP);
  };
  wall(corners[0], corners[1]);
  wall(corners[1], corners[2]);
  wall(corners[2], corners[3], 0.35);
  wall(at(0, 1.8, 5.25), at(1, -1.8, 5.25), 0.35);
  // pictures pinned inside and outside the bays, as on the boards
  for (let i = 0; i < 6; i++)
    for (const sign of [-1, 1])
      for (let row = 0; row < 4; row++) {
        if (i === 1 && row > 1) continue;
        const along = 0.26 + (row % 2) * 0.42,
          across = sign * (0.09 + 1.71 * along),
          depth = 6.3 - 0.93 * along,
          long = Math.hypot(0.93, 1.71),
          normal = [(-0.93 * sign) / long, -1.71 / long];
        for (const side of [0, 1]) {
          if (side && (i === 0 || (row + i) % 3 === 0)) continue;
          const off = side ? -0.17 : 0.075, // clear of the wall all along: any nearer and one edge sinks in
            [x, z] = at(i, across + normal[0] * off, depth + normal[1] * off),
            [frontX, frontZ] = at(i, across + normal[0] * (off + 1), depth + normal[1] * (off + 1)),
            facing = side ? -1 : 1;
          const y = 1.15 + Math.floor(row / 2) * 0.66 + ((i * 7 + row * 5) % 3) * 0.09;
          if (!side && (i === 1 || i === 4) && y < 1.7) continue;
          sheets.push({
            p: [x, y, z],
            a: Math.atan2((frontX - x) * facing, (frontZ - z) * facing),
            w: 0.4 + (row % 2) * 0.08,
            h: 0.46,
            k: (i * 3 + row * 2 + (sign > 0 ? 1 : 0) + side * 4) % ART.length,
            tilt: (((i + row * 3) % 5) - 2) * 0.03,
          });
        }
      }
  // benches round the building, for parents
  const benches = [
    [118, 9.2],
    [60, 9.4],
    [20, 9.5],
    [-16, 9.6],
    [172, 9.4],
    [205, 9.5],
    [-55, 10],
    [-122, 10],
  ].map(([angle, radius]) => {
    angle = (angle * Math.PI) / 180;
    const x = Math.cos(angle) * radius,
      z = Math.sin(angle) * radius;
    for (let k = -1; k <= 1; k++)
      timber.push(
        box(0.12, 0.045, 1.7, x + Math.cos(angle) * k * 0.145, 0.43, z + Math.sin(angle) * k * 0.145, -angle),
      );
    for (const k of [0, 1])
      timber.push(
        box(0.035, 0.11, 1.7, x + Math.cos(angle) * 0.25, 0.6 + k * 0.17, z + Math.sin(angle) * 0.25, -angle),
      );
    for (const e of [-0.68, 0.68])
      w.push(
        box(0.42, 0.41, 0.06, x - Math.sin(angle) * e, 0.205, z + Math.cos(angle) * e, -angle),
        box(
          0.045,
          0.45,
          0.06,
          x - Math.sin(angle) * e + Math.cos(angle) * 0.23,
          0.62,
          z + Math.cos(angle) * e + Math.sin(angle) * 0.23,
          -angle,
        ),
      );
    return { x, z, a: angle };
  });
  return { white: w, wood: timber, pots, sheets, easels, benches, steel, glass };
}

export function upstairs() {
  const w = [],
    timber = [],
    desk = (x, z, y, L, D, a) => {
      timber.push(box(L, 0.05, D, x, y + 0.72, z, a));
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          w.push(
            box(
              0.05,
              0.7,
              0.05,
              x + Math.cos(a) * i * (L / 2 - 0.06) + Math.sin(a) * j * (D / 2 - 0.06),
              y + 0.35,
              z - Math.sin(a) * i * (L / 2 - 0.06) + Math.cos(a) * j * (D / 2 - 0.06),
            ),
          );
    };
  // the first floor is in first.js
  // second floor: living and dining under the skylight, a bed and basin in each room
  const LEVEL = 6.3;
  w.push(
    box(1.9, 0.38, 0.8, -1.35, LEVEL + 0.19, -0.75),
    box(1.9, 0.42, 0.18, -1.35, LEVEL + 0.58, -1.08),
    box(0.18, 0.25, 0.8, -2.23, LEVEL + 0.48, -0.75),
    box(0.18, 0.25, 0.8, -0.47, LEVEL + 0.48, -0.75),
  );
  desk(1.45, -0.4, LEVEL, 1.35, 0.7, 0);
  for (const [x, z] of [
    [0.55, -0.4],
    [1.15, -0.95],
    [1.75, -0.95],
  ])
    timber.push(cyl(0.16, 0.44, x, LEVEL, z, 10));
  timber.push(cyl(0.34, 0.32, -1.2, LEVEL, 0.1 - 0.35, 12));
  return { white: w, wood: timber };
}

export const PATH = new T.CatmullRomCurve3(
  [
    [-13, 15],
    [-9, 11.6],
    [-5.6, 8.2],
    [-3.3, 5.4],
    [-1.6, 2.4],
    [0.6, 0.75],
    [3.2, 0.35],
    [6.6, 0],
    [10.5, -0.9],
    [16, -3.2],
    [23, -5],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
);

export { FRAMES, KIDS, ROW };
