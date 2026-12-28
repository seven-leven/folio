/** The design itself: the narrow building, frame and six storeys (rooms in design/rooms.js). */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { contents } from "./design/rooms.js";
import { storey } from "./views/story.js";
import { PEN } from "./palette.js";

/**
 * The building: the frame and six storeys, sorted and merged by material
 * @param {Made} made
 */
export function building({ pack, scene, solid, steel, pale, timber, furn, glass, cable, MATS }) {
  const home = new T.Group(),
    skeleton = new T.Group(),
    storeys = [0, 1, 2, 3, 4, 5].map(() => new T.Group());
  home.add(skeleton, ...storeys);
  scene.add(home);
  // everything is sorted into the frame and the six storeys, then merged by material
  const needles = [],
    bins = [skeleton, ...storeys].map(() => new Map()),
    into = (i, mat, part) => bins[i].set(mat, [...(bins[i].get(mat) ?? []), part]);
  for (const [name, g] of Object.entries(pack.parts)) {
    const [i, mat] = name.split(" ");
    into(+i, MATS[mat], g.toNonIndexed().attributes.position.array);
  }
  for (const [lo, hi] of pack.head.cables) {
    const mesh = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), cable);
    mesh.userData = { lo: new T.Vector3(...lo), hi: new T.Vector3(...hi) };
    needles.push(mesh);
    home.add(mesh);
  }
  const plain = (color, o) => solid(color, o),
    lit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
  const LEAF = new T.MeshLambertMaterial({ color: 0x64806a, side: T.DoubleSide });
  const extra = contents({
    steel,
    pale,
    timber,
    furn,
    white: plain(0xe9e6e6),
    dark: plain(0x2b2f3d),
    blue: plain(0x5b77a8),
    mauve: plain(0xb06a8e),
    rug: plain(0x8d7f92),
    leaf: LEAF,
    ember: lit(0xc9603c),
    lamp: lit(0xf3e4d2),
    screen: lit(0xaebbd6),
  });
  for (const [mat, parts] of extra)
    for (const p of parts) {
      let lo = 1e9,
        hi = -1e9;
      for (let i = 1; i < p.length; i += 3) {
        lo = Math.min(lo, p[i]);
        hi = Math.max(hi, p[i]);
      }
      into(1 + storey((lo + hi) / 2), mat, p);
    }
  const pen = new T.LineBasicMaterial({ color: PEN, transparent: true, opacity: 0.3 }); // the section's fine linework
  bins.forEach((bin, i) => {
    for (const [mat, parts] of bin) {
      const all = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
      let index = 0;
      for (const p of parts) {
        all.set(p, index);
        index += p.length;
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.BufferAttribute(all, 3));
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(geometry, mat),
        to = i ? storeys[i - 1] : skeleton;
      mesh.castShadow = mesh.receiveShadow = !mat.transparent;
      to.add(mesh);
      if (!mat.isMeshBasicMaterial && mat !== LEAF && mat !== glass)
        to.add(new T.LineSegments(new T.EdgesGeometry(geometry, 32), pen));
    }
  });
  return { skeleton, storeys, needles, pen };
}

/** How far the building reaches */
export function extent() {
  const box = new T.Box3(new T.Vector3(-3.52, -0.75, -5.33), new T.Vector3(3.52, 17.95, 5.33));
  return { box };
}
