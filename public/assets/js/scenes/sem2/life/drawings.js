/** Semester 2's people, drawn here in code. Twelve frames each, so everyone loops (their poses: poses.js). */
import { steady } from "../../kit/chance.js";
import { knee, POSES, KIDS } from "./poses.js";
import { INK, PAPER } from "../palette.js";

export const FRAMES = 12,
  CELL = 176;

/** @returns {[HTMLCanvasElement, CanvasRenderingContext2D]} */
export const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};

let rnd = steady(7); // each sheet below starts its own

export const TAU = Math.PI * 2,
  sin = (x) => Math.sin(x * TAU),
  cos = (x) => Math.cos(x * TAU),
  hop = (x) => Math.abs(Math.sin(x * TAU));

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
