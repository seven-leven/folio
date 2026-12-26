/** Semester 4's section, furnished: rooms, lamps, planters, vine and string lights, drawn here in metres. */
import { CEILING } from "./roof.js";
import * as T from "three";
import { leavesVertex, leavesFragment } from "../shaders/rooms.js";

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
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((x1 - x0) * fine);
  canvas.height = Math.round((y1 - y0) * fine);
  const brush = canvas.getContext("2d");
  brush.setTransform(fine, 0, 0, -fine, -x0 * fine, y1 * fine);
  brush.lineCap = brush.lineJoin = "round";
  brush.strokeStyle = INK;
  const pen = (w = 0.011) => {
    brush.lineWidth = w;
    brush.stroke();
  };
  const board = {
    brush,
    pen,
    // a rounded box from its lower left corner
    box(x, y, w, h, fill = WHITE, r = 0.012, w_ = 0.011) {
      brush.beginPath();
      brush.roundRect(x, y, w, h, r);
      if (fill) {
        brush.fillStyle = fill;
        brush.fill();
      }
      if (w_) pen(w_);
    },
    oval(x, y, a, b = a, fill = null, w_ = 0.011) {
      brush.beginPath();
      brush.ellipse(x, y, a, b, 0, 0, 7);
      if (fill) {
        brush.fillStyle = fill;
        brush.fill();
      }
      if (w_) pen(w_);
    },
    line(pts, w_ = 0.011, fill = null) {
      brush.beginPath();
      pts.forEach((q, i) => brush[i ? "lineTo" : "moveTo"](...q));
      if (fill) {
        brush.closePath();
        brush.fillStyle = fill;
        brush.fill();
      }
      if (w_) pen(w_);
    },
    // a soft line through points
    curve(pts, w_ = 0.011, fill = null, close = false) {
      brush.beginPath();
      brush.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        const last = i === pts.length - 2;
        brush.quadraticCurveTo(a[0], a[1], last ? b[0] : (a[0] + b[0]) / 2, last ? b[1] : (a[1] + b[1]) / 2);
      }
      if (close) brush.closePath();
      if (fill) {
        brush.fillStyle = fill;
        brush.fill();
      }
      if (w_) pen(w_);
    },
    lamp(x, y, size = 1, shade = AQUA) {
      board.oval(x, y + 0.012 * size, 0.055 * size, 0.012 * size, WHITE);
      board.curve(
        [
          [x - 0.012 * size, y + 0.02 * size],
          [x - 0.05 * size, y + 0.07 * size],
          [x - 0.012 * size, y + 0.13 * size],
          [x + 0.012 * size, y + 0.13 * size],
          [x + 0.05 * size, y + 0.07 * size],
          [x + 0.012 * size, y + 0.02 * size],
        ],
        0.01,
        WHITE,
        true,
      );
      const top = y + 0.14 * size;
      board.line(
        [
          [x - 0.1 * size, top],
          [x + 0.1 * size, top],
          [x + 0.06 * size, top + 0.15 * size],
          [x - 0.06 * size, top + 0.15 * size],
          [x - 0.1 * size, top],
        ],
        0.011,
        shade,
      ); // prettier-ignore
    },
    books(x, y, list) {
      for (const [w, h, fill] of list) {
        board.box(x, y, w, h, fill, 0.004, 0.009);
        board.line(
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
      board.box(x - 0.045, y, w + 0.09, h + 0.05, WHITE, 0.004);
      board.box(x, y, w, h, PINK, 0.004);
      for (const [a, b] of [
        [0.07, 0.36],
        [0.43, 0.93],
      ])
        board.box(x + w * 0.16, y + h * a, w * 0.68, h * (b - a), null, 0.006, 0.008);
      const knobX = left ? x + w * 0.09 : x + w * 0.91;
      board.oval(knobX, y + h * 0.47, 0.026, 0.026, WHITE);
      board.line(
        [
          [knobX, y + h * 0.47],
          [knobX + (left ? 0.1 : -0.1), y + h * 0.47],
        ],
        0.018,
      ); // prettier-ignore
    },
    // a round fitting under the ceiling
    spot(x, y) {
      board.box(x - 0.05, y - 0.03, 0.1, 0.03, GREY, 0.004);
      board.line(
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
      board.box(x, y, w, h, WOOD, 0.004, 0.012);
      board.box(x + 0.03, y + 0.03, w - 0.06, h - 0.06, WHITE, 0.002, 0.008);
      brush.save();
      brush.beginPath();
      brush.rect(x + 0.03, y + 0.03, w - 0.06, h - 0.06);
      brush.clip();
      draw_(x + w / 2, y + h / 2);
      brush.restore();
    },
  };
  draw(board);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.NoColorSpace;
  map.anisotropy = 8;
  const geometry = new T.PlaneGeometry(x1 - x0, y1 - y0);
  geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return [geometry, map];
}

/** The rooms, as [geometry, picture] pairs. fine is pixels to the metre. */
export function rooms(fine) {
  const FAMILY_FLOOR = 0.17; // the family's floor
  const GUEST_FLOOR = 4.53; // the guests' floor
  const family = board([-11.34, FAMILY_FLOOR, -2.05, 3], fine, (board) => {
    const { box, oval, line, curve } = board;
    // bed, seen from its side
    box(-11.22, FAMILY_FLOOR, 0.06, 0.95, WOOD);
    box(-9.35, FAMILY_FLOOR, 0.06, 0.55, WOOD);
    box(-11.16, FAMILY_FLOOR + 0.18, 1.81, 0.12, WOOD);
    box(-11.16, FAMILY_FLOOR + 0.3, 1.81, 0.18, WHITE, 0.05);
    curve(
      [
        [-11.12, FAMILY_FLOOR + 0.47],
        [-11.13, FAMILY_FLOOR + 0.66],
        [-10.9, FAMILY_FLOOR + 0.65],
        [-10.68, FAMILY_FLOOR + 0.62],
        [-10.68, FAMILY_FLOOR + 0.48],
      ],
      0.011,
      WHITE,
    ); // prettier-ignore
    curve(
      [
        [-10.62, FAMILY_FLOOR + 0.5],
        [-10.5, FAMILY_FLOOR + 0.59],
        [-9.9, FAMILY_FLOOR + 0.55],
        [-9.38, FAMILY_FLOOR + 0.56],
        [-9.33, FAMILY_FLOOR + 0.35],
        [-9.36, FAMILY_FLOOR + 0.14],
        [-9.7, FAMILY_FLOOR + 0.18],
        [-10.1, FAMILY_FLOOR + 0.13],
        [-10.55, FAMILY_FLOOR + 0.17],
        [-10.63, FAMILY_FLOOR + 0.3],
        [-10.62, FAMILY_FLOOR + 0.5],
      ],
      0.011,
      SAGE,
    ); // prettier-ignore
    for (const x of [-10.35, -10.02, -9.66])
      curve(
        [
          [x, FAMILY_FLOOR + 0.5],
          [x + 0.05, FAMILY_FLOOR + 0.36],
          [x - 0.02, FAMILY_FLOOR + 0.22],
        ],
        0.007,
      ); // prettier-ignore
    board.frame(-10.75, 1.45, 0.42, 0.32, (x, y) => {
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
    box(-7.42, FAMILY_FLOOR, 0.05, 0.71, WOOD);
    box(-8.98, FAMILY_FLOOR + 0.08, 0.44, 0.63, WHITE);
    for (const y of [0.29, 0.5])
      line(
        [
          [-8.98, FAMILY_FLOOR + y],
          [-8.54, FAMILY_FLOOR + y],
        ],
        0.009,
      ); // prettier-ignore
    for (const y of [0.185, 0.395, 0.605])
      line(
        [
          [-8.8, FAMILY_FLOOR + y],
          [-8.72, FAMILY_FLOOR + y],
        ],
        0.016,
      ); // prettier-ignore
    box(-9.02, FAMILY_FLOOR + 0.71, 1.7, 0.045, WOOD);
    board.lamp(-8.82, FAMILY_FLOOR + 0.755, 1.25);
    line(
      [
        [-8.5, FAMILY_FLOOR + 0.765],
        [-8.12, FAMILY_FLOOR + 0.765],
      ],
      0.02,
    );
    box(-8.47, FAMILY_FLOOR + 0.77, 0.32, 0.22, GREY, 0.012);
    box(-8.45, FAMILY_FLOOR + 0.79, 0.28, 0.18, AQUA, 0.004, 0.006);
    box(-8.03, FAMILY_FLOOR + 0.755, 0.09, 0.11, WHITE);
    for (const [a, h] of [
      [-0.03, 0.1],
      [0, 0.13],
      [0.035, 0.09],
    ])
      line(
        [
          [-7.985 + a * 0.6, FAMILY_FLOOR + 0.865],
          [-7.985 + a * 1.6, FAMILY_FLOOR + 0.865 + h],
        ],
        0.012,
      ); // prettier-ignore
    board.books(-7.84, FAMILY_FLOOR + 0.755, [
      [0.045, 0.24, ROSE],
      [0.04, 0.27, WHITE],
      [0.05, 0.22, AQUA],
      [0.035, 0.25, WOOD],
      [0.05, 0.28, WHITE],
    ]); // prettier-ignore
    // its chair
    box(-8.3, FAMILY_FLOOR + 0.42, 0.42, 0.045, WOOD);
    for (const x of [-8.28, -7.94]) box(x, FAMILY_FLOOR, 0.035, 0.42, WOOD, 0.004);
    line(
      [
        [-8.26, FAMILY_FLOOR + 0.18],
        [-7.92, FAMILY_FLOOR + 0.18],
      ],
      0.01,
    ); // prettier-ignore
    // shelf over it
    box(-8.95, 1.72, 0.95, 0.035, WOOD);
    board.books(-8.88, 1.755, [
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
    box(-6.5, FAMILY_FLOOR, 0.92, 1.9, WHITE);
    box(-6.53, FAMILY_FLOOR + 1.88, 0.98, 0.05, WOOD);
    box(-6.5, FAMILY_FLOOR, 0.92, 0.08, WOOD);
    line([
      [-6.04, FAMILY_FLOOR + 0.08],
      [-6.04, FAMILY_FLOOR + 1.88],
    ]); // prettier-ignore
    for (const x of [-6.45, -5.99]) box(x, FAMILY_FLOOR + 0.14, 0.36, 1.68, null, 0.01, 0.007);
    oval(-5.81, FAMILY_FLOOR + 1.02, 0.13, 0.7, AQUA);
    line(
      [
        [-5.88, FAMILY_FLOOR + 0.95],
        [-5.78, FAMILY_FLOOR + 1.3],
      ],
      0.006,
    ); // prettier-ignore
    line(
      [
        [-5.84, FAMILY_FLOOR + 0.85],
        [-5.75, FAMILY_FLOOR + 1.15],
      ],
      0.006,
    ); // prettier-ignore
    for (const x of [-6.08, -6.0])
      line(
        [
          [x, FAMILY_FLOOR + 0.92],
          [x, FAMILY_FLOOR + 1.1],
        ],
        0.018,
      ); // prettier-ignore
    box(-6.44, FAMILY_FLOOR + 1.93, 0.46, 0.2, ROSE, 0.03);
    line(
      [
        [-6.27, FAMILY_FLOOR + 2.13],
        [-6.27, FAMILY_FLOOR + 2.17],
        [-6.15, FAMILY_FLOOR + 2.17],
        [-6.15, FAMILY_FLOOR + 2.13],
      ],
      0.012,
    ); // prettier-ignore
    for (const x of [-6.36, -6.08])
      line(
        [
          [x, FAMILY_FLOOR + 1.93],
          [x, FAMILY_FLOOR + 2.13],
        ],
        0.008,
      ); // prettier-ignore
    box(-5.92, FAMILY_FLOOR + 1.93, 0.27, 0.14, WOOD, 0.02);
    for (let i = 0; i < 3; i++)
      line(
        [
          [-5.91, FAMILY_FLOOR + 1.965 + i * 0.035],
          [-5.66, FAMILY_FLOOR + 1.965 + i * 0.035],
        ],
        0.006,
      ); // prettier-ignore
    // toilet: door, exhaust (its blades are live), switch, dustbin, basin with a mirror
    board.door(-5.04, FAMILY_FLOOR, 0.68, 2.02, false);
    box(-4.05, 2.01, 0.3, 0.29, WHITE, 0.025);
    oval(-3.9, 2.155, 0.12, 0.12, GREY);
    box(-4.24, 1.38, 0.1, 0.13, WHITE, 0.012);
    box(-4.21, 1.41, 0.04, 0.07, GREY, 0.004, 0.007);
    line(
      [
        [-4.29, FAMILY_FLOOR + 0.34],
        [-4.08, FAMILY_FLOOR + 0.34],
        [-4.105, FAMILY_FLOOR + 0.01],
        [-4.265, FAMILY_FLOOR + 0.01],
        [-4.29, FAMILY_FLOOR + 0.34],
      ],
      0.011,
      WHITE,
    ); // prettier-ignore
    for (let i = 1; i < 6; i++) {
      line(
        [
          [-4.285 + i * 0.034, FAMILY_FLOOR + 0.32],
          [-4.29 + Math.max(0.03, i * 0.034 - 0.07), FAMILY_FLOOR + 0.03],
        ],
        0.006,
      ); // prettier-ignore
      line(
        [
          [-4.29 + i * 0.034, FAMILY_FLOOR + 0.32],
          [-4.29 + Math.min(0.18, i * 0.034 + 0.07), FAMILY_FLOOR + 0.03],
        ],
        0.006,
      ); // prettier-ignore
    }
    oval(-4.185, FAMILY_FLOOR + 0.34, 0.112, 0.018, GREY);
    box(-4.03, FAMILY_FLOOR, 0.37, 0.78, WHITE);
    line(
      [
        [-3.845, FAMILY_FLOOR + 0.05],
        [-3.845, FAMILY_FLOOR + 0.72],
      ],
      0.009,
    ); // prettier-ignore
    for (const x of [-3.875, -3.815])
      line(
        [
          [x, FAMILY_FLOOR + 0.4],
          [x, FAMILY_FLOOR + 0.5],
        ],
        0.014,
      ); // prettier-ignore
    box(-4.05, FAMILY_FLOOR + 0.78, 0.4, 0.035, WOOD);
    curve(
      [
        [-4.03, FAMILY_FLOOR + 0.93],
        [-4, FAMILY_FLOOR + 0.83],
        [-3.88, FAMILY_FLOOR + 0.815],
        [-3.76, FAMILY_FLOOR + 0.83],
        [-3.73, FAMILY_FLOOR + 0.93],
        [-4.03, FAMILY_FLOOR + 0.93],
      ],
      0.011,
      WHITE,
    ); // prettier-ignore
    curve(
      [
        [-3.69, FAMILY_FLOOR + 0.815],
        [-3.69, FAMILY_FLOOR + 1.12],
        [-3.76, FAMILY_FLOOR + 1.12],
        [-3.83, FAMILY_FLOOR + 1.1],
        [-3.83, FAMILY_FLOOR + 1.01],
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
    for (const x of [-3.47, -3.15]) box(x, FAMILY_FLOOR, 0.022, 1.02, WOOD, 0.003, 0.009);
    for (const y of [0.05, 0.36, 0.67, 0.98]) box(-3.48, FAMILY_FLOOR + y, 0.36, 0.026, WOOD, 0.004);
    for (const [x, y, fill] of [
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
          [x, FAMILY_FLOOR + y],
          [x - 0.005, FAMILY_FLOOR + y + 0.1],
          [x + 0.04, FAMILY_FLOOR + y + 0.1],
          [x + 0.06, FAMILY_FLOOR + y + 0.055],
          [x + 0.13, FAMILY_FLOOR + y + 0.05],
          [x + 0.13, FAMILY_FLOOR + y],
          [x, FAMILY_FLOOR + y],
        ],
        0.009,
        fill,
      ); // prettier-ignore
      line(
        [
          [x, FAMILY_FLOOR + y + 0.014],
          [x + 0.13, FAMILY_FLOOR + y + 0.014],
        ],
        0.006,
      ); // prettier-ignore
      for (const k of [0, 0.02])
        line(
          [
            [x + 0.055 + k, FAMILY_FLOOR + y + 0.066 - k * 0.4],
            [x + 0.075 + k, FAMILY_FLOOR + y + 0.05 - k * 0.4],
          ],
          0.005,
        ); // prettier-ignore
    }
    box(-3.42, FAMILY_FLOOR + 1.006, 0.13, 0.09, PINK);
    for (const a of [-0.5, -0.15, 0.2, 0.55])
      curve(
        [
          [-3.355, FAMILY_FLOOR + 1.095],
          [-3.355 + a * 0.12, FAMILY_FLOOR + 1.2],
          [-3.355 + a * 0.28, FAMILY_FLOOR + 1.27],
        ],
        0.012,
      ); // prettier-ignore
    line(
      [
        [-3.065, FAMILY_FLOOR + 0.27],
        [-3.015, FAMILY_FLOOR + 1.42],
      ],
      0.022,
    ); // prettier-ignore
    line(
      [
        [-3.095, FAMILY_FLOOR + 0.28],
        [-3.035, FAMILY_FLOOR + 0.28],
        [-3.0, FAMILY_FLOOR + 0.01],
        [-3.12, FAMILY_FLOOR + 0.01],
        [-3.095, FAMILY_FLOOR + 0.28],
      ],
      0.011,
      WOOD,
    ); // prettier-ignore
    for (const k of [-0.03, 0, 0.03])
      line(
        [
          [-3.065 + k * 0.6, FAMILY_FLOOR + 0.23],
          [-3.06 + k * 1.2, FAMILY_FLOOR + 0.02],
        ],
        0.006,
      ); // prettier-ignore
    line(
      [
        [-3.1, FAMILY_FLOOR + 0.23],
        [-3.03, FAMILY_FLOOR + 0.23],
      ],
      0.009,
    ); // prettier-ignore
    box(-2.98, FAMILY_FLOOR, 0.6, 0.37, WOOD, 0.004);
    box(-2.93, FAMILY_FLOOR + 0.37, 0.5, 0.33, WOOD, 0.004);
    for (const [x, y, w, h] of [
      [-2.98, 0, 0.6, 0.37],
      [-2.93, 0.37, 0.5, 0.33],
    ]) {
      box(x + w / 2 - 0.04, FAMILY_FLOOR + y + h - 0.12, 0.08, 0.12, WHITE, 0.002, 0.007); // tape
      line(
        [
          [x, FAMILY_FLOOR + y + h - 0.035],
          [x + w, FAMILY_FLOOR + y + h - 0.035],
        ],
        0.006,
      ); // prettier-ignore
      box(x + 0.05, FAMILY_FLOOR + y + 0.05, 0.11, 0.075, null, 0.002, 0.006);
      for (const k of [0, 0.04])
        line(
          [
            [x + w - 0.1 + k, FAMILY_FLOOR + y + 0.05],
            [x + w - 0.1 + k, FAMILY_FLOOR + y + 0.12],
          ],
          0.007,
        ); // prettier-ignore
    }
    for (const x of [-10, -7.8, -6.9]) board.spot(x, 2.99);
    board.spot(-4.24, CEILING);
  });
  const guests = board([-2.62, GUEST_FLOOR - 0.02, 0.84, 7.55], fine, (board) => {
    const { box, oval, line, curve, brush } = board;
    board.door(-2.5, GUEST_FLOOR, 0.66, 2.06, false);
    board.door(0.08, GUEST_FLOOR, 0.66, 2.06, true);
    // headboard with its shelf
    box(-1.74, GUEST_FLOOR, 1.72, 0.93, WOOD);
    for (let i = 1; i < 12; i++)
      line(
        [
          [-1.74 + i * 0.1433, GUEST_FLOOR + 0.55],
          [-1.74 + i * 0.1433, GUEST_FLOOR + 0.9],
        ],
        0.006,
      ); // prettier-ignore
    box(-1.77, GUEST_FLOOR + 0.93, 1.78, 0.035, WOOD);
    for (const x of [-1.57, -0.2]) board.lamp(x, GUEST_FLOOR + 0.965, 1.05);
    board.books(-1.32, GUEST_FLOOR + 0.965, [
      [0.035, 0.17, ROSE],
      [0.03, 0.19, WHITE],
      [0.04, 0.16, AQUA],
    ]); // prettier-ignore
    box(-1.05, GUEST_FLOOR + 0.965, 0.1, 0.13, WHITE);
    box(-1.03, GUEST_FLOOR + 0.985, 0.06, 0.09, PINK, 0.002, 0.006);
    oval(-0.8, GUEST_FLOOR + 1.02, 0.05, 0.05, WHITE);
    line(
      [
        [-0.8, GUEST_FLOOR + 1.05],
        [-0.8, GUEST_FLOOR + 1.02],
        [-0.78, GUEST_FLOOR + 1.01],
      ],
      0.007,
    ); // prettier-ignore
    box(-0.62, GUEST_FLOOR + 0.965, 0.1, 0.08, PINK);
    for (const a of [-1, -0.45, 0.1, 0.6, 1.1])
      curve(
        [
          [-0.57, GUEST_FLOOR + 1.045],
          [-0.57 + a * 0.05, GUEST_FLOOR + 1.13],
          [-0.57 + a * 0.11, GUEST_FLOOR + 1.16 - Math.abs(a) * 0.03],
        ],
        0.014,
      ); // prettier-ignore
    // mattress, pillows, sheet, blanket
    for (const x of [-1.66, -0.16]) box(x, GUEST_FLOOR, 0.06, 0.16, WOOD, 0.004);
    box(-1.72, GUEST_FLOOR + 0.14, 1.68, 0.44, WHITE, 0.05);
    for (const x of [-1.62, -0.83]) {
      curve(
        [
          [x, GUEST_FLOOR + 0.6],
          [x - 0.05, GUEST_FLOOR + 0.72],
          [x + 0.03, GUEST_FLOOR + 0.83],
          [x + 0.34, GUEST_FLOOR + 0.8],
          [x + 0.64, GUEST_FLOOR + 0.83],
          [x + 0.72, GUEST_FLOOR + 0.72],
          [x + 0.67, GUEST_FLOOR + 0.58],
          [x + 0.34, GUEST_FLOOR + 0.6],
          [x, GUEST_FLOOR + 0.58],
          [x, GUEST_FLOOR + 0.6],
        ],
        0.011,
        WHITE,
      ); // prettier-ignore
      curve(
        [
          [x + 0.06, GUEST_FLOOR + 0.76],
          [x + 0.15, GUEST_FLOOR + 0.72],
          [x + 0.2, GUEST_FLOOR + 0.67],
        ],
        0.007,
      ); // prettier-ignore
      curve(
        [
          [x + 0.6, GUEST_FLOOR + 0.76],
          [x + 0.52, GUEST_FLOOR + 0.71],
          [x + 0.5, GUEST_FLOOR + 0.66],
        ],
        0.007,
      ); // prettier-ignore
    }
    curve(
      [
        [-1.76, GUEST_FLOOR + 0.56],
        [-1.7, GUEST_FLOOR + 0.63],
        [-1.3, GUEST_FLOOR + 0.61],
        [-0.88, GUEST_FLOOR + 0.63],
        [-0.4, GUEST_FLOOR + 0.61],
        [-0.06, GUEST_FLOOR + 0.63],
        [0, GUEST_FLOOR + 0.55],
        [-0.01, GUEST_FLOOR + 0.12],
        [-0.12, GUEST_FLOOR + 0.08],
        [-0.3, GUEST_FLOOR + 0.12],
        [-0.55, GUEST_FLOOR + 0.07],
        [-0.85, GUEST_FLOOR + 0.11],
        [-1.15, GUEST_FLOOR + 0.07],
        [-1.42, GUEST_FLOOR + 0.12],
        [-1.62, GUEST_FLOOR + 0.07],
        [-1.76, GUEST_FLOOR + 0.12],
        [-1.76, GUEST_FLOOR + 0.56],
      ],
      0.012,
      WHITE,
    ); // prettier-ignore
    brush.save();
    brush.beginPath();
    brush.rect(-1.755, GUEST_FLOOR + 0.2, 1.75, 0.2);
    brush.fillStyle = ROSE;
    brush.fill();
    brush.restore();
    for (const y of [0.2, 0.235, 0.365, 0.4])
      curve(
        [
          [-1.755, GUEST_FLOOR + y],
          [-1.3, GUEST_FLOOR + y + 0.008],
          [-0.8, GUEST_FLOOR + y - 0.008],
          [-0.3, GUEST_FLOOR + y + 0.006],
          [-0.005, GUEST_FLOOR + y],
        ],
        0.007,
      ); // prettier-ignore
    for (const [x, lean] of [
      [-1.55, 0.03],
      [-1.28, -0.03],
      [-0.99, 0.035],
      [-0.7, -0.025],
      [-0.42, 0.03],
      [-0.18, -0.02],
    ]) // prettier-ignore
      curve(
        [
          [x, GUEST_FLOOR + 0.55],
          [x + lean, GUEST_FLOOR + 0.38],
          [x - lean * 0.5, GUEST_FLOOR + 0.24],
          [x + lean * 0.6, GUEST_FLOOR + 0.1],
        ],
        0.007,
      ); // prettier-ignore
    // pictures: a palm, and a dhoni under the sun
    board.frame(-1.46, 6.02, 0.36, 0.5, (x, y) => {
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
    board.frame(-0.95, 5.92, 0.42, 0.42, (x, y) => {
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
    for (const x of [-1.76, 0.12]) board.spot(x, 7.5);
  });
  const lanterns = board([-4.5, 6.55, -2.55, 7.3], fine, (board) => {
    for (const x of [-3.8, -2.62]) {
      board.box(x - 0.025, 6.8, 0.025, 0.2, GREY, 0.002);
      board.curve(
        [
          [x - 0.02, 6.95],
          [x - 0.13, 7.02],
          [x - 0.15, 6.95],
        ],
        0.014,
      ); // prettier-ignore
      board.line(
        [
          [x - 0.2, 6.9],
          [x - 0.15, 6.96],
          [x - 0.1, 6.9],
          [x - 0.2, 6.9],
        ],
        0.011,
        GREY,
      ); // prettier-ignore
      board.line(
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
      board.line(
        [
          [x - 0.15, 6.9],
          [x - 0.15, 6.74],
        ],
        0.006,
      ); // prettier-ignore
    }
  });
  const garden = board([2.1, 0, 7.2, 0.95], fine, (board) => {
    // spade, bucket, hose, tufts
    board.line(
      [
        [5.28, 0.3],
        [5.42, 0.86],
      ],
      0.02,
    ); // prettier-ignore
    board.line(
      [
        [5.36, 0.88],
        [5.49, 0.85],
      ],
      0.028,
    ); // prettier-ignore
    board.curve(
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
    board.line(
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
    board.curve(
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
      board.oval(4.02 + i * 0.015, 0.055 + i * 0.045, 0.2 - i * 0.02, 0.045, i ? null : SAGE, 0.016); // prettier-ignore
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let x = 2.2; x < 7.1; x += 0.16 + 0.3 * rnd())
      for (let j = 0; j < 4; j++) {
        const a = (j - 1.5) * 0.035;
        board.curve(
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
  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geometry.setIndex(quad.index);
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute(
    "spot",
    new T.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(0, 2))), 2),
  );
  geometry.setAttribute("leaf", new T.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(2))), 3));
  geometry.instanceCount = list.length;
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms,
      vertexShader: leavesVertex,
      fragmentShader: leavesFragment,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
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
  const STEPS = 22;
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
        for (let j = 0; j < STEPS; j++) {
          const [p, q] = [at(s, j / STEPS, t), at(s, (j + 1) / STEPS, t)];
          out.set([p[0], p[1], 0, q[0], q[1], 0], i);
          i += 6;
        }
      return out;
    },
    cords: spans.length * STEPS * 6,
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
