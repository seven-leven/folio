/** The design itself: the reading nook. */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem1.ts" */
import * as T from "three";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// The Draco decoder (draco_decoder.wasm + draco_wasm_wrapper.js) is loaded from this folder
const DRACO_WASM = new URL("../../../vendor/three/addons/libs/draco/gltf/draco_decoder.wasm", import.meta.url);

/**
 * The SketchUp model, its glass made to read as glass
 * @param {Made} made
 */
export async function nook({ fig, say, scene }) {
  say("Loading the model…");
  const draco = new DRACOLoader().setDecoderPath(new URL(".", DRACO_WASM).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.loadAsync(fig.querySelector("[data-mv-src]").href, (e) => {
    if (e.lengthComputable) say(`Loading the model… ${Math.round((e.loaded / e.total) * 100)}%`);
  });
  draco.dispose();

  const model = gltf.scene;
  model.traverse((/** @type {AnyMesh} */ child) => {
    if (!child.isMesh) return;
    child.castShadow = child.receiveShadow = true;
    for (const material of [child.material].flat()) {
      // SketchUp faces are one-sided and often drawn inside out
      material.side = T.DoubleSide;
      // The glass comes through the export opaque; make it read as glass again
      if (/glass/i.test(material.name)) {
        material.transparent = true;
        material.opacity = 0.28;
        material.depthWrite = false;
        material.roughness = 0.05;
        material.metalness = 0;
        child.castShadow = false;
      } else if (material.transparent) {
        // Already see-through (e.g. Rhino/Enscape glass): don't hide what's behind it
        material.depthWrite = false;
        child.castShadow = false;
      }
    }
  });
  scene.add(model);
  return { model };
}

/**
 * How far the building reaches, without its garden
 * @param {Made} made
 */
export function extent({ model }) {
  // Framing from the model's size (models are exported with the floor at y = 0)
  // A "Context" object (trees, neighbours) is scenery: the views and the section cut ignore it
  const scenery = new Set();
  model.traverse((/** @type {AnyMesh} */ child) => {
    if (/^Context/.test(child.name)) child.traverse((part) => scenery.add(part));
  });
  model.updateMatrixWorld(true);
  const box = new T.Box3();
  model.traverse((/** @type {AnyMesh} */ child) => child.isMesh && !scenery.has(child) && box.expandByObject(child));
  const size = box.getSize(new T.Vector3());
  const centre = box.getCenter(new T.Vector3());
  const span = Math.max(size.x, size.z);
  return { scenery, box, size, centre, span };
}
