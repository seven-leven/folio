// The 4A board's look: flat colour, three steps of light, one sun. Every material writes colour + (normal, id) for the ink lines.
import * as T from "three";
import { paintFragment } from "../shaders/paint.js";
export const SHARED = {
  uSun: { value: new T.Vector3() },
  uShadow: { value: null },
  uSunM: { value: new T.Matrix4() },
  uDay: { value: 0 },
  uTime: { value: 0 },
  uFront: { value: 0 },
  uIn: { value: 0 },
  uHere: { value: 99 },
  uCut: { value: new T.Vector4(0, 0, 0, 0) },
  uNight: { value: 0 },
  uGlow: { value: null },
};
export const BOX = { x: 64, y: 34.875, z: 64, y0: -0.3875 };
export const mats = [];
export function mat({ vert, frag, uniforms = {}, side = T.DoubleSide, decl = "" }) {
  const material = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    side,
    uniforms: { ...SHARED, ...uniforms },
    vertexShader: vert,
    fragmentShader: paintFragment({ decl, frag }),
  });
  mats.push(material);
  return material;
}
export const col = (h) => new T.Color(h).convertLinearToSRGB(); // shaders work in the board's own sRGB numbers
