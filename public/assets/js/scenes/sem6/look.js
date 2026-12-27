/** The look of Semester 6: canvas, sun and shadows, the ink pass (paints in look/paint.js). */
/** @import { Made } from "types/sem6.ts" */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { loadHouse } from "./design/model.js";
import { SHARED } from "./look/paint.js";

/**
 * The canvas, scene and camera; the model is read
 * @param {Made} made
 */
export async function canvas({ stage, say, label }) {
  const { head, walk: way, part } = await loadHouse("sem6", say);
  say("Drawing the building…");
  await new Promise((done) => setTimeout(done, 30)); // so the words show before the work starts
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" }),
    canvas = renderer.domElement,
    over = document.createElement("div");
  dressCanvas(canvas, label);
  canvas.style.touchAction = "pan-y";
  over.className = "model-viewer__tags";
  over.setAttribute("aria-hidden", "true");
  over.style.opacity = "0";
  stage.append(over);
  renderer.autoClear = false;
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 1, 900);
  return { head, way, part, renderer, canvas, over, scene, camera };
}

/** The board's low west sun */
export function lowSun() {
  const toSun = (a, h) => {
    a *= Math.PI / 180;
    h *= Math.PI / 180;
    SHARED.uSun.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
  };
  toSun(238, 30); // the board's low west sun
  return { toSun };
}
