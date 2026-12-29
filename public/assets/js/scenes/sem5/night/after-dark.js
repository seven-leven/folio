/**
 * The lagoon after dark. The print darkens the collage, and each lit room gives back the colours of what it
 * holds, in this house and the neighbours'. Stars, lamps and the sea's own glow are drawn brighter than paper,
 * so they come through the dark by themselves.
 */
import * as T from "three";
import { afterDarkLight } from "../shaders/after-dark.js";

export function afterDark(houses, float) {
  const uniforms = {
    night: { value: 0 },
    back: { value: new T.Matrix4() },
    level: { value: new T.Matrix4() }, // undoes the float's heave and tilt
    cutaway: { value: 0 }, // 1 when the hull is open
    homes: { value: houses.map(([x, z, a]) => new T.Vector4(x, z, Math.cos(a), Math.sin(a))) },
  };
  const glsl = afterDarkLight({ houses });
  const matrix = new T.Matrix4();
  return {
    uniforms,
    glsl,
    set(dark, cam, open) {
      uniforms.night.value = dark;
      cam.updateMatrixWorld();
      uniforms.back.value.copy(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).invert(); // by day too, for the pen
      if (dark < 0.001) return;
      uniforms.cutaway.value = open;
      float.updateMatrixWorld();
      uniforms.level.value.copy(float.matrixWorld).invert();
    },
  };
}
