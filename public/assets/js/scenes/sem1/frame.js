/** What happens on every frame, and at each size: it draws on demand. */
/** @import { Made } from "types/sem1.ts" */
import { reduceMotion } from "../kit/stage.js";

/**
 * Redraws what drifts, about 30 times a second, while it is on screen
 * @param {Made} made
 */
export function keepMoving({ stage, renderer, request, resize, model, pages, fan, soft, state }) {
  // A look that drifts, or a soft part, is redrawn about 30 times a second, but only while it's on the screen
  if ((state.look?.drift || soft || pages || fan) && !reduceMotion) {
    let seen = false;
    let last = 0;
    let slow = 0;
    let ticks = 0;
    // On a phone, things move on every second drawing, as hand-drawn animation does; the paint still flows on each
    let every = matchMedia("(pointer: coarse)").matches ? 2 : 1;
    let owed = 0;
    const least = Math.min(devicePixelRatio, 1.6);
    let clock = 0;
    const tick = (now) => {
      if (!seen) return;
      requestAnimationFrame(tick);
      if (now - last < 30 || !(soft || pages || fan || state.look?.on)) return;
      // If the device can't keep up, first move things less often, then give up a little sharpness: never
      // below what the screen shows anyway on a plain page
      ticks++;
      slow = ticks > 45 && last && now - last > 58 && now - last < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 20) {
        slow = 0;
        if (every < 4) every++;
        else if (renderer.getPixelRatio() > least) {
          renderer.setPixelRatio(Math.max(least, renderer.getPixelRatio() * 0.85));
          resize();
        }
      }
      const dt = Math.min(now - last, 100) / 1000;
      clock += dt;
      last = now;
      if (state.look?.on) state.look.drift?.(clock);
      owed += dt;
      if ((soft || pages || fan) && ticks % every === 0) {
        soft?.step(owed);
        const blowing = fan?.angle() ?? 0;
        fan?.step(owed);
        if (fan && blowing < 0.85 && fan.angle() >= 0.85) pages?.gust();
        pages?.step(owed);
        model.userData.shape = clock;
        owed = 0;
      }
      request();
    };
    new IntersectionObserver(([entry]) => {
      const was = seen;
      seen = entry.isIntersecting;
      if (seen && !was) requestAnimationFrame(tick);
    }).observe(stage);
  }
}

/**
 * Onto the page, at the view the link asks for
 * @param {Made} made
 */
export function ready({ fig, stage, renderer, resize, goTo }) {
  stage.append(renderer.domElement);
  goTo("outside");
  resize();
  // A shared link can ask for a view or the night: sem1.html?3d=night,inside
  const asked = new URLSearchParams(location.search).get("3d");
  if (!asked) return;
  const wait = new MutationObserver(() => {
    if (!fig.classList.contains("is-live")) return;
    wait.disconnect();
    for (const want of asked.split(",").filter(Boolean))
      fig.querySelector(want === "night" ? "[data-mv-night]" : `[data-mv-view="${CSS.escape(want)}"]`)?.click();
  });
  wait.observe(fig, { attributes: true, attributeFilter: ["class"] });
}
