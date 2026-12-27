/** What lives in it: wind, pages, fan, bean bag (life/soft.js). */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem1.ts" */
import * as T from "three";
import { reduceMotion } from "../kit/stage.js";
import { createFan, createPages, createSoft } from "./life/soft.js";

/**
 * The open book's pages, and the fan that turns them
 * @param {Made} made
 */
export function wind({ camera, model }) {
  // An open book's loose page, if the model has one, turns in the wind
  const loose = /** @type {AnyMesh} */ (model.getObjectByName("Page"));
  let pages = null;
  if (loose) {
    let print = null;
    model.traverse((/** @type {AnyMesh} */ child) => {
      if (child.isMesh && child.material.name === "Book print") print = child.material;
    });
    pages = createPages({ page: loose, print: print ?? loose.material });
    if (reduceMotion) pages.still();
  }
  // A desk fan: it swings, its air crosses the room, and as it passes the book it turns the pages
  const fanHead = model.getObjectByName("Fan_head");
  let fan = null;
  if (fanHead && !reduceMotion) {
    fan = createFan({ head: fanHead, blades: model.getObjectByName("Fan_blades"), camera, room: model });
  }
  return { pages, fan };
}

/**
 * The bean bag to press
 * @param {Made} made
 */
export function beanBag({ fig, renderer, camera, model }) {
  let soft = null; // the bean bag
  // One soft part, such as a bean bag, to press
  if (fig.dataset.soft && !reduceMotion) {
    let mesh = null;
    model.traverse((/** @type {AnyMesh} */ child) => {
      if (child.isMesh && child.material.name?.toLowerCase() === fig.dataset.soft) mesh = child;
    });
    if (mesh) {
      soft = createSoft({ mesh });
      const ray = new T.Raycaster();
      const under = (e) => {
        const frame = renderer.domElement.getBoundingClientRect();
        const at = new T.Vector2(
          ((e.clientX - frame.left) / frame.width) * 2 - 1,
          1 - ((e.clientY - frame.top) / frame.height) * 2,
        );
        ray.setFromCamera(at, camera);
        const hit = ray.intersectObject(mesh, false)[0];
        return hit ? mesh.worldToLocal(hit.point) : null;
      };
      let from = null;
      renderer.domElement.addEventListener("pointermove", (event) => {
        if (event.buttons) return;
        const point = under(event);
        soft.touch(point);
        renderer.domElement.classList.toggle("is-soft", point !== null);
      });
      renderer.domElement.addEventListener("pointerleave", () => soft.touch(null));
      renderer.domElement.addEventListener("pointerdown", (event) => (from = [event.clientX, event.clientY]));
      renderer.domElement.addEventListener("pointerup", (event) => {
        const point = from && Math.hypot(event.clientX - from[0], event.clientY - from[1]) < 6 ? under(event) : null;
        if (point) soft.poke(point);
      });
    }
  }
  return { soft };
}
