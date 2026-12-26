/** The design itself: the courtyard building, and the stone it came from (pieces in design/). */
import { building } from "./design/building.js";
import { clay } from "./design/clay.js";

/** The building, storey by storey */
export function house({ head, way, part, scene }) {
  const { G: groups, SHAPING, floor } = building(scene, head, way, part);
  return { groups, SHAPING, floor };
}

/** The artwork the building breaks out of */
export function artwork({ head, scene }) {
  const stone = clay(head);
  scene.add(stone.mesh);
  return { stone };
}
