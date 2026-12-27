/** Where it is seen from: floating, and leaning with the pointer or phone. */
/** @import { Made } from "types/sem5.ts" */
import { leaning, reduceMotion } from "../kit/stage.js";

/**
 * A slow spring that gives way when pressed or tilted
 * @param {Made} made
 */
export function floating({ stage, tiltButton, note, renderer }) {
  const bob = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 },
    push = leaning(stage, tiltButton, note);
  let down = 0;
  renderer.domElement.addEventListener("pointerdown", () => (down = performance.now()));
  renderer.domElement.addEventListener("pointerup", () => {
    if (performance.now() - down < 220) bob.vy -= 1.1;
  });
  const still = reduceMotion;
  return { bob, push, still };
}
