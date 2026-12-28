/** Six pen trees and three clouds. */
import { steady } from "../../kit/chance.js";
import { canvas, TAU } from "../life/drawings.js";
import { INK, PAPER } from "../palette.js";

let rnd = steady(7); // each sheet below starts its own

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
        for (let t = 0; t <= 1.001; t += 0.1) x.lineTo(.../** @type {[x: number, y: number]} */ (onBranch(t)));
        x.stroke();
        x.lineWidth = 0.004;
        for (let t = 0.12; t < 1; t += 0.085) {
          const p = onBranch(t),
            g = 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12));
          for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(p[0], p[1]);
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
