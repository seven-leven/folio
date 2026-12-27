/** Day and night: the button (what glows: night/after-dark.js). */
/** @import { Made } from "types/sem5.ts" */
import { nightSwitch } from "../kit/controls.js";

/**
 * The Night button
 * @param {Made} made
 */
export function button({ nightButton }) {
  nightSwitch(nightButton);
}
