/** What lives in it: wind, pages, fan, bean bag (life/soft.js). */
import * as T from "three";
import { reduceMotion } from "../kit/stage.js";
import { createFan, createPages, createSoft } from "./life/soft.js";

/**
 * Tipping the phone makes a look's wet paint run, while the model stays still. With a mouse, the
 * pointer's place over the model tips it instead. The way the phone is first held counts as level,
 * and level follows a new way of holding it over half a minute or so. It starts by itself
 * where the phone allows; iPhones must be asked from a tap, so there it waits for the button. If nothing arrives, it says so.
 */
function tiltPaint(fig, stage, setLean, request) {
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
    if (Math.hypot(...left) > 0.004) go();
  };
  const go = () => {
    if (!running) {
      running = true;
      requestAnimationFrame(step);
    }
  };
  const tip = (x, y) => {
    to[0] = Math.max(-1.3, Math.min(1.3, x));
    to[1] = Math.max(-1.3, Math.min(1.3, y));
    go();
  };

  if (matchMedia("(hover: hover)").matches && !reduceMotion) {
    stage.addEventListener("pointermove", (e) => {
      if (e.buttons) return; // turning the model
      const r = stage.getBoundingClientRect();
      tip(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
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
  const mustAsk = typeof DeviceOrientationEvent.requestPermission === "function";
  button.addEventListener("click", async () => {
    if (button.getAttribute("aria-pressed") === "true") return turnOff();
    if (mustAsk) {
      const answer = await DeviceOrientationEvent.requestPermission().catch(() => "denied");
      if (answer !== "granted") {
        tell("Motion access was refused. Close this tab, open the link again, tap Tilt and choose Allow.");
        return;
      }
    }
    turnOn();
  });
  if (reduceMotion) return;
  // Where asking isn't needed, or was answered before, this is granted without a tap
  const ready = mustAsk ? DeviceOrientationEvent.requestPermission().catch(() => "ask") : Promise.resolve("granted");
  ready.then((answer) => {
    if (button.getAttribute("aria-pressed") === "true") return;
    if (answer === "granted") turnOn();
    else tell("Tap Tilt, choose Allow, then tip your phone: the paint runs.");
  });
}

/** The open book's pages, and the fan that turns them */
export function wind({ camera, model }) {
  // An open book's loose page, if the model has one, turns in the wind
  const loose = model.getObjectByName("Page");
  let pages = null;
  if (loose) {
    let print = null;
    model.traverse((o) => {
      if (o.isMesh && o.material.name === "Book print") print = o.material;
    });
    pages = createPages({ page: loose, print: print ?? loose.material });
    if (reduceMotion) pages.still();
  }
  // A desk fan: it swings, its air crosses the room, and as it passes the book it turns the pages
  const fanHead = model.getObjectByName("Fan_head");
  let fan = null;
  if (fanHead && !reduceMotion) {
    fan = createFan({ head: fanHead, blades: model.getObjectByName("Fan_blades"), camera, room: model });
  }
  return { pages, fan };
}

/** The bean bag to press; paint and bag lean when the phone is tipped */
export function beanBag({ fig, stage, renderer, camera, request, model, originals, state }) {
  let soft = null; // the bean bag
  const lean = (x, y) => {
    state.look.setLean(x, y);
    soft?.tip(x, y);
  };
  if (state.look?.setLean) tiltPaint(fig, stage, lean, request);
  // One soft part, such as a bean bag, to press
  if (fig.dataset.soft && !reduceMotion) {
    let mesh = null;
    model.traverse((o) => {
      if (o.isMesh && originals.get(o)?.name?.toLowerCase() === fig.dataset.soft) mesh = o;
    });
    if (mesh) {
      soft = createSoft({ mesh });
      const ray = new T.Raycaster();
      const under = (e) => {
        const r = renderer.domElement.getBoundingClientRect();
        const at = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
        ray.setFromCamera(at, camera);
        const hit = ray.intersectObject(mesh, false)[0];
        return hit ? mesh.worldToLocal(hit.point) : null;
      };
      let from = null;
      renderer.domElement.addEventListener("pointermove", (e) => {
        if (e.buttons) return;
        const point = under(e);
        soft.touch(point);
        renderer.domElement.classList.toggle("is-soft", point !== null);
      });
      renderer.domElement.addEventListener("pointerleave", () => soft.touch(null));
      renderer.domElement.addEventListener("pointerdown", (e) => (from = [e.clientX, e.clientY]));
      renderer.domElement.addEventListener("pointerup", (e) => {
        const point = from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6 ? under(e) : null;
        if (point) soft.poke(point);
      });
    }
  }
  return { soft };
}
