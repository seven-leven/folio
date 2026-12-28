/** Where the drawing is seen from: the camera and the cuts follow the view that is open. */
/** @import { Made } from "types/sem2.ts" */
/** @import { Point } from "types/kit.ts" */
import { PEN, SHEET } from "../look/pen.js";

/**
 * Moves the camera and the cuts towards the view; returns how far they have got
 * @param {Made} made
 */
export function following({ camera, groups, cutZ, cutY, cur, calm, pos, right, state }) {
  return (time, dt, view, snap, follow) => {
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
      cur[q] +=
        ((view[q] ?? d) - cur[q]) * (q === "cut" || q === "top" ? (snap ? 1 : 1 - Math.exp(-dt * 2.6)) : follow);
    cur.t.lerp(pos.set(.../** @type {Point} */ (view.t)), follow);
    if (!state.drag && state.view === "whole" && !calm) state.spin += dt * 0.05;
    const cut = cur.cut > 14 ? 99 : cur.cut,
      top = cur.top > 11 ? 99 : cur.top;
    PEN.uCut.value = cut;
    SHEET.uLow.value = cur.bare > 0.45 ? 0.02 : cut < 50 ? -0.035 : top < 50 ? 0 : -0.3;
    PEN.uTop.value = top;
    cutZ.constant = cut;
    cutY.constant = top;
    PEN.uOpen.value = cur.open;
    groups.joint.visible = cur.open > 0.02;
    groups.sample.visible = cur.lift > 0.02;
    const tall = Math.max(1, 1.08 / camera.aspect),
      yaw =
        cur.yaw +
        state.yaw +
        (state.view === "whole" ? Math.sin(state.spin) * 0.42 : Math.sin(time * 0.25) * (calm ? 0 : 0.035)),
      pitch = Math.max(cur.el < 0 ? -0.7 : 0.012, Math.min(1.45, cur.el + state.pitch)),
      dist =
        cur.d *
        state.zoom *
        (["whole", "workshop", "section", "structure", "ring", "star", "centre", "solar"].includes(state.view)
          ? tall
          : Math.max(1, 1.05 / camera.aspect));
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(dist)
      .add(cur.t);
    camera.lookAt(cur.t);
    const lift = state.height < 500 ? 0.03 : 0.06;
    camera.setViewOffset(state.width, state.height, 0, state.height * lift, state.width, state.height);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    PEN.uEye.value.copy(camera.position);
    PEN.uPx.value = Math.max(
      0.85,
      state.dots * Math.min(1.15, Math.max(0.6, Math.sqrt(state.height / (0.4987 * dist) / 53))),
    );
    SHEET.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    return { cut, top, pitch };
  };
}
