/** How Semester 2's people stand, sit, wave and paint. A pose gives the joints, from 0 to 1 round its loop. */
import { sin, cos, hop } from "./drawings.js";

export const knee = (a, b, l1, l2, side) => {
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
