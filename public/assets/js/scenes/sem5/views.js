/** Where it is seen from: floating, and leaning with the pointer or phone. */
/** @import { Made } from "types/sem5.ts" */
import { leaning, reduceMotion } from "../kit/stage.js";
import { afloat } from "./design/afloat.js";

/**
 * Afloat, and giving way where it is pressed or tilted
 * @param {Made} made
 */
export function floating({ stage, tiltButton, note, renderer, camera, controls }) {
  const float = afloat(0, 0, true),
    push = leaning(stage, tiltButton, note);
  let down = 0;
  renderer.domElement.addEventListener("pointerdown", () => (down = performance.now()));
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (performance.now() - down > 220) return;
    // a tap to one side pushes that side down
    const box = stage.getBoundingClientRect();
    const across = (((event.clientX - box.left) / box.width) * 2 - 1) * 3;
    const right = camera.position.clone().sub(controls.target).setY(0).normalize();
    float.knock(120, right.z * across, -right.x * across);
  });
  const still = reduceMotion;
  return { float, push, still };
}
