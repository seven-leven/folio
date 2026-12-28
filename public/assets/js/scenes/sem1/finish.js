/** The finish of Semester 1: the sun placed, clay, and the watercolour over everything (look/watercolour.js). */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem1.ts" */
import * as T from "three";
import { createLook } from "./look/watercolour.js";
import { INK } from "./palette.js";

/**
 * Where the middle of the detail is, once everything is in
 * @param {Made} made
 */
export function middle({ model, scenery }) {
  model.updateMatrixWorld(true);
  // A sample of real vertices, not the box's corners: a site drawn at an angle has a much bigger
  // box than silhouette
  const corners = [];
  model.traverse((/** @type {AnyMesh} */ child) => {
    if (!child.isMesh || scenery.has(child)) return;
    const pos = child.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 1500));
    for (let i = 0; i < pos.count; i += step) {
      corners.push(new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld));
    }
  });
  // The building itself, not its site: where most of the detail (vertices) is. Its middle is the
  // median point, its size the spread of the middle 80% (a street or context blocks are sparse)
  const pct = (axis, q) => corners.map((c) => c[axis]).sort((a, b) => a - b)[Math.floor(q * (corners.length - 1))];
  const core = {
    x: pct("x", 0.5),
    z: pct("z", 0.5),
    span: Math.max(pct("x", 0.9) - pct("x", 0.1), pct("z", 0.9) - pct("z", 0.1)),
  };
  return { corners, core };
}

/**
 * The sun, placed by the building's size
 * @param {Made} made
 */
export function sunlight({ sun, scenery, box, centre, span }) {
  sun.position.set(centre.x + span, box.max.y + span * 1.4, centre.z + span * 0.6);
  sun.target.position.copy(centre);
  const sc = sun.shadow.camera;
  const reach = scenery.size ? span * 1.7 : span; // far enough for a tree's shadow
  sc.left = sc.bottom = -reach;
  sc.right = sc.top = reach;
  sc.far = span * 5;
  sc.updateProjectionMatrix();
}

/**
 * Clay, a white card model, and the watercolour: one turns the other off
 * @param {Made} made
 */
export function styles({ fig, scene, request, model, pages, state }) {
  // The section cut's plane list, shared by every model material (empty = no cut); see below
  const plane = new T.Plane();
  const planes = [];

  // Clay: every surface in one warm white, like a card model (glass stays see-through).
  // Useful for models whose colours are only Rhino layer colours; on at the start when the
  // button starts pressed (the project's "clay" setting).
  const clay = new T.MeshStandardMaterial({ color: 0xe2dccf, roughness: 1, side: T.DoubleSide });
  const clayGlass = new T.MeshStandardMaterial({
    color: 0xdde6ec,
    roughness: 0.1,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const originals = new Map();
  model.traverse((/** @type {AnyMesh} */ child) => child.isMesh && originals.set(child, child.material));
  const toClay = (m) => (m.transparent ? clayGlass : clay);
  // Ink lines on the creases, as on a drawing; made the first time clay is turned on
  let edges = null;
  const setClay = (on) => {
    if (on) setLook(false);
    clayBtn?.setAttribute("aria-pressed", on);
    for (const [mesh, mat] of originals) {
      mesh.material = on ? (Array.isArray(mat) ? mat.map(toClay) : toClay(mat)) : mat;
    }
    if (on && !edges) {
      edges = [];
      const ink = new T.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.45 });
      ink.clippingPlanes = planes;
      for (const mesh of originals.keys()) {
        if (originals.get(mesh).name?.toLowerCase() === fig.dataset.soft) continue; // it moves; its lines wouldn't
        if (pages && /^Book p/.test(originals.get(mesh).name) && mesh.parent.type === "Group" && !mesh.name) continue;
        const lines = new T.LineSegments(new T.EdgesGeometry(mesh.geometry, 30), ink);
        mesh.add(lines);
        edges.push(lines);
      }
    }
    for (const lines of edges ?? []) lines.visible = on;
    scene.environmentIntensity = on ? 0.35 : 0.7; // less fill light, so the planes read
    request();
  };
  const clayBtn = fig.querySelector("[data-mv-clay]");
  clayBtn?.addEventListener("click", () => setClay(clayBtn.getAttribute("aria-pressed") !== "true"));

  // The look: the model drawn like the project's killer image. On at the start when its button is
  // pressed; clay and the look turn each other off.
  const lookBtn = fig.querySelector("[data-mv-look]");
  const setLook = (on) => {
    if (!state.look || state.look.on === on) return;
    if (on && clayBtn?.getAttribute("aria-pressed") === "true") setClay(false);
    state.look.on = on;
    lookBtn?.setAttribute("aria-pressed", on);
    request();
  };
  lookBtn?.addEventListener("click", () => setLook(!state.look?.on));
  return { plane, planes, clay, clayGlass, originals, setClay, clayBtn, lookBtn, setLook };
}

/**
 * The watercolour
 * @param {Made} made
 */
export function paint({ fig, renderer, scene, camera, model, box, span, ground, core, planes, state }) {
  if (fig.dataset.look) {
    // Pen lines need more dots than plain shading: at least 1.75 to a pixel, and up to 2.5 on a phone
    renderer.setPixelRatio(Math.max(1.75, Math.min(devicePixelRatio, 2.5)));
    state.look = createLook({
      renderer,
      scene,
      camera,
      model,
      ground,
      planes,
      box,
      span,
      core,
    });
    state.look.on = false;
  }
}

/**
 * The style it opens with
 * @param {Made} made
 */
export function first({ setClay, clayBtn, lookBtn, setLook }) {
  if (lookBtn?.getAttribute("aria-pressed") === "true") setLook(true);
  else if (clayBtn?.getAttribute("aria-pressed") === "true") setClay(true);
}
