/** Semester 4's sky. */
import * as T from "three";
import { skyVertex, skyFragment } from "../shaders/sky.js";

/** The sky behind the page: a watercolour wash with a sun, clouds and birds in the drawing's ink. */
export function sky(uniforms) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: skyVertex,
      // p is metres on a page standing at the house, so the sky keeps its place as the view turns
      fragmentShader: skyFragment,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  return mesh;
}
