/** Day and night: lit rooms (night/glow.js) and the button. */
import { BOX, U } from "./look/paint.js";
import { glow } from "./night/glow.js";

/** Where light falls when it is dark */
export function glows({ head, way }) {
  U.uGlow.value = glow(head, way, BOX);
}
