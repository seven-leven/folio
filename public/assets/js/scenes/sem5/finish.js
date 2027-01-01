/** The finish of Semester 5: printed on a postcard, with the drawing's thick white outline. */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { join, PHONE } from "./lighten.js";
import { afterDark } from "./night/after-dark.js";
import { postcardVertex, postcardFragment } from "./shaders/look.js";

/**
 * Printed on a postcard: the drawing's own paper, colour grade and grain
 * @param {Made} made
 */
export function postcard({ tex, house, near }) {
  const dusk = afterDark([[0, 0, 0], ...near.map((g) => [g.position.x, g.position.z, g.userData.turn])], house);
  const post = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      c: { value: null },
      z: { value: null },
      card: { value: tex("card") },
      px: { value: new T.Vector2() },
      asp: { value: 1 },
      mk: { value: null },
      lw: { value: 0.004 },
      ...dusk.uniforms,
    },
    vertexShader: postcardVertex,
    fragmentShader: postcardFragment({ dusk, turns: PHONE ? 10 : 16 }),
  });
  const postScene = new T.Scene(),
    postCamera = new T.Camera();
  postScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), post)).children[0].frustumCulled = false;
  return { dusk, post, postScene, postCamera };
}

/**
 * The drawing's thick white outline: the house alone, as one solid shape
 * @param {Made} made
 */
export function outline({ renderer, scene, camera, controls, house, skin, rad, post, state }) {
  const TURN = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2); // opens on the plan's own section line
  for (const k of ["wood", "concrete", "paper", "roof", "frame"]) house.getObjectByName(k).layers.enable(1);
  scene.traverse((/** @type {T.Light} */ child) => child.isLight && child.layers.enable(1));
  {
    const fill = (R, y0, y1, x = 0, z = 0) => {
      const geometry = new T.CylinderGeometry(R, R, y1 - y0, 48);
      geometry.translate(x, (y0 + y1) / 2, z);
      const mesh = new T.Mesh(geometry, skin("paper"));
      mesh.layers.set(1);
      house.add(mesh);
    };
    fill(3.36, 2.9, 5.9);
    fill(2.6, 5.9, 8.3);
    for (const a of [90, 210, 330]) fill(2.66, 5.9, 7.16, Math.cos(rad(a)) * 4.25, Math.sin(rad(a)) * 4.25);
  }
  const outline = () => {
    const a = camera.layers.mask,
      bg = renderer.getClearAlpha();
    camera.layers.set(1);
    renderer.setRenderTarget(state.mask);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setClearColor(0, bg);
    camera.layers.mask = a;
    const px = 1 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(controls.target));
    post.uniforms.lw.value = Math.max(0.0028, 0.085 * px);
  };
  return { TURN, outline };
}

/**
 * What stands still and is made alike, drawn in one go
 * @param {Made} made
 */
export function joined({ scene }) {
  join(scene);
}
