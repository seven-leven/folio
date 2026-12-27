/**
 * Semester 4 after dark. The drawing stays as it is: the print darkens it, and each lamp gives back the
 * colours of what it reaches. A lamp is a place, a reach, and a box its light stays inside (a room's walls).
 */
/** @import { Point } from "types/kit.ts" */
import * as T from "three";
import { LIT } from "../context/street.js";
import { afterDarkLight } from "../shaders/after-dark.js";

const TURNED = Math.atan(0.31); // the new building stands at an angle; its rooms are boxes in its own plan
const POSTS = [-11.2, -4.4, 2.6, 9.7, 16.2];

// at, low corner, high corner, { reach, strength, warm: 0 white to 1 ember, turned, sheet: also lights the drawn section, fading over this many metres at the box's edge }
const LAMPS =
  /** @type {[at: Point, low: Point, high: Point, how: { reach: number, strength: number, warm?: number, turned?: number, sheet?: number }][]} */ ([
    // the family's rooms
    [[-8.4, 2.5, 0.6], [-11.6, -0.1, -7.55], [-5.2, 3.02, 7.7], { reach: 5.2, strength: 0.95, sheet: 0.05 }],
    [[-4.24, 2.1, 0.8], [-5.2, -0.1, -4.4], [-3.55, 2.345, 7.7], { reach: 3.2, strength: 0.85, sheet: 0.05 }],
    // the guests' rooms, one after another along the building
    [[2.6, 6.9, 1.2], [0.05, 4.42, -0.8], [5.32, 7.75, 3.4], { reach: 3.4, strength: 0.95, turned: 1 }],
    [[2.6, 6.9, 5.4], [0.05, 4.42, 3.4], [5.32, 7.75, 7.25], { reach: 3.6, strength: 1, turned: 1, sheet: 0.05 }],
    [[2.6, 6.9, 10], [0.05, 4.42, 7.4], [5.32, 7.75, 11.4], { reach: 4, strength: 0.9, turned: 1 }],
    [[-3.3, 6.8, 1.3], [-5.2, 4.4, -1.4], [-2.0, 7.7, 2.2], { reach: 1.7, strength: 0.95, sheet: 0.05 }], // wall lanterns
    // string lights over the decks, and the stair
    [[-0.4, 3.2, 1], [-5, -0.8, -3], [5, 4.7, 6.5], { reach: 2.9, strength: 0.9, sheet: 0.9 }],
    [[-0.8, 3.2, -3.6], [-3.8, -0.3, -7.3], [3.4, 4.6, -1.4], { reach: 2.7, strength: 0.7 }],
    // embers, and a lamp in the shower
    [[12.1, 1.1, -4.3], [8, -0.3, -7.6], [15.8, 3, -1], { reach: 1.9, strength: 0.95, warm: 1 }],
    [[12.6, 2.5, 5.2], [11, -0.3, 3.4], [14.6, 3, 7.4], { reach: 1.5, strength: 0.75 }],
    // along the stepping stones
    ...[5.4, 8.2, 11, 14].map((x, i) => [
      [x, 0.3, i % 2 ? 0.05 : 0.95],
      [x - 2, -0.3, -2],
      [x + 2, 1.4, 3],
      { reach: 0.8, strength: 0.34 },
    ]), // prettier-ignore
    // the street's lamp posts
    ...POSTS.map((x) => [[x + 0.1, 3, -11.1], [x - 4, -0.3, -13], [x + 4, 5.2, -7.7], { reach: 2.3, strength: 0.72 }]),
  ]);
const EMBER = LAMPS.findIndex((l) => l[3].warm);

/** Uniforms and shader text for the print: paint(k) is its last step. */
export function afterDark() {
  const lampEnds = (i) => LAMPS.map((l) => new T.Vector3(.../** @type {Point} */ (l[i])));
  const uniforms = {
    night: { value: 0 },
    back: { value: new T.Matrix4() }, // from the screen to metres
    eye: { value: new T.Vector3() },
    slice: { value: 0 },
    face: { value: 0 }, // where the ground is cut
    beam: { value: new T.Vector4(0, 0, 1, 0) }, // the buggy: where its lamps are, which way they point
    place: { value: lampEnds(0) },
    home: { value: LIT.map((l) => new T.Vector4(...l)) }, // windows across the road
    low: { value: lampEnds(1) },
    high: { value: lampEnds(2) },
    kind: { value: LAMPS.map(([, , , o]) => new T.Vector4(o.reach, o.strength, o.turned ?? 0, o.sheet ?? 0)) },
  };
  const glsl = afterDarkLight({ LAMPS, LIT, TURNED, EMBER });
  const turn = new T.Matrix4();
  return {
    uniforms,
    glsl,
    /** Once a frame, before the print: how dark, the camera, the cut for the section's lamps and for the ground (0 for none), the buggy, the seconds. */
    set(dark, cam, slice, face, cart, time) {
      uniforms.night.value = dark;
      if (dark < 0.001) return;
      cam.updateMatrixWorld();
      uniforms.back.value.copy(turn.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).invert();
      uniforms.eye.value.copy(cam.position);
      uniforms.slice.value = slice;
      uniforms.face.value = face;
      const yaw = cart.rotation.y;
      uniforms.beam.value.set(
        cart.position.x + 1.1 * Math.cos(yaw),
        cart.position.z - 1.1 * Math.sin(yaw),
        Math.cos(yaw),
        -Math.sin(yaw),
      ); // prettier-ignore
      uniforms.kind.value[EMBER].y = 0.9 + 0.12 * Math.sin(time * 7.3) * Math.sin(time * 4.1 + 1);
    },
  };
}
