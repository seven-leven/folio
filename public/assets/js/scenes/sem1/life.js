/** What lives in it: wind, pages, fan, bean bag (life/soft.js). */
import * as T from "three";
import { reduceMotion } from "../kit/stage.js";
import { createFan, createPages, createSoft } from "./life/soft.js";

/** The open book's pages, and the fan that turns them */
export function wind({ camera, model }) {
  // An open book's loose page, if the model has one, turns in the wind
  const loose = model.getObjectByName("Page");
  let pages = null;
  if (loose) {
    let print = null;
    model.traverse((o) => {
      if (o.isMesh && o.material.name === "Book print") print = o.material;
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

/** The bean bag to press */
export function beanBag({ fig, renderer, camera, model }) {
  let soft = null; // the bean bag
  // One soft part, such as a bean bag, to press
  if (fig.dataset.soft && !reduceMotion) {
    let mesh = null;
    model.traverse((o) => {
      if (o.isMesh && o.material.name?.toLowerCase() === fig.dataset.soft) mesh = o;
    });
    if (mesh) {
      soft = createSoft({ mesh });
      const ray = new T.Raycaster();
      const under = (e) => {
        const r = renderer.domElement.getBoundingClientRect();
        const at = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
        ray.setFromCamera(at, camera);
        const hit = ray.intersectObject(mesh, false)[0];
        return hit ? mesh.worldToLocal(hit.point) : null;
      };
      let from = null;
      renderer.domElement.addEventListener("pointermove", (e) => {
        if (e.buttons) return;
        const point = under(e);
        soft.touch(point);
        renderer.domElement.classList.toggle("is-soft", point !== null);
      });
      renderer.domElement.addEventListener("pointerleave", () => soft.touch(null));
      renderer.domElement.addEventListener("pointerdown", (e) => (from = [e.clientX, e.clientY]));
      renderer.domElement.addEventListener("pointerup", (e) => {
        const point = from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6 ? under(e) : null;
        if (point) soft.poke(point);
      });
    }
  }
  return { soft };
}
