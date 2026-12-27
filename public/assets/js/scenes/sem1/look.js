/** The look of Semester 1: canvas, light, clay, the watercolour (look/watercolour.js). */
/** @import { Made } from "types/sem1.ts" */
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { dress } from "../kit/controls.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { reduceMotion } from "../kit/stage.js";

/**
 * The canvas
 * @param {Made} made
 */
export function canvas({ label }) {
  // --- Renderer, scene, camera ------------------------------------------------
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  dress(renderer.domElement, label);
  return { renderer };
}

/**
 * The scene, its soft room light and the sun
 * @param {Made} made
 */
export function light({ renderer }) {
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new T.HemisphereLight(0xffffff, 0xd8d2c4, 0.8));
  const sun = new T.DirectionalLight(0xfff4e0, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  return { scene, sun };
}

/**
 * The camera, and turning by hand
 * @param {Made} made
 */
export function orbit({ renderer }) {
  const camera = new T.PerspectiveCamera(40, 1, 0.05, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !reduceMotion;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495; // stay above the ground
  controls.screenSpacePanning = true;
  // The page scrolls over the model until the visitor presses on it; zoom only after that
  controls.enableZoom = false;
  renderer.domElement.addEventListener("pointerdown", () => (controls.enableZoom = true));
  renderer.domElement.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") controls.enableZoom = false;
  });
  return { camera, controls };
}

/**
 * Draws only while something moves, and fits the picture to its figure
 * @param {Made} made
 */
export function onDemand({ stage, renderer, scene, camera, controls, state }) {
  // --- Render on demand -----------------------------------------------------------
  let queued = false;
  state.tween = null;
  state.look = null; // the project's own drawing style, once the model is in
  const frame = (now) => {
    queued = false;
    if (state.tween) state.stepTween(now);
    if (controls.update() || state.tween) request();
    if (state.look?.on) state.look.render();
    else renderer.render(scene, camera);
  };
  const request = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(frame);
    }
  };
  controls.addEventListener("change", request);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = stage;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    state.look?.resize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  };
  new ResizeObserver(resize).observe(stage);
  return { request, resize };
}
