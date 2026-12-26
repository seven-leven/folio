/** What happens on every frame, and at each size: story, tours, shadows, draw. */
import { ease } from "../kit/ease.js";
import { reduceMotion as calm } from "../kit/stage.js";
import { U } from "./look/paint.js";
import { VIEWS } from "./measures.js";

/** Sets everything to how far the story has got */
export function stages({
  slider,
  note,
  playButton,
  toSun,
  groups,
  V,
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
    const u = stone.u,
      br = ease(0.68, 0.95, state.told) * 0.0 + Math.min(1, Math.max(0, (state.told - 0.68) / 0.26));
    u.uForm.value = ease(0.12, 0.28, state.told);
    u.uGap.value = 0.1 + 0.1 * ease(0.26, 0.42, state.told);
    u.uOpen.value = 0.17 * ease(0.29, 0.4, state.told) + 0.83 * ease(0.41, 0.54, state.told);
    u.uLift.value = ease(0.54, 0.62, state.told);
    u.uBreak.value = br * 1.02;
    V.uCourt.value = ease(0.46, 0.54, state.told);
    V.uJoin.value = ease(0.58, 0.68, state.told);
    line.u.uDraw.value = ease(0.57, 0.69, state.told);
    line.u.uGone.value = ease(0.7, 0.84, state.told);
    V.uTint.value = ease(0.7, 0.88, state.told) * 1.6;
    U.uDay.value = ease(0.69, 0.79, state.told);
    U.uFront.value = state.told < 0.7 ? 0 : 30 + 900 * ease(0.7, 0.83, state.told) ** 2;
    green.grow.value = ease(0.78, 0.97, state.told);
    folk.u.uGrow.value = town.u.uGrow.value = ease(0.84, 0.99, state.told);
    groups.home.visible = groups.low.visible = state.told > 0.67;
    town.mesh.visible = state.told > 0.84;
    groups.site.visible = groups.land.visible = state.told > 0.7;
    groups.court.visible = state.told > 0.46;
    groups.bridge.visible = state.told > 0.58;
    stone.mesh.visible = br < 1;
    line.mesh.visible = state.told > 0.56 && state.told < 0.85;
    green.group.visible = state.told > 0.78;
    folk.mesh.visible = state.told > 0.84;
    climber.group.visible = state.view === "walk";
    if ((state.view === "section") !== state.cutOn) {
      state.cutOn = !state.cutOn;
      toSun(...(state.cutOn ? [338, 40] : [238, 30]));
      aim();
    }
    U.uCut.value.set(...(state.cutOn ? sec.plane(tour.section) : [0, 0, 0, 99]));
    groups.inn.visible = earth.visible = state.cutOn;
    if (state.cutOn) line.mesh.visible = false;
    U.uHere.value = 99;
    slider.value = where();
    const text = words();
    if (note.textContent !== text) note.textContent = text;
    playButton.textContent = state.playing ? "Pause" : where() >= 1 ? "Again" : "Play";
    state.dirty = true;
  }
  return { set };
}

/** Moves people, camera and light, and draws */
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
  RT,
  post,
  QS,
  QC,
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
    U.uNight.value = ease(0, 1, state.night) * U.uDay.value;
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
    const c = state.view === "court" ? 1 : 0,
      walking = state.view === "walk",
      time = U.uTime.value;
    state.court += Math.sign(c - state.court) * Math.min(Math.abs(c - state.court), calm ? 1 : dt / 1.8);
    if (walking) U.uHere.value = climber.pose(tour.walk, time);
    if (folk.mesh.visible) folk.step(time, walking, walking ? climber.share(tour.walk) : undefined);
    if (town.mesh.visible) town.step(time, walking);
    U.uIn.value = { section: 0.5, shops: 0.7, walk: 0.62 }[state.view] ?? ease(0.2, 1, state.court);
    pose(camera.aspect || 1.6);
    street.tags(state.view === "shops" ? tour.shops : -1, camera);
    sec.tags(state.view === "section" ? tour.section : -1, camera);
    if (state.dirty ? state.held++ % 2 === 0 || !state.playing : state.held++ % 30 === 0) {
      U.uShadow.value = blank;
      renderer.setRenderTarget(sunT);
      renderer.clear();
      floor.visible = false;
      renderer.render(scene, sun);
      floor.visible = true;
      state.dirty = false;
    }
    U.uShadow.value = sunT.depthTexture;
    renderer.setRenderTarget(RT);
    renderer.clear();
    renderer.render(scene, camera);
    post.uniforms.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    renderer.setRenderTarget(null);
    renderer.render(QS, QC);
  }
  return { draw };
}

/** Everything is prepared and drawn once first, so nothing stops the story later */
export async function ready({
  stage,
  renderer,
  canvas,
  over,
  scene,
  camera,
  sec,
  RT,
  asked,
  tour,
  set,
  pick,
  dark,
  draw,
  state,
}) {
  renderer.setRenderTarget(RT);
  await renderer.compileAsync(scene, camera);
  U.uTime.value = 3;
  {
    const s0 = state.told;
    for (const [k, v] of [
      ["whole", 0.5],
      ["whole", 0.66],
      ["whole", 0.8],
      ["walk", 1],
      ["shops", 1],
      ["section", 1],
    ]) {
      state.view = k;
      state.told = v;
      if (k === "section") tour.section = sec.hero;
      set();
      state.held = 0;
      draw(0);
    }
    state.told = s0;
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
  over.style.opacity = 1;
}

/** Fits the picture to its figure */
export function sizes({ renderer, camera, sunT, RT, post, draw, state }) {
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
    RT.setSize(x, y);
    post.uniforms.px.value.set(1 / x, 1 / y);
    post.uniforms.dot_.value = Math.max(1, k * 0.8);
    camera.aspect = w / h;
  };
  const frame = (ms, dt) => {
    if (!calm) U.uTime.value = ms / 1000;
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
