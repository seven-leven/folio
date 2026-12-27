/** Tipping the phone, or moving the mouse over the model. */
import { reduceMotion } from "../../kit/stage.js";

/**
 * Tipping the phone makes a look's wet paint run, while the model stays still. With a mouse, the
 * pointer's place over the model tips it instead. The way the phone is first held counts as level,
 * and level follows a new way of holding it over half a minute or so. It starts by itself
 * where the phone allows; iPhones must be asked from a tap, so there it waits for the button. If nothing arrives, it says so.
 */
export function tiltPaint(fig, stage, setLean, request) {
  const now = [0, 0];
  const to = [0, 0];
  let running = false;
  const step = () => {
    running = false;
    const left = [to[0] - now[0], to[1] - now[1]];
    now[0] += left[0] * 0.1; // slow, like something wet
    now[1] += left[1] * 0.1;
    setLean(...now);
    request();
    if (Math.hypot(...left) > 0.004) chase();
  };
  const chase = () => {
    if (!running) {
      running = true;
      requestAnimationFrame(step);
    }
  };
  const tip = (x, y) => {
    to[0] = Math.max(-1.3, Math.min(1.3, x));
    to[1] = Math.max(-1.3, Math.min(1.3, y));
    chase();
  };

  if (matchMedia("(hover: hover)").matches && !reduceMotion) {
    stage.addEventListener("pointermove", (event) => {
      if (event.buttons) return; // turning the model
      const frame = stage.getBoundingClientRect();
      tip(((event.clientX - frame.left) / frame.width) * 2 - 1, 1 - ((event.clientY - frame.top) / frame.height) * 2);
    });
    stage.addEventListener("pointerleave", () => tip(0, 0));
  }

  const button = fig.querySelector("[data-mv-tilt]");
  if (!button || !("DeviceOrientationEvent" in window) || !matchMedia("(pointer: coarse)").matches) return;
  button.hidden = false;
  const note = fig.querySelector("[data-mv-note]");
  const tell = (text) => note && (note.textContent = text);
  let level = null;
  let felt = false;
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const onTilt = (e) => {
    if (e.beta === null) return;
    if (!felt) tell("");
    felt = true;
    // Which way is down, from the phone's own axes; unlike its angles, this has no jumps
    const [b, g] = [(e.beta * Math.PI) / 180, (e.gamma * Math.PI) / 180];
    const down = [Math.cos(b) * Math.sin(g), -Math.sin(b), -Math.cos(b) * Math.cos(g)];
    const turn = ((screen.orientation?.angle ?? 0) * Math.PI) / 180;
    const x = down[0] * Math.cos(turn) - down[1] * Math.sin(turn);
    const y = down[0] * Math.sin(turn) + down[1] * Math.cos(turn);
    const held = [Math.asin(Math.max(-1, Math.min(1, x))), Math.atan2(y, -down[2])];
    level ??= held.slice();
    level = level.map((l, i) => l + angle(held[i] - l) * 0.0006);
    tip(angle(held[0] - level[0]) / 0.3, angle(held[1] - level[1]) / 0.42); // full at 17 and 24 degrees
  };
  const turnOn = () => {
    button.setAttribute("aria-pressed", true);
    level = null;
    felt = false;
    window.addEventListener("deviceorientation", onTilt);
    setTimeout(() => {
      if (!felt && button.getAttribute("aria-pressed") === "true") {
        tell("No motion data from this phone. If this opened inside another app, open the page in Safari or Chrome.");
      }
    }, 2500);
  };
  const turnOff = () => {
    button.setAttribute("aria-pressed", false);
    window.removeEventListener("deviceorientation", onTilt);
    tell("");
    tip(0, 0);
  };
  const mustAsk = typeof (/** @type {any} */ (DeviceOrientationEvent).requestPermission) === "function";
  button.addEventListener("click", async () => {
    if (button.getAttribute("aria-pressed") === "true") return turnOff();
    if (mustAsk) {
      const answer = await /** @type {any} */ (DeviceOrientationEvent).requestPermission().catch(() => "denied");
      if (answer !== "granted") {
        tell("Motion access was refused. Close this tab, open the link again, tap Tilt and choose Allow.");
        return;
      }
    }
    turnOn();
  });
  if (reduceMotion) return;
  // Where asking isn't needed, or was answered before, this is granted without a tap
  const ready = mustAsk
    ? /** @type {any} */ (DeviceOrientationEvent).requestPermission().catch(() => "ask")
    : Promise.resolve("granted");
  ready.then((answer) => {
    if (button.getAttribute("aria-pressed") === "true") return;
    if (answer === "granted") turnOn();
    else tell("Tap Tilt, choose Allow, then tip your phone: the paint runs.");
  });
}
