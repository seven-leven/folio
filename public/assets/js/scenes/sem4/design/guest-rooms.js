/** The guests' floor, furnished. */
import { board } from "../look/board.js";
import { AQUA, PINK, ROSE, WHITE, WOOD } from "../palette.js";
import { GUEST_FLOOR } from "./floors.js";

/** The guests' floor, under the roof */
export const guests = (fine) =>
  board([-2.62, GUEST_FLOOR - 0.02, 0.84, 7.55], fine, (board) => {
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
