/** What happens on every frame, and at each size: slice, float, draw. */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { LEVEL } from "./context/pontoon.js";
import { afloat } from "./design/afloat.js";
import { PHONE } from "./lighten.js";
import { FAR, WATERLINE } from "./measures.js";
import { swell, tideAt } from "./waves.js";

const UP = new T.Vector3(0, 1, 0);

/**
 * Fits the picture to its figure
 * @param {Made} made
 */
export function sizes({ renderer, camera, controls, post, state }) {
  function resize(w, h, most) {
    // in full screen a phone would have four times the dots to draw
    const dots = PHONE ? Math.max(1.6, Math.min(most, Math.sqrt(1e6 / (w * h)))) : most;
    renderer.setPixelRatio(dots);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const distance = 37 * Math.max(1, 0.95 / camera.aspect);
    const dir = camera.position.clone().sub(controls.target);
    if (dir.length() < 2) dir.set(0.0, 0.16, 1);
    camera.position.copy(controls.target).add(dir.setLength(distance));
    controls.minDistance = distance * 0.45;
    controls.maxDistance = distance * 1.15;
    camera.updateProjectionMatrix();
    const drawnSize = renderer.getDrawingBufferSize(new T.Vector2());
    state.rt?.dispose();
    state.rt = new T.WebGLRenderTarget(drawnSize.x, drawnSize.y, {
      samples: 4,
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(drawnSize.x, drawnSize.y),
    });
    post.uniforms.c.value = state.rt.texture;
    post.uniforms.z.value = state.rt.depthTexture;
    post.uniforms.px.value.set(1 / drawnSize.x, 1 / drawnSize.y);
    post.uniforms.asp.value = w / h;
    state.mask?.dispose();
    const part = PHONE ? 0.5 : 1; // the white outline is drawn from it, and is wide
    const [across, down] = [drawnSize.x, drawnSize.y].map((v) => Math.ceil(v * part));
    state.mask = new T.WebGLRenderTarget(across, down, { samples: 4 });
    post.uniforms.mk.value = state.mask.texture;
  }
  return { resize };
}

/**
 * Slices, floats and draws
 * @param {Made} made
 */
export function frames({
  slider,
  nightButton,
  renderer,
  scene,
  camera,
  controls,
  SHARED,
  night,
  sun,
  house,
  card,
  sea,
  far,
  solo,
  inside,
  fixed,
  plane,
  boat,
  isle,
  vec,
  deckGlow,
  faces,
  gangway,
  tether,
  slide,
  flyers,
  grip,
  ride,
  near,
  between,
  flow,
  kite,
  beat,
  line,
  reefFish,
  hunt,
  alive,
  blow,
  charted,
  sheet,
  dusk,
  postScene,
  postCamera,
  TURN,
  outline,
  float,
  push,
  still,
  state,
}) {
  let cutAt = +slider.value;
  state.shadowEvery = PHONE ? 3 : 1; // the sun rides with the house, so they hardly move
  let count = 0;
  let waited = 0;
  const since = () => {
    let last = 0;
    return () => {
      const gone = waited - last;
      last = waited;
      return gone;
    };
  };
  const [ropesWait, shoalsWait] = [since(), since()];
  const others = near.map((g) => afloat(g.position.x, g.position.z));
  const lean = new T.Quaternion();
  const afloatAt = new T.Vector3();
  const frame = (_now, dt) => {
    renderer.shadowMap.needsUpdate = count++ % state.shadowEvery === 0;
    if (!still) SHARED.t.value += dt;
    const now = SHARED.t.value;
    controls.update();
    const dark = nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0;
    night.value += (dark - night.value) * (still ? 1 : 1 - Math.exp(-dt * 2.2));
    if (Math.abs(dark - night.value) < 0.002) night.value = dark;
    cutAt += (slider.value - cutAt) * (1 - Math.exp(-dt * 5));
    const eased = cutAt * cutAt * (3 - 2 * cutAt);
    SHARED.d.value = FAR * (1 - eased);
    solo.value = eased < 0.02 ? 400 : SHARED.d.value;
    const facing = SHARED.n.value.copy(camera.position).sub(controls.target).setY(0).normalize(),
      yaw = Math.atan2(facing.x, facing.z);
    // the hand leans it as seen, the water as it lies: both go to the float in the lagoon's own axes
    const sideAxis = new T.Vector3(facing.z, 0, -facing.x);
    const [roll, pitch] = [-push.x * 0.035, push.z * 0.022];
    if (!still)
      float.step(now, dt, {
        x: facing.x * roll + sideAxis.x * pitch,
        z: facing.z * roll + sideAxis.z * pitch,
      });
    const bob = {
      x: float.at.x * facing.x + float.at.z * facing.z,
      z: float.at.x * sideAxis.x + float.at.z * sideAxis.z,
      y: float.at.y,
    };
    const tilt = new T.Quaternion().setFromAxisAngle(facing, bob.x);
    tilt.multiply(new T.Quaternion().setFromAxisAngle(sideAxis, bob.z * (1 - eased)));
    house.quaternion.copy(tilt).multiply(TURN);
    const { east, south } = float.at;
    house.position.set(east, bob.y, south);
    SHARED.drift.value.set(east, south);
    const aside = SHARED.aside.value.set(east * sideAxis.x + south * sideAxis.z, east * facing.x + south * facing.z);
    SHARED.heave.value = bob.y;
    SHARED.slope.value.x = Math.tan(bob.x);
    card.quaternion
      .copy(new T.Quaternion().setFromAxisAngle(facing, bob.x))
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw));
    card.position.copy(facing).multiplyScalar(SHARED.d.value);
    card.position.addScaledVector(sideAxis, aside.x).y = bob.y;
    const show = Math.max(0, (eased - 0.93) / 0.07);
    card.visible = show > 0;
    const front = T.MathUtils.smoothstep(facing.z, 0.93, 0.985);
    inside.forEach((m) => (m.material.opacity = m.userData.op * show * (fixed.has(m) ? front : 1)));
    flow({ shown: show, square: T.MathUtils.smoothstep(facing.z, 0.8, 0.96), yaw, tilt: bob.x, dt: still ? 0 : dt });
    // the tide: the houses, paths and sea ride it, so what stands on the bottom goes down as the water comes up
    const tide = still ? 0 : tideAt(now);
    ride(now);
    // on a phone the ropes and the shoals take turns, a frame each
    waited += still ? 0 : dt;
    const both = !PHONE || count === 1;
    if (both || count % 2) tether(now, ropesWait(), TURN, tide);
    between.turn(facing, yaw, tide, now);
    isle.position.y = WATERLINE + 3.1 - tide;
    dusk.set(night.value, camera, show);
    charted(night.value);
    deckGlow.color.setRGB(0.27 + 9 * night.value, 0.26 + 3.6 * night.value, 0.22 + 0.5 * night.value);
    sea.rotation.y = far.rotation.y = yaw;
    sea.position.copy(facing).multiplyScalar(SHARED.d.value);
    sheet.position.set(0, 0, 0);
    const Yaw = yaw + Math.PI / 2;
    for (const m of faces) m.rotation.y = Yaw;
    beat(now);
    slide(now);
    reefFish.forEach((m, i) => {
      const s = Math.sin(now * (0.16 + 0.05 * i) + i * 2);
      m.position.x = [3.6, -4.6, 6.6][i] + s * 2.2;
      m.position.y = [-4.1, -3.9, -4.7][i] + 0.18 * Math.sin(now * 0.9 + i);
      const dir = Math.cos(now * (0.16 + 0.05 * i) + i * 2) > 0 ? 1 : -1;
      m.scale.x = dir * m.userData.faces;
    });
    hunt(now, still ? 0 : dt, SHARED.d.value);
    if (both || count % 2 === 0) alive(now, shoalsWait(), SHARED.d.value, show, tide);
    blow(show * T.MathUtils.smoothstep(facing.z, 0.8, 0.96));
    near.forEach((g, i) => {
      const { at } = others[i];
      if (!still) others[i].step(now, dt);
      g.position.y = at.y;
      g.quaternion.setFromAxisAngle(UP, g.userData.turn).premultiply(lean.set(at.x / 2, 0, at.z / 2, 1).normalize());
      g.userData.u.gone.value =
        T.MathUtils.smoothstep(g.position.x * facing.x + g.position.z * facing.z - SHARED.d.value, -9, -5) * 1.01;
    });
    // the plane climbs out over the atoll, nose first, and comes round again
    const gone = (now * 1.9 + 43) % 92;
    plane.position.set(46 - gone, 13.9 + gone * 0.035, -30);
    boat.position.x = ((now * 0.25 + 12) % 34) - 22;
    far.localToWorld(afloatAt.copy(boat.position));
    const [ahead, behind] = [-1, 1].map((s) =>
      swell(afloatAt.x - s * Math.cos(yaw), afloatAt.z + s * Math.sin(yaw), now),
    );
    boat.position.y = WATERLINE + 0.42 + (ahead + behind) / 2;
    boat.rotation.z = (ahead - behind) / 2;
    isle.lookAt(camera.position.x, isle.position.y, camera.position.z);
    // also on the frames that reuse the last shadow map
    house.updateMatrixWorld();
    gangway((x, z) => LEVEL + swell(x, z, now));
    far.updateMatrixWorld();
    const hand = flyers.map((m) => far.worldToLocal(m.localToWorld(vec(-0.095, -0.08, 0.01))));
    const gone1 = flyers[0].getWorldPosition(vec(0, 0, 0)).dot(facing) > SHARED.d.value ? 1 : 0;
    state.held = still ? gone1 : state.held + (gone1 - state.held) * (1 - Math.exp(-dt * 6));
    grip.lerpVectors(hand[0], hand[1], state.held);
    const top = kite(now, still ? 0 : dt);
    const slack = top
      .clone()
      .lerp(grip, 0.45)
      .add(vec(0, -0.35 - 0.1 * Math.sin(now * 1.3), 0));
    line.geometry.setFromPoints(new T.QuadraticBezierCurve3(top, slack, grip).getPoints(16));
    sun.shadow.camera.up.set(0, 1, 0).applyQuaternion(house.quaternion);
    sun.shadow.updateMatrices(sun);
    renderer.setRenderTarget(state.rt);
    renderer.render(scene, camera);
    outline();
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
  };
  return { frame };
}

/**
 * Once every picture is in
 * @param {Made} made
 */
export async function ready({ stage, slider, pack, renderer, scene, camera, near, state }) {
  await pack.ready();
  // the drawing code is made ready off the page's own thread, for the kind of picture it will draw into
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
  renderer.setRenderTarget(target);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await compiled;
  target.dispose();
  slider.addEventListener("input", () => stage.classList.toggle("is-sliced", slider.value > 0.5));
  const lighter = (step) => {
    state.shadowEvery = step === 1 && !PHONE ? 3 : 6;
    if (step === 2)
      near.slice(3).forEach((g) => {
        g.visible = false;
      });
  };
  stage.append(renderer.domElement);
  return { lighter };
}
