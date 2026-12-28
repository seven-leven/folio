/** The finish of Semester 2: the sheet of paper everything is printed on, and the shadows. */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { SHEET, PEN } from "./look/pen.js";
import { sheetFrag } from "./shaders/sheet.js";
import { sheetVertex } from "./shaders/look.js";

/**
 * The sheet of paper everything is printed on, and the shadows
 * @param {Made} made
 */
export function sheet({ renderer, scene }) {
  // targets: three pictures at once, then the sheet of paper
  const size = new T.Vector2(),
    tgt = new T.WebGLRenderTarget(4, 4, {
      count: 3,
      type: T.HalfFloatType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
  tgt.depthTexture = new T.DepthTexture(4, 4, T.FloatType);
  tgt.textures[0].minFilter = tgt.textures[0].magFilter = T.LinearFilter;
  SHEET.uA.value = tgt.textures[0];
  SHEET.uB.value = tgt.textures[1];
  SHEET.uC.value = tgt.textures[2];
  SHEET.uPaint.value = new T.DataTexture(new Uint8Array(4), 1, 1);
  SHEET.uPaint.value.needsUpdate = true;
  const paper = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: SHEET,
        vertexShader: sheetVertex,
        fragmentShader: sheetFrag,
        depthTest: false,
      }),
    );
    mesh.frustumCulled = false;
    paper.add(mesh);
  }
  const shade = new T.WebGLRenderTarget(2048, 2048);
  shade.depthTexture = new T.DepthTexture(2048, 2048, T.FloatType);
  shade.depthTexture.minFilter = shade.depthTexture.magFilter = T.NearestFilter;
  const sun = new T.OrthographicCamera(-11, 11, 13, -9, 1, 60);
  sun.position
    .copy(PEN.uSun.value)
    .multiplyScalar(30)
    .add(new T.Vector3(0, 3, 0));
  sun.lookAt(0, 3, 0);
  sun.updateMatrixWorld();
  PEN.uShade.value = shade.depthTexture;
  PEN.uShadeM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const plain = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const cutZ = new T.Plane(new T.Vector3(0, 0, -1), 99),
    cutY = new T.Plane(new T.Vector3(0, -1, 0), 99);
  const castShade = () => {
    const hid = [];
    scene.traverse((/** @type {AnyMesh} */ child) => {
      if (child.isMesh && !child.userData.shade && child.visible) {
        child.visible = false;
        hid.push(child);
      }
    });
    scene.overrideMaterial = plain;
    renderer.clippingPlanes = [cutZ, cutY];
    renderer.setRenderTarget(shade);
    renderer.clear();
    renderer.render(scene, sun);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];
    scene.overrideMaterial = null;
    hid.forEach((o) => (o.visible = true));
  };
  return { size, tgt, paper, flat, cutZ, cutY, castShade };
}
