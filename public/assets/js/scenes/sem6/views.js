/** Where it is seen from: the camera along the story, tours, buttons, turning by hand. */
/** @import { Made } from "types/sem6.ts" */
import * as T from "three";
import { buttonRow } from "../kit/controls.js";
import { ease } from "../kit/ease.js";
import { reduceMotion as calm } from "../kit/stage.js";
import { VIEWS } from "./measures.js";
import { section } from "./views/section.js";
import { shops } from "./views/shops.js";
import { SHARED } from "./look/paint.js";

const mixn = (a, b, t) => a + (b - a) * t;
const NOTE = /** @type {[from: number, words: string][]} */ ([
  [0, "The City that Forgets: one grey over everything"],
  [0.15, "Covers: the grey becomes the block"],
  [0.3, "Cracks: along the wind line"],
  [0.42, "Opens: two halves round a courtyard"],
  [0.54, "Lifts: one half goes up half a storey, and one walk climbs all the way round"],
  [0.68, "Breaks free: the colour was there all along"],
  [0.95, "Known Again"],
]);
const vec = (...a) => new T.Vector3(...a),
  CAM = /** @type {[told: number, turn: number, tip: number, away: number, at: T.Vector3, wide: number][]} */ ([
    [0, 214, 44, 100, vec(0, -3, 0), 34],
    [0.12, 220, 52, 104, vec(0, -3, 0), 34],
    [0.28, 226, 34, 132, vec(0, 13, 0), 34],
    [0.42, 226, 47, 134, vec(0, 13, 0), 34],
    [0.54, 226, 44, 128, vec(0, 15, 0), 34],
    [0.68, 224, 32, 126, vec(0, 15, 0), 34],
    [0.86, 214, 30, 130, vec(0, 14, 0), 34],
    [1, 156, 21, 138, vec(0, 15, 0), 34],
  ]); // [when, compass, up, far, at, lens]

/**
 * The tour along the shops
 * @param {Made} made
 */
export function shopTour({ head, over }) {
  const street = shops(head.stops, over);
  return { street };
}

/**
 * The section that slides through
 * @param {Made} made
 */
export function sectionTour({ head, over }) {
  const sec = section(head, over);
  return { sec };
}

/**
 * Where the camera stands, along the story and in each tour
 * @param {Made} made
 */
export function camera({ camera, climber, street, sec, state }) {
  const asked = new URLSearchParams(location.search).get("3d");
  Object.assign(state, {
    view: "whole",
    told: calm || (asked && asked !== "whole") ? 1 : 0,
    playing: false,
    turn: 0,
    tip: 0,
    zoom: 1,
    court: 0,
    night: 0,
    nightTo: 0,
    stopAt: 2,
    dirty: true,
    cutOn: false,
    held: 0,
  });
  const tour = { walk: 0, shops: 0, section: 0.16 };
  function pose(asp) {
    let i = 0;
    while (i < CAM.length - 2 && state.told > CAM[i + 1][0]) i++;
    const before = CAM[i],
      after = CAM[i + 1],
      along = ease(before[0], after[0], state.told),
      between = (k) => mixn(before[k], after[k], along),
      wide = asp < 1 ? mixn(Math.min(2.5, 1.26 / asp), Math.min(1.75, 0.9 / asp), ease(0.86, 1, state.told)) : 1;
    const ang = ((between(1) + state.turn) * Math.PI) / 180,
      up = (Math.min(86, Math.max(4, between(2) + state.tip)) * Math.PI) / 180,
      distance = between(3) * state.zoom * wide,
      at = before[4].clone().lerp(after[4], along);
    const place = vec(Math.sin(ang) * Math.cos(up), Math.sin(up), -Math.cos(ang) * Math.cos(up))
      .multiplyScalar(distance)
      .add(at);
    let fov = between(5);
    if (state.court > 0) {
      const k = ease(0, 1, state.court),
        g = ((state.turn - 8) * Math.PI) / 180,
        eye = vec(-9.4, 2.2, 10.6);
      place.lerp(eye, k);
      at.lerp(vec(eye.x + Math.sin(g + 0.78) * 20, 7.2 + state.tip * -0.4, eye.z - Math.cos(g + 0.78) * 20), k);
      fov = mixn(fov, asp < 1 ? 78 : 62, k);
    }
    if (state.view === "walk") fov = climber.view(tour.walk, state.turn, state.tip, state.zoom, asp < 1, place, at);
    if (state.view === "shops") fov = street.view(tour.shops, state.turn, state.tip, state.zoom, asp < 1, place, at);
    if (state.view === "section") fov = sec.view(state.turn, state.tip, state.zoom, asp, place, at);
    camera.fov = fov;
    camera.aspect = asp;
    camera.position.copy(place);
    camera.lookAt(at);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  return { asked, tour, pose };
}

/**
 * How far each view has got, and what it says
 * @param {Made} made
 */
export function words({ climber, street, sec, tour, state }) {
  const where = () => tour[state.view] ?? state.told;
  const words = () =>
    state.view === "walk"
      ? climber.note(tour.walk)
      : state.view === "shops"
        ? street.note(tour.shops)
        : state.view === "section"
          ? sec.note(tour.section)
          : state.view === "court"
            ? "In the courtyard, under the funa tree"
            : NOTE.findLast(([a]) => state.told >= a)[1];
  return { where, words };
}

/**
 * The views' buttons, Play, the slider and Night
 * @param {Made} made
 */
export function controls({ slider, nightButton, playButton, buttons, over, sec, tour, where, set, state }) {
  const row = buttonRow("Views", buttons);
  const pick = (name, on) => {
    state.view = name;
    state.turn = state.tip = 0;
    state.zoom = 1;
    state.stopAt = 2;
    if (name !== "whole") state.told = 1;
    if (name in tour) tour[name] = name === "section" ? 0.16 : 0;
    if (name === "section") {
      state.stopAt = sec.hero;
      if (!on) tour.section = sec.hero;
    }
    state.playing = on && name !== "court";
    for (const b of /** @type {HTMLCollectionOf<HTMLElement>} */ (row.children))
      b.setAttribute("aria-pressed", String(b.dataset.k === name));
    slider.previousElementSibling.textContent = VIEWS[name][1];
    slider.nextElementSibling.textContent = VIEWS[name][2];
    set();
  };
  for (const [k, [name]] of Object.entries(VIEWS)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.dataset.k = k;
    button.addEventListener("click", () => {
      if (k === "whole") state.told = 0;
      pick(k, !calm);
    });
    row.append(button);
  }
  playButton.hidden = nightButton.hidden = false;
  playButton.addEventListener("click", () => {
    if (state.view === "court") {
      state.told = 0;
      return pick("whole", true);
    }
    if (!state.playing && where() >= 1) {
      if (state.view in tour) tour[state.view] = 0;
      else state.told = 0;
    }
    state.playing = !state.playing;
    set();
  });
  slider.addEventListener("input", () => {
    state.playing = false;
    state.stopAt = 2;
    const v = +slider.value;
    if (state.view in tour) tour[state.view] = v;
    else {
      state.told = v;
      if (state.view === "court" && v < 0.97) pick("whole", false);
    }
    set();
  });
  const dark = (on) => {
    state.nightTo = on ? 1 : 0;
    nightButton.setAttribute("aria-pressed", String(on));
    over.classList.toggle("is-night", on);
    if (on && state.told < 0.8) {
      state.told = 1;
      state.playing = false;
      set();
    }
  };
  nightButton.addEventListener("click", () => dark(!state.nightTo));
  return { pick, dark };
}

/**
 * Turning and zooming by hand
 * @param {Made} made
 */
export function turning({ canvas, state }) {
  let close = false,
    pinch = 0; // the wheel scrolls the page until the drawing is pressed
  const down = new Map();
  canvas.addEventListener("pointerdown", (event) => {
    close = true;
    down.set(event.pointerId, [event.clientX, event.clientY]);
    canvas.setPointerCapture(event.pointerId);
  });
  for (const k of /** @type {const} */ (["pointerup", "pointercancel"]))
    canvas.addEventListener(k, (event) => {
      down.delete(event.pointerId);
      pinch = 0;
    });
  canvas.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") close = false;
  });
  canvas.addEventListener("pointermove", (event) => {
    const p = down.get(event.pointerId);
    if (!p) return;
    if (down.size === 1) {
      state.turn += (event.clientX - p[0]) * (state.view === "court" ? -0.16 : 0.3);
      state.tip = Math.max(-42, Math.min(50, state.tip + (event.clientY - p[1]) * 0.2));
    }
    down.set(event.pointerId, [event.clientX, event.clientY]);
    if (down.size === 2) {
      const [a, b] = [...down.values()],
        long = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) state.zoom = Math.max(0.35, Math.min(1.6, (state.zoom * pinch) / long));
      pinch = long;
    }
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!close) return;
      event.preventDefault();
      state.zoom = Math.max(0.35, Math.min(1.6, state.zoom * Math.exp(event.deltaY * 0.001)));
    },
    { passive: false },
  );
}

/**
 * Sets everything to how far the story has got
 * @param {Made} made
 */
export function stages({
  slider,
  note,
  playButton,
  toSun,
  groups,
  SHAPING,
  stone,
  green,
  line,
  folk,
  climber,
  town,
  earth,
  sec,
  aim,
  tour,
  where,
  words,
  state,
}) {
  function set() {
    const uniforms = stone.u,
      broken = ease(0.68, 0.95, state.told) * 0.0 + Math.min(1, Math.max(0, (state.told - 0.68) / 0.26));
    uniforms.uForm.value = ease(0.12, 0.28, state.told);
    uniforms.uGap.value = 0.1 + 0.1 * ease(0.26, 0.42, state.told);
    uniforms.uOpen.value = 0.17 * ease(0.29, 0.4, state.told) + 0.83 * ease(0.41, 0.54, state.told);
    uniforms.uLift.value = ease(0.54, 0.62, state.told);
    uniforms.uBreak.value = broken * 1.02;
    SHAPING.uCourt.value = ease(0.46, 0.54, state.told);
    SHAPING.uJoin.value = ease(0.58, 0.68, state.told);
    line.u.uDraw.value = ease(0.57, 0.69, state.told);
    line.u.uGone.value = ease(0.7, 0.84, state.told);
    SHAPING.uTint.value = ease(0.7, 0.88, state.told) * 1.6;
    SHARED.uDay.value = ease(0.69, 0.79, state.told);
    SHARED.uFront.value = state.told < 0.7 ? 0 : 30 + 900 * ease(0.7, 0.83, state.told) ** 2;
    green.grow.value = ease(0.78, 0.97, state.told);
    folk.u.uGrow.value = town.u.uGrow.value = ease(0.84, 0.99, state.told);
    groups.home.visible = groups.low.visible = state.told > 0.67;
    town.mesh.visible = state.told > 0.84;
    groups.site.visible = groups.land.visible = state.told > 0.7;
    groups.court.visible = state.told > 0.46;
    groups.bridge.visible = state.told > 0.58;
    stone.mesh.visible = broken < 1;
    line.mesh.visible = state.told > 0.56 && state.told < 0.85;
    green.group.visible = state.told > 0.78;
    folk.mesh.visible = state.told > 0.84;
    climber.group.visible = state.view === "walk";
    if ((state.view === "section") !== state.cutOn) {
      state.cutOn = !state.cutOn;
      toSun(...(state.cutOn ? [338, 40] : [238, 30]));
      aim();
    }
    SHARED.uCut.value.set(
      .../** @type {[x: number, y: number, z: number, d: number]} */ (
        state.cutOn ? sec.plane(tour.section) : [0, 0, 0, 99]
      ),
    );
    groups.inn.visible = earth.visible = state.cutOn;
    if (state.cutOn) line.mesh.visible = false;
    SHARED.uHere.value = 99;
    slider.value = where();
    const text = words();
    if (note.textContent !== text) note.textContent = text;
    playButton.textContent = state.playing ? "Pause" : where() >= 1 ? "Again" : "Play";
    state.dirty = true;
  }
  return { set };
}
