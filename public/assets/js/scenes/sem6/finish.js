/** The finish of Semester 6: the sun's shadows, the picture, then the ink. */
import * as T from "three";
import { ink } from "./look/ink.js";
import { U } from "./look/paint.js";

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
