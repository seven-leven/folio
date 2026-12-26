/** The finish of Semester 4: pen lines at every edge, and the heavy red outline. */
import * as T from "three";
import { printVertex, printFragment } from "./shaders/look.js";

/** The print: pen lines at every edge, and the heavy red outline */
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
  const ps = new T.Scene();
  const pc = new T.Camera();
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  page.frustumCulled = false;
  ps.add(page);
  scene.traverse((o) => o.isLight && o.layers.enable(1));
  return { post, ps, pc };
}
