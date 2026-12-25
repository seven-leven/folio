/** Semester 4's section, furnished: rooms, lamps, planters, vine and string lights, drawn here in metres. */
import { CEILING } from "./sem4-roof.js";
import * as T from "three";

const INK = "#4f6765";
const WHITE = "#fbfbfa";
const PINK = "#f0dbd2";
const ROSE = "#e6bcae";
const AQUA = "#c4e4e7";
const GREY = "#dde2e2";
const WOOD = "#ecd3c3";
const SAGE = "#bcd0c2";

/** A picture of part of the section, drawn in metres with y up: [left, bottom, right, top]. */
export function board([x0, y0, x1, y1], fine, draw) {
  const c = document.createElement("canvas");
  c.width = Math.round((x1 - x0) * fine);
  c.height = Math.round((y1 - y0) * fine);
  const g = c.getContext("2d");
  g.setTransform(fine, 0, 0, -fine, -x0 * fine, y1 * fine);
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = INK;
  const pen = (w = 0.011) => {
    g.lineWidth = w;
    g.stroke();
  };
  const p = {
    g,
    pen,
    // a rounded box from its lower left corner
    box(x, y, w, h, fill = WHITE, r = 0.012, w_ = 0.011) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (w_) pen(w_);
    },
    oval(x, y, a, b = a, fill = null, w_ = 0.011) {
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (w_) pen(w_);
    },
    line(pts, w_ = 0.011, fill = null) {
      g.beginPath();
      pts.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q));
      if (fill) {
        g.closePath();
        g.fillStyle = fill;
        g.fill();
      }
      if (w_) pen(w_);
    },
    // a soft line through points
    curve(pts, w_ = 0.011, fill = null, close = false) {
      g.beginPath();
      g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        const last = i === pts.length - 2;
        g.quadraticCurveTo(a[0], a[1], last ? b[0] : (a[0] + b[0]) / 2, last ? b[1] : (a[1] + b[1]) / 2);
      }
      if (close) g.closePath();
      if (fill) {
        g.fillStyle = fill;
        g.fill();
      }
      if (w_) pen(w_);
    },
    lamp(x, y, s = 1, shade = AQUA) {
      p.oval(x, y + 0.012 * s, 0.055 * s, 0.012 * s, WHITE);
      p.curve(
        [
          [x - 0.012 * s, y + 0.02 * s],
          [x - 0.05 * s, y + 0.07 * s],
          [x - 0.012 * s, y + 0.13 * s],
          [x + 0.012 * s, y + 0.13 * s],
          [x + 0.05 * s, y + 0.07 * s],
          [x + 0.012 * s, y + 0.02 * s],
        ],
        0.01,
        WHITE,
        true,
      );
      const t = y + 0.14 * s;
      p.line(
        [
          [x - 0.1 * s, t],
          [x + 0.1 * s, t],
          [x + 0.06 * s, t + 0.15 * s],
          [x - 0.06 * s, t + 0.15 * s],
          [x - 0.1 * s, t],
        ],
        0.011,
        shade,
      ); // prettier-ignore
    },
    books(x, y, list) {
      for (const [w, h, fill] of list) {
        p.box(x, y, w, h, fill, 0.004, 0.009);
        p.line(
          [
            [x + 0.006, y + h * 0.78],
            [x + w - 0.006, y + h * 0.78],
          ],
          0.006,
        ); // prettier-ignore
        x += w;
      }
    },
    door(x, y, w, h, left) {
      p.box(x - 0.045, y, w + 0.09, h + 0.05, WHITE, 0.004);
      p.box(x, y, w, h, PINK, 0.004);
      for (const [a, b] of [
        [0.07, 0.36],
        [0.43, 0.93],
      ])
        p.box(x + w * 0.16, y + h * a, w * 0.68, h * (b - a), null, 0.006, 0.008);
      const k = left ? x + w * 0.09 : x + w * 0.91;
      p.oval(k, y + h * 0.47, 0.026, 0.026, WHITE);
      p.line(
        [
          [k, y + h * 0.47],
          [k + (left ? 0.1 : -0.1), y + h * 0.47],
        ],
        0.018,
      ); // prettier-ignore
    },
    // a round fitting under the ceiling
    spot(x, y) {
      p.box(x - 0.05, y - 0.03, 0.1, 0.03, GREY, 0.004);
      p.line(
        [
          [x - 0.05, y - 0.03],
          [x + 0.05, y - 0.03],
          [x + 0.085, y - 0.14],
          [x - 0.085, y - 0.14],
          [x - 0.05, y - 0.03],
        ],
        0.011,
        AQUA,
      ); // prettier-ignore
    },
    frame(x, y, w, h, draw_) {
      p.box(x, y, w, h, WOOD, 0.004, 0.012);
      p.box(x + 0.03, y + 0.03, w - 0.06, h - 0.06, WHITE, 0.002, 0.008);
      g.save();
      g.beginPath();
      g.rect(x + 0.03, y + 0.03, w - 0.06, h - 0.06);
      g.clip();
      draw_(x + w / 2, y + h / 2);
      g.restore();
    },
  };
  draw(p);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.NoColorSpace;
  map.anisotropy = 8;
  const q = new T.PlaneGeometry(x1 - x0, y1 - y0);
  q.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return [q, map];
}

/** The rooms, as [geometry, picture] pairs. fine is pixels to the metre. */
export function rooms(fine) {
  const F = 0.17; // the family's floor
  const G = 4.53; // the guests' floor
  const family = board([-11.34, F, -2.05, 3], fine, (p) => {
    const { box, oval, line, curve } = p;
    // bed, seen from its side
    box(-11.22, F, 0.06, 0.95, WOOD);
    box(-9.35, F, 0.06, 0.55, WOOD);
    box(-11.16, F + 0.18, 1.81, 0.12, WOOD);
    box(-11.16, F + 0.3, 1.81, 0.18, WHITE, 0.05);
    curve(
      [
        [-11.12, F + 0.47],
        [-11.13, F + 0.66],
        [-10.9, F + 0.65],
        [-10.68, F + 0.62],
        [-10.68, F + 0.48],
      ],
      0.011,
      WHITE,
    ); // prettier-ignore
    curve(
      [
        [-10.62, F + 0.5],
        [-10.5, F + 0.59],
        [-9.9, F + 0.55],
        [-9.38, F + 0.56],
        [-9.33, F + 0.35],
        [-9.36, F + 0.14],
        [-9.7, F + 0.18],
        [-10.1, F + 0.13],
        [-10.55, F + 0.17],
        [-10.63, F + 0.3],
        [-10.62, F + 0.5],
      ],
      0.011,
      SAGE,
    ); // prettier-ignore
    for (const x of [-10.35, -10.02, -9.66])
      curve(
        [
          [x, F + 0.5],
          [x + 0.05, F + 0.36],
          [x - 0.02, F + 0.22],
        ],
        0.007,
      ); // prettier-ignore
    p.frame(-10.75, 1.45, 0.42, 0.32, (x, y) => {
      oval(x + 0.05, y - 0.02, 0.06, 0.06, ROSE, 0);
      curve(
        [
          [x - 0.2, y - 0.05],
          [x - 0.08, y - 0.02],
          [x + 0.04, y - 0.07],
          [x + 0.2, y - 0.04],
        ],
        0.007,
      ); // prettier-ignore
      curve(
        [
          [x - 0.2, y - 0.09],
          [x - 0.05, y - 0.07],
          [x + 0.06, y - 0.11],
          [x + 0.2, y - 0.08],
        ],
        0.007,
      ); // prettier-ignore
    });
    // desk and its things
    box(-7.42, F, 0.05, 0.71, WOOD);
    box(-8.98, F + 0.08, 0.44, 0.63, WHITE);
    for (const y of [0.29, 0.5])
      line(
        [
          [-8.98, F + y],
          [-8.54, F + y],
        ],
        0.009,
      ); // prettier-ignore
    for (const y of [0.185, 0.395, 0.605])
      line(
        [
          [-8.8, F + y],
          [-8.72, F + y],
        ],
        0.016,
      ); // prettier-ignore
    box(-9.02, F + 0.71, 1.7, 0.045, WOOD);
    p.lamp(-8.82, F + 0.755, 1.25);
    line(
      [
        [-8.5, F + 0.765],
        [-8.12, F + 0.765],
      ],
      0.02,
    );
    box(-8.47, F + 0.77, 0.32, 0.22, GREY, 0.012);
    box(-8.45, F + 0.79, 0.28, 0.18, AQUA, 0.004, 0.006);
    box(-8.03, F + 0.755, 0.09, 0.11, WHITE);
    for (const [a, h] of [
      [-0.03, 0.1],
      [0, 0.13],
      [0.035, 0.09],
    ])
      line(
        [
          [-7.985 + a * 0.6, F + 0.865],
          [-7.985 + a * 1.6, F + 0.865 + h],
        ],
        0.012,
      ); // prettier-ignore
    p.books(-7.84, F + 0.755, [
      [0.045, 0.24, ROSE],
      [0.04, 0.27, WHITE],
      [0.05, 0.22, AQUA],
      [0.035, 0.25, WOOD],
      [0.05, 0.28, WHITE],
    ]); // prettier-ignore
    // its chair
    box(-8.3, F + 0.42, 0.42, 0.045, WOOD);
    for (const x of [-8.28, -7.94]) box(x, F, 0.035, 0.42, WOOD, 0.004);
    line(
      [
        [-8.26, F + 0.18],
        [-7.92, F + 0.18],
      ],
      0.01,
    ); // prettier-ignore
    // shelf over it
    box(-8.95, 1.72, 0.95, 0.035, WOOD);
    p.books(-8.88, 1.755, [
      [0.05, 0.22, WHITE],
      [0.04, 0.25, AQUA],
      [0.045, 0.2, ROSE],
      [0.05, 0.23, WHITE],
    ]); // prettier-ignore
    oval(-8.5, 1.81, 0.055, 0.055, WHITE);
    box(-8.3, 1.755, 0.16, 0.13, PINK);
    // clock face: the hands are live
    oval(-7.35, 2.05, 0.185, 0.185, WOOD, 0.012);
    oval(-7.35, 2.05, 0.155, 0.155, WHITE, 0.008);
    for (let i = 0; i < 12; i++) {
      const [s, c] = [Math.sin(i * 0.5236), Math.cos(i * 0.5236)];
      const r = i % 3 ? 0.135 : 0.12;
      line(
        [
          [-7.35 + s * r, 2.05 + c * r],
          [-7.35 + s * 0.146, 2.05 + c * 0.146],
        ],
        i % 3 ? 0.007 : 0.013,
      ); // prettier-ignore
    }
    // wardrobe, a case and a basket on it
    box(-6.5, F, 0.92, 1.9, WHITE);
    box(-6.53, F + 1.88, 0.98, 0.05, WOOD);
    box(-6.5, F, 0.92, 0.08, WOOD);
    line([
      [-6.04, F + 0.08],
      [-6.04, F + 1.88],
    ]); // prettier-ignore
    for (const x of [-6.45, -5.99]) box(x, F + 0.14, 0.36, 1.68, null, 0.01, 0.007);
    oval(-5.81, F + 1.02, 0.13, 0.7, AQUA);
    line(
      [
        [-5.88, F + 0.95],
        [-5.78, F + 1.3],
      ],
      0.006,
    ); // prettier-ignore
    line(
      [
        [-5.84, F + 0.85],
        [-5.75, F + 1.15],
      ],
      0.006,
    ); // prettier-ignore
    for (const x of [-6.08, -6.0])
      line(
        [
          [x, F + 0.92],
          [x, F + 1.1],
        ],
        0.018,
      ); // prettier-ignore
    box(-6.44, F + 1.93, 0.46, 0.2, ROSE, 0.03);
    line(
      [
        [-6.27, F + 2.13],
        [-6.27, F + 2.17],
        [-6.15, F + 2.17],
        [-6.15, F + 2.13],
      ],
      0.012,
    ); // prettier-ignore
    for (const x of [-6.36, -6.08])
      line(
        [
          [x, F + 1.93],
          [x, F + 2.13],
        ],
        0.008,
      ); // prettier-ignore
    box(-5.92, F + 1.93, 0.27, 0.14, WOOD, 0.02);
    for (let i = 0; i < 3; i++)
      line(
        [
          [-5.91, F + 1.965 + i * 0.035],
          [-5.66, F + 1.965 + i * 0.035],
        ],
        0.006,
      ); // prettier-ignore
    // toilet: door, exhaust (its blades are live), switch, dustbin, basin with a mirror
    p.door(-5.04, F, 0.68, 2.02, false);
    box(-4.05, 2.01, 0.3, 0.29, WHITE, 0.025);
    oval(-3.9, 2.155, 0.12, 0.12, GREY);
    box(-4.24, 1.38, 0.1, 0.13, WHITE, 0.012);
    box(-4.21, 1.41, 0.04, 0.07, GREY, 0.004, 0.007);
    line(
      [
        [-4.29, F + 0.34],
        [-4.08, F + 0.34],
        [-4.105, F + 0.01],
        [-4.265, F + 0.01],
        [-4.29, F + 0.34],
      ],
      0.011,
      WHITE,
    ); // prettier-ignore
    for (let i = 1; i < 6; i++) {
      line(
        [
          [-4.285 + i * 0.034, F + 0.32],
          [-4.29 + Math.max(0.03, i * 0.034 - 0.07), F + 0.03],
        ],
        0.006,
      ); // prettier-ignore
      line(
        [
          [-4.29 + i * 0.034, F + 0.32],
          [-4.29 + Math.min(0.18, i * 0.034 + 0.07), F + 0.03],
        ],
        0.006,
      ); // prettier-ignore
    }
    oval(-4.185, F + 0.34, 0.112, 0.018, GREY);
    box(-4.03, F, 0.37, 0.78, WHITE);
    line(
      [
        [-3.845, F + 0.05],
        [-3.845, F + 0.72],
      ],
      0.009,
    ); // prettier-ignore
    for (const x of [-3.875, -3.815])
      line(
        [
          [x, F + 0.4],
          [x, F + 0.5],
        ],
        0.014,
      ); // prettier-ignore
    box(-4.05, F + 0.78, 0.4, 0.035, WOOD);
    curve(
      [
        [-4.03, F + 0.93],
        [-4, F + 0.83],
        [-3.88, F + 0.815],
        [-3.76, F + 0.83],
        [-3.73, F + 0.93],
        [-4.03, F + 0.93],
      ],
      0.011,
      WHITE,
    ); // prettier-ignore
    curve(
      [
        [-3.69, F + 0.815],
        [-3.69, F + 1.12],
        [-3.76, F + 1.12],
        [-3.83, F + 1.1],
        [-3.83, F + 1.01],
      ],
      0.02,
    ); // prettier-ignore
    box(-4.02, 1.45, 0.32, 0.5, WOOD, 0.03);
    box(-3.99, 1.48, 0.26, 0.44, AQUA, 0.02, 0.007);
    line(
      [
        [-3.94, 1.58],
        [-3.82, 1.8],
      ],
      0.006,
    ); // prettier-ignore
    line(
      [
        [-3.89, 1.56],
        [-3.79, 1.74],
      ],
      0.006,
    ); // prettier-ignore
    // outside it: shoe rack, broom, and two cardboard boxes the cat sleeps on
    for (const x of [-3.47, -3.15]) box(x, F, 0.022, 1.02, WOOD, 0.003, 0.009);
    for (const y of [0.05, 0.36, 0.67, 0.98]) box(-3.48, F + y, 0.36, 0.026, WOOD, 0.004);
    for (const [x, y, f] of [
      [-3.44, 0.076, ROSE],
      [-3.29, 0.076, ROSE],
      [-3.44, 0.386, WHITE],
      [-3.29, 0.386, WHITE],
      [-3.44, 0.696, AQUA],
      [-3.29, 0.696, AQUA],
    ]) {
      // prettier-ignore
      curve(
        [
          [x, F + y],
          [x - 0.005, F + y + 0.1],
          [x + 0.04, F + y + 0.1],
          [x + 0.06, F + y + 0.055],
          [x + 0.13, F + y + 0.05],
          [x + 0.13, F + y],
          [x, F + y],
        ],
        0.009,
        f,
      ); // prettier-ignore
      line(
        [
          [x, F + y + 0.014],
          [x + 0.13, F + y + 0.014],
        ],
        0.006,
      ); // prettier-ignore
      for (const k of [0, 0.02])
        line(
          [
            [x + 0.055 + k, F + y + 0.066 - k * 0.4],
            [x + 0.075 + k, F + y + 0.05 - k * 0.4],
          ],
          0.005,
        ); // prettier-ignore
    }
    box(-3.42, F + 1.006, 0.13, 0.09, PINK);
    for (const a of [-0.5, -0.15, 0.2, 0.55])
      curve(
        [
          [-3.355, F + 1.095],
          [-3.355 + a * 0.12, F + 1.2],
          [-3.355 + a * 0.28, F + 1.27],
        ],
        0.012,
      ); // prettier-ignore
    line(
      [
        [-3.065, F + 0.27],
        [-3.015, F + 1.42],
      ],
      0.022,
    ); // prettier-ignore
    line(
      [
        [-3.095, F + 0.28],
        [-3.035, F + 0.28],
        [-3.0, F + 0.01],
        [-3.12, F + 0.01],
        [-3.095, F + 0.28],
      ],
      0.011,
      WOOD,
    ); // prettier-ignore
    for (const k of [-0.03, 0, 0.03])
      line(
        [
          [-3.065 + k * 0.6, F + 0.23],
          [-3.06 + k * 1.2, F + 0.02],
        ],
        0.006,
      ); // prettier-ignore
    line(
      [
        [-3.1, F + 0.23],
        [-3.03, F + 0.23],
      ],
      0.009,
    ); // prettier-ignore
    box(-2.98, F, 0.6, 0.37, WOOD, 0.004);
    box(-2.93, F + 0.37, 0.5, 0.33, WOOD, 0.004);
    for (const [x, y, w, h] of [
      [-2.98, 0, 0.6, 0.37],
      [-2.93, 0.37, 0.5, 0.33],
    ]) {
      box(x + w / 2 - 0.04, F + y + h - 0.12, 0.08, 0.12, WHITE, 0.002, 0.007); // tape
      line(
        [
          [x, F + y + h - 0.035],
          [x + w, F + y + h - 0.035],
        ],
        0.006,
      ); // prettier-ignore
      box(x + 0.05, F + y + 0.05, 0.11, 0.075, null, 0.002, 0.006);
      for (const k of [0, 0.04])
        line(
          [
            [x + w - 0.1 + k, F + y + 0.05],
            [x + w - 0.1 + k, F + y + 0.12],
          ],
          0.007,
        ); // prettier-ignore
    }
    for (const x of [-10, -7.8, -6.9]) p.spot(x, 2.99);
    p.spot(-4.24, CEILING);
  });
  const guests = board([-2.62, G - 0.02, 0.84, 7.55], fine, (p) => {
    const { box, oval, line, curve, g } = p;
    p.door(-2.5, G, 0.66, 2.06, false);
    p.door(0.08, G, 0.66, 2.06, true);
    // headboard with its shelf
    box(-1.74, G, 1.72, 0.93, WOOD);
    for (let i = 1; i < 12; i++)
      line(
        [
          [-1.74 + i * 0.1433, G + 0.55],
          [-1.74 + i * 0.1433, G + 0.9],
        ],
        0.006,
      ); // prettier-ignore
    box(-1.77, G + 0.93, 1.78, 0.035, WOOD);
    for (const x of [-1.57, -0.2]) p.lamp(x, G + 0.965, 1.05);
    p.books(-1.32, G + 0.965, [
      [0.035, 0.17, ROSE],
      [0.03, 0.19, WHITE],
      [0.04, 0.16, AQUA],
    ]); // prettier-ignore
    box(-1.05, G + 0.965, 0.1, 0.13, WHITE);
    box(-1.03, G + 0.985, 0.06, 0.09, PINK, 0.002, 0.006);
    oval(-0.8, G + 1.02, 0.05, 0.05, WHITE);
    line(
      [
        [-0.8, G + 1.05],
        [-0.8, G + 1.02],
        [-0.78, G + 1.01],
      ],
      0.007,
    ); // prettier-ignore
    box(-0.62, G + 0.965, 0.1, 0.08, PINK);
    for (const a of [-1, -0.45, 0.1, 0.6, 1.1])
      curve(
        [
          [-0.57, G + 1.045],
          [-0.57 + a * 0.05, G + 1.13],
          [-0.57 + a * 0.11, G + 1.16 - Math.abs(a) * 0.03],
        ],
        0.014,
      ); // prettier-ignore
    // mattress, pillows, sheet, blanket
    for (const x of [-1.66, -0.16]) box(x, G, 0.06, 0.16, WOOD, 0.004);
    box(-1.72, G + 0.14, 1.68, 0.44, WHITE, 0.05);
    for (const x of [-1.62, -0.83]) {
      curve(
        [
          [x, G + 0.6],
          [x - 0.05, G + 0.72],
          [x + 0.03, G + 0.83],
          [x + 0.34, G + 0.8],
          [x + 0.64, G + 0.83],
          [x + 0.72, G + 0.72],
          [x + 0.67, G + 0.58],
          [x + 0.34, G + 0.6],
          [x, G + 0.58],
          [x, G + 0.6],
        ],
        0.011,
        WHITE,
      ); // prettier-ignore
      curve(
        [
          [x + 0.06, G + 0.76],
          [x + 0.15, G + 0.72],
          [x + 0.2, G + 0.67],
        ],
        0.007,
      ); // prettier-ignore
      curve(
        [
          [x + 0.6, G + 0.76],
          [x + 0.52, G + 0.71],
          [x + 0.5, G + 0.66],
        ],
        0.007,
      ); // prettier-ignore
    }
    curve(
      [
        [-1.76, G + 0.56],
        [-1.7, G + 0.63],
        [-1.3, G + 0.61],
        [-0.88, G + 0.63],
        [-0.4, G + 0.61],
        [-0.06, G + 0.63],
        [0, G + 0.55],
        [-0.01, G + 0.12],
        [-0.12, G + 0.08],
        [-0.3, G + 0.12],
        [-0.55, G + 0.07],
        [-0.85, G + 0.11],
        [-1.15, G + 0.07],
        [-1.42, G + 0.12],
        [-1.62, G + 0.07],
        [-1.76, G + 0.12],
        [-1.76, G + 0.56],
      ],
      0.012,
      WHITE,
    ); // prettier-ignore
    g.save();
    g.beginPath();
    g.rect(-1.755, G + 0.2, 1.75, 0.2);
    g.fillStyle = ROSE;
    g.fill();
    g.restore();
    for (const y of [0.2, 0.235, 0.365, 0.4])
      curve(
        [
          [-1.755, G + y],
          [-1.3, G + y + 0.008],
          [-0.8, G + y - 0.008],
          [-0.3, G + y + 0.006],
          [-0.005, G + y],
        ],
        0.007,
      ); // prettier-ignore
    for (const [x, b] of [
      [-1.55, 0.03],
      [-1.28, -0.03],
      [-0.99, 0.035],
      [-0.7, -0.025],
      [-0.42, 0.03],
      [-0.18, -0.02],
    ]) // prettier-ignore
      curve(
        [
          [x, G + 0.55],
          [x + b, G + 0.38],
          [x - b * 0.5, G + 0.24],
          [x + b * 0.6, G + 0.1],
        ],
        0.007,
      ); // prettier-ignore
    // pictures: a palm, and a dhoni under the sun
    p.frame(-1.46, 6.02, 0.36, 0.5, (x, y) => {
      curve(
        [
          [x - 0.03, y - 0.2],
          [x + 0.02, y - 0.05],
          [x, y + 0.08],
        ],
        0.012,
      ); // prettier-ignore
      for (const a of [-2.8, -2.2, -1.2, -0.4, 0.3])
        curve(
          [
            [x, y + 0.08],
            [x + Math.cos(a) * 0.07, y + 0.12 - Math.sin(a) * 0.02],
            [x + Math.cos(a) * 0.13, y + 0.05 - Math.sin(a) * 0.03],
          ],
          0.01,
        ); // prettier-ignore
      line(
        [
          [x - 0.2, y - 0.17],
          [x + 0.2, y - 0.17],
        ],
        0.007,
      ); // prettier-ignore
    });
    p.frame(-0.95, 5.92, 0.42, 0.42, (x, y) => {
      oval(x + 0.05, y + 0.04, 0.075, 0.075, ROSE, 0);
      curve(
        [
          [x - 0.13, y - 0.03],
          [x - 0.08, y - 0.09],
          [x + 0.04, y - 0.09],
          [x + 0.12, y - 0.01],
        ],
        0.011,
        WHITE,
      ); // prettier-ignore
      line(
        [
          [x - 0.02, y - 0.05],
          [x - 0.02, y + 0.12],
          [x + 0.08, y - 0.02],
        ],
        0.008,
      ); // prettier-ignore
      curve(
        [
          [x - 0.2, y - 0.1],
          [x - 0.08, y - 0.08],
          [x + 0.06, y - 0.12],
          [x + 0.2, y - 0.1],
        ],
        0.007,
      ); // prettier-ignore
    });
    for (const x of [-1.76, 0.12]) p.spot(x, 7.5);
  });
  const lanterns = board([-4.5, 6.55, -2.55, 7.3], fine, (p) => {
    for (const x of [-3.8, -2.62]) {
      p.box(x - 0.025, 6.8, 0.025, 0.2, GREY, 0.002);
      p.curve(
        [
          [x - 0.02, 6.95],
          [x - 0.13, 7.02],
          [x - 0.15, 6.95],
        ],
        0.014,
      ); // prettier-ignore
      p.line(
        [
          [x - 0.2, 6.9],
          [x - 0.15, 6.96],
          [x - 0.1, 6.9],
          [x - 0.2, 6.9],
        ],
        0.011,
        GREY,
      ); // prettier-ignore
      p.line(
        [
          [x - 0.195, 6.9],
          [x - 0.105, 6.9],
          [x - 0.12, 6.74],
          [x - 0.18, 6.74],
          [x - 0.195, 6.9],
        ],
        0.011,
        AQUA,
      ); // prettier-ignore
      p.line(
        [
          [x - 0.15, 6.9],
          [x - 0.15, 6.74],
        ],
        0.006,
      ); // prettier-ignore
    }
  });
  const garden = board([2.1, 0, 7.2, 0.95], fine, (p) => {
    // spade, bucket, hose, tufts
    p.line(
      [
        [5.28, 0.3],
        [5.42, 0.86],
      ],
      0.02,
    ); // prettier-ignore
    p.line(
      [
        [5.36, 0.88],
        [5.49, 0.85],
      ],
      0.028,
    ); // prettier-ignore
    p.curve(
      [
        [5.2, 0.32],
        [5.17, 0.12],
        [5.23, 0.02],
        [5.32, 0.1],
        [5.36, 0.28],
        [5.2, 0.32],
      ],
      0.011,
      GREY,
    ); // prettier-ignore
    p.line(
      [
        [5.72, 0.01],
        [5.94, 0.01],
        [5.99, 0.26],
        [5.67, 0.26],
        [5.72, 0.01],
      ],
      0.011,
      AQUA,
    ); // prettier-ignore
    p.curve(
      [
        [5.68, 0.26],
        [5.7, 0.44],
        [5.83, 0.46],
        [5.96, 0.44],
        [5.98, 0.26],
      ],
      0.009,
    ); // prettier-ignore
    for (let i = 0; i < 3; i++)
      p.oval(4.02 + i * 0.015, 0.055 + i * 0.045, 0.2 - i * 0.02, 0.045, i ? null : SAGE, 0.016); // prettier-ignore
    let n = 5;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let x = 2.2; x < 7.1; x += 0.16 + 0.3 * rnd())
      for (let j = 0; j < 4; j++) {
        const a = (j - 1.5) * 0.035;
        p.curve(
          [
            [x + a * 0.4, 0],
            [x + a, 0.05],
            [x + a * 2.2, 0.07 + 0.07 * rnd()],
          ],
          0.008,
        ); // prettier-ignore
      }
  });
  return [family, guests, lanterns, garden];
}

/** Leaves on stems: each turns a little on its own. list: [x, y, angle, size, phase] */
export function leaves(list, uniforms) {
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(1, 1);
  g.setIndex(q.index);
  g.setAttribute("position", q.attributes.position);
  g.setAttribute("spot", new T.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(0, 2))), 2));
  g.setAttribute("leaf", new T.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(2))), 3));
  g.instanceCount = list.length;
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms,
      vertexShader: `attribute vec2 spot;attribute vec3 leaf;uniform float t;varying vec2 p;varying float tone;
void main(){p=vec2(position.x+.5,position.y);tone=fract(leaf.z*3.7);float gust=.55+.45*sin(t*.62-spot.x*.5);
float a=leaf.x+gust*(.20*sin(t*2.1+leaf.z*6.3+spot.y*1.4)+.08*sin(t*4.7+leaf.z*11.));float turn=1.-.35*gust*(.5+.5*sin(t*1.7+leaf.z*9.));
vec2 v=vec2(p.x,p.y*turn)*leaf.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(spot+vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a)),0.,1.);}`,
      fragmentShader: `varying vec2 p;varying float tone;uniform float opacity;
void main(){float wide=.36*pow(max(sin(3.1416*pow(clamp(p.x,0.,1.),.62)),0.),.85);float d=abs(p.y)-wide,w=max(fwidth(p.y),fwidth(p.x));if(d>w)discard;
vec3 c=mix(vec3(.74,.82,.765),vec3(.86,.905,.86),tone);c=mix(c,c*.93,step(0.,p.y));vec3 ink=vec3(.31,.42,.40);
c=mix(c,ink,.7*(1.-smoothstep(w*.2,w*1.,abs(p.y)))*step(p.x,.88));c=mix(c,ink,.9*smoothstep(-w*1.3,-w*.4,d));
gl_FragColor=vec4(c,(1.-smoothstep(0.,w,d))*opacity);}`,
    }),
  );
  m.frustumCulled = false;
  return m;
}

export const random = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

/** A vine twining up a column at x: { stems: points for a pen, list: leaves }. */
export function vine(x, top) {
  const rnd = random(23);
  const stems = [];
  const list = [];
  for (const s of [0, 1]) {
    const high = top - s * 0.7;
    const at = (y) => x + 0.135 * Math.sin(y * 3.1 + s * Math.PI) * (1 - 0.2 * s) + 0.02 * Math.sin(y * 11);
    for (let y = 0; y < high; y += 0.05) stems.push(at(y), y, 0, at(y + 0.05), y + 0.05, 0);
    for (let y = 0.12, i = 0; y < high; y += 0.085 + 0.05 * rnd(), i++) {
      const a = (i % 2 ? 0.35 : 2.8) + (rnd() - 0.5) * 0.9;
      list.push([at(y), y, a, (0.13 + 0.08 * rnd()) * (1 - 0.35 * (y / high)), rnd()]);
    }
  }
  // and a runner along the underside of the beam
  const run = (u) => [x + 0.05 - u, top - 0.03 - 0.05 * Math.abs(Math.sin(u * 4.5))];
  for (let u = 0; u < 1.1; u += 0.05) stems.push(...run(u), 0, ...run(u + 0.05), 0);
  for (let u = 0.05; u < 1.12; u += 0.09)
    list.push([...run(u), -1.57 + (rnd() - 0.5) * 1.5, 0.1 + 0.06 * rnd(), rnd()]);
  return { stems, list };
}

/** A planter on three cords, hung from (0, 0): { lines, shape: the pot's corners, list: leaves }. */
export function planter(long, seed) {
  const rnd = random(seed);
  const [w, h] = [0.17, 0.24];
  const rim = -long + h;
  const lines = [];
  const seg = (...pts) => pts.slice(1).forEach((p, i) => lines.push(...pts[i], 0, ...p, 0));
  for (let i = 0; i < 10; i++)
    seg(
      [0.022 * Math.cos(i * 0.6283), -0.022 + 0.022 * Math.sin(i * 0.6283)],
      [0.022 * Math.cos((i + 1) * 0.6283), -0.022 + 0.022 * Math.sin((i + 1) * 0.6283)],
    ); // prettier-ignore
  seg([0, -0.044], [-w * 0.96, rim], [-w * 0.72, -long + 0.02]);
  seg([0, -0.044], [w * 0.96, rim], [w * 0.72, -long + 0.02]);
  seg([0, -0.044], [0.01, rim + 0.04]);
  const shape = [
    [-w, rim],
    [w, rim],
    [w * 0.7, -long],
    [-w * 0.7, -long],
  ]; // prettier-ignore
  seg(...shape, shape[0]);
  seg([-w * 0.95, rim - 0.045], [w * 0.95, rim - 0.045]);
  for (let i = 0; i < 8; i++)
    seg(
      [-w * 0.86 + i * w * 0.215, rim - 0.075],
      [-w * 0.75 + i * w * 0.215, rim - 0.12],
      [-w * 0.645 + i * w * 0.215, rim - 0.075],
    ); // prettier-ignore
  seg([0, -long], [-0.015, -long - 0.09]);
  seg([0, -long], [0.018, -long - 0.085]);
  const list = [];
  for (let i = 0; i < 9; i++) {
    const s = (i - 4) / 4; // stems arch out of the pot, the outer ones trail down past it
    const reach = 0.1 + 0.2 * Math.abs(s) + 0.05 * rnd();
    const fall = 0.12 + 0.5 * Math.abs(s) * (0.6 + 0.6 * rnd());
    const at = (k) => [
      s * w * 0.6 + Math.sign(s || 1) * reach * k,
      rim + 0.02 + (0.24 - 0.1 * Math.abs(s)) * Math.sin(k * 2.2) - fall * k * k,
    ];
    for (let k = 0; k < 0.98; k += 0.1) seg(at(k), at(k + 0.1));
    for (let k = 0.22, j = 0; k <= 1.02; k += 0.13, j++) {
      const [a, b] = [at(k), at(k + 0.02)];
      const along = Math.atan2(b[1] - a[1], b[0] - a[0]);
      list.push([...a, along + (k > 0.95 ? 0 : j % 2 ? 0.95 : -0.95), 0.1 + 0.045 * rnd(), rnd()]);
    }
  }
  return { lines, shape, list };
}

/** String lights slung between hooks: cord(t) and bulbs(t) give their points as they swing. */
export function garland(spans, y) {
  const N = 22;
  const at = ([a, b, sag], k, t) => {
    const hang = 4 * k * (1 - k);
    const swing = Math.sin(t * 1.15 + a * 2) * 0.6 + Math.sin(t * 1.9 + a * 5) * 0.3 - 0.25;
    return [a + (b - a) * k + hang * 0.06 * swing, y - sag * hang * (1 + 0.05 * Math.sin(t * 1.6 + a * 3))];
  };
  const counts = spans.map(([a, b, sag]) => Math.max(2, Math.round((b - a + sag) / 0.155)));
  return {
    cord: (t, out) => {
      let i = 0;
      for (const s of spans)
        for (let j = 0; j < N; j++) {
          const [p, q] = [at(s, j / N, t), at(s, (j + 1) / N, t)];
          out.set([p[0], p[1], 0, q[0], q[1], 0], i);
          i += 6;
        }
      return out;
    },
    cords: spans.length * N * 6,
    bulbs: (t, out) => {
      let i = 0;
      spans.forEach((s, n) => {
        for (let j = 0; j < counts[n]; j++) {
          const p = at(s, (j + 0.5) / counts[n], t);
          out.set([p[0], p[1] - 0.045, 0], i);
          i += 3;
        }
      });
      return out;
    },
    count: counts.reduce((a, b) => a + b),
  };
}
