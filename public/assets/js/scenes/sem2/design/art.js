/** What the children make: paintings, and the long scroll. */
import { steady } from "../../kit/chance.js";
import { TAU, FRAMES, canvas } from "../life/drawings.js";

let rnd = steady(7); // each sheet below starts its own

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
    .sort((a, b) => +a[1] - +b[1])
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
