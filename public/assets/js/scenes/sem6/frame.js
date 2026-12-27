/** What happens on every frame, and at each size: story, tours, shadows, draw. */
/** @import { Made } from "types/sem6.ts" */
import { ease } from "../kit/ease.js";
import { reduceMotion as calm } from "../kit/stage.js";
import { SHARED } from "./look/paint.js";
import { VIEWS } from "./measures.js";

/**
 * Moves people, camera and light, and draws
 * @param {Made} made
 */
export function draws({
  renderer,
  scene,
  camera,
  floor,
  folk,
  climber,
  town,
  street,
  sec,
  sunT,
  blank,
  sun,
  renderTarget,
  post,
  screenScene,
  screenCamera,
  tour,
  pose,
  where,
  set,
  state,
}) {
  function draw(dt) {
    if (state.night !== state.nightTo) {
      state.night += Math.sign(state.nightTo - state.night) * Math.min(Math.abs(state.nightTo - state.night), dt / 1.6);
      state.dirty = true;
    }
    SHARED.uNight.value = ease(0, 1, state.night) * SHARED.uDay.value;
    if (state.playing) {
      if (state.view in tour)
        tour[state.view] = Math.min(
          1,
          state.stopAt,
          tour[state.view] + dt / { walk: climber.length, shops: street.length, section: 26 }[state.view],
        );
      else state.told = Math.min(1, state.told + dt / 26);
      if (where() >= Math.min(1, state.stopAt)) {
        state.playing = false;
        state.stopAt = 2;
      }
      set();
    }
    const inCourt = state.view === "court" ? 1 : 0,
      walking = state.view === "walk",
      time = SHARED.uTime.value;
    state.court += Math.sign(inCourt - state.court) * Math.min(Math.abs(inCourt - state.court), calm ? 1 : dt / 1.8);
    if (walking) SHARED.uHere.value = climber.pose(tour.walk, time);
    if (folk.mesh.visible) folk.step(time, walking, walking ? climber.share(tour.walk) : undefined);
    if (town.mesh.visible) town.step(time, walking);
    SHARED.uIn.value = { section: 0.5, shops: 0.7, walk: 0.62 }[state.view] ?? ease(0.2, 1, state.court);
    pose(camera.aspect || 1.6);
    street.tags(state.view === "shops" ? tour.shops : -1, camera);
    sec.tags(state.view === "section" ? tour.section : -1, camera);
    if (state.dirty ? state.held++ % 2 === 0 || !state.playing : state.held++ % 30 === 0) {
      SHARED.uShadow.value = blank;
      renderer.setRenderTarget(sunT);
      renderer.clear();
      floor.visible = false;
      renderer.render(scene, sun);
      floor.visible = true;
      state.dirty = false;
    }
    SHARED.uShadow.value = sunT.depthTexture;
    renderer.setRenderTarget(renderTarget);
    renderer.clear();
    renderer.render(scene, camera);
    post.uniforms.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    renderer.setRenderTarget(null);
    renderer.render(screenScene, screenCamera);
  }
  return { draw };
}

/**
 * Everything is prepared and drawn once first, so nothing stops the story later
 * @param {Made} made
 */
export async function ready({
  stage,
  renderer,
  canvas,
  over,
  scene,
  camera,
  sec,
  renderTarget,
  asked,
  tour,
  set,
  pick,
  dark,
  draw,
  state,
}) {
  renderer.setRenderTarget(renderTarget);
  await renderer.compileAsync(scene, camera);
  SHARED.uTime.value = 3;
  {
    const toldBefore = state.told;
    for (const [k, v] of /** @type {[string, number][]} */ ([
      ["whole", 0.5],
      ["whole", 0.66],
      ["whole", 0.8],
      ["walk", 1],
      ["shops", 1],
      ["section", 1],
    ])) {
      state.view = k;
      state.told = v;
      if (k === "section") tour.section = sec.hero;
      set();
      state.held = 0;
      draw(0);
    }
    state.told = toldBefore;
    state.view = "whole";
    state.held = 0;
  }
  if (asked === "night") {
    state.told = 1;
    dark(true);
  }
  pick(asked in VIEWS ? asked : "whole", !calm && asked !== "night");
  state.court = state.view === "court" ? 1 : 0;
  if (asked === "night") state.night = 1;
  stage.prepend(canvas);
  over.style.opacity = "1";
}

/**
 * Fits the picture to its figure
 * @param {Made} made
 */
export function sizes({ renderer, camera, sunT, renderTarget, post, draw, state }) {
  let small = 1,
    width = 1,
    height = 1,
    sharp = 1;
  const resize = (w, h, dots) => {
    [width, height, sharp] = [w, h, dots];
    const k = dots * small,
      x = Math.round(w * k),
      y = Math.round(h * k);
    renderer.setPixelRatio(k);
    renderer.setSize(w, h, false);
    renderTarget.setSize(x, y);
    post.uniforms.px.value.set(1 / x, 1 / y);
    post.uniforms.dot_.value = Math.max(1, k * 0.8);
    camera.aspect = w / h;
  };
  const frame = (ms, dt) => {
    if (!calm) SHARED.uTime.value = ms / 1000;
    draw(dt);
  };
  const lighter = (step) => {
    if (step === 1) {
      sunT.setSize(2048, 2048);
      state.dirty = true;
    } else {
      small = 0.85;
      resize(width, height, sharp);
    }
  };
  return { resize, frame, lighter };
}
