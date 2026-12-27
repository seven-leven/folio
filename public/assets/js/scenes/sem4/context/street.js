/**
 * Across the road in Kendhikulhudhoo, after the street sketches on Board 5: low rendered or coral-stone houses
 * under corrugated roofs, garden walls between them with green behind, and net seats (joali) out in front.
 */
import * as T from "three";
import { board, random } from "../look/board.js";

const WHITE = "#fbfbfa";
const GREY = "#dde2e2";
const WOOD = "#e3c4ae";
const SEA = "#b5dad6";
const LEMON = "#f1e6c2";
const ROSE = "#efcfc3";
const MINT = "#cfe2cf";
const CORAL = "#ebe4d8";
const RUST = "#dcae9d";
const TEAL = "#8fbcb9";
const ZINC = "#ccd5d7";
const LEAF = "#a9c8ae";

// left, width, eaves (or the wall's top), kind, wall, roof or trim, openings (door, window or gate, from the left)
const PLOTS =
  /** @type {[x: number, w: number, h: number, kind: string, wall: string, trim: string, openings: string][]} */ ([
    [-18.6, 5.1, 2.6, "eaves", LEMON, TEAL, "wdw"],
    [-13.2, 4.7, 2.6, "gable", SEA, RUST, "wdw"],
    [-8.5, 3.2, 1.6, "yard", CORAL, WHITE, "g"],
    [-5.2, 5, 2.55, "eaves", ROSE, ZINC, "wwd"],
    [-0.2, 2.8, 1.65, "yard", GREY, WHITE, "  g"],
    [2.7, 4.8, 2.65, "gable", LEMON, TEAL, "dww"],
    [7.6, 3.1, 1.6, "yard", CORAL, WHITE, "g  "],
    [10.8, 4.8, 2.6, "eaves", MINT, RUST, "wdw"],
    [15.7, 4.7, 2.6, "gable", ROSE, ZINC, "wdw"],
  ]).map(([x, w, h, kind, wall, trim, open]) => ({ x, w, h, kind, wall, trim, open }));
const FRONT = -12.93;
const BACK = -17.9;
const RISE = 1.2;
const OVER = 0.32; // how far the roofs run out past the walls

const bays = ({ x, w, open }) => [...open].map((what, i) => [what, x + (w * (i + 0.5)) / open.length]);

/** The windows with somebody home: [left, right, sill, head]. */
export const LIT = PLOTS.flatMap((plot, n) =>
  bays(plot)
    .filter(([what], i) => what === "w" && (n + i) % 4 !== 2)
    .map(([, c]) => [c - 0.44, c + 0.44, 1.0, 1.94]),
).slice(0, 10);

/** The street front as drawings: [walls, roofs], each a list of [geometry, texture]. The roofs are for the section. */
export function neighbours(fine) {
  const sheets = (of) =>
    [
      [-19, -2],
      [-2, 21],
    ].map(([a, b]) =>
      board([a, 0, b, 4.4], fine, (p) => {
        const mine = PLOTS.filter((o) => o.x - 0.6 < b && o.x + o.w + 0.6 > a);
        for (const plot of mine) of(p, plot, random(Math.round(plot.x * 10) + 900));
      }),
    );
  return [sheets(front), sheets(roof)];
}

/** Loose pen work: every line goes over twice and never quite meets its corner. */
function hand(board, rnd) {
  const j = (k = 0.03) => (rnd() - 0.5) * k;
  const sketch = (pts, w = 0.014) => {
    for (const k of [0, 1])
      for (let i = 1; i < pts.length; i++) {
        const [[a, b], [c, d]] = [pts[i - 1], pts[i]];
        const l = Math.hypot(c - a, d - b) || 1;
        const [u, v] = [((c - a) / l) * 0.035, ((d - b) / l) * 0.035];
        const mid = [(a + c) / 2 + j(0.04), (b + d) / 2 + j(0.04)];
        board.curve([[a - u + j(), b - v + j()], mid, [c + u + j(), d + v + j()]], k ? w * 0.5 : w);
      }
  };
  const shape = (pts, fill, w = 0.013) => {
    board.line(pts, 0, fill);
    if (w) sketch([...pts, pts[0]], w);
  };
  const block = (x, y, w, h, fill, pen) =>
    shape(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      fill,
      pen,
    );
  const stroke = (a, b, c, d, w = 0.008) =>
    sketch(
      [
        [a, b],
        [c, d],
      ],
      w,
    );
  return { j, sketch, shape, block, stroke };
}

/** Coral stone: loose rounded lumps, fitted by eye. */
function stones(p, rnd, x0, x1, y0, y1, few) {
  for (let y = y0 + 0.13; y < y1 - 0.06; y += 0.2)
    for (let x = x0 + 0.12 + 0.12 * rnd(); x < x1 - 0.1; x += 0.24 + 0.1 * rnd())
      if (rnd() > few) p.oval(x, y + 0.05 * (rnd() - 0.5), 0.09 + 0.03 * rnd(), 0.065 + 0.02 * rnd(), null, 0.007);
}

/** Pierced blocks, the ones over every door and along every garden wall. */
function pierced(board, x, y, across, up, size, fill) {
  for (let i = 0; i < across; i++)
    for (let k = 0; k < up; k++) {
      const [u, v, s] = [x + i * size, y + k * size, size];
      board.box(u, v, s, s, fill, 0, 0.006);
      board.curve(
        [
          [u + s / 2, v + s * 0.12],
          [u + s * 0.88, v + s / 2],
          [u + s / 2, v + s * 0.88],
          [u + s * 0.12, v + s / 2],
          [u + s / 2, v + s * 0.12],
        ],
        0.007,
        "#9fb4b3",
      ); // prettier-ignore
    }
}

function front(board, plot, rnd) {
  const { x, w, h, kind, wall, trim } = plot;
  const { j, block, shape, stroke } = hand(board, rnd);
  if (kind === "yard") {
    block(x, 0, w, h, wall, 0.014);
    if (wall === CORAL) stones(board, rnd, x, x + w, 0.05, h - 0.1, 0.15);
    else {
      // plain blockwork with a pierced band
      for (let y = 0.2; y < h - 0.5; y += 0.2) {
        stroke(x, y, x + w, y, 0.005);
        for (let u = x + (Math.round(y / 0.2) % 2 ? 0.2 : 0.4); u < x + w; u += 0.4) stroke(u, y, u, y + 0.2, 0.005);
      }
      pierced(board, x + 0.15, h - 0.44, Math.floor((w - 0.3) / 0.3), 1, 0.3, WHITE);
    }
    block(x - 0.03, h - 0.07, w + 0.06, 0.13, trim, 0.012);
    for (const [what, c] of bays(plot)) {
      if (what !== "g") continue;
      for (const s of [-1, 1]) block(c + s * 0.62 - 0.14, 0, 0.28, h + 0.3, WHITE, 0.013);
      block(c - 0.48, 0.06, 0.96, h - 0.12, TEAL, 0.013);
      stroke(c, 0.1, c, h - 0.1, 0.01);
      for (const s of [-0.24, 0.24]) stroke(c + s, 0.2, c + s, h - 0.25, 0.006);
    }
    return;
  }
  block(x, 0, w, h, wall, 0.017);
  if (kind === "gable") {
    shape(
      [
        [x, h],
        [x + w, h],
        [x + w / 2, h + RISE],
      ],
      wall,
      0.015,
    );
    pierced(board, x + w / 2 - 0.36, h + 0.2, 3, 2, 0.24, WHITE);
  }
  block(x, 0, w, 0.42, trim, 0.01); // the painted skirting
  // render worn off in places, down to the coral
  for (const [u, v] of [
    [0.02, 0.6],
    [w - 0.75, h - 0.6],
  ])
    stones(board, rnd, x + u, x + u + 0.7, v, v + 0.5, 0.35);
  for (const [what, bayX] of bays(plot)) {
    if (what === "d") {
      block(bayX - 0.45, 0, 0.9, 2.05, WHITE, 0.012);
      block(bayX - 0.38, 0, 0.76, 1.98, WOOD, 0.012);
      stroke(bayX, 0.08, bayX, 1.92);
      for (const [a, b] of [
        [0.2, 0.7],
        [0.95, 0.8],
      ])
        for (const s of [-0.31, 0.07]) board.box(bayX + s, a, 0.24, b, null, 0, 0.006);
      board.oval(bayX + 0.06, 0.95, 0.02, 0.02, WHITE, 0.006);
      block(bayX - 0.62, 0, 1.24, 0.1, GREY, 0.01);
    } else {
      // timber shutters, folded back
      block(bayX - 0.44, 1, 0.88, 0.94, WHITE, 0.012);
      stroke(bayX, 1, bayX, 1.94, 0.01);
      for (const s of [-0.66, 0.44]) {
        block(bayX + s, 0.98, 0.22, 0.98, trim === ZINC ? TEAL : trim, 0.011);
        for (let y = 1.08; y < 1.9; y += 0.09) stroke(bayX + s + 0.03, y, bayX + s + 0.19, y, 0.004);
      }
      block(bayX - 0.5, 0.92, 1, 0.07, WHITE, 0.01);
    }
    pierced(board, bayX - 0.36, 2.12, 3, 1, 0.24, WHITE);
  }
  // rain pipe to the ground, as in the sketch
  block(x + w - 0.13, 0.12, 0.08, h - 0.1, WHITE, 0.008);
  block(x + w - 0.14, 0.04, 0.18, 0.1, "#a8d4e2", 0.008);
  for (let u = 0.1; u < w - 0.2; u += 0.09 + 0.05 * rnd())
    if (Math.sin(u * 2.3 + x) > -0.1) stroke(x + u, h - 0.05, x + u - 0.08 + j(), h - 0.16 - 0.08 * rnd(), 0.005);
}

function roof(board, { x, w, h, kind, trim }, rnd) {
  const { shape, stroke, sketch } = hand(board, rnd);
  if (kind === "yard") {
    // what grows over the wall
    for (let i = 0; i < 9; i++) {
      const [u, v, s] = [x + 0.3 + rnd() * (w - 0.6), h + 0.1 + 0.55 * rnd(), 0.3 + 0.22 * rnd()];
      const lump = [];
      for (let k = 0; k <= 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const r = s * (0.86 + 0.14 * Math.cos(k * 2.6 + i));
        lump.push([u + r * Math.cos(a), v + r * 0.82 * Math.sin(a)]);
      }
      board.curve(lump, 0.011, i % 3 ? LEAF : "#bfd6bf");
      for (let k = 0; k < 5; k++) board.oval(u + s * (rnd() - 0.5), v + s * (rnd() - 0.5), 0.05, 0.028, null, 0.006);
    }
    return;
  }
  if (kind === "gable") {
    const top = [x + w / 2, h + RISE + 0.06];
    for (const s of [-1, 1]) {
      const end = [x + w / 2 + s * (w / 2 + OVER), h - 0.1];
      shape([top, end, [end[0], end[1] - 0.11], [top[0], top[1] - 0.12]], trim, 0.012);
    }
    return;
  }
  const [left, right, y] = [x - OVER, x + w + OVER, h - 0.12];
  shape(
    [
      [left, y],
      [right, y],
      [right, h + RISE],
      [left, h + RISE],
    ],
    trim,
    0.014,
  );
  for (let u = left + 0.12; u < right; u += 0.13) stroke(u, y, u, h + RISE, 0.005);
  sketch(
    [
      [left, y + 0.68],
      [right, y + 0.68],
    ],
    0.007,
  );
  shape(
    [
      [left, y - 0.09],
      [right, y - 0.09],
      [right, y],
      [left, y],
    ],
    WHITE,
    0.009,
  ); // the gutter
}

/** The same street with some depth, for the view from outside. Returns [material, how strong] for each part. */
export function street({ scene, flat, pen, inkDark }) {
  const parts = [];
  const mesh = (corners, faces, colour) => {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(corners.flat(), 3));
    geometry.setIndex(faces.flat());
    const solid = { depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 };
    const m = new T.Mesh(geometry, flat(new T.Color(colour).lerp(new T.Color(0xfdfaf2), 0.35), 1, solid));
    m.renderOrder = 0.5;
    scene.add(m);
    parts.push([m.material, 1]);
  };
  const edgeLines = [];
  const fine = [];
  const box = (x0, x1, y1, z0, z1, colour, caps) => {
    const corners = [0, y1].flatMap((y) => [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
    ]); // prettier-ignore
    const sides = [
      [0, 1, 5, 0, 5, 4],
      [1, 2, 6, 1, 6, 5],
      [3, 0, 4, 3, 4, 7],
    ]; // prettier-ignore
    if (caps) sides.push([4, 5, 6, 4, 6, 7], [2, 3, 7, 2, 7, 6]);
    mesh(corners, sides, colour);
    for (let i = 0; i < 4; i++)
      edgeLines.push(...corners[i + 4], ...corners[((i + 1) % 4) + 4], ...corners[i], ...corners[i + 4]);
  };
  for (const { x, w, h, kind, wall, trim } of PLOTS) {
    if (x < -14 || x > 20) continue;
    if (kind === "yard") {
      box(x, x + w, h, FRONT - 0.15, FRONT, wall, true);
      box(x, x + w, h, BACK, BACK + 0.15, wall, true);
      continue;
    }
    box(x, x + w, h, BACK, FRONT, wall);
    // two slopes and the ribs down them; `at` places a point by (along the ridge, out from it, height)
    const long = kind === "eaves";
    const [half, start, end] = long
      ? [(FRONT - BACK) / 2, x - OVER, x + w + OVER]
      : [w / 2, BACK - OVER, FRONT + OVER * 0.7];
    const mid = long ? (FRONT + BACK) / 2 : x + w / 2;
    const at = (t, out, y) => (long ? [t, y, mid + out] : [mid + out, y, t]);
    const top = h + RISE + 0.04;
    const low = h - (RISE * OVER) / half + 0.04;
    const reach = half + OVER;
    mesh(
      [
        at(start, 0, top),
        at(end, 0, top),
        at(end, reach, low),
        at(start, reach, low),
        at(end, -reach, low),
        at(start, -reach, low),
      ],
      [
        [0, 1, 2, 0, 2, 3],
        [0, 1, 4, 0, 4, 5],
      ],
      trim,
    );
    if (long)
      for (const u of [x, x + w])
        mesh(
          [
            [u, h, BACK],
            [u, h, FRONT],
            [u, h + RISE, mid],
          ],
          [[0, 1, 2]],
          wall,
        ); // prettier-ignore
    edgeLines.push(...at(start, 0, top), ...at(end, 0, top));
    for (const s of [-1, 1]) {
      edgeLines.push(...at(start, s * reach, low), ...at(end, s * reach, low));
      for (const t of [start, end]) edgeLines.push(...at(t, 0, top), ...at(t, s * reach, low));
      for (let t = start + 0.22; t < end - 0.1; t += 0.22) fine.push(...at(t, 0, top), ...at(t, s * reach, low));
    }
  }
  // net seats against the walls: a steel frame, a sloping back and the net tied across it
  const railLines = [];
  for (const [x, seats] of [
    [-6.9, 3],
    [1.2, 2],
    [9.7, 3],
  ]) {
    const [z0, z1] = [-12.8, -12.2];
    const wide = seats * 0.6;
    for (let i = 0; i <= seats; i++) {
      const barX = x - wide / 2 + i * 0.6;
      railLines.push(
        barX,
        0,
        z1,
        barX,
        0.42,
        z1,
        barX,
        0.42,
        z1,
        barX,
        0.36,
        z0 + 0.12,
        barX,
        0.36,
        z0 + 0.12,
        barX,
        0.95,
        z0,
        barX,
        0,
        z0,
        barX,
        0.95,
        z0,
      ); // prettier-ignore
    }
    const [left, right] = [x - wide / 2, x + wide / 2];
    for (const [y, z] of [
      [0.42, z1],
      [0.36, z0 + 0.12],
      [0.95, z0],
      [0.08, z1],
      [0.08, z0],
    ])
      railLines.push(left, y, z, right, y, z); // prettier-ignore
    for (let u = left; u < right - 0.05; u += 0.12)
      for (const k of [0, 0.12]) {
        railLines.push(u + k, 0.42, z1, u + 0.12 - k, 0.36, z0 + 0.12);
        railLines.push(u + k, 0.36, z0 + 0.12, u + 0.12 - k, 0.95, z0);
      }
  }
  const lines = [pen(edgeLines, inkDark, 1.1), pen(fine, inkDark, 0.5), pen(railLines, inkDark, 0.7)];
  parts.push([lines[0].material, 1], [lines[1].material, 0.5], [lines[2].material, 0.9]);
  return parts;
}
