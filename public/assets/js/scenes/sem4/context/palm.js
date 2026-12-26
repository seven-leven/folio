/** Semester 4's palms, in the drawing's ink. */
import { sheet, path } from "../look/sheet.js";

export function palm(seed = 0) {
  return sheet(720, 1100, (pen) => {
    const bend = seed % 2 ? -70 : 80;
    const trunk = (k) => [360 - bend + bend * k * k * 1.2, 1090 - 760 * k];
    const wide = (k) => 24 - 11 * k + 12 * Math.max(0, 0.08 - k) * 10;
    const STEPS = 26;
    const side = (s) =>
      Array.from({ length: STEPS + 1 }, (_, i) => [trunk(i / STEPS)[0] + s * wide(i / STEPS), trunk(i / STEPS)[1]]);
    path(pen, [...side(-1), ...side(1).reverse()], { close: true, fill: true });
    pen.lineWidth = 1.7;
    for (let i = 1; i < STEPS; i++) {
      const [x, y] = trunk(i / STEPS);
      const w = wide(i / STEPS);
      path(pen, [
        [x - w, y],
        [x, y + 6],
        [x + w, y],
      ]);
    }
    const [crownX, crownY] = trunk(1);
    const fronds = [-2.95, -0.2, -2.55, -0.6, 0.12, 3.02, -2.15, -1.0, -1.6];
    fronds.forEach((angle, number) => {
      const long = 285 + 35 * Math.sin(number * 2.3 + seed);
      const drop = 150 + 50 * Math.cos(number * 1.7 + seed);
      const at = (k) => [
        crownX + Math.cos(angle) * long * k,
        crownY + Math.sin(angle) * long * 0.75 * k + drop * k * k,
      ];
      const LEAVES = 17;
      const edge = [];
      const back = [];
      for (let i = 0; i < LEAVES; i++) {
        const k = i / LEAVES;
        const [x, y] = at(k);
        const [u, v] = at(k + 0.01);
        const d = Math.hypot(u - x, v - y);
        const [tx, ty] = [(u - x) / d, (v - y) / d];
        const len = 20 + 52 * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.12));
        const tip = (s) => [
          x + tx * len * 0.75 - ty * s * len * 0.8,
          y + ty * len * 0.75 + tx * s * len * 0.8 + len * 0.25,
        ];
        edge.push([x, y], tip(1));
        back.unshift(tip(-1), [x, y]);
      }
      pen.lineWidth = 2;
      path(pen, [...edge, at(1.03), ...back], { close: true, fill: true });
      path(
        pen,
        Array.from({ length: 12 }, (_, i) => at(i / 11)),
      );
    });
    pen.lineWidth = 4;
    for (const [x, y] of [
      [-20, 18],
      [16, 24],
      [-2, 40],
    ]) {
      pen.beginPath();
      pen.ellipse(crownX + x, crownY + y, 17, 20, 0, 0, 7);
      pen.fill();
      pen.stroke();
    }
  });
}
