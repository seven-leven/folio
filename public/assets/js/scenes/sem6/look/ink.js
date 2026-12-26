/** The last pass of Semester 6's scene: the sky, the ink lines, the soft corners and the paper grain. */
import * as T from "three";
import { U } from "./paint.js";
import { inkVertex, inkFragment } from "../shaders/ink.js";

export function ink(RT, eye) {
  return new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: {
      tC: { value: RT.textures[0] },
      tN: { value: RT.textures[1] },
      tD: { value: RT.depthTexture },
      px: { value: new T.Vector2() },
      inv: { value: new T.Matrix4() },
      dot_: { value: 1 },
      uDay: U.uDay,
      uSun: U.uSun,
      uNight: U.uNight,
      eye: { value: eye },
    },
    vertexShader: inkVertex,
    fragmentShader: inkFragment,
  });
}
