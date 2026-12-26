/** The look of Semester 2: canvas, drawing tools, the sheet of paper (pens and hatches: look/pen.js). */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { reduceMotion } from "../kit/stage.js";
import { DOOR, FLIGHTS, LOUVRE, WIN } from "./design/envelope.js";
import { loadModel } from "./design/model.js";
import { PATH } from "./design/rooms.js";
import { SHEET, U, mark } from "./look/pen.js";
import { sheetFrag } from "./shaders/pen.js";
import { sheetVertex } from "./shaders/look.js";

/** The drawing's canvas, scene and camera; the model is read */
export async function canvas({ say, label }) {
  const calm = reduceMotion,
    asked = new URLSearchParams(location.search).get("3d");
  const rhino = await loadModel("sem2", say);
  const renderer = new T.WebGLRenderer({ antialias: false }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 0.5, 500);
  const canvas = renderer.domElement;
  dressCanvas(canvas, label);
  canvas.style.touchAction = "pan-y"; // a finger still scrolls the page
  return { calm, asked, rhino, renderer, scene, camera, canvas };
}

/** The tools every part draws with: groups, marks and joined meshes */
export function tools({ scene }) {
  U.uHole.value = FLIGHTS.map((f) => new T.Vector4(...f.c, f.r, f.from));
  U.uWinA.value = new T.Vector4(WIN.s0, WIN.s1, WIN.y0, WIN.y1);
  U.uDoor.value = new T.Vector4(...DOOR);
  U.uWinB.value = new T.Vector4(LOUVRE.s0, LOUVRE.s1, LOUVRE.y0, LOUVRE.y1);
  U.uPath.value = PATH.getSpacedPoints(24).map((p) => new T.Vector2(p.x, p.z));
  const groups = {},
    group = (k, o = scene) => {
      groups[k] = new T.Group();
      groups[k].userData.m = [];
      o.add(groups[k]);
      return groups[k];
    };
  const add = (g, mat, geos, o = {}) => {
    const m = mark(mat, o);
    groups[g].userData.m.push(m);
    for (const x of [geos].flat()) {
      const k = new T.Mesh(x, m);
      k.frustumCulled = false;
      k.userData.shade = o.shade !== false;
      groups[g].add(k);
    }
    return m;
  };
  const show = (g, v) => {
    groups[g].visible = v > 0;
    groups[g].userData.m.forEach((m) => (m.uniforms.uShow.value = v));
  };
  // one mesh out of many small ones
  const join = (list) => {
    const g = new T.BufferGeometry();
    for (const [k, n] of [
      ["position", 3],
      ["normal", 3],
      ["q", 2],
      ["uv", 2],
      ["id", 1],
      ["rng", 4],
      ["rnx", 2],
    ]) {
      const a = new Float32Array(list.reduce((s, x) => s + x.attributes[k].array.length, 0));
      let i = 0;
      for (const x of list) {
        a.set(x.attributes[k].array, i);
        i += x.attributes[k].array.length;
      }
      g.setAttribute(k, new T.BufferAttribute(a, n));
    }
    return g;
  };
  const tex = (c) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.NoColorSpace;
    t.anisotropy = 4;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  };
  return { groups, group, add, show, join, tex };
}

/** The sheet of paper everything is printed on, and the shadows */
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
    const m = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: SHEET,
        vertexShader: sheetVertex,
        fragmentShader: sheetFrag,
        depthTest: false,
      }),
    );
    m.frustumCulled = false;
    paper.add(m);
  }
  const shade = new T.WebGLRenderTarget(2048, 2048);
  shade.depthTexture = new T.DepthTexture(2048, 2048, T.FloatType);
  shade.depthTexture.minFilter = shade.depthTexture.magFilter = T.NearestFilter;
  const sun = new T.OrthographicCamera(-11, 11, 13, -9, 1, 60);
  sun.position
    .copy(U.uSun.value)
    .multiplyScalar(30)
    .add(new T.Vector3(0, 3, 0));
  sun.lookAt(0, 3, 0);
  sun.updateMatrixWorld();
  U.uShade.value = shade.depthTexture;
  U.uShadeM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const plain = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const cutZ = new T.Plane(new T.Vector3(0, 0, -1), 99),
    cutY = new T.Plane(new T.Vector3(0, -1, 0), 99);
  const castShade = () => {
    const hid = [];
    scene.traverse((o) => {
      if (o.isMesh && !o.userData.shade && o.visible) {
        o.visible = false;
        hid.push(o);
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
