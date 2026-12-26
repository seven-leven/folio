/** The last pass of Semester 6's scene: the sky, the ink lines, the soft corners and the paper grain. */
import * as T from "three";
import { SHARED } from "./paint.js";
import { inkVertex, inkFragment } from "../shaders/ink.js";

export function ink(renderTarget, eye) {
  return new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: {
      tC: { value: renderTarget.textures[0] },
      tN: { value: renderTarget.textures[1] },
      tD: { value: renderTarget.depthTexture },
      px: { value: new T.Vector2() },
      inv: { value: new T.Matrix4() },
      dot_: { value: 1 },
      uDay: SHARED.uDay,
      uSun: SHARED.uSun,
      uNight: SHARED.uNight,
      eye: { value: eye },
    },
    vertexShader: inkVertex,
    fragmentShader: inkFragment,
  });
}
