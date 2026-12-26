/** What happens on every frame, and at each size: slice, float, draw. */
import * as T from "three";
import { LEVEL, swell } from "./context/pontoon.js";
import { FAR, WL } from "./measures.js";

/** Fits the picture to its figure */
export function sizes({ renderer, camera, controls, post, state }) {
  function resize(w, h, dots) {
    renderer.setPixelRatio(dots);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const D = 37 * Math.max(1, 0.95 / camera.aspect);
    const dir = camera.position.clone().sub(controls.target);
    if (dir.length() < 2) dir.set(0.0, 0.16, 1);
    camera.position.copy(controls.target).add(dir.setLength(D));
    controls.minDistance = D * 0.45;
    controls.maxDistance = D * 1.15;
    camera.updateProjectionMatrix();
    const a = renderer.getDrawingBufferSize(new T.Vector2());
    state.rt?.dispose();
    state.rt = new T.WebGLRenderTarget(a.x, a.y, {
      samples: 4,
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(a.x, a.y),
    });
    post.uniforms.c.value = state.rt.texture;
    post.uniforms.z.value = state.rt.depthTexture;
    post.uniforms.px.value.set(1 / a.x, 1 / a.y);
    post.uniforms.asp.value = w / h;
    state.mask?.dispose();
    state.mask = new T.WebGLRenderTarget(a.x, a.y, { samples: 4 });
    post.uniforms.mk.value = state.mask.texture;
  }
  return { resize };
}

/** Slices, floats and draws */
export function frames({
  slider,
  nightButton,
  renderer,
  scene,
  camera,
  controls,
  U,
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
  V,
  deckGlow,
  faces,
  gangway,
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
  ps,
  pc,
  TURN,
  outline,
  bob,
  push,
  still,
  state,
}) {
  let cutAt = +slider.value;
  state.shadowEvery = 1;
  let count = 0;
  const frame = (_, dt) => {
    renderer.shadowMap.needsUpdate = count++ % state.shadowEvery === 0;
    if (!still) U.t.value += dt;
    const t = U.t.value;
    controls.update();
    const dark = nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0;
    night.value += (dark - night.value) * (still ? 1 : 1 - Math.exp(-dt * 2.2));
    if (Math.abs(dark - night.value) < 0.002) night.value = dark;
    cutAt += (slider.value - cutAt) * (1 - Math.exp(-dt * 5));
    const e = cutAt * cutAt * (3 - 2 * cutAt);
    U.d.value = FAR * (1 - e);
    solo.value = e < 0.02 ? 400 : U.d.value;
    const n = U.n.value.copy(camera.position).sub(controls.target).setY(0).normalize(),
      yaw = Math.atan2(n.x, n.z);
    const tx = still ? 0 : -push.x * 0.05 + 0.018 * Math.sin(t * 0.8),
      tz = still ? 0 : push.z * 0.03 + 0.014 * Math.sin(t * 0.63 + 1),
      ty = still ? 0 : 0.09 * Math.sin(t * 0.9);
    bob.vx += ((tx - bob.x) * 5 - bob.vx * 1.1) * dt;
    bob.x += bob.vx * dt;
    bob.vz += ((tz - bob.z) * 5 - bob.vz * 1.1) * dt;
    bob.z += bob.vz * dt;
    bob.vy += ((ty - bob.y) * 7 - bob.vy * 1.3) * dt;
    bob.y += bob.vy * dt;
    const Q = new T.Quaternion().setFromAxisAngle(n, bob.x),
      X = new T.Vector3(n.z, 0, -n.x);
    Q.multiply(new T.Quaternion().setFromAxisAngle(X, bob.z * (1 - e)));
    house.quaternion.copy(Q).multiply(TURN);
    house.position.y = bob.y;
    U.heave.value = bob.y;
    U.slope.value.x = Math.tan(bob.x);
    card.quaternion
      .copy(new T.Quaternion().setFromAxisAngle(n, bob.x))
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw));
    card.position.copy(n).multiplyScalar(U.d.value);
    card.position.y = bob.y;
    const show = Math.max(0, (e - 0.93) / 0.07);
    card.visible = show > 0;
    const front = T.MathUtils.smoothstep(n.z, 0.93, 0.985);
    inside.forEach((m) => (m.material.opacity = m.userData.op * show * (fixed.has(m) ? front : 1)));
    flow({ shown: show, square: T.MathUtils.smoothstep(n.z, 0.8, 0.96), yaw, tilt: bob.x, dt: still ? 0 : dt });
    // the tide: the houses, paths and sea ride it, so what stands on the bottom goes down as the water comes up
    const tide = still ? 0 : 0.3 * Math.sin(t * 0.11);
    ride(t);
    between.turn(n, yaw, tide, t);
    isle.position.y = WL + 3.1 - tide;
    dusk.set(night.value, camera, show);
    charted(night.value);
    deckGlow.color.setRGB(0.27 + 9 * night.value, 0.26 + 3.6 * night.value, 0.22 + 0.5 * night.value);
    sea.rotation.y = far.rotation.y = yaw;
    sea.position.copy(n).multiplyScalar(U.d.value);
    sheet.position.set(0, 0, 0);
    const Yaw = yaw + Math.PI / 2;
    for (const m of faces) m.rotation.y = Yaw;
    kite.position.set(
      8.4 + 0.5 * Math.sin(t * 0.7) + 0.12 * Math.sin(t * 2.9),
      8.8 + 0.45 * Math.sin(t * 1.1) + 0.1 * Math.sin(t * 3.7),
      -1,
    );
    kite.rotation.z = 0.09 * Math.sin(t * 1.3) + 0.04 * Math.sin(t * 5.1);
    beat(t);
    slide(t);
    reefFish.forEach((m, i) => {
      const s = Math.sin(t * (0.16 + 0.05 * i) + i * 2);
      m.position.x = [3.6, -4.6, 6.6][i] + s * 2.2;
      m.position.y = [-4.1, -3.9, -4.7][i] + 0.18 * Math.sin(t * 0.9 + i);
      const dir = Math.cos(t * (0.16 + 0.05 * i) + i * 2) > 0 ? 1 : -1;
      m.scale.x = dir * m.userData.faces;
    });
    hunt(t, still ? 0 : dt, U.d.value);
    alive(t, still ? 0 : dt, U.d.value, show, tide);
    blow(show * T.MathUtils.smoothstep(n.z, 0.8, 0.96));
    near.forEach((g, i) => {
      g.position.y = 0.09 * Math.sin(t * 0.8 + i * 1.7);
      g.rotation.z = 0.015 * Math.sin(t * 0.7 + i);
      g.userData.u.gone.value =
        T.MathUtils.smoothstep(g.position.x * n.x + g.position.z * n.z - U.d.value, -9, -5) * 1.01;
    });
    // the plane climbs out over the atoll, nose first, and comes round again
    const gone = (t * 1.9 + 43) % 92;
    plane.position.set(46 - gone, 13.9 + gone * 0.035, -30);
    boat.position.x = ((t * 0.25 + 12) % 34) - 22;
    boat.position.y = WL + 0.42 + 0.08 * Math.sin(t * 1.1);
    boat.rotation.z = 0.03 * Math.sin(t * 0.9);
    isle.lookAt(camera.position.x, isle.position.y, camera.position.z);
    // also on the frames that reuse the last shadow map
    house.updateMatrixWorld();
    gangway((x, z) => LEVEL + swell(x, z, t));
    far.updateMatrixWorld();
    const hand = flyers.map((m) => far.worldToLocal(m.localToWorld(V(-0.095, -0.08, 0.01))));
    const gone1 = flyers[0].getWorldPosition(V(0, 0, 0)).dot(n) > U.d.value ? 1 : 0;
    state.held = still ? gone1 : state.held + (gone1 - state.held) * (1 - Math.exp(-dt * 6));
    grip.lerpVectors(hand[0], hand[1], state.held);
    const top = V(kite.position.x - 1.5, kite.position.y - 0.5, -1); // where the drawing's own string ends
    const slack = top
      .clone()
      .lerp(grip, 0.45)
      .add(V(0, -0.35 - 0.1 * Math.sin(t * 1.3), 0));
    line.geometry.setFromPoints(new T.QuadraticBezierCurve3(top, slack, grip).getPoints(16));
    sun.shadow.camera.up.set(0, 1, 0).applyQuaternion(house.quaternion);
    sun.shadow.updateMatrices(sun);
    renderer.setRenderTarget(state.rt);
    renderer.render(scene, camera);
    outline();
    renderer.setRenderTarget(null);
    renderer.render(ps, pc);
  };
  return { frame };
}

/** Once every picture is in */
export async function ready({ stage, slider, pack, renderer, near, state }) {
  await pack.ready();
  slider.addEventListener("input", () => stage.classList.toggle("is-sliced", slider.value > 0.5));
  const lighter = (step) => {
    state.shadowEvery = step === 1 ? 3 : 6;
    if (step === 2)
      near.slice(3).forEach((g) => {
        g.visible = false;
      });
  };
  stage.append(renderer.domElement);
  return { lighter };
}
