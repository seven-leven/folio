/** A picture drawn in metres, in the project's pale colours. */
import * as T from "three";
import { LINE } from "../palette.js";

const INK = `#${LINE.toString(16)}`;

export const WHITE = "#fbfbfa";

export const PINK = "#f0dbd2";

export const ROSE = "#e6bcae";

export const AQUA = "#c4e4e7";

export const GREY = "#dde2e2";

export const WOOD = "#ecd3c3";

export const SAGE = "#bcd0c2";

/** A picture of part of the section, drawn in metres with y up: [left, bottom, right, top]. */
/**
 * @returns {[T.PlaneGeometry, T.CanvasTexture]}
 */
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
      pts.forEach((q, i) => brush[i ? "lineTo" : "moveTo"](.../** @type {[x: number, y: number]} */ (q)));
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
      brush.moveTo(.../** @type {[x: number, y: number]} */ (pts[0]));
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

export const random = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
