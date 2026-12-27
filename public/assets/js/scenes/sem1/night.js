/** Day and night: how night falls. */
/** @import { Made } from "types/sem1.ts" */
import { reduceMotion } from "../kit/stage.js";

/**
 * Night falls over a couple of seconds
 * @param {Made} made
 */
export function falls({ fig, request, setLook, state }) {
  // Night, for a look that has one: it falls over a couple of seconds
  const nightBtn = fig.querySelector("[data-mv-night]");
  if (state.look?.setNight && nightBtn) {
    nightBtn.hidden = false;
    let dark = 0;
    nightBtn.addEventListener("click", () => {
      const on = nightBtn.getAttribute("aria-pressed") !== "true";
      nightBtn.setAttribute("aria-pressed", String(on));
      setLook(true);
      let last = performance.now();
      const fall = (t) => {
        if ((nightBtn.getAttribute("aria-pressed") === "true") !== on) return; // pressed again meanwhile
        dark = reduceMotion
          ? Number(on)
          : Math.max(0, Math.min(1, dark + ((on ? 1 : -1) * Math.max(0, t - last)) / 2200));
        last = t;
        state.look.setNight(dark * dark * (3 - 2 * dark));
        request();
        if (dark !== Number(on)) requestAnimationFrame(fall);
      };
      requestAnimationFrame(fall);
    });
  }
}
