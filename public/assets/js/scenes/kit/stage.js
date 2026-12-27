/** Runs a scene inside its figure: size, sharpness, pausing off screen, less work when it is slow; and tilt. */

export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Runs a scene while it is on screen. resize(w, h, dots) and frame(ms, dt) are the scene's own;
 * lighter(step) is asked to do less, a step at a time, when frames take too long.
 */
export function run({ stage, renderer, resize, frame, lighter }) {
  let dots = Math.min(devicePixelRatio, stage.clientWidth < 700 ? 2.5 : 2); // small screens show every dot
  let seen = true;
  let last = 0;
  let slow = 0;
  let count = 0;
  let step = 0;
  const fit = () => {
    if (stage.clientWidth && stage.clientHeight) resize(stage.clientWidth, stage.clientHeight, dots);
  };
  const tick = (millis) => {
    const gap = millis - last;
    last = millis;
    frame(millis, Math.min(0.05, gap / 1000 || 0.016));
    // Forty frames in a row decide; a gap over 250 ms is a pause, not a slow frame
    if (gap > 250) return;
    count++;
    if (gap > 26) slow++;
    if (count < 40) return;
    if (slow > 24 && step < 3) {
      step++;
      if (step < 3) lighter(step);
      else if (dots > 1.6) {
        dots = 1.6; // no lower: a blurred drawing is worse than a slow one
        fit();
      }
    }
    count = slow = 0;
  };
  const play = () => renderer.setAnimationLoop(seen && !document.hidden ? tick : null);
  new IntersectionObserver((entries) => {
    seen = entries.at(-1).isIntersecting; // several may arrive at once: the last is now
    play();
  }).observe(stage);
  document.addEventListener("visibilitychange", play);
  new ResizeObserver(fit).observe(stage);
  fit();
  play();
}

/**
 * Lean, from the pointer or a tilted phone: { x, z } from -1 to 1. A phone's level is where it is
 * held, followed slowly. The button shows on touch screens; iPhones ask for permission on its tap.
 */
export function leaning(stage, button, note) {
  const lean = { x: 0, z: 0 };
  stage.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = stage.getBoundingClientRect();
    lean.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    lean.z = ((event.clientY - box.top) / box.height) * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => {
    lean.x = lean.z = 0;
  });
  if (!button || !matchMedia("(pointer: coarse)").matches || !("DeviceOrientationEvent" in window)) return lean;

  const say = (text) => note && (note.textContent = text);
  let level = null;
  let on = false;
  let heard = false;
  const turn = (e) => {
    if (e.beta === null || e.gamma === null) return;
    heard = true;
    const side = Math.abs(screen.orientation?.angle ?? 0) % 180 === 90;
    const now = side ? { x: e.beta, z: e.gamma } : { x: e.gamma, z: e.beta };
    level ??= { ...now };
    for (const k of ["x", "z"]) {
      level[k] += (now[k] - level[k]) * 0.002;
      lean[k] = Math.max(-1, Math.min(1, (now[k] - level[k]) / 22));
    }
  };
  const set = (want) => {
    on = want;
    button.setAttribute("aria-pressed", String(on));
    level = null;
    lean.x = lean.z = 0;
    if (on) addEventListener("deviceorientation", turn);
    else removeEventListener("deviceorientation", turn);
  };
  const begin = async (asked) => {
    try {
      const answer = (await /** @type {any} */ (DeviceOrientationEvent).requestPermission?.()) ?? "granted";
      if (answer !== "granted") throw new Error(answer);
    } catch {
      if (asked) say("Tilt is blocked: allow motion for this site in the browser's settings, then press Tilt again.");
      return;
    }
    say("");
    set(true);
    setTimeout(() => {
      if (heard || !on) return;
      set(false);
      if (asked) say("This device doesn't report its tilt.");
    }, 1500);
  };
  button.hidden = false;
  button.addEventListener("click", () => (on ? set(false) : begin(true)));
  if (!reduceMotion) begin(false);
  return lean;
}
