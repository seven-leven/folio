/** Semester 4's section, furnished: the floors put together, with lanterns and planting. */
import { board } from "../look/board.js";
import { AQUA, GREY, SAGE } from "../palette.js";
import { family } from "./family-rooms.js";
import { guests } from "./guest-rooms.js";

/** The paper lanterns over the stair */
const lanterns = (fine) =>
  board([-4.5, 6.55, -2.55, 7.3], fine, (board) => {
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

/** The planting along the garden wall */
const garden = (fine) =>
  board([2.1, 0, 7.2, 0.95], fine, (board) => {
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

/** The rooms, as [geometry, picture] pairs. fine is pixels to the metre. */
export const rooms = (fine) => [family(fine), guests(fine), lanterns(fine), garden(fine)];
