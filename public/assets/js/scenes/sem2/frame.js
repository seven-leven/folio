/** What happens on every frame, and at each size: the form grows, the camera moves. */
import * as T from "three";
import { ease } from "../kit/ease.js";
import { LAYERS } from "./design/parts.js";
import { PATH } from "./design/rooms.js";
import { FR, KIDS } from "./life/drawings.js";
import { SHEET, U } from "./look/pen.js";

/** Fits the drawing to its figure */
export function sizes({ renderer, camera, size, tgt, over, legend, state }) {
  Object.assign(state, { dots: 1, most: 2, width: 16, height: 10 });
  const resize = (w, h, want) => {
    state.width = w;
    state.height = h;
    state.dots = Math.min(want, state.most, Math.max(1, Math.sqrt(3.3e6 / (w * h))));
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
    INKS = [new T.Color(0x1d1d1f), new T.Color(0x24489e)].map((c) =>
      new T.Color().setRGB(
        ...(c.getRGB({}, T.SRGBColorSpace) && [
          c.getRGB({}, T.SRGBColorSpace).r,
          c.getRGB({}, T.SRGBColorSpace).g,
          c.getRGB({}, T.SRGBColorSpace).b,
        ]),
        T.LinearSRGBColorSpace,
      ),
    );
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  return { resize, pos, tan, right, eye, INKS };
}

/** Grows the form, moves the camera and draws */
export function frames({
  slider,
  note,
  calm,
  renderer,
  scene,
  camera,
  groups,
  show,
  mass,
  starM,
  spokeM,
  ringM,
  SAMPLE,
  lifts,
  nA,
  live,
  floorArt,
  mobile,
  mob,
  CR,
  men,
  trees,
  plants,
  clouds,
  kite,
  string,
  loads,
  tgt,
  paper,
  flat,
  cutZ,
  cutY,
  castShade,
  VIEWS,
  cur,
  STEPS,
  play,
  pos,
  tan,
  right,
  eye,
  INKS,
  state,
}) {
  let count = 0,
    slid = +slider.value,
    key = "";
  const frame = (ms, dt) => {
    const t = ms / 1000,
      V = VIEWS[state.view];
    if (state.playing) {
      state.playedTo = Math.min(1, state.playedTo + dt / 17);
      slider.value = state.playedTo;
      if (state.playedTo >= 1) play(false);
    }
    const snap = count < 3,
      k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    slid += (+slider.value - slid) * (snap ? 1 : 1 - Math.exp(-dt * 7));
    const s = count === 1 ? 0.95 : slid;
    // the form grows
    const up = ease(0.06, 0.16, s),
      split = ease(0.17, 0.24, s) * (1 - ease(0.36, 0.44, s)),
      twist = ease(0.24, 0.34, s),
      gone = ease(0.35, 0.44, s);
    mass.forEach((g, i) => {
      const y0 = g.userData.y;
      g.position.y = y0 * Math.max(up, 0.002) + split * i * 0.42 * (1 - gone);
      g.scale.set(1, Math.max(0.004, up), 1);
      g.rotation.y = i === 1 ? twist * (Math.PI / 6) : 0;
      if (i === 1) {
        const r = 1 + twist * 0.153;
        g.scale.set(r, Math.max(0.004, up * (1 - gone * 0.95)), r);
      }
    });
    if (s < 0.165) mass[0].scale.y = Math.max(0.004, up) * (9.4 / 3); // one block until it is divided
    show("mass0", s < 0.45 ? 1 : 1 - ease(0.45, 0.53, s) * 1.1);
    show("mass1", s >= 0.165 && s < 0.43 ? 1 : 0);
    show("mass2", s < 0.165 ? 0 : s < 0.7 ? 1 : 1 - ease(0.7, 0.77, s) * 1.1);
    mass[0].userData.m[0].uniforms.uHi.value = 3;
    show("floors", s > 0.43 ? 1 : 0);
    show("pier", ease(0.44, 0.52, s));
    show("frame", ease(0.54, 0.7, s));
    show("upper", ease(0.69, 0.76, s));
    show("roof", s > 0.69 ? 1 : 0);
    show("sky", ease(0.74, 0.8, s));
    show("pane", ease(0.78, 0.82, s));
    show("solar", ease(0.8, 0.88, s));
    show("stair", ease(0.72, 0.8, s));
    show("rail", ease(0.73, 0.81, s));
    show("pod", ease(0.75, 0.83, s));
    show("things", ease(0.8, 0.88, s));
    show("park", ease(0.8, 0.92, s));
    show("clouds", s > 0.93 ? 1 : 0);
    show("men", s > 0.84 ? 1 : 0);
    show("beams", ease(0.6, 0.72, s));
    show("ties", s > 0.72 ? 1 : 0);
    show("node", ease(0.56, 0.72, s));
    show("node0", cur.open > 0.03 ? 0 : ease(0.56, 0.72, s));
    U.uHatch.value = ease(0.68, 0.84, s);
    SHEET.uSky.value = ease(0.84, 1, s);
    // the camera and the cuts
    for (const [q, d] of [
      ["d", 31],
      ["yaw", 0],
      ["el", 0],
      ["cut", 16],
      ["top", 11.5],
      ["open", 0],
      ["lift", 0],
      ["bare", 0],
      ["peel", 0],
      ["low", -9],
      ["raise", 0],
      ["step", 0],
    ])
      cur[q] += ((V[q] ?? d) - cur[q]) * (q === "cut" || q === "top" ? (snap ? 1 : 1 - Math.exp(-dt * 2.6)) : k);
    cur.t.lerp(pos.set(...V.t), k);
    if (!state.drag && state.view === "whole" && !calm) state.spin += dt * 0.05;
    const cut = cur.cut > 14 ? 99 : cur.cut,
      top = cur.top > 11 ? 99 : cur.top;
    U.uCut.value = cut;
    SHEET.uLow.value = cur.bare > 0.45 ? 0.02 : cut < 50 ? -0.035 : top < 50 ? 0 : -0.3;
    U.uTop.value = top;
    cutZ.constant = cut;
    cutY.constant = top;
    U.uOpen.value = cur.open;
    groups.joint.visible = cur.open > 0.02;
    groups.sample.visible = cur.lift > 0.02;
    const tall = Math.max(1, 1.08 / camera.aspect),
      yy =
        cur.yaw +
        state.yaw +
        (state.view === "whole" ? Math.sin(state.spin) * 0.42 : Math.sin(t * 0.25) * (calm ? 0 : 0.035)),
      e = Math.max(cur.el < 0 ? -0.7 : 0.012, Math.min(1.45, cur.el + state.pitch)),
      dist =
        cur.d *
        state.zoom *
        (["whole", "workshop", "section", "structure", "ring", "star", "centre", "solar"].includes(state.view)
          ? tall
          : Math.max(1, 1.05 / camera.aspect));
    camera.position
      .set(Math.sin(yy) * Math.cos(e), Math.sin(e), Math.cos(yy) * Math.cos(e))
      .multiplyScalar(dist)
      .add(cur.t);
    camera.lookAt(cur.t);
    const lift = state.height < 500 ? 0.03 : 0.06;
    camera.setViewOffset(state.width, state.height, 0, state.height * lift, state.width, state.height);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    U.uEye.value.copy(camera.position);
    U.uPx.value = Math.max(
      0.85,
      state.dots * Math.min(1.15, Math.max(0.6, Math.sqrt(state.height / (0.4987 * dist) / 53))),
    );
    SHEET.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    let y = 0.12;
    for (let i = LAYERS.length - 1; i >= 0; i--) {
      const h = LAYERS[i][1];
      lifts[i].position.y = T.MathUtils.lerp(
        -0.6 + i * -0.02,
        y + h / 2,
        ease((4 - i) * 0.04, 0.6 + (4 - i) * 0.1, cur.lift),
      );
      y += h + 0.3;
    }
    // the bare structure
    {
      const b = cur.bare,
        off = 1 - ease(0.05, 0.75, b);
      U.uBot.value = cur.low;
      U.uStep.value = groups.under.position.z = cur.step;
      groups.sky.position.y = groups.pane.position.y = cur.raise;
      U.uBare.value = ease(0.2, 0.9, b) * (1 + cur.peel * 1.1);
      starM.uniforms.uWarm.value = ringM.uniforms.uWarm.value = b * 0.8;
      spokeM.uniforms.uWarm.value = b * 0.8;
      if (b > 0.02) for (const g of ["things", "men", "park", "pod", "rail", "upper", "stair", "solar"]) show(g, off);
      if (b > 0.98 && !cur.raise) groups.pane.visible = false;
      groups.ground.visible = groups.soil.visible = b < 0.45;
      groups.loads.visible = b > 0.8 && cur.peel < 0.1;
      if (groups.loads.visible)
        for (const { o, r, len, off: f } of loads) {
          const d = ((t * (calm ? 0 : 0.045) + f) % 1) * len.at(-1);
          let i = 1;
          while (len[i] < d) i++;
          o.position.lerpVectors(r[i - 1], r[i], (d - len[i - 1]) / (len[i] - len[i - 1]));
          tan.subVectors(r[i], r[i - 1]).normalize();
          o.quaternion.setFromUnitVectors(pos.set(0, 1, 0), tan);
        }
    }
    // everyone's loop
    const T0 = calm ? 0 : t;
    for (const p of men) {
      const f = Math.floor((((T0 * p.tempo * 0.55 + p.off) % 1) + 1) * FR) % FR;
      pos.copy(p.at);
      let fx = p.face;
      if (p.path !== undefined) {
        let u = ((T0 / 42) * (p.quick ?? 1) + p.path) % 1;
        if (p.back) u = 1 - u;
        PATH.getPointAt(u, pos);
        PATH.getTangentAt(u, tan);
        if (p.back) {
          tan.negate();
          pos.z += 0.45;
        }
        fx = tan;
      }
      if (p.round) {
        const [cx, cz, r1, r2, o] = p.round,
          a = T0 * 1.05 - o;
        pos.set(cx + Math.cos(a) * r1, 0, cz + Math.sin(a) * r2 + Math.sin(a * 2) * 0.3);
        fx = tan.set(-Math.sin(a), 0, Math.cos(a) * 0.6);
      }
      if (p.hall) {
        const g = T0 * 0.11 + p.start,
          a = Math.sin(g) * 1.95 + 1.75,
          r = 4.72 + 0.16 * Math.cos(g);
        pos.set(Math.cos(a) * r, 3.15, Math.sin(a) * r);
        fx = tan.set(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(Math.cos(g));
      }
      p.o.position.copy(pos);
      p.o.rotation.set(
        -Math.max(0, e - 0.35) * 0.75,
        Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z),
        0,
        "YXZ",
      );
      const c = p.mat.uniforms.uCell.value,
        side = fx.dot(right);
      if (Math.abs(side) > 0.12 * fx.length() || !p.sgn) p.sgn = side < 0 ? -1 : 1;
      c.set(f, KIDS * 2 - 1 - p.row, 1 / FR, CR * p.sgn);
      if (p.kite) {
        const hx = pos.x + right.x * 0.2 * p.sgn,
          hz = pos.z + right.z * 0.2 * p.sgn,
          hy = 1.0;
        kite.position.set(
          pos.x + 3.6 + Math.sin(T0 * 0.7) * 0.8,
          7.1 + Math.sin(T0 * 1.1) * 0.5,
          pos.z - 2.5 + Math.cos(T0 * 0.5) * 0.6,
        );
        kite.rotation.set(0, p.o.rotation.y, 0.35 + Math.sin(T0 * 1.6) * 0.22);
        const L = kite.position.distanceTo(pos.set(hx, hy, hz));
        string.position.copy(kite.position).add(pos).multiplyScalar(0.5);
        string.lookAt(kite.position);
        string.scale.set(0.012, 0.012, L);
      }
    }
    for (const o of plants)
      o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
    for (const { o, i } of trees) {
      o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
      o.rotation.z = Math.sin(T0 * 0.7 + i) * 0.012;
      o.visible = o.position.distanceTo(camera.position) > 15;
    }
    clouds.forEach(({ o, a, y }, i) => {
      const b = a + T0 * 0.006 * (1 + (i % 3) * 0.3);
      o.position.set(Math.sin(b) * 120, y, -Math.cos(b) * 120);
      o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
    });
    for (const { g, wl, wr, i } of mobile) {
      g.rotation.y = T0 * 0.35 + i;
      const f = Math.sin(T0 * 3.2 + i * 1.3) * 0.45 + 0.25;
      wl.rotation.z = f;
      wr.rotation.z = -f;
      g.position.y += 3.3 + ((i * 0.53) % 1.9) + Math.sin(T0 + i) * 0.03 - g.position.y;
    }
    mob.rotation.y = Math.sin(T0 * 0.12) * 0.5;
    for (const l of live)
      l.m.uniforms.uCell.value.set(
        Math.min(FR - 1, Math.floor(((T0 * l.tempo + l.off) % 1) * FR * 1.15)),
        nA - 1 - l.k,
        1 / FR,
        1 / nA,
      );
    {
      const f = Math.min(FR - 1, Math.floor(((T0 * 0.045 + 0.3) % 1) * FR * 1.2));
      floorArt.uniforms.uCell.value.set(0, FR - 1 - f, 1, 1 / FR);
    }
    SHEET.uT.value = state.playing ? t : 0;
    SHEET.uInk.value.lerp(INKS[state.blue ? 1 : 0], count < 2 ? 1 : 0.15);
    SHEET.uNight.value += ((state.dark ? 1 : 0) - SHEET.uNight.value) * (snap ? 1 : 0.08);
    const kk = [
      s.toFixed(3),
      cut.toFixed(2),
      top.toFixed(2),
      groups.joint.visible,
      cur.lift.toFixed(2),
      cur.bare.toFixed(2),
      cur.peel.toFixed(2),
      cur.raise.toFixed(2),
    ].join();
    if (kk !== key || count < 4) {
      key = kk;
      castShade();
    }
    renderer.setRenderTarget(tgt);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(paper, flat);
    const words = V.note && s > 0.93 ? V.note : (STEPS.findLast(([a]) => s >= a)[1] ?? VIEWS.whole.note);
    if (count > 2 && note.textContent !== words) note.textContent = words;
    // tags sit beside what they name, with a short leader
    const taken = [];
    state.tags.forEach((g) => {
      if (g.k !== undefined) g.p.set(SAMPLE[0] + 1.15, lifts[g.k].position.y, SAMPLE[1] - 0.8);
      eye.copy(g.p).project(camera);
      const x = (eye.x * 0.5 + 0.5) * state.width,
        y0 = (0.5 - eye.y * 0.5) * state.height,
        w = g.b.offsetWidth,
        h = g.b.offsetHeight,
        side = state.view === "floor" ? 1 : x < state.width / 2 ? -1 : 1,
        gap = Math.min(56, state.width * 0.05);
      let bx = side > 0 ? x + gap : x - gap - w,
        by = y0 - h - 12;
      bx = Math.max(6, Math.min(state.width - w - 6, bx));
      for (
        let q = 0;
        q < 12 && taken.some((r) => bx < r[2] + 6 && bx + w > r[0] - 6 && by < r[3] + 5 && by + h > r[1] - 5);
        q++
      )
        by += h * 0.6;
      by = Math.max(6, Math.min(state.height - h - 6, by));
      taken.push([bx, by, bx + w, by + h]);
      g.b.style.transform = `translate(${bx}px,${by}px)`;
      const ex = side > 0 ? bx : bx + w,
        ey = by + h,
        L = Math.hypot(ex - x, ey - y0);
      g.i.style.width = L + "px";
      g.i.style.transform = `translate(${x}px,${y0}px) rotate(${Math.atan2(ey - y0, ex - x)}rad)`;
    });
    count++;
  };
  return { frame };
}

/** The first view; everything is prepared and drawn once, so nothing stops later */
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
    scene.traverse((o) => {
      const k = o.material?.defines?.uMat;
      if (k !== undefined && !seen.has(k)) {
        seen.add(k);
        list.push(o);
      }
    });
    const one = new T.Scene(),
      gl = renderer.getContext();
    tgt.setSize(4, 4);
    for (const [i, o] of list.entries()) {
      say(`Sharpening the pencils: ${i + 1} of ${list.length}`);
      const c = new T.Mesh(o.geometry, o.material);
      c.frustumCulled = false;
      one.add(c);
      renderer.setRenderTarget(tgt);
      renderer.render(one, camera);
      one.remove(c);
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
