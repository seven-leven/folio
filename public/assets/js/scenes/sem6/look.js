/** The look of Semester 6: canvas, sun and shadows, the ink pass (paints in look/paint.js). */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { loadHouse } from "./design/model.js";
import { ink } from "./look/ink.js";
import { U } from "./look/paint.js";

/** The canvas, scene and camera; the model is read */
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
  over.style.opacity = 0;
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
    U.uSun.value.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
  };
  toSun(238, 30); // the board's low west sun
  return { toSun };
}

/** The sun's shadows, the picture, then the ink */
export function passes({ camera }) {
  const sunT = new T.WebGLRenderTarget(3072, 3072, { depthTexture: new T.DepthTexture(3072, 3072, T.UnsignedIntType) }),
    blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  sunT.depthTexture.minFilter = sunT.depthTexture.magFilter = T.NearestFilter;
  const sun = new T.OrthographicCamera(-56, 56, 46, -46, 1, 240);
  const aim = () => {
    sun.position
      .copy(U.uSun.value)
      .multiplyScalar(120)
      .add(new T.Vector3(0, 12, 0));
    sun.lookAt(0, 12, 0);
    sun.updateMatrixWorld();
    sun.updateProjectionMatrix();
    U.uSunM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  };
  aim();
  const RT = new T.WebGLRenderTarget(4, 4, {
    count: 2,
    samples: 4,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  });
  const post = ink(RT, camera.position),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), post),
    QS = new T.Scene().add(quad),
    QC = new T.OrthographicCamera();
  quad.frustumCulled = false;
  return { sunT, blank, sun, aim, RT, post, QS, QC };
}
