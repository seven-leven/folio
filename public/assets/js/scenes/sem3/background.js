/** Behind everything: the sky (background/sky.js). */
/** @import { Made } from "types/sem3.ts" */
import { sky as heavens } from "./background/sky.js";

/**
 * The sky over the street
 * @param {Made} made
 */
export function skies({ scene, DAY }) {
  const heaven = heavens(scene, DAY);
  return { heaven };
}
