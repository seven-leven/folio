/** The look of Semester 2: canvas, drawing tools, the sheet of paper (pens and hatches: look/pen.js). */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { reduceMotion } from "../kit/stage.js";
import { DOOR, FLIGHTS, LOUVRE, WIN } from "./design/envelope.js";
import { loadModel } from "./design/model.js";
import { PATH } from "./design/rooms.js";
import { U, mark } from "./look/pen.js";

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
