// People, children's art, trees and clouds, all drawn here in code. Twelve frames each, so everyone loops.
import { steady } from "../../kit/chance.js";
export const FRAMES = 12,
  CELL = 176;
const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
let rnd = steady(7); // each sheet below starts its own
const TAU = Math.PI * 2,
  INK = "#1d1d1f",
  PAPER = "#fdfcfa",
  sin = (x) => Math.sin(x * TAU),
  cos = (x) => Math.cos(x * TAU),
  hop = (x) => Math.abs(Math.sin(x * TAU));
const knee = (a, b, l1, l2, side) => {
  let dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.hypot(dx, dy) || 1e-4;
  const m = (l1 + l2) * 0.999;
  if (d > m) {
    b = [a[0] + (dx / d) * m, a[1] + (dy / d) * m];
    dx = b[0] - a[0];
    dy = b[1] - a[1];
    d = m;
  }
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [a, [a[0] + (dx / d) * k - (dy / d) * h * side, a[1] + (dy / d) * k + (dx / d) * h * side], b];
};
// a pose: hip, neck, head tilt, feet and hands, in body heights; u is 0 to 1 round the loop
const stand = (o) => ({
  hip: [0, 0.49],
  neck: [0.01, 0.79],
  feet: [
    [-0.06, 0],
    [0.07, 0],
  ],
  hands: [
    [-0.09, 0.45],
    [0.1, 0.45],
  ],
  ...o,
});
const sit = (o) => ({
  hip: [-0.06, 0.29],
  neck: [-0.07, 0.6],
  feet: [
    [0.17, 0],
    [0.22, 0],
  ],
  hands: [
    [0.12, 0.33],
    [0.15, 0.34],
  ],
  ...o,
});
export const POSES = {
  walk: (u) =>
    stand({
      hip: [0, 0.48 + 0.012 * hop(u)],
      feet: [
        [0.17 * sin(u), Math.max(0, 0.07 * cos(u))],
        [-0.17 * sin(u), Math.max(0, -0.07 * cos(u))],
      ],
      hands: [
        [-0.13 * sin(u), 0.46],
        [0.14 * sin(u) + 0.02, 0.46],
      ],
    }),
  lead: (u) =>
    stand({
      hip: [0, 0.48 + 0.01 * hop(u)],
      feet: [
        [0.15 * sin(u), Math.max(0, 0.06 * cos(u))],
        [-0.15 * sin(u), Math.max(0, -0.06 * cos(u))],
      ],
      hands: [
        [-0.12 * sin(u), 0.46],
        [0.22, 0.44],
      ],
    }),
  led: (u) =>
    stand({
      hip: [0, 0.45 + 0.03 * hop(u)],
      feet: [
        [0.15 * sin(u), Math.max(0, 0.1 * cos(u))],
        [-0.15 * sin(u), Math.max(0, -0.1 * cos(u))],
      ],
      hands: [
        [-0.24, 0.93],
        [0.13 * sin(u), 0.5],
      ],
    }),
  paint: (u) =>
    stand({
      neck: [0.03 + 0.012 * sin(u), 0.79],
      feet: [
        [-0.09, 0],
        [0.09, 0],
      ],
      hands: [
        [0.12, 0.5],
        [0.3 + 0.03 * sin(u * 2), 0.76 + 0.13 * sin(u)],
      ],
      brush: 1,
    }),
  tip: (u) =>
    stand({
      hip: [0, 0.5 + 0.035 * hop(u)],
      neck: [0.03, 0.81 + 0.035 * hop(u)],
      feet: [
        [-0.05, 0.03 * hop(u)],
        [0.07, 0.03 * hop(u)],
      ],
      hands: [
        [-0.02, 0.48],
        [0.25 + 0.05 * cos(u), 0.98 + 0.05 * sin(u)],
      ],
      brush: 1,
    }),
  clay: (u) =>
    sit({
      neck: [0.01, 0.6 + 0.008 * sin(u)],
      hands: [
        [0.24 + 0.02 * cos(u), 0.42 + 0.04 * sin(u)],
        [0.31 - 0.02 * cos(u), 0.42 + 0.04 * sin(u)],
      ],
      nod: 0.2,
    }),
  table: (u) =>
    sit({
      neck: [-0.02, 0.6],
      hands: [
        [0.2, 0.43],
        [0.27 + 0.04 * cos(u * 2), 0.43 + 0.012 * sin(u * 2)],
      ],
      brush: 0.6,
      nod: 0.25 * (0.5 + 0.5 * sin(u)),
    }),
  prone: (u) => ({
    hip: [-0.1, 0.075],
    neck: [0.19, 0.17],
    feet: [
      [-0.38 + 0.09 * hop(u / 2), 0.07 + 0.2 * hop(u / 2)],
      [-0.38 + 0.09 * hop(u / 2 + 0.25), 0.07 + 0.2 * hop(u / 2 + 0.25)],
    ],
    hands: [
      [0.32, 0.03],
      [0.44 + 0.05 * cos(u), 0.035],
    ],
    brush: 0.6,
    flip: 1,
  }),
  bench: (u) =>
    sit({
      neck: [-0.09, 0.61 + 0.006 * sin(u)],
      hands: [
        [0.08, 0.34],
        [0.1, 0.34],
      ],
      swing: 0.02 * sin(u),
    }),
  wave: (u) => {
    const up = Math.max(0, sin(u / 2));
    return sit({
      neck: [-0.08, 0.61],
      hands: [
        [0.09, 0.34],
        [0.12 + 0.07 * sin(u * 3) * up, 0.34 + 0.55 * up],
      ],
    });
  },
  phone: (u) =>
    sit({
      neck: [-0.05, 0.6],
      hands: [
        [0.12, 0.44],
        [0.14, 0.45 + 0.012 * hop(u * 2)],
      ],
      nod: 0.35,
      card: 1,
    }),
  clap: (u) =>
    sit({
      hands: [
        [0.17 - 0.05 * hop(u * 2), 0.52],
        [0.17 + 0.05 * hop(u * 2), 0.54],
      ],
    }),
  look: (u) =>
    stand({
      neck: [0.015 * sin(u), 0.79],
      hands: [
        [-0.09, 0.5],
        [0.09 - 0.02 * sin(u), 0.78 * (0.5 + 0.5 * sin(u)) + 0.46 * (0.5 - 0.5 * sin(u))],
      ],
      nod: 0.12 * sin(u),
    }),
  jump: (u) => {
    const h = Math.max(0, sin(u)) * 0.24;
    return {
      hip: [0, 0.46 + h - 0.05 * Math.max(0, -sin(u))],
      neck: [0, 0.77 + h - 0.05 * Math.max(0, -sin(u))],
      feet: [
        [-0.09, h * 0.9],
        [0.09, h * 0.9],
      ],
      hands: [
        [-0.2, 0.62 + h * 1.9],
        [0.2, 0.62 + h * 1.9],
      ],
    };
  },
  run: (u) =>
    stand({
      hip: [0, 0.46 + 0.06 * hop(u)],
      neck: [0.07, 0.76 + 0.06 * hop(u)],
      feet: [
        [0.25 * sin(u), 0.02 + 0.16 * Math.max(0, cos(u))],
        [-0.25 * sin(u), 0.02 + 0.16 * Math.max(0, -cos(u))],
      ],
      hands: [
        [-0.2 * sin(u) + 0.04, 0.6],
        [0.2 * sin(u) + 0.06, 0.6],
      ],
    }),
  kite: (u) =>
    stand({
      neck: [-0.03, 0.79],
      feet: [
        [-0.12, 0],
        [0.09, 0],
      ],
      hands: [
        [0.16 + 0.03 * sin(u), 0.86 + 0.04 * cos(u)],
        [0.12 + 0.04 * sin(u), 0.76 + 0.05 * cos(u)],
      ],
      nod: -0.3,
    }),
  cook: (u) =>
    stand({
      hands: [
        [0.17, 0.56],
        [0.22 + 0.04 * cos(u), 0.58 + 0.02 * sin(u)],
      ],
      nod: 0.2,
    }),
};
export const ROW = Object.fromEntries(Object.keys(POSES).map((k, i) => [k, i])),
  KIDS = Object.keys(POSES).length;
export function people() {
  rnd = steady(1716758050);
  const [page, x] = canvas(FRAMES * CELL, KIDS * 2 * CELL);
  Object.values(POSES).forEach((pose, i) => {
    for (const kid of [0, 1])
      for (let frameNo = 0; frameNo < FRAMES; frameNo++) {
        x.save();
        x.beginPath();
        x.rect(frameNo * CELL, (i + kid * KIDS) * CELL, CELL, CELL);
        x.clip();
        x.translate((frameNo + 0.5) * CELL, (i + kid * KIDS + 0.965) * CELL);
        const METRE = CELL / 1.22;
        x.scale(METRE, -METRE);
        x.lineCap = x.lineJoin = "round";
        const joints = pose(frameNo / FRAMES),
          limbWide = kid ? 0.062 : 0.05,
          OUTLINE = 0.02,
          j = () => (rnd() - 0.5) * 0.007,
          limb = (pts, w) => {
            for (const [col, ww] of [
              [INK, w + OUTLINE * 1.7],
              [PAPER, w],
            ]) {
              x.strokeStyle = col;
              x.lineWidth = ww;
              x.beginPath();
              pts.forEach((q, k) => (k ? x.lineTo(q[0] + j(), q[1] + j()) : x.moveTo(q[0], q[1])));
              x.stroke();
            }
          };
        const bones = kid ? [0.23, 0.23, 0.15, 0.15] : [0.25, 0.25, 0.17, 0.17],
          hip = joints.hip,
          neck = kid ? [joints.neck[0], joints.neck[1] - 0.03] : joints.neck,
          shoulder = [neck[0] + (hip[0] - neck[0]) * 0.1, neck[1] + (hip[1] - neck[1]) * 0.1],
          side = joints.flip ? -1 : 1;
        x.strokeStyle = INK;
        x.lineWidth = 0.011;
        for (let k = 0; k < 5; k++) {
          x.beginPath();
          x.moveTo(-0.2 + k * 0.07, -0.022 + j());
          x.lineTo(-0.07 + k * 0.075, 0.004 + j());
          x.stroke();
        }
        const leg = (q) => {
            const l = knee(hip, q, bones[0], bones[1], side);
            limb(l, limbWide);
            x.strokeStyle = INK;
            x.lineWidth = 0.034;
            x.beginPath();
            x.moveTo(l[2][0], l[2][1] + 0.012);
            x.lineTo(l[2][0] + 0.045, l[2][1] + 0.01);
            x.stroke();
          },
          arm = (q) => limb(knee(shoulder, q, bones[2], bones[3], -1), limbWide * 0.72);
        arm(joints.hands[0]);
        leg(joints.feet[0]);
        leg(joints.feet[1]);
        const dx = neck[0] - hip[0],
          dy = neck[1] - hip[1],
          long = Math.hypot(dx, dy),
          normalX = -dy / long,
          normalY = dx / long,
          chestHalf = kid ? 0.07 : 0.065,
          hipHalf = kid ? 0.1 : 0.068;
        x.beginPath();
        x.moveTo(neck[0] + normalX * chestHalf * 0.75, neck[1] + normalY * chestHalf * 0.75);
        x.quadraticCurveTo(
          neck[0] + normalX * chestHalf * 1.3 - dx * 0.4,
          neck[1] + normalY * chestHalf * 1.3 - dy * 0.4,
          hip[0] + normalX * hipHalf - dx * 0.1,
          hip[1] + normalY * hipHalf - dy * 0.1,
        );
        x.lineTo(hip[0] - normalX * hipHalf - dx * 0.1, hip[1] - normalY * hipHalf - dy * 0.1);
        x.quadraticCurveTo(
          neck[0] - normalX * chestHalf * 1.3 - dx * 0.4,
          neck[1] - normalY * chestHalf * 1.3 - dy * 0.4,
          neck[0] - normalX * chestHalf * 0.75,
          neck[1] - normalY * chestHalf * 0.75,
        );
        x.closePath();
        x.fillStyle = PAPER;
        x.fill();
        x.strokeStyle = INK;
        x.lineWidth = OUTLINE;
        x.stroke();
        x.lineWidth = 0.008;
        for (let k = 1; k < 6; k++) {
          const t = k / 6;
          x.beginPath();
          x.moveTo(hip[0] + dx * t - normalX * hipHalf * 0.75, hip[1] + dy * t - normalY * hipHalf * 0.75);
          x.lineTo(
            hip[0] + dx * (t + 0.09) - normalX * hipHalf * 0.05,
            hip[1] + dy * (t + 0.09) - normalY * hipHalf * 0.05,
          );
          x.stroke();
        }
        arm(joints.hands[1]);
        if (joints.brush) {
          const h = joints.hands[1];
          x.lineWidth = 0.016;
          x.beginPath();
          x.moveTo(h[0] - 0.03, h[1] - 0.03 * joints.brush);
          x.lineTo(h[0] + 0.075, h[1] + 0.06 * joints.brush);
          x.stroke();
        }
        if (joints.card) {
          x.fillStyle = PAPER;
          x.lineWidth = 0.014;
          x.beginPath();
          x.rect(0.13, 0.43, 0.05, 0.085);
          x.fill();
          x.stroke();
        }
        const headRadius = kid ? 0.1 : 0.07,
          nod = joints.nod || 0,
          alongX = dx / long,
          alongY = dy / long,
          headX = neck[0] + alongX * (headRadius + 0.025) + nod * 0.09,
          headY = neck[1] + alongY * (headRadius + 0.025) - Math.abs(nod) * 0.03;
        x.fillStyle = INK;
        x.beginPath();
        x.ellipse(headX, headY, headRadius * 0.93, headRadius, 0, 0, TAU);
        x.fill();
        if (kid) {
          x.strokeStyle = INK;
          x.lineWidth = 0.016;
          for (let k = -2; k <= 2; k++) {
            x.beginPath();
            x.moveTo(headX + k * 0.03, headY + headRadius * 0.8);
            x.lineTo(headX + k * 0.05 + j() * 2, headY + headRadius * 1.28 + j() * 2);
            x.stroke();
          }
        }
        x.restore();
      }
  });
  return page;
}
// what the children make: the only colour in the drawing, and never blue
export const CRAYON = ["#e5483a", "#f6b524", "#f07f2b", "#55a94f", "#e8679d", "#8a4fa3"];
const [RED, YEL, ORA, GRN, PNK, PUR] = CRAYON;
const loop = (cx, cy, r, n = 14, a0 = 0, a1 = TAU, k = 1) =>
  [...Array(n + 1)].map((_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * k];
  });
const zig = (x0, y0, x1, y1, n) => [...Array(n)].map((_, i) => [i % 2 ? x1 : x0, y0 + ((y1 - y0) * i) / (n - 1)]);
const petals = (cx, cy, r, col) =>
  [...Array(6)].map((_, i) => [
    col,
    0.075,
    loop(cx + Math.cos((i * TAU) / 6) * r, cy + Math.sin((i * TAU) / 6) * r, r * 0.5, 8),
  ]);
export const ART = [
  [
    [YEL, 0.1, loop(0.5, 0.55, 0.13)],
    [YEL, 0.13, zig(0.4, 0.45, 0.6, 0.65, 5)],
    ...[...Array(9)].map((_, i) => [
      ORA,
      0.05,
      [
        [0.5 + Math.cos((i * TAU) / 9) * 0.24, 0.55 + Math.sin((i * TAU) / 9) * 0.24],
        [0.5 + Math.cos((i * TAU) / 9) * 0.38, 0.55 + Math.sin((i * TAU) / 9) * 0.38],
      ],
    ]),
    [
      GRN,
      0.09,
      [
        [0.06, 0.08],
        [0.4, 0.13],
        [0.94, 0.07],
      ],
    ],
  ],
  [
    [
      RED,
      0.06,
      [
        [0.22, 0.15],
        [0.22, 0.5],
        [0.78, 0.5],
        [0.78, 0.15],
        [0.22, 0.15],
      ],
    ],
    [ORA, 0.1, zig(0.3, 0.2, 0.7, 0.44, 6)],
    [
      PUR,
      0.07,
      [
        [0.14, 0.5],
        [0.5, 0.85],
        [0.86, 0.5],
        [0.14, 0.5],
      ],
    ],
    [YEL, 0.08, zig(0.44, 0.18, 0.55, 0.34, 4)],
    [GRN, 0.08, zig(0.04, 0.04, 0.96, 0.1, 3)],
  ],
  [
    [
      GRN,
      0.05,
      [
        [0.5, 0.05],
        [0.47, 0.3],
        [0.5, 0.5],
      ],
    ],
    [GRN, 0.06, loop(0.35, 0.24, 0.1, 8, 0, 3)],
    ...petals(0.5, 0.66, 0.17, PNK),
    [YEL, 0.13, loop(0.5, 0.66, 0.04, 6)],
  ],
  [RED, ORA, YEL, GRN, PUR].map((c, i) => [c, 0.075, loop(0.5, 0.18, 0.42 - i * 0.07, 14, Math.PI, 0, 1.5)]),
  [
    [ORA, 0.07, loop(0.45, 0.5, 0.25, 16, 0, TAU, 0.62)],
    [YEL, 0.1, zig(0.28, 0.42, 0.62, 0.58, 5)],
    [
      ORA,
      0.07,
      [
        [0.68, 0.5],
        [0.9, 0.68],
        [0.88, 0.32],
        [0.68, 0.5],
      ],
    ],
    [
      RED,
      0.07,
      [
        [0.3, 0.55],
        [0.3, 0.56],
      ],
    ],
    [
      GRN,
      0.04,
      [
        [0.1, 0.05],
        [0.16, 0.2],
        [0.1, 0.32],
      ],
    ],
    [
      GRN,
      0.04,
      [
        [0.2, 0.05],
        [0.26, 0.16],
        [0.2, 0.26],
      ],
    ],
  ],
  [
    [PUR, 0.08, loop(0.5, 0.45, 0.26)],
    [PNK, 0.12, zig(0.32, 0.3, 0.68, 0.6, 6)],
    [YEL, 0.1, loop(0.4, 0.53, 0.04, 6)],
    [YEL, 0.1, loop(0.6, 0.53, 0.04, 6)],
    [
      RED,
      0.05,
      [
        [0.36, 0.36],
        [0.44, 0.31],
        [0.52, 0.37],
        [0.6, 0.31],
        [0.66, 0.37],
      ],
    ],
    [
      GRN,
      0.06,
      [
        [0.32, 0.68],
        [0.22, 0.88],
      ],
    ],
    [
      GRN,
      0.06,
      [
        [0.68, 0.68],
        [0.78, 0.88],
      ],
    ],
  ],
  [
    [ORA, 0.09, zig(0.44, 0.05, 0.56, 0.45, 5)],
    [GRN, 0.13, loop(0.5, 0.65, 0.2)],
    [GRN, 0.15, zig(0.36, 0.55, 0.64, 0.75, 5)],
    [
      RED,
      0.1,
      [
        [0.4, 0.7],
        [0.41, 0.7],
      ],
    ],
    [
      RED,
      0.1,
      [
        [0.6, 0.62],
        [0.61, 0.62],
      ],
    ],
    [
      RED,
      0.1,
      [
        [0.5, 0.82],
        [0.51, 0.82],
      ],
    ],
  ],
  [
    [RED, 0.06, loop(0.35, 0.62, 0.12)],
    [
      RED,
      0.06,
      [
        [0.35, 0.5],
        [0.35, 0.25],
        [0.25, 0.08],
      ],
    ],
    [
      RED,
      0.06,
      [
        [0.35, 0.25],
        [0.45, 0.08],
      ],
    ],
    [
      RED,
      0.05,
      [
        [0.2, 0.4],
        [0.35, 0.42],
        [0.55, 0.36],
      ],
    ],
    [GRN, 0.06, loop(0.7, 0.45, 0.09)],
    [
      GRN,
      0.06,
      [
        [0.7, 0.36],
        [0.7, 0.2],
        [0.63, 0.08],
      ],
    ],
    [
      GRN,
      0.06,
      [
        [0.7, 0.2],
        [0.77, 0.08],
      ],
    ],
    [
      GRN,
      0.05,
      [
        [0.55, 0.36],
        [0.7, 0.3],
        [0.84, 0.38],
      ],
    ],
    [YEL, 0.1, loop(0.85, 0.85, 0.06, 8)],
  ],
];
const scribble = (x, list, done, wide, high) => {
  const total = list.reduce((a, s) => a + s[2].length, 0);
  let left = done * total;
  x.lineCap = x.lineJoin = "round";
  for (const [col, w, pts] of list) {
    if (left <= 0) break;
    const drawn = Math.min(pts.length, Math.ceil(left));
    left -= pts.length;
    for (let pass = 0; pass < 2; pass++) {
      x.strokeStyle = col;
      x.globalAlpha = pass ? 0.55 : 0.92;
      x.lineWidth = w * high * (pass ? 1.25 : 0.85);
      x.beginPath();
      pts.slice(0, drawn).forEach((p, i) => {
        const X = (p[0] + (rnd() - 0.5) * 0.018) * wide,
          Y = (1 - p[1] + (rnd() - 0.5) * 0.018) * high;
        if (i) x.lineTo(X, Y);
        else x.moveTo(X, Y);
      });
      if (drawn === 1) x.lineTo(pts[0][0] * wide + 1, (1 - pts[0][1]) * high);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
};
export function art() {
  rnd = steady(7);
  const CELL_SIZE = 128,
    [page, x] = canvas(FRAMES * CELL_SIZE, ART.length * CELL_SIZE);
  x.fillStyle = "#fffefb";
  x.fillRect(0, 0, page.width, page.height);
  ART.forEach((a, i) => {
    for (let f = 0; f < FRAMES; f++) {
      x.save();
      x.beginPath();
      x.rect(f * CELL_SIZE, i * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      x.clip();
      x.translate(f * CELL_SIZE, i * CELL_SIZE);
      scribble(x, a, Math.min(1, f / 9), CELL_SIZE, CELL_SIZE);
      x.restore();
    }
  });
  return page;
}
/** The long scroll on the studio floor, filled in by the children lying round it */
export function scroll() {
  rnd = steady(4549740);
  const WIDE = 768,
    HIGH = 168,
    [page, x] = canvas(WIDE, HIGH * FRAMES);
  x.fillStyle = "#fffefb";
  x.fillRect(0, 0, WIDE, page.height);
  const parts = [2, 0, 5, 3, 4, 7].flatMap((k, i) =>
    ART[k].map(([col, w, p]) => [col, w, p.map(([a, b]) => [(i + 0.08 + a * 0.84) / 6, 0.05 + b * 0.9])]),
  );
  const mixd = parts
    .map((p, i) => [p, (i * 0.37) % 1])
    .sort((a, b) => a[1] - b[1])
    .map((p) => p[0]);
  for (let f = 0; f < FRAMES; f++) {
    x.save();
    x.beginPath();
    x.rect(0, f * HIGH, WIDE, HIGH);
    x.clip();
    x.translate(0, f * HIGH);
    scribble(x, mixd, Math.min(1, f / 10), WIDE, HIGH);
    x.restore();
  }
  return page;
}
/** Six pen trees and three clouds, one row */
export function park() {
  rnd = steady(825066084);
  const CELL_SIZE = 512,
    [page, x] = canvas(CELL_SIZE * 6, CELL_SIZE);
  x.lineCap = x.lineJoin = "round";
  for (let i = 0; i < 6; i++) {
    x.save();
    x.translate(i * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE);
    x.scale(CELL_SIZE, -CELL_SIZE);
    x.strokeStyle = INK;
    x.fillStyle = PAPER;
    if (i < 3) {
      // rain trees and figs: scribbled crowns
      const blobs = [...Array(9 + i)].map((_, k) => {
        const a = (k / (9 + i)) * TAU;
        return [Math.cos(a) * (0.27 + rnd() * 0.05), 0.66 + Math.sin(a) * (0.16 + rnd() * 0.04), 0.1 + rnd() * 0.045];
      });
      x.lineWidth = 0.05;
      for (const col of [INK, PAPER]) {
        x.strokeStyle = col;
        x.lineWidth = col === INK ? 0.05 : 0.037;
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(0.02, 0.25, -0.01, 0.42);
        x.moveTo(0, 0.34);
        x.lineTo(0.13, 0.55);
        x.moveTo(0, 0.38);
        x.lineTo(-0.12, 0.56);
        x.stroke();
      }
      x.beginPath();
      x.ellipse(0, 0.66, 0.31, 0.2, 0, 0, TAU);
      x.fill();
      for (const [a, b, r] of blobs) {
        x.beginPath();
        x.arc(a, b, r, 0, TAU);
        x.fill();
      }
      x.strokeStyle = INK;
      x.lineWidth = 0.0065;
      for (const [a, b, r] of blobs) {
        const angle = Math.atan2(b - 0.66, a);
        x.beginPath();
        for (let k = 0; k <= 60; k++) {
          const t = angle - 1.4 + (k / 60) * 2.8,
            q = r * (0.94 + 0.15 * Math.abs(Math.sin(k * 0.262 + a * 9)));
          x.lineTo(a + Math.cos(t) * q, b + Math.sin(t) * q);
        }
        x.stroke();
      }
      x.lineWidth = 0.005;
      for (let k = 0; k < 120; k++) {
        const a = rnd() * TAU,
          r = Math.sqrt(rnd()) * 0.3,
          X = Math.cos(a) * r,
          Y = 0.63 + Math.sin(a) * r * 0.62;
        if (Y > 0.72 && rnd() < 0.75) continue;
        x.beginPath();
        x.moveTo(X, Y);
        x.quadraticCurveTo(X + 0.014, Y + 0.02, X + 0.03, Y + 0.004);
        x.stroke();
      }
      for (let k = 0; k < 12; k++) {
        x.beginPath();
        x.moveTo(-0.012 + rnd() * 0.02, 0.03 + k * 0.03);
        x.lineTo(0.016, 0.045 + k * 0.03);
        x.stroke();
      }
    } else if (i === 3) {
      // coconut palm
      for (const col of [INK, PAPER]) {
        x.strokeStyle = col;
        x.lineWidth = col === INK ? 0.036 : 0.024;
        x.beginPath();
        x.moveTo(0, 0);
        x.quadraticCurveTo(0.06, 0.4, 0.02, 0.74);
        x.stroke();
      }
      x.strokeStyle = INK;
      x.lineWidth = 0.005;
      for (let k = 1; k < 24; k++) {
        const t = k / 24,
          X = 2 * (1 - t) * t * 0.06 + t * t * 0.02,
          Y = 2 * (1 - t) * t * 0.4 + t * t * 0.74;
        x.beginPath();
        x.moveTo(X - 0.013, Y);
        x.lineTo(X + 0.013, Y + 0.006);
        x.stroke();
      }
      for (let branch = 0; branch < 10; branch++) {
        const angle = -0.45 + (branch / 9) * (Math.PI + 0.9),
          dx = Math.cos(angle),
          dy = Math.sin(angle),
          tip = [0.02 + dx * 0.33, 0.74 + dy * 0.2 - 0.1],
          bend = [0.02 + dx * 0.17, 0.79 + dy * 0.17],
          onBranch = (t) =>
            [0, 1].map((q) => (1 - t) ** 2 * [0.02, 0.74][q] + 2 * (1 - t) * t * bend[q] + t * t * tip[q]);
        x.lineWidth = 0.008;
        x.beginPath();
        for (let t = 0; t <= 1.001; t += 0.1) x.lineTo(...onBranch(t));
        x.stroke();
        x.lineWidth = 0.004;
        for (let t = 0.12; t < 1; t += 0.085) {
          const p = onBranch(t),
            g = 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12));
          for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(...p);
            x.lineTo(p[0] + dx * 0.025 + s * 0.02, p[1] - g);
            x.stroke();
          }
        }
      }
    } else {
      x.lineWidth = 0.011;
      const puffs = 5 + (i % 2),
        pts = [];
      for (let k = 0; k < puffs; k++)
        pts.push([
          -0.32 + (k / (puffs - 1)) * 0.64,
          0.42 + Math.sin((k / (puffs - 1)) * Math.PI) * 0.12,
          0.09 + Math.sin((k / (puffs - 1)) * Math.PI) * 0.06,
        ]);
      x.beginPath();
      for (const [a, b, r] of pts) {
        x.moveTo(a + r, b);
        x.arc(a, b, r, 0, TAU);
      }
      x.fill();
      x.fillRect(-0.34, 0.33, 0.68, 0.12);
      pts.forEach(([a, b, r], k) => {
        x.beginPath();
        x.arc(
          a,
          b,
          r * 0.98,
          k === 0 ? Math.PI * 1.45 : Math.PI * 0.88,
          k === puffs - 1 ? -Math.PI * 0.45 : Math.PI * 0.14,
          true,
        );
        x.stroke();
      });
      x.beginPath();
      x.moveTo(-0.36, 0.335);
      x.lineTo(0.3, 0.33);
      x.stroke();
    }
    x.restore();
  }
  return page;
}
