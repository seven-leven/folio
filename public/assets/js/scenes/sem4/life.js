/** What lives in it: people, the buggy, the hand-drawn figures. */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { buggy } from "./life/buggy.js";
import { bicycle, butterfly, scooter, washing } from "./life/things.js";
import { CUT, SHEET } from "./measures.js";
import { figureBreeze, figureVertex, figureFragment } from "./shaders/life.js";
import { SHEET_UNIT, PAIR } from "./measures.js";

const FLOOR = 4.52; // the guests' floor
const DECK = 0.47;

/**
 * The people the drawing shows
 * @param {Made} made
 */
export function people({ stand }) {
  stand("fish", 10.9, -3.1, 1.15);
  stand("cards", -0.6, -3.7, 1.4, { y: DECK });
  stand("lounge", 0.4, 4.1, 1.15, { y: DECK, lo: 0.5, hi: 0.77 });
  stand("balcony", 2.1, 0.1, 1.72, { y: FLOOR, lo: 0.5, hi: 0.77 });
}

/**
 * Washing out, a bicycle by the gate, scooters, butterflies
 * @param {Made} made
 */
export function things({ stand }) {
  stand(washing(), 6.2, -5.9, 1.9, { sway: 0.02, low: true, lo: 0.45, hi: 0.9 });
  stand(bicycle(), 17.2, -2.2, 1.15, { lo: 0.45, hi: 0.9 });
  stand(scooter(), 5.6, -8.3, 1.15, { lo: 0.45, hi: 0.9 });
  stand(scooter(), 16.6, 6.4, 1.15, { lo: 0.45, hi: 0.9, flip: -1 });
  const wings = butterfly();
  for (const [i, [x, z]] of [
    [8.2, -2.6],
    [12.4, 4.6],
    [5.4, 4.8],
    [13.8, -4.2],
  ].entries()) {
    const m = stand(wings, x, z, 0.42, { y: 1.3, lo: 0.4, hi: 0.9 });
    m.userData.fly = i;
    m.userData.home = [x, z];
  }
}

/**
 * The buggy, and the butterflies
 * @param {Made} made
 */
export function comingAndGoing({ scene, time, ink, pen, blue, over, flat }) {
  const [cart, drive] = buggy({ scene, flat, ink, over, pen, blue });
  const flutter = (m) => {
    const { fly, home } = m.userData;
    const t = time.value * 0.5 + fly * 5;
    m.position.set(
      home[0] + 1.3 * Math.sin(t) + 0.4 * Math.sin(t * 2.7),
      1.4 + 0.5 * Math.sin(t * 1.9),
      home[1] + 1.1 * Math.sin(t * 0.77 + 2),
    );
    m.scale.x *= 0.25 + 0.75 * Math.abs(Math.cos(time.value * 6 + fly));
  };
  return { cart, drive, flutter };
}

/**
 * The hand-drawn figures, cut out one by one, and how each moves
 * @param {Made} made
 */
export function figures({ tex, time, over, put, drawn }) {
  // what the breeze moves on it, in 1/1400 of the sheet's width: [left, top, right, bottom], [hinge, reach,
  // how far, ripple], [speed, phase, 1 if held at both ends, lean]. The lines are the drawing's, only bent.
  const MOVES = [
    [
      [452, 193, 478, 226],
      [228, -34, 5, 1.5],
      [1.6, 0, 0, 0],
    ], // the cat's tail
  ];
  const BREEZE = figureBreeze({ MOVES });
  // the hand-drawn figures, cut out one by one from the sheet: [left, top, right, bottom], how deep, moved over
  const figures = /** @type {[box: number[], deep: number, over: number][]} */ ([
    [[390, 186, 482, 276], 0.9 - CUT, 0.12], // the cat, on the railing behind
    [[522, 732, 608, 775], 0.02, 0], // the one asleep
    [[1025, 203, 1098, 399], 0.02, 0], // on the balcony
    [[783, 644, 1004, 818], PAIR, -0.2], // the two at the table, on the far deck
    [[1036, 664, 1236, 868], 0.02, 0], // hedge
    [[1236, 652, 1356, 868], 0.03, 0], // watering
  ]).map(([[x0, y0, x1, y1], z, over_]) => {
    const geometry = new T.PlaneGeometry((x1 - x0) * SHEET_UNIT, (y1 - y0) * SHEET_UNIT);
    const tall = (1400 * SHEET.h) / SHEET.w;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (x0 + (x1 - x0) * uv.getX(i)) / 1400, 1 - (y0 + (y1 - y0) * (1 - uv.getY(i))) / tall);
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      ...over,
      uniforms: {
        t: time,
        map: { value: tex("section") },
        opacity: { value: 0 },
        line: { value: new T.Color(0x5b7371) },
      },
      vertexShader: figureVertex,
      fragmentShader: figureFragment({ BREEZE, SHEET }),
    });
    const mesh = put(new T.Mesh(geometry, material), z, z < 0 ? 3.5 : 8, 1);
    mesh.userData.flat = y0 > 700; // asleep on its boxes
    mesh.position.x = SHEET.x + ((x0 + x1) / 2) * SHEET_UNIT + over_;
    mesh.position.y = SHEET.y - ((y0 + y1) / 2) * SHEET_UNIT;
    return mesh;
  });
  // and its z's, drifting off
  const dozing = [0, 1, 2].map(() =>
    drawn([-0.5, 0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], 1.5, 0.05),
  ); // prettier-ignore
  return { figures, dozing };
}
