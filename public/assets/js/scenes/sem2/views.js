/** Where it is seen from: named places, buttons, story, tags. */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { buttonRow } from "../kit/controls.js";
import { LAYERS } from "./design/parts.js";

/**
 * The views' buttons, the story, night, and turning by hand
 * @param {Made} made
 */
export function controls({ slider, note, nightButton, playButton, buttons, canvas, VIEWS, state }) {
  // the views' two rows of buttons go above the page's own bar
  const viewRow = buttonRow("Views", buttons),
    subRow = buttonRow("Closer views", buttons),
    over = document.createElement("div"),
    legend = document.createElement("ol");
  over.className = "model-viewer__tags";
  over.setAttribute("aria-hidden", "true");
  legend.className = "model-viewer__key";
  note.after(legend);
  const button = (text, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.dataset.k = k;
    b.addEventListener("click", () => pick(k));
    return b;
  };
  const pick = (pick) => {
    state.view = pick;
    state.yaw = state.pitch = 0;
    state.zoom = 1;
    const top = VIEWS[pick].in ?? pick;
    for (const b of /** @type {HTMLCollectionOf<HTMLElement>} */ (viewRow.children))
      b.setAttribute("aria-pressed", String(b.dataset.k === top));
    const subs = VIEWS[top].sub ? Object.entries(VIEWS).filter(([q, v]) => q === top || v.in === top) : [];
    if (subRow.dataset.of !== top) {
      subRow.dataset.of = top;
      subRow.replaceChildren(...subs.map(([q, v]) => button(v.sub, q)));
    }
    subRow.hidden = !subs.length;
    for (const b of /** @type {HTMLCollectionOf<HTMLElement>} */ (subRow.children))
      b.setAttribute("aria-pressed", String(b.dataset.k === pick));
    if (pick !== "whole" && +slider.value < 0.98) {
      play(false);
      slider.value = 1;
    }
    tag();
  };
  for (const [k, v] of Object.entries(VIEWS)) if (!v.in) viewRow.append(button(v.name, k));
  state.tags = [];
  const tag = () => {
    const list =
      state.view === "floor"
        ? LAYERS.map(([, , n, sub], k) => ({ n, sub, k, p: new T.Vector3() }))
        : (VIEWS[state.view].tags ?? []).map(([n, p]) => ({ n, p: new T.Vector3(...p) }));
    over.replaceChildren();
    legend.replaceChildren();
    state.tags = list.map((tag, at) => {
      const label = document.createElement("b"),
        i = document.createElement("i"),
        num = document.createElement("span"),
        words = document.createElement("em"),
        item = document.createElement("li");
      num.textContent = at + 1;
      words.textContent = tag.n;
      label.append(num, words);
      if (tag.sub) {
        const s = document.createElement("small");
        s.textContent = tag.sub;
        words.append(s);
      }
      item.textContent = tag.sub ? `${tag.n}: ${tag.sub}` : tag.n;
      over.append(i, label);
      legend.append(item);
      return { ...tag, b: label, i };
    });
  };
  const STEPS = /** @type {[from: number, words: string][]} */ ([
    [0, "A hexagon on paper"],
    [0.06, "Extrude it"],
    [0.16, "Divide it into 3 parts"],
    [0.24, "Twist the parts"],
    [0.34, "Remove the middle mass"],
    [0.44, "Divide the bottom floor"],
    [0.54, "Add structural support"],
    [0.7, "Fill it in"],
    [0.84, "Let the children in"],
    [0.93, null],
  ]);
  Object.assign(state, { playing: false, playedTo: 0 });
  const play = (on) => {
    state.playing = on;
    state.playedTo = +slider.value;
    playButton.textContent = on ? "Pause" : "Draw it again";
  };
  playButton.hidden = false;
  playButton.addEventListener("click", () => {
    if (state.playing) return play(false);
    if (+slider.value > 0.99) slider.value = 0;
    pick("whole");
    play(true);
  });
  slider.addEventListener("input", () => {
    play(false);
    if (state.view !== "whole") pick("whole");
  });
  Object.assign(state, { dark: false, blue: false });
  const toggle = (b, set) =>
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      set(on);
    });
  const pen = document.createElement("button");
  pen.type = "button";
  pen.textContent = "Blue pen";
  pen.setAttribute("aria-pressed", "false");
  nightButton.before(pen);
  nightButton.hidden = false;
  toggle(pen, (on) => {
    state.blue = on;
  });
  toggle(nightButton, (on) => {
    state.dark = on;
    over.classList.toggle("is-night", on);
  });
  let close = false; // the wheel scrolls the page until the drawing is pressed
  state.drag = null;
  const fingers = new Map();
  canvas.onpointerdown = (e) => {
    close = true;
    fingers.set(e.pointerId, e);
    state.drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (event) => {
    if (!state.drag || !fingers.has(event.pointerId)) return;
    if (fingers.size === 2) {
      const o = [...fingers].find(([k]) => k !== event.pointerId)[1],
        p = fingers.get(event.pointerId);
      state.zoom = Math.min(
        1.6,
        Math.max(
          0.35,
          (state.zoom * Math.hypot(p.clientX - o.clientX, p.clientY - o.clientY)) /
            Math.hypot(event.clientX - o.clientX, event.clientY - o.clientY),
        ),
      );
    } else {
      state.yaw -= (event.clientX - state.drag[0]) * 0.005;
      state.pitch = Math.max(-0.6, Math.min(1.1, state.pitch + (event.clientY - state.drag[1]) * 0.004));
    }
    fingers.set(event.pointerId, event);
    state.drag = [event.clientX, event.clientY];
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
    if (!fingers.size) state.drag = null;
  };
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!close) return;
      event.preventDefault();
      state.zoom = Math.min(1.6, Math.max(0.3, state.zoom * Math.exp(event.deltaY * 0.001)));
    },
    { passive: false },
  );
  canvas.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") close = false;
  });
  return { over, legend, pick, STEPS, play };
}
