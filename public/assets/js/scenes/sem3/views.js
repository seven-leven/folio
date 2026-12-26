/** Where it is seen from: turning, the story (views/story.js), the camera, the buttons. */
import * as T from "three";
import { ease } from "../kit/ease.js";
import { reduceMotion } from "../kit/stage.js";
import { DONE, MAUVE } from "./measures.js";
import { story } from "./views/story.js";

/** Turning it by hand */
export function turning({ slider, canvas, state }) {
  Object.assign(state, { yaw: 0, pitch: 0 });
  let drag = null;
  state.view = +slider.value;
  canvas.onpointerdown = (e) => {
    state.settle = false;
    drag = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (!drag) return;
    state.yaw -= (e.clientX - drag[0]) * 0.005;
    state.pitch = Math.max(-0.2, Math.min(0.5, state.pitch + (e.clientY - drag[1]) * 0.003));
    drag = [e.clientX, e.clientY];
  };
}

/** The story, from grey blocks to the drain below the street */
export function parti({ scene, DAY, steel, skeleton, storeys, needles, wet, slabs, tree, folk }) {
  const act = story({ S: scene, F: skeleton, G: storeys, steel, needles, DAY, tree, folk, wet, slabs, MAUVE });
  return { act };
}

/** Where the camera stands along the story, and how far it is cut */
export function camera({ scene, camera, cut, CUT, cable, needles, L, folk, fill, state }) {
  const eye = camera.clone(),
    target = new T.Vector3(),
    size = new T.Vector2();
  const place = (all) => {
    const dig = ease(0.86, 0.94, all),
      s = Math.max(0, (all - 0.71) / 0.15),
      t = ease(0, 1, s),
      w = ease(0, 0.17, all),
      tall = camera.aspect < 1,
      a = -0.12 - w * 0.2 - t * 0.96 + state.yaw,
      up = 0.07 + w * 0.05 - t * 0.04 + state.pitch,
      d =
        (31 + 15 * w + 4 * ease(0.4, 0.55, all) * (tall ? 0 : 1) - t) *
        (tall ? 1.36 : 1) *
        (1 - (tall ? 0.33 : 0.54) * dig);
    scene.fog.near = d + 8;
    scene.fog.far = d + 95;
    target.set(
      t * 0.2,
      3.4 + w * (tall ? 2.6 : 2.7) + ease(0.4, 0.55, all) * (tall ? 0 : 1.7) + t * (tall ? 0 : 0.4),
      1 - t,
    );
    target.y += ((tall ? -0.3 : 0.3) - target.y) * dig;
    target.z += 3.3 * dig;
    camera.position.set(
      target.x + Math.sin(a) * Math.cos(up) * d,
      Math.max(0.6, target.y + Math.sin(up) * d),
      target.z + Math.cos(a) * Math.cos(up) * d,
    );
    camera.lookAt(target);
    cut.constant =
      s < 0.004
        ? 90
        : s < 0.45
          ? T.MathUtils.lerp(27, 0.05 - L, ease(0, 0.45, s))
          : T.MathUtils.lerp(0.05 - L, 1.62, ease(0.45, 0.9, s));
    CUT.value = cut.constant;
    cable.color
      .set(0x59607a)
      .lerp(
        new T.Color(MAUVE).multiplyScalar(1.12),
        Math.max(ease(0.6, 0.95, s), ease(0.42, 0.47, all) * (1 - ease(0.6, 0.7, all))),
      );
    fill.intensity = (1.5 - 0.7 * state.day) * ease(0.45, 0.9, s);
    const thick = 0.012 + 0.018 * Math.max(ease(0.6, 0.95, s), ease(0.42, 0.47, all) * (1 - ease(0.6, 0.7, all)));
    for (const n of needles) n.scale.x = n.scale.z = thick;
    for (const f of folk) f.rotation.y = Math.atan2(camera.position.x - f.position.x, camera.position.z - f.position.z);
  };
  return { eye, target, size, place };
}

/** The steps in words, Play, and the section's own button */
export function controls({ slider, note, playButton, wholeButton, state }) {
  const STEPS = [
    [0, "Mapping overwhelming urban stress"],
    [0.1, "Pinpointing pressure"],
    [0.21, "Containing urban stress"],
    [0.43, "The first floor, hung"],
    [0.6, "Releasing pressure"],
    [0.75, "Section X-X"],
    [0.885, "Infiltrating flood water using french drain"],
  ];
  const caption = (s) => {
    const k = STEPS.findLast(([a]) => s >= a)[1];
    if (note.textContent !== k) note.textContent = k;
  };
  // once it stands, the section can be closed and opened at will; the street stays as the story left it
  Object.assign(state, { whole: false, out: 0, settle: false, shown: null });
  const isWhole = () => state.whole || +slider.value < 0.76,
    close = (on) => {
      state.whole = on;
    }; // the button names where it goes
  wholeButton.addEventListener("click", () => {
    play(false);
    if (!state.whole && isWhole()) {
      slider.value = 1;
      state.view = 1;
      state.out = 1;
    } else close(!state.whole);
    state.settle = true;
  });
  state.spot = 0;
  const play = (on) => {
    state.playing = on;
    state.spot = +slider.value;
    playButton.textContent = on ? "Pause" : "Play";
  };
  playButton.hidden = false;
  playButton.addEventListener("click", () => {
    if (!state.playing && +slider.value >= 0.995) {
      slider.value = 0;
      state.view = 0;
    }
    close(false);
    play(!state.playing);
  });
  slider.addEventListener("input", () => {
    play(false);
    close(false);
  });
  if (+slider.value === 0) {
    if (reduceMotion) slider.value = state.view = DONE;
    else play(true);
  }
  return { caption, isWhole, play };
}
