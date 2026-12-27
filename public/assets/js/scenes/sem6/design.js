/** The design itself: the courtyard building, and the stone it came from (pieces in design/). */
/** @import { Made } from "types/sem6.ts" */
import { building } from "./design/building.js";
import { clay } from "./design/clay.js";

/**
 * The building, storey by storey
 * @param {Made} made
 */
export function house({ head, way, part, scene }) {
  const { G: groups, SHAPING, floor } = building(scene, head, way, part);
  return { groups, SHAPING, floor };
}

/**
 * The artwork the building breaks out of
 * @param {Made} made
 */
export function artwork({ head, scene }) {
  const stone = clay(head);
  scene.add(stone.mesh);
  return { stone };
}
