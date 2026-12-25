/**
 * Semester 6, Known Again: the artwork "The City that Forgets" covers the plot, cracks, opens, lifts and breaks free
 * into the building; then one walk from the ground to the roof, the shops, a section, the courtyard and the night.
 * Metres; x east, y up, z south; 0 is the middle of the courtyard. The pack is made with tools/scenes/pack-house.py.
 */
import * as T from "three";
import { U, BOX, ease } from "./sem6-look.js";
import { loadHouse } from "./sem6-model.js";
import { building } from "./sem6-building.js";
import { ink } from "./sem6-ink.js";
import { clay } from "./sem6-clay.js";
import { planting, climb, ribbon } from "./sem6-green.js";
import { walkway, crowd, locals } from "./sem6-people.js";
import { shops } from "./sem6-shops.js";
import { glow } from "./sem6-night.js";
import { section, soil } from "./sem6-section.js";
import { walk as follow } from "./sem6-walk.js";
import { reduceMotion as calm, run } from "./stage.js";

const mixn = (a, b, t) => a + (b - a) * t;
// each view: its button, and the two ends of the slider while it is open
const VIEWS = {
  whole: ["From the artwork", "Artwork", "Built"],
  walk: ["Walk up", "Ground", "Roof"],
  shops: ["Shops", "First", "Last"],
  section: ["Section", "North", "South"],
  court: ["Courtyard", "Artwork", "Built"],
};
const NOTE = [
  [0, "The City that Forgets: one grey over everything"],
  [0.15, "Covers: the grey becomes the block"],
  [0.3, "Cracks: along the wind line"],
  [0.42, "Opens: two halves round a courtyard"],
  [0.54, "Lifts: one half goes up half a storey, and one walk climbs all the way round"],
  [0.68, "Breaks free: the colour was there all along"],
  [0.95, "Known Again"],
];
const f3 = (...a) => new T.Vector3(...a),
  CAM = [
    [0, 214, 44, 100, f3(0, -3, 0), 34],
    [0.12, 220, 52, 104, f3(0, -3, 0), 34],
    [0.28, 226, 34, 132, f3(0, 13, 0), 34],
    [0.42, 226, 47, 134, f3(0, 13, 0), 34],
    [0.54, 226, 44, 128, f3(0, 15, 0), 34],
    [0.68, 224, 32, 126, f3(0, 15, 0), 34],
    [0.86, 214, 30, 130, f3(0, 14, 0), 34],
    [1, 156, 21, 138, f3(0, 15, 0), 34],
  ]; // [when, compass, up, far, at, lens]

export async function start({ stage, slider, say, label, note, night: nightButton, play: go, bar }) {
  const { head, walk: way, part } = await loadHouse(new URL("../../projects/sem6/scene.pack", import.meta.url), say);
  say("Drawing the building…");
  await new Promise((done) => setTimeout(done, 30)); // so the words show before the work starts
  const R = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }),
    E = R.domElement,
    over = document.createElement("div");
  E.className = "model-viewer__canvas";
  E.style.touchAction = "pan-y";
  E.setAttribute("role", "img");
  E.setAttribute("aria-label", label);
  over.className = "model-viewer__tags";
  over.setAttribute("aria-hidden", "true");
  over.style.opacity = 0;
  stage.append(over);
  R.autoClear = false;
  R.outputColorSpace = T.LinearSRGBColorSpace;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 1, 900);
  const toSun = (a, h) => {
    a *= Math.PI / 180;
    h *= Math.PI / 180;
    U.uSun.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
  };
  toSun(238, 30); // the board's low west sun
  const { G, V, floor } = building(S, head, way, part);
  const K = clay(head),
    green = planting(
      {
        ...head,
        shrubs: head.shrubs.filter((p) =>
          head.stops.every((s) => {
            const [a, , c] = s.eye,
              dx = s.at[0] - a,
              dz = s.at[2] - c,
              k = Math.min(1, Math.max(0, ((p[0] - a) * dx + (p[2] - c) * dz) / (dx * dx + dz * dz)));
            return Math.hypot(p[0] - a - dx * k, p[2] - c - dz * k) > 3.2;
          }),
        ),
      },
      way,
    ),
    path = climb(head),
    line = ribbon(path),
    W = walkway(way),
    folk = crowd(W),
    climber = follow(W),
    town = locals(head),
    street = shops(head.stops, over);
  S.add(town.mesh);
  U.uGlow.value = glow(head, way, BOX);
  const earth = soil(),
    sec = section(head, over);
  S.add(earth);
  S.add(K.mesh, green.group, line.mesh, folk.mesh, climber.group);

  // passes: the sun's shadows, the picture, the ink
  const sunT = new T.WebGLRenderTarget(3072, 3072, { depthTexture: new T.DepthTexture(3072, 3072, T.UnsignedIntType) }),
    blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  sunT.depthTexture.minFilter = sunT.depthTexture.magFilter = T.NearestFilter;
  const sun = new T.OrthographicCamera(-56, 56, 46, -46, 1, 240);
  const aim = () => {
    sun.position
      .copy(U.uSun.value)
      .multiplyScalar(120)
      .add(new T.Vector3(0, 12, 0));
    sun.lookAt(0, 12, 0);
    sun.updateMatrixWorld();
    sun.updateProjectionMatrix();
    U.uSunM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  };
  aim();
  const RT = new T.WebGLRenderTarget(4, 4, {
    count: 2,
    samples: 4,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  });
  const post = ink(RT, cam.position),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), post),
    QS = new T.Scene().add(quad),
    QC = new T.OrthographicCamera();
  quad.frustumCulled = false;

  const asked = new URLSearchParams(location.search).get("3d");
  let view = "whole",
    s = calm || (asked && asked !== "whole") ? 1 : 0,
    playing = false,
    turn = 0,
    tip = 0,
    zoom = 1,
    court = 0,
    night = 0,
    nightTo = 0,
    stopAt = 2,
    dirty = true,
    cutOn = false,
    held = 0;
  const at0 = { walk: 0, shops: 0, section: 0.16 };
  function pose(asp) {
    let i = 0;
    while (i < CAM.length - 2 && s > CAM[i + 1][0]) i++;
    const a = CAM[i],
      b = CAM[i + 1],
      t = ease(a[0], b[0], s),
      m = (k) => mixn(a[k], b[k], t),
      wide = asp < 1 ? mixn(Math.min(2.5, 1.26 / asp), Math.min(1.75, 0.9 / asp), ease(0.86, 1, s)) : 1;
    const ang = ((m(1) + turn) * Math.PI) / 180,
      up = (Math.min(86, Math.max(4, m(2) + tip)) * Math.PI) / 180,
      d = m(3) * zoom * wide,
      at = a[4].clone().lerp(b[4], t);
    const p = f3(Math.sin(ang) * Math.cos(up), Math.sin(up), -Math.cos(ang) * Math.cos(up))
      .multiplyScalar(d)
      .add(at);
    let fov = m(5);
    if (court > 0) {
      const k = ease(0, 1, court),
        g = ((turn - 8) * Math.PI) / 180,
        eye = f3(-9.4, 2.2, 10.6);
      p.lerp(eye, k);
      at.lerp(f3(eye.x + Math.sin(g + 0.78) * 20, 7.2 + tip * -0.4, eye.z - Math.cos(g + 0.78) * 20), k);
      fov = mixn(fov, asp < 1 ? 78 : 62, k);
    }
    if (view === "walk") fov = climber.view(at0.walk, turn, tip, zoom, asp < 1, p, at);
    if (view === "shops") fov = street.view(at0.shops, turn, tip, zoom, asp < 1, p, at);
    if (view === "section") fov = sec.view(turn, tip, zoom, asp, p, at);
    cam.fov = fov;
    cam.aspect = asp;
    cam.position.copy(p);
    cam.lookAt(at);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  const where = () => at0[view] ?? s;
  const words = () =>
    view === "walk"
      ? climber.note(at0.walk)
      : view === "shops"
        ? street.note(at0.shops)
        : view === "section"
          ? sec.note(at0.section)
          : view === "court"
            ? "In the courtyard, under the funa tree"
            : NOTE.findLast(([a]) => s >= a)[1];
  function set() {
    const u = K.u,
      br = ease(0.68, 0.95, s) * 0.0 + Math.min(1, Math.max(0, (s - 0.68) / 0.26));
    u.uForm.value = ease(0.12, 0.28, s);
    u.uGap.value = 0.1 + 0.1 * ease(0.26, 0.42, s);
    u.uOpen.value = 0.17 * ease(0.29, 0.4, s) + 0.83 * ease(0.41, 0.54, s);
    u.uLift.value = ease(0.54, 0.62, s);
    u.uBreak.value = br * 1.02;
    V.uCourt.value = ease(0.46, 0.54, s);
    V.uJoin.value = ease(0.58, 0.68, s);
    line.u.uDraw.value = ease(0.57, 0.69, s);
    line.u.uGone.value = ease(0.7, 0.84, s);
    V.uTint.value = ease(0.7, 0.88, s) * 1.6;
    U.uDay.value = ease(0.69, 0.79, s);
    U.uFront.value = s < 0.7 ? 0 : 30 + 900 * ease(0.7, 0.83, s) ** 2;
    green.grow.value = ease(0.78, 0.97, s);
    folk.u.uGrow.value = town.u.uGrow.value = ease(0.84, 0.99, s);
    G.home.visible = G.low.visible = s > 0.67;
    town.mesh.visible = s > 0.84;
    G.site.visible = G.land.visible = s > 0.7;
    G.court.visible = s > 0.46;
    G.bridge.visible = s > 0.58;
    K.mesh.visible = br < 1;
    line.mesh.visible = s > 0.56 && s < 0.85;
    green.group.visible = s > 0.78;
    folk.mesh.visible = s > 0.84;
    climber.group.visible = view === "walk";
    if ((view === "section") !== cutOn) {
      cutOn = !cutOn;
      toSun(...(cutOn ? [338, 40] : [238, 30]));
      aim();
    }
    U.uCut.value.set(...(cutOn ? sec.plane(at0.section) : [0, 0, 0, 99]));
    G.inn.visible = earth.visible = cutOn;
    if (cutOn) line.mesh.visible = false;
    U.uHere.value = 99;
    slider.value = where();
    const text = words();
    if (note.textContent !== text) note.textContent = text;
    go.textContent = playing ? "Pause" : where() >= 1 ? "Again" : "Play";
    dirty = true;
  }
  const row = document.createElement("div");
  row.className = "model-viewer__row";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Views");
  bar.before(row);
  const pick = (k, on) => {
    view = k;
    turn = tip = 0;
    zoom = 1;
    stopAt = 2;
    if (k !== "whole") s = 1;
    if (k in at0) at0[k] = k === "section" ? 0.16 : 0;
    if (k === "section") {
      stopAt = sec.hero;
      if (!on) at0.section = sec.hero;
    }
    playing = on && k !== "court";
    for (const b of row.children) b.setAttribute("aria-pressed", String(b.dataset.k === k));
    slider.previousElementSibling.textContent = VIEWS[k][1];
    slider.nextElementSibling.textContent = VIEWS[k][2];
    set();
  };
  for (const [k, [name]] of Object.entries(VIEWS)) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.dataset.k = k;
    b.addEventListener("click", () => {
      if (k === "whole") s = 0;
      pick(k, !calm);
    });
    row.append(b);
  }
  go.hidden = nightButton.hidden = false;
  go.addEventListener("click", () => {
    if (view === "court") {
      s = 0;
      return pick("whole", true);
    }
    if (!playing && where() >= 1) {
      if (view in at0) at0[view] = 0;
      else s = 0;
    }
    playing = !playing;
    set();
  });
  slider.addEventListener("input", () => {
    playing = false;
    stopAt = 2;
    const v = +slider.value;
    if (view in at0) at0[view] = v;
    else {
      s = v;
      if (view === "court" && v < 0.97) pick("whole", false);
    }
    set();
  });
  const dark = (on) => {
    nightTo = on ? 1 : 0;
    nightButton.setAttribute("aria-pressed", String(on));
    over.classList.toggle("is-night", on);
    if (on && s < 0.8) {
      s = 1;
      playing = false;
      set();
    }
  };
  nightButton.addEventListener("click", () => dark(!nightTo));

  let close = false,
    pinch = 0; // the wheel scrolls the page until the drawing is pressed
  const down = new Map();
  E.addEventListener("pointerdown", (e) => {
    close = true;
    down.set(e.pointerId, [e.clientX, e.clientY]);
    E.setPointerCapture(e.pointerId);
  });
  for (const k of ["pointerup", "pointercancel"])
    E.addEventListener(k, (e) => {
      down.delete(e.pointerId);
      pinch = 0;
    });
  E.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") close = false;
  });
  E.addEventListener("pointermove", (e) => {
    const p = down.get(e.pointerId);
    if (!p) return;
    if (down.size === 1) {
      turn += (e.clientX - p[0]) * (view === "court" ? -0.16 : 0.3);
      tip = Math.max(-42, Math.min(50, tip + (e.clientY - p[1]) * 0.2));
    }
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size === 2) {
      const [a, b] = [...down.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom = Math.max(0.35, Math.min(1.6, (zoom * pinch) / d));
      pinch = d;
    }
  });
  E.addEventListener(
    "wheel",
    (e) => {
      if (!close) return;
      e.preventDefault();
      zoom = Math.max(0.35, Math.min(1.6, zoom * Math.exp(e.deltaY * 0.001)));
    },
    { passive: false },
  );

  function draw(dt) {
    if (night !== nightTo) {
      night += Math.sign(nightTo - night) * Math.min(Math.abs(nightTo - night), dt / 1.6);
      dirty = true;
    }
    U.uNight.value = ease(0, 1, night) * U.uDay.value;
    if (playing) {
      if (view in at0)
        at0[view] = Math.min(
          1,
          stopAt,
          at0[view] + dt / { walk: climber.length, shops: street.length, section: 26 }[view],
        );
      else s = Math.min(1, s + dt / 26);
      if (where() >= Math.min(1, stopAt)) {
        playing = false;
        stopAt = 2;
      }
      set();
    }
    const c = view === "court" ? 1 : 0,
      walking = view === "walk",
      time = U.uTime.value;
    court += Math.sign(c - court) * Math.min(Math.abs(c - court), calm ? 1 : dt / 1.8);
    if (walking) U.uHere.value = climber.pose(at0.walk, time);
    if (folk.mesh.visible) folk.step(time, walking, walking ? climber.share(at0.walk) : undefined);
    if (town.mesh.visible) town.step(time, walking);
    U.uIn.value = { section: 0.5, shops: 0.7, walk: 0.62 }[view] ?? ease(0.2, 1, court);
    pose(cam.aspect || 1.6);
    street.tags(view === "shops" ? at0.shops : -1, cam);
    sec.tags(view === "section" ? at0.section : -1, cam);
    if (dirty ? held++ % 2 === 0 || !playing : held++ % 30 === 0) {
      U.uShadow.value = blank;
      R.setRenderTarget(sunT);
      R.clear();
      floor.visible = false;
      R.render(S, sun);
      floor.visible = true;
      dirty = false;
    }
    U.uShadow.value = sunT.depthTexture;
    R.setRenderTarget(RT);
    R.clear();
    R.render(S, cam);
    post.uniforms.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    R.setRenderTarget(null);
    R.render(QS, QC);
  }
  // everything is prepared and drawn once first, so nothing stops the story later
  R.setRenderTarget(RT);
  await R.compileAsync(S, cam);
  U.uTime.value = 3;
  {
    const s0 = s;
    for (const [k, v] of [
      ["whole", 0.5],
      ["whole", 0.66],
      ["whole", 0.8],
      ["walk", 1],
      ["shops", 1],
      ["section", 1],
    ]) {
      view = k;
      s = v;
      if (k === "section") at0.section = sec.hero;
      set();
      held = 0;
      draw(0);
    }
    s = s0;
    view = "whole";
    held = 0;
  }
  if (asked === "night") {
    s = 1;
    dark(true);
  }
  pick(asked in VIEWS ? asked : "whole", !calm && asked !== "night");
  court = view === "court" ? 1 : 0;
  if (asked === "night") night = 1;
  stage.prepend(E);
  over.style.opacity = 1;
  let small = 1,
    width = 1,
    height = 1,
    sharp = 1;
  const resize = (w, h, dots) => {
    [width, height, sharp] = [w, h, dots];
    const k = dots * small,
      x = Math.round(w * k),
      y = Math.round(h * k);
    R.setPixelRatio(k);
    R.setSize(w, h, false);
    RT.setSize(x, y);
    post.uniforms.px.value.set(1 / x, 1 / y);
    post.uniforms.dot_.value = Math.max(1, k * 0.8);
    cam.aspect = w / h;
  };
  run({
    stage,
    renderer: R,
    resize,
    frame: (ms, dt) => {
      if (!calm) U.uTime.value = ms / 1000;
      draw(dt);
    },
    lighter: (step) => {
      if (step === 1) {
        sunT.setSize(2048, 2048);
        dirty = true;
      } else {
        small = 0.85;
        resize(width, height, sharp);
      }
    },
  });
}
