/** What happens on every frame, and at each size: it draws on demand. */
import { reduceMotion } from "../kit/stage.js";

/** Draws only while something moves, and fits the picture to its figure */
export function onDemand({ stage, renderer, scene, camera, controls, state }) {
  // --- Render on demand -----------------------------------------------------------
  let queued = false;
  state.tween = null;
  state.look = null; // the project's own drawing style, once the model is in
  const frame = (now) => {
    queued = false;
    if (state.tween) state.stepTween(now);
    if (controls.update() || state.tween) request();
    if (state.look?.on) state.look.render();
    else renderer.render(scene, camera);
  };
  const request = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(frame);
    }
  };
  controls.addEventListener("change", request);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    state.look?.resize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  };
  new ResizeObserver(resize).observe(stage);
  return { request, resize };
}

/** Redraws what drifts, about 30 times a second, while it is on screen */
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
    const tick = (t) => {
      if (!seen) return;
      requestAnimationFrame(tick);
      if (t - last < 30 || !(soft || pages || fan || state.look?.on)) return;
      // If the device can't keep up, first move things less often, then give up a little sharpness: never
      // below what the screen shows anyway on a plain page
      ticks++;
      slow = ticks > 45 && last && t - last > 58 && t - last < 400 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 20) {
        slow = 0;
        if (every < 4) every++;
        else if (renderer.getPixelRatio() > least) {
          renderer.setPixelRatio(Math.max(least, renderer.getPixelRatio() * 0.85));
          resize();
        }
      }
      const dt = Math.min(t - last, 100) / 1000;
      clock += dt;
      last = t;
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

/** Onto the page, at the view the link asks for */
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
