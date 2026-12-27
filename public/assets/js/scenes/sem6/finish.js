/** The finish of Semester 6: the sun's shadows, the picture, then the ink. */
/** @import { Made } from "types/sem6.ts" */
import * as T from "three";
import { ink } from "./look/ink.js";
import { SHARED } from "./look/paint.js";

/**
 * The sun's shadows, the picture, then the ink
 * @param {Made} made
 */
export function passes({ camera }) {
  const sunT = new T.WebGLRenderTarget(3072, 3072, { depthTexture: new T.DepthTexture(3072, 3072, T.UnsignedIntType) }),
    blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  sunT.depthTexture.minFilter = sunT.depthTexture.magFilter = T.NearestFilter;
  const sun = new T.OrthographicCamera(-56, 56, 46, -46, 1, 240);
  const aim = () => {
    sun.position
      .copy(SHARED.uSun.value)
      .multiplyScalar(120)
      .add(new T.Vector3(0, 12, 0));
    sun.lookAt(0, 12, 0);
    sun.updateMatrixWorld();
    sun.updateProjectionMatrix();
    SHARED.uSunM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  };
  aim();
  const renderTarget = new T.WebGLRenderTarget(4, 4, {
    count: 2,
    samples: 4,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  });
  const post = ink(renderTarget, camera.position),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), post),
    screenScene = new T.Scene().add(quad),
    screenCamera = new T.OrthographicCamera();
  quad.frustumCulled = false;
  return { sunT, blank, sun, aim, renderTarget, post, screenScene, screenCamera };
}
