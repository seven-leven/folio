/** Where it is seen from: the axonometric and the section. */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { leaning } from "../kit/stage.js";
import { CUT } from "./measures.js";

/**
 * Two views: the axonometric's, and square on to the section
 * @param {Made} made
 */
export function twoViews({ stage, slider, tiltButton, note, renderer, camera, controls, state }) {
  const HOME = { th: 0.86, ph: 1.0, at: new T.Vector3(3.6, -0.5, -2.2) };
  const FRONT = { th: 0, ph: 1.567, at: new T.Vector3(-1.45, 3.25, CUT) };
  state.high = [18, 10]; // metres seen from top to bottom, whole and sliced
  state.radius = 50;
  state.steer = true;
  const lean = { x: 0, z: 0 };
  const push = leaning(stage, tiltButton, note);
  const sph = new T.Spherical();
  const place = (k, hurry) => {
    sph.setFromVector3(camera.position.clone().sub(controls.target));
    const mix = (a, b) => a + (b - a) * k;
    sph.theta += (mix(HOME.th, FRONT.th) - sph.theta) * hurry;
    sph.phi += (mix(HOME.ph, FRONT.ph) - sph.phi) * hurry;
    const zoom = sph.radius / state.radius;
    camera.fov = mix(18, 5);
    camera.updateProjectionMatrix();
    state.radius = mix(...state.high) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    sph.radius = state.radius * (zoom + (1 - zoom) * hurry);
    controls.minDistance = state.radius * 0.4;
    controls.maxDistance = state.radius * 1.25;
    controls.target.lerp(HOME.at.clone().lerp(FRONT.at, k), hurry);
    camera.position.setFromSpherical(sph).add(controls.target);
  };
  renderer.domElement.addEventListener("pointerdown", () => {
    state.steer = false;
  });
  slider.addEventListener("input", () => {
    state.steer = true;
    stage.classList.toggle("is-sliced", slider.value > 0.5);
  });
  return { HOME, FRONT, lean, push, sph, place };
}
