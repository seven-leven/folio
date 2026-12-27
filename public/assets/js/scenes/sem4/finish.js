/** The finish of Semester 4: pen lines at every edge, and the heavy red outline. */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { printVertex, printFragment } from "./shaders/look.js";

/**
 * The print: pen lines at every edge, and the heavy red outline
 * @param {Made} made
 */
export function print({ scene, sliced, dusk, ink, teal, red }) {
  const outer = ink(0xb32a1f, teal);
  const post = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      c: { value: null },
      z: { value: null },
      mk: { value: null },
      px: { value: new T.Vector2() },
      lw: { value: 1 },
      nf: { value: new T.Vector2(10, 220) },
      e: sliced,
      thin: { value: red },
      thick: { value: outer },
      ...dusk.uniforms,
    },
    vertexShader: printVertex,
    fragmentShader: printFragment({ dusk }),
  });
  const postScene = new T.Scene();
  const postCamera = new T.Camera();
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  page.frustumCulled = false;
  postScene.add(page);
  scene.traverse((/** @type {T.Light} */ child) => child.isLight && child.layers.enable(1));
  return { post, postScene, postCamera };
}
