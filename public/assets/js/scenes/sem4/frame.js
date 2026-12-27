/** What happens on every frame, and at each size: slice, move, draw. */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { reduceMotion } from "../kit/stage.js";
import { CUT, SHEET, WHOLE } from "./measures.js";
import { SHEET_UNIT } from "./measures.js";

/**
 * Fits the picture to its figure
 * @param {Made} made
 */
export function sizes({ slider, renderer, camera, pens, screen, post, place, state }) {
  state.cutAt = Number(slider.value);
  const ease = (v) => v * v * (3 - 2 * v);
  function resize(w, h, dots) {
    renderer.setPixelRatio(dots);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    state.high = [Math.max(27.5, (camera.aspect < 1 ? 31 : 34) / camera.aspect), Math.max(12.5, 12 / camera.aspect)];
    place(ease(state.cutAt), 1);
    const drawnSize = renderer.getDrawingBufferSize(new T.Vector2());
    state.rt?.dispose();
    state.mask?.dispose();
    state.rt = new T.WebGLRenderTarget(drawnSize.x, drawnSize.y, {
      samples: 4,
      depthTexture: new T.DepthTexture(drawnSize.x, drawnSize.y, T.UnsignedIntType),
    });
    state.mask = new T.WebGLRenderTarget(drawnSize.x, drawnSize.y, { samples: 4 });
    post.uniforms.c.value = state.rt.texture;
    post.uniforms.z.value = state.rt.depthTexture;
    post.uniforms.mk.value = state.mask.texture;
    post.uniforms.px.value.set(1 / drawnSize.x, 1 / drawnSize.y);
    screen.value.copy(drawnSize);
    post.uniforms.lw.value = dots * Math.max(1.5, Math.min(2.4, w / 480));
    const fat = Math.max(0.8, Math.min(1.25, w / 1000));
    for (const p of pens) p.m.uniforms.wide.value = p.width * fat * dots;
  }

  state.every = 1;
  return { ease, resize };
}

/**
 * Slices, moves and draws
 * @param {Made} made
 */
export function frames({
  slider,
  nightButton,
  renderer,
  scene,
  camera,
  controls,
  plane,
  sliced,
  time,
  night,
  dusk,
  cutZ,
  shape,
  inks,
  paper,
  pens,
  screen,
  oldParts,
  deckPen,
  innerPen,
  truss,
  tankWet,
  TANK_AT,
  tankSkin,
  air,
  ground,
  under,
  range,
  grow,
  earth,
  flanks,
  rim,
  across,
  charging,
  tankSides,
  parting,
  parted,
  next,
  life,
  lively,
  cart,
  drive,
  flutter,
  outdoors,
  breezy,
  sheet,
  shown,
  onlyFlat,
  fan,
  exhaust,
  hands,
  figures,
  dozing,
  string,
  cord,
  bulbs,
  planters,
  supply,
  TURN,
  post,
  postScene,
  postCamera,
  HOME,
  FRONT,
  lean,
  push,
  sph,
  place,
  ease,
  state,
}) {
  let count = 0;
  let cast = -1;
  function frame(_now, dt) {
    if (!reduceMotion) time.value += dt;
    const dark = nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0;
    night.value += (dark - night.value) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 2.2));
    if (Math.abs(dark - night.value) < 0.002) night.value = dark;
    const before = state.cutAt;
    state.cutAt += (slider.value - state.cutAt) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4));
    if (Math.abs(slider.value - state.cutAt) < 0.0005) state.cutAt = Number(slider.value);
    const eased = ease(state.cutAt);
    if (state.steer) {
      place(eased, reduceMotion ? 1 : 1 - Math.exp(-dt * 7));
      if (
        before === state.cutAt &&
        Math.abs(sph.radius / state.radius - 1) < 0.001 &&
        Math.abs(sph.theta - HOME.th * (1 - eased)) < 0.002
      )
        state.steer = false;
    }
    controls.update();

    sliced.value = T.MathUtils.smoothstep(eased, 0.25, 0.9);
    const cut = WHOLE + (CUT - WHOLE) * eased;
    plane.constant = cutZ.value = eased < 0.002 ? 400 : cut;
    for (const [c, a, b] of inks) c.lerpColors(a, b, sliced.value);
    renderer.setClearColor(paper, 1);
    earth.position.set(0, -15.01, cut);
    const ends = across(cut);
    earth.visible = eased >= 0.002 && Boolean(ends);
    if (ends) range.value.set(.../** @type {[number, number]} */ (ends));
    const aside = Math.abs(sph.theta) + Math.abs(sph.phi - FRONT.ph);
    grow.value = T.MathUtils.smoothstep(sliced.value, 0.55, 1) * (1 - T.MathUtils.smoothstep(aside, 0.12, 0.6));
    ground.scale.x = under.scale.x = 1 + 4 * grow.value; // square on, the section runs on past the block
    flanks.visible = grow.value < 0.6;
    rim.material.uniforms.opacity.value = 1 - T.MathUtils.smoothstep(grow.value, 0.0, 0.3);
    rim.visible = grow.value < 0.3;
    for (const [m, op] of outdoors) {
      const k = op * (1 - T.MathUtils.smoothstep(grow.value, 0.1, 0.8));
      if (m.uniforms) m.uniforms.opacity.value = k;
      else m.opacity = k;
      m.visible = k > 0.01;
    }
    for (const p of pens) if (p.dash) p.m.uniforms.dash.value.y = p.dash * 0.7 * (1 - sliced.value);
    deckPen.material.uniforms.opacity.value = 0.1 + 0.7 * sliced.value;
    innerPen.material.uniforms.opacity.value = 0.1 * (1 - sliced.value);
    truss.material.uniforms.opacity.value = 0.25 + 0.75 * sliced.value;
    const far = 0.7 * (1 - Math.min(1, eased * 4));
    next.material.uniforms.opacity.value = far;
    next.visible = far > 0.01;
    for (const m of oldParts) m.material.depthWrite = sliced.value > 0.5;

    const show = T.MathUtils.smoothstep(eased, 0.93, 1);
    sheet.visible = show > 0;
    sheet.position.z = cut;
    parting.slide(parted(time.value));
    breezy(time.value);
    lively(time.value);
    drive(time.value);
    for (const m of onlyFlat) m.visible = aside < 0.25; // on a wall further back than the drawing
    state.drops.visible = aside < 0.2; // the can turns away with whoever holds it
    // seen from the side; it kicks as it knocks the breeze down, and runs down until the next
    const beat = (time.value * TURN) / 6.2832;
    const turned = beat % 1;
    fan.scale.x = Math.cos(6.2832 * 3 * (0.12 * turned + 0.88 * (1 - (1 - turned) ** 2.6)));
    tankSides.rotation.y = Math.atan2(camera.position.x - TANK_AT[0], camera.position.z - TANK_AT[2]);
    tankSides.visible = cut > TANK_AT[2];
    tankSkin.color.set(0xf1ebbd).lerp(tankWet, sliced.value);
    if (sheet.visible) {
      for (const m of figures)
        if (!m.userData.flat)
          m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z - cut);
      const clock = time.value;
      const now = new Date();
      exhaust.rotation.z = -clock * 3.4;
      dozing.forEach((z, i) => {
        const k = (clock * 0.2 + i / 3) % 1;
        z.position.x = SHEET.x + 541 * SHEET_UNIT + 0.3 * k + 0.045 * Math.sin(k * 9 + i);
        z.position.y = SHEET.y - 728 * SHEET_UNIT + 0.72 * k;
        z.scale.setScalar(
          (0.06 + 0.1 * k) * T.MathUtils.smoothstep(k, 0, 0.12) * (1 - T.MathUtils.smoothstep(k, 0.82, 1)),
        );
        z.rotation.z = 0.16 * Math.sin(clock * 1.3 + i * 2);
      });
      hands[0].rotation.z = -((now.getHours() % 12) + now.getMinutes() / 60) * 0.5236;
      hands[1].rotation.z = -(now.getMinutes() + now.getSeconds() / 60) * 0.10472;
      planters.forEach((p, i) => {
        p.rotation.y = Math.atan2(camera.position.x - p.position.x, camera.position.z - p.position.z - cut);
        p.rotation.z =
          -0.025 - 0.045 * (0.7 + 0.3 * Math.sin(clock * 0.43 + i)) * Math.sin(clock * (1.75 - i * 0.2) + i * 1.7);
      });
      const threads = /** @type {T.InterleavedBufferAttribute} */ (cord.geometry.attributes.from).data;
      string.cord(clock, threads.array);
      threads.needsUpdate = true;
      string.bulbs(clock, bulbs.attributes.position.array);
      bulbs.attributes.position.needsUpdate = true;
    }
    for (const [m, op] of shown) {
      if (m.uniforms) m.uniforms.opacity.value = op * show;
      else m.opacity = op * show;
    }
    for (const m of life) {
      const { h, flip, op, map, shade, keep } = m.userData;
      if (map.image) m.scale.set(((h * map.image.width) / map.image.height) * flip, h, 1);
      m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
      const left = T.MathUtils.smoothstep(cut - m.position.z, 0, 0.8) * (1 - (1 - keep) * sliced.value);
      m.material.uniforms.a.value = op * left;
      m.visible = left > 0.11;
      if (m.userData.fly !== undefined) flutter(m);
      if (shade) shade.visible = m.visible;
    }

    charging.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time.value * 2.2));
    // shadows only change with the cut
    if (cast !== cut && count++ % state.every === 0) {
      cast = cut;
      renderer.shadowMap.needsUpdate = true;
    }
    // the drawing leans a little towards the pointer, or with the phone
    const ease1 = 1 - Math.exp(-dt * 4);
    lean.x += (push.x - lean.x) * ease1;
    lean.z += (push.z - lean.z) * ease1;
    const from = camera.position.clone();
    if (!reduceMotion) {
      const s = sph.setFromVector3(from.clone().sub(controls.target));
      s.theta += lean.x * 0.07 * (1 - 0.6 * sliced.value);
      s.phi = Math.min(1.57, Math.max(0.45, s.phi + lean.z * 0.03 * (1 - sliced.value)));
      camera.position.setFromSpherical(s).add(controls.target);
      camera.lookAt(controls.target);
    }
    const away = from.distanceTo(controls.target); // near and far keep to the house, however long the lens
    camera.near = Math.max(1, away - 45);
    camera.far = away + 90;
    camera.updateProjectionMatrix();
    post.uniforms.nf.value.set(camera.near, camera.far);
    const tall = Math.tan((camera.fov * Math.PI) / 360) * away;
    air.half_.value.set(tall * camera.aspect, tall);
    air.mid.value.set(controls.target.x, controls.target.y);
    air.dot_.value = (tall * 2) / screen.value.y;
    renderer.setRenderTarget(state.rt);
    renderer.render(scene, camera);
    if (eased < 0.98) {
      camera.layers.set(1);
      shape.value = 1;
      renderer.setRenderTarget(state.mask);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, camera);
      camera.layers.set(0);
      shape.value = 0;
    }
    if (!reduceMotion || night.value === dark) supply(reduceMotion ? 0 : dt);
    dusk.set(night.value, camera, sliced.value > 0.6 ? cut : 0, eased < 0.002 ? 0 : cut, cart, time.value);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
    camera.position.copy(from);
    camera.lookAt(controls.target);
  }
  return { frame };
}

/**
 * The first view, once every picture is in
 * @param {Made} made
 */
export async function ready({ stage, pack, renderer, camera, winds, HOME, state }) {
  camera.position.copy(HOME.at).add(new T.Vector3(1, 1, 1));
  await pack.ready();
  winds.forEach((w) => {
    w.frustumCulled = false;
  });
  const lighter = (step) => {
    state.every = step === 1 ? 3 : 6;
  };
  stage.append(renderer.domElement);
  return { lighter };
}
