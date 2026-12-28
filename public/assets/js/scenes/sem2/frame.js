/** What happens on every frame, and at each size: the form grows, the camera moves. */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { following } from "./frame/camera.js";
import { growing, opening } from "./frame/growing.js";
import { people, surroundings } from "./frame/life.js";
import { labels } from "./frame/tags.js";
import { SHEET } from "./look/pen.js";
import { BLUE_INK, INK } from "./palette.js";

/**
 * Fits the drawing to its figure
 * @param {Made} made
 */
export function sizes({ renderer, camera, size, tgt, over, legend, state }) {
  Object.assign(state, { dots: 1, most: 2, width: 16, height: 10 });
  const resize = (w, h, want) => {
    state.width = w;
    state.height = h;
    // at least two dots to a pixel: thin pen lines blink on an ordinary screen when they are drawn at its own size
    state.dots = Math.min(Math.max(want, 2), state.most, Math.max(1, Math.sqrt(3.3e6 / (w * h))));
    renderer.setPixelRatio(state.dots);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    renderer.getDrawingBufferSize(size);
    tgt.setSize(size.x, size.y);
    SHEET.uR.value.copy(size);
    over.classList.toggle("is-small", w < 620);
    legend.classList.toggle("is-small", w < 620);
  };
  const pos = new T.Vector3(),
    tan = new T.Vector3(),
    right = new T.Vector3(),
    eye = new T.Vector3(),
    INKS = [new T.Color(INK), new T.Color(BLUE_INK)].map((c) => {
      const shown = c.getRGB(new T.Color(), T.SRGBColorSpace);
      return new T.Color().setRGB(shown.r, shown.g, shown.b, T.LinearSRGBColorSpace);
    });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  return { resize, pos, tan, right, eye, INKS };
}

/**
 * Grows the form, moves the camera and draws
 * @param {Made} made
 */
export function frames(made) {
  const { slider, note, calm, renderer, scene, camera, groups, tgt, paper, flat, castShade } = made,
    { VIEWS, cur, STEPS, play, INKS, state } = made,
    grow = growing(made),
    look = following(made),
    open = opening(made),
    walk = people(made),
    stir = surroundings(made),
    label = labels(made);
  let count = 0,
    slid = +slider.value,
    key = "";
  const frame = (millis, dt) => {
    const time = millis / 1000,
      view = VIEWS[state.view];
    if (state.playing) {
      state.playedTo = Math.min(1, state.playedTo + dt / 17);
      slider.value = state.playedTo;
      if (state.playedTo >= 1) play(false);
    }
    const snap = count < 3,
      follow = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    slid += (+slider.value - slid) * (snap ? 1 : 1 - Math.exp(-dt * 7));
    const told = count === 1 ? 0.95 : slid;
    grow(told);
    const { cut, top, pitch } = look(time, dt, view, snap, follow);
    open(time);
    const clock = calm ? 0 : time;
    walk(clock, pitch);
    stir(clock);
    SHEET.uT.value = state.playing ? time : 0;
    SHEET.uInk.value.lerp(INKS[state.blue ? 1 : 0], count < 2 ? 1 : 0.15);
    SHEET.uNight.value += ((state.dark ? 1 : 0) - SHEET.uNight.value) * (snap ? 1 : 0.08);
    const newKey = [
      told.toFixed(3),
      cut.toFixed(2),
      top.toFixed(2),
      groups.joint.visible,
      cur.lift.toFixed(2),
      cur.bare.toFixed(2),
      cur.peel.toFixed(2),
      cur.raise.toFixed(2),
    ].join();
    if (newKey !== key || count < 4) {
      key = newKey;
      castShade();
    }
    renderer.setRenderTarget(tgt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(paper, flat);
    const words = view.note && told > 0.93 ? view.note : (STEPS.findLast(([a]) => told >= a)[1] ?? VIEWS.whole.note);
    if (count > 2 && note.textContent !== words) note.textContent = words;
    label();
    count++;
  };
  return { frame };
}

/**
 * The first view; everything is prepared and drawn once, so nothing stops later
 * @param {Made} made
 */
export async function ready({
  stage,
  slider,
  say,
  note,
  calm,
  asked,
  renderer,
  scene,
  camera,
  canvas,
  tgt,
  VIEWS,
  over,
  pick,
  play,
  resize,
  state,
}) {
  if (Object.hasOwn(VIEWS, asked ?? "")) {
    slider.value = 1;
    pick(asked);
  } else {
    pick("whole");
    if (calm) slider.value = 1;
  }
  play(+slider.value < 0.99);
  renderer.setRenderTarget(tgt);
  await renderer.compileAsync(scene, camera); // Windows prepares each material a second time when it is first drawn: do that one at a time, and say so
  {
    const seen = new Set(),
      list = [];
    scene.traverse((/** @type {AnyMesh} */ child) => {
      const k = child.material?.defines?.uMat;
      if (k !== undefined && !seen.has(k)) {
        seen.add(k);
        list.push(child);
      }
    });
    const one = new T.Scene(),
      gl = /** @type {WebGL2RenderingContext} */ (renderer.getContext());
    tgt.setSize(4, 4);
    for (const [i, o] of list.entries()) {
      say(`Sharpening the pencils: ${i + 1} of ${list.length}`);
      const mesh = new T.Mesh(o.geometry, o.material);
      mesh.frustumCulled = false;
      one.add(mesh);
      renderer.setRenderTarget(tgt);
      renderer.render(one, camera);
      one.remove(mesh);
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      do await new Promise((r) => setTimeout(r, 8));
      while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED);
      gl.deleteSync(f);
    }
  }
  renderer.setRenderTarget(null);
  stage.append(canvas, over);
  note.textContent = "";
  const lighter = (step) => {
    state.most = step === 1 ? 1.35 : 1;
    resize(state.width, state.height, state.dots);
  };
  return { lighter };
}
