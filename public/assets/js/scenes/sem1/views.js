/** Where it is seen from: orbit, named views, section cut, full screen. */
/** @import { Made } from "types/sem1.ts" */
import * as T from "three";
import { reduceMotion } from "../kit/stage.js";
import { tiltPaint } from "./views/tilt.js";
import { INK } from "./palette.js";

/**
 * Outside, Inside and Above, and moving between them
 * @param {Made} made
 */
export function places({ fig, stage, camera, controls, request, box, size, centre, span, corners, core, state }) {
  controls.minDistance = 0.3;
  controls.maxDistance = span * 5;

  // Look from direction (x, y, z), just far enough back that the model
  // fills 85% of the frame (a few rounds of: project its points, move to fit)
  camera.aspect = stage.clientWidth / stage.clientHeight || 1.6;
  const probe = camera.clone();
  const tanHalf = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  // `keep` narrows the points to fit, e.g. to the half a section cut leaves
  const fitView = (x, y, z, keep = () => true) => {
    const kept = corners.filter(keep);
    const points = kept.length > 20 ? kept : corners;
    const dir = new T.Vector3(x, y, z).normalize();
    const target = centre.clone();
    let dist = size.length();
    for (let i = 0; i < 8; i++) {
      probe.position.copy(dir).multiplyScalar(dist).add(target);
      probe.lookAt(target);
      probe.updateMatrixWorld();
      probe.updateProjectionMatrix();
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const c of points) {
        const p = c.clone().project(probe);
        [x0, x1, y0, y1] = [Math.min(x0, p.x), Math.max(x1, p.x), Math.min(y0, p.y), Math.max(y1, p.y)];
      }
      // Aim at the middle of what's seen, then move to fit it
      const right = new T.Vector3().setFromMatrixColumn(probe.matrixWorld, 0);
      const up = new T.Vector3().setFromMatrixColumn(probe.matrixWorld, 1);
      target
        .addScaledVector(right, ((x0 + x1) / 2) * dist * tanHalf * probe.aspect)
        .addScaledVector(up, ((y0 + y1) / 2) * dist * tanHalf);
      dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / 0.85;
    }
    return { position: dir.multiplyScalar(dist).add(target).toArray(), target: target.toArray() };
  };
  const eye = Math.min(1.5, size.y * 0.5);
  const views = {
    outside: fitView(...(fig.dataset.from?.split(",").map(Number) ?? [0.85, 0.5, 1.1])),
    inside: {
      // From one corner of the building, looking across to the other, at seated eye height
      position: [core.x + core.span * 0.3, box.min.y + eye, core.z + core.span * 0.3],
      target: [core.x - core.span * 0.25, box.min.y + eye * 0.85, core.z - core.span * 0.25],
    },
    above: fitView(0, 1, 0.001),
  };
  // A project can choose whose eyes "inside" is seen through: data-inside="eye x,y,z, looking at x,y,z, angle".
  // Dragging then turns the head, rather than walking round the thing looked at
  if (fig.dataset.inside) {
    const n = fig.dataset.inside.split(",").map(Number);
    const eye3 = new T.Vector3(...n.slice(0, 3));
    const ahead = new T.Vector3(...n.slice(3, 6)).sub(eye3).setLength(0.02).add(eye3);
    views.inside = { position: eye3.toArray(), target: ahead.toArray(), fov: n[6] ?? 40, head: true };
  }

  const FOV = camera.fov;
  const setFov = (fov) => {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
  function goTo(name, view = views[name]) {
    controls.minDistance = 0.02;
    controls.maxPolarAngle = view.head ? Math.PI * 0.97 : Math.PI * 0.495;
    controls.enablePan = !view.head;
    controls.rotateSpeed = view.head ? -0.35 : 1;
    camera.userData.head = Boolean(view.head);
    const to = { position: new T.Vector3(...view.position), target: new T.Vector3(...view.target) };
    for (const b of fig.querySelectorAll("[data-mv-view]"))
      b.setAttribute("aria-pressed", String(b.dataset.mvView === name));
    if (reduceMotion || (!state.tween && !camera.userData.placed)) {
      camera.position.copy(to.position);
      controls.target.copy(to.target);
      setFov(view.fov ?? FOV);
      camera.userData.placed = true;
      state.tween = null;
    } else {
      state.tween = {
        from: { position: camera.position.clone(), target: controls.target.clone(), fov: camera.fov },
        to: { ...to, fov: view.fov ?? FOV },
        start: -1,
      };
    }
    request();
  }

  state.stepTween = (now) => {
    if (state.tween.start < 0) state.tween.start = now;
    const t = Math.min(1, (now - state.tween.start) / 900);
    const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; // ease in-out
    camera.position.lerpVectors(state.tween.from.position, state.tween.to.position, k);
    controls.target.lerpVectors(state.tween.from.target, state.tween.to.target, k);
    setFov(state.tween.from.fov + (state.tween.to.fov - state.tween.from.fov) * k);
    if (t === 1) state.tween = null;
  };
  return { fitView, goTo };
}

/**
 * The views' buttons
 * @param {Made} made
 */
export function buttons({ fig, controls, goTo, state }) {
  // --- Controls bar -----------------------------------------------------------------
  for (const b of fig.querySelectorAll("[data-mv-view]")) b.addEventListener("click", () => goTo(b.dataset.mvView));
  // Grabbing the model cancels a view change in progress
  controls.addEventListener("start", () => (state.tween = null));
}

/**
 * One plane that cuts the model, and its outline
 * @param {Made} made
 */
export function cutPlane({ fig, renderer, scene, camera, size, planes, clay, clayGlass, originals }) {
  // --- Section cut --------------------------------------------------------------------
  // One plane through the model only (the ground and its shadow stay whole): horizontal for a
  // plan, or vertical along either side for a section. The slider moves it through the model,
  // Flip keeps the other half, and a thin outline in the semester's colour shows where it is.
  const cut = { on: false, axis: "y", at: { y: 0, x: 0.5, z: 0.5 }, flip: false };
  // Plan cut at sill height to start with; sections through the middle
  cut.at.y = Math.min(1.2, size.y * 0.45) / size.y;
  renderer.localClippingEnabled = true;
  const clipped = new Set([clay, clayGlass]);
  for (const mat of originals.values()) for (const m of [mat].flat()) clipped.add(m);
  const clipAll = () => {
    for (const m of clipped) {
      m.clippingPlanes = planes;
      m.clipShadows = true;
    }
  };
  clipAll();

  const semColour = getComputedStyle(fig).getPropertyValue("--sem").trim() || INK;
  const outline = new T.LineLoop(
    new T.BufferGeometry().setFromPoints([0, 1, 2, 3].map(() => new T.Vector3())),
    new T.LineBasicMaterial({ color: new T.Color(semColour), transparent: true, opacity: 0.9 }),
  );
  outline.visible = false;
  outline.layers.set(1); // drawn over the look's picture, not in it
  camera.layers.enable(1);
  scene.add(outline);
  return { cut, outline };
}

/**
 * The section cut's direction, slider and flip
 * @param {Made} made
 */
export function cutControls({ fig, request, box, size, span, fitView, goTo, plane, planes, cut, outline }) {
  const cutRow = fig.querySelector(".model-viewer__cut");
  const slider = fig.querySelector("[data-mv-cut-at]");
  const axisBtns = fig.querySelectorAll("[data-mv-axis]");

  function applyCut() {
    const axis = cut.axis;
    const lo = box.min[axis],
      hi = box.max[axis];
    const pos = lo + cut.at[axis] * (hi - lo);
    // Clipping keeps the side the normal points to: below the plan cut, or before the section
    const normal = new T.Vector3();
    normal[axis] = cut.flip ? 1 : -1;
    plane.set(normal, cut.flip ? -pos : pos);
    planes.length = 0;
    if (cut.on) planes.push(plane);
    // Outline: the model's box, sliced at the plane, a hair to the kept side
    const [axisU, axisV] = ["x", "y", "z"].filter((k) => k !== axis);
    const pad = 0.03 * span;
    const corner = (cu, cv) => {
      const p = new T.Vector3();
      p[axis] = pos + normal[axis] * 0.01;
      p[axisU] = cu;
      p[axisV] = cv;
      return p;
    };
    outline.geometry.setFromPoints([
      corner(box.min[axisU] - pad, box.min[axisV] - pad),
      corner(box.max[axisU] + pad, box.min[axisV] - pad),
      corner(box.max[axisU] + pad, box.max[axisV] + pad),
      corner(box.min[axisU] - pad, box.max[axisV] + pad),
    ]);
    outline.visible = cut.on;
    request();
  }

  // Turn to face the cut: down onto a plan, or square-ish onto the section's face
  function faceCut() {
    const s = cut.flip ? -1 : 1;
    const dir = cut.axis === "y" ? [0.45, 1.3, 0.65] : cut.axis === "x" ? [s, 0.45, 0.35] : [0.35, 0.45, s];
    goTo(
      null,
      fitView(...dir, (p) => plane.distanceToPoint(p) >= 0),
    );
  }

  function showCutControls() {
    for (const b of axisBtns) b.setAttribute("aria-pressed", String(b.dataset.mvAxis === cut.axis));
    if (slider) {
      slider.value = String(Math.round(cut.at[cut.axis] * 1000));
      slider.setAttribute("aria-valuetext", `${(cut.at[cut.axis] * size[cut.axis]).toFixed(1)} m in`);
    }
  }

  const cutBtn = fig.querySelector("[data-mv-cut]");
  cutBtn?.addEventListener("click", () => {
    cut.on = cutBtn.getAttribute("aria-pressed") !== "true";
    cutBtn.setAttribute("aria-pressed", String(cut.on));
    if (cutRow) cutRow.hidden = !cut.on;
    showCutControls();
    applyCut();
    if (cut.on) faceCut();
  });
  for (const b of axisBtns) {
    b.addEventListener("click", () => {
      cut.axis = b.dataset.mvAxis;
      showCutControls();
      applyCut();
      faceCut();
    });
  }
  slider?.addEventListener("input", () => {
    cut.at[cut.axis] = Number(slider.value) / 1000;
    showCutControls();
    applyCut();
  });
  fig.querySelector("[data-mv-flip]")?.addEventListener("click", () => {
    cut.flip = !cut.flip;
    applyCut();
    faceCut();
  });
}

/**
 * Full screen, and back
 * @param {Made} made
 */
export function fullScreen({ fig, stage, controls }) {
  const fullBtn = fig.querySelector("[data-mv-full]");
  if (fullBtn && stage.requestFullscreen) {
    fullBtn.hidden = false;
    fullBtn.addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else stage.requestFullscreen();
    });
    document.addEventListener("fullscreenchange", () => {
      fullBtn.setAttribute("aria-pressed", String(document.fullscreenElement === stage));
      controls.enableZoom = document.fullscreenElement === stage || controls.enableZoom;
    });
  } else if (fullBtn) {
    fullBtn.hidden = true;
  }
}

/**
 * Paint and bean bag lean when the phone is tipped
 * @param {Made} made
 */
export function tilt({ fig, stage, request, soft, state }) {
  if (!state.look?.setLean) return;
  const lean = (x, y) => {
    state.look.setLean(x, y);
    soft?.tip(x, y);
  };
  tiltPaint(fig, stage, lean, request);
}
