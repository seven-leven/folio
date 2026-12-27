/** What happens on every frame, and at each size: story, light, mirror. */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { ease } from "../kit/ease.js";
import { PIXEL } from "./background/sky.js";
import { DONE, ROAD } from "./measures.js";

/**
 * Fits the picture to its figure
 * @param {Made} made
 */
export function sizes({ renderer, camera, wet, size }) {
  const resize = (w, h, dots) => {
    PIXEL.value = dots;
    renderer.setPixelRatio(dots);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(size);
    wet.uR.value.copy(size);
  };
  return { resize };
}

/**
 * Moves the story, the light and the mirror, and draws
 * @param {Made} made
 */
export function frames({
  slider,
  wholeButton,
  renderer,
  scene,
  camera,
  cut,
  above,
  mirror,
  wet,
  street,
  land,
  wantDay,
  dawn,
  act,
  heaven,
  below,
  eye,
  target,
  place,
  flat,
  sheet,
  caption,
  isWhole,
  play,
  state,
}) {
  const frame = (millis, dt) => {
    const step = dt * 1000;
    if (state.playing && state.count > 4) {
      state.spot = Math.min(1, state.spot + step / 18000); // kept here, because the slider rounds to its own steps
      slider.value = state.spot;
      if (state.spot >= 1) play(false);
    }
    state.view += (+slider.value - state.view) * (1 - Math.exp(-step / 170));
    const want = wantDay();
    state.day = Math.abs(want - state.day) < 0.002 ? want : state.day + (want - state.day) * 0.06;
    const now = state.view;
    if (state.count < 2) state.view = state.count ? 0.71 : 0.34; // everything is drawn once, unseen, so nothing stutters when it first appears
    state.lampOn = act(state.view, state.day);
    dawn(state.day);
    heaven(ease(0.6, 0.72, state.view), millis / 1000);
    state.out = Math.max(0, Math.min(1, state.out + ((state.whole ? 1 : -1) * step) / 2400));
    const at = state.view > DONE ? T.MathUtils.lerp(state.view, DONE, ease(0, 1, state.out)) : state.view;
    if (state.settle) {
      state.yaw *= 0.93;
      state.pitch *= 0.93;
      if (Math.abs(state.yaw) + Math.abs(state.pitch) < 0.002) state.settle = false;
    }
    const label = isWhole() ? "Section" : "Whole building";
    if (wholeButton.textContent !== label) wholeButton.textContent = label;
    const can = now > 0.715;
    if (can !== state.shown) {
      state.shown = can;
      wholeButton.hidden = !can;
    }
    below(at, state.day, millis / 1000);
    place(at);
    caption(state.count < 2 ? now : at);
    wet.uT.value = millis / 1000;
    eye.copy(camera);
    eye.position.y = 2 * ROAD - eye.position.y;
    eye.lookAt(target.x, 2 * ROAD - target.y, target.z);
    eye.updateMatrixWorld();
    if (state.count % state.mirrorEvery === 0 || state.count < 5) {
      street.visible = land.visible = false;
      renderer.clippingPlanes = [cut, above];
      renderer.setRenderTarget(mirror);
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      street.visible = land.visible = true;
    }
    if (Math.abs(state.view - state.baked) > 0.0004 && state.view < 0.73 && state.count % 3 === 0) {
      state.baked = state.view;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.clippingPlanes = [cut];
    renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.render(sheet, flat);
    renderer.autoClear = true;
    state.view = now;
    if (++state.count === 2) {
      renderer.shadowMap.autoUpdate = false;
      state.baked = -1;
    }
  };
  return { frame };
}

/**
 * Onto the page
 * @param {Made} made
 */
export function ready({ stage, canvas, mirror, state }) {
  stage.append(canvas);
  const lighter = (step) => {
    state.mirrorEvery = 2 + step * 2;
    if (step === 2) mirror.setSize(384, 384);
  };
  return { lighter };
}
