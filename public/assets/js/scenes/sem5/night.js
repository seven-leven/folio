/** Day and night: the button (what glows: night/after-dark.js). */
import { nightSwitch } from "../kit/controls.js";

/** The Night button */
export function button({ nightButton }) {
  nightSwitch(nightButton);
}
