/** Behind everything: the sky (background/sky.js). */
import { sky as heavens } from "./background/sky.js";

/** The sky over the street */
export function skies({ scene, DAY }) {
  const heaven = heavens(scene, DAY);
  return { heaven };
}
