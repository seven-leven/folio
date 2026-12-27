/** Behind everything: clouds (the flat blue sky is painted by the sheet, look/pen.js). */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { MARK, mark, handFrom } from "./look/pen.js";

/**
 * The clouds
 * @param {Made} made
 */
export function clouds({ groups, group, parkT, treeQ }) {
  handFrom(208, 9236);
  group("clouds");
  const clouds = [...Array(7)].map((_, i) => {
    const paint = mark(MARK.sprite, { pic: parkT, cell: [4 + (i % 2), 0, 1 / 6, 1] });
    groups.clouds.userData.m.push(paint);
    const mesh = new T.Mesh(treeQ, paint);
    mesh.scale.setScalar(20 + (i % 3) * 7);
    mesh.frustumCulled = false;
    groups.clouds.add(mesh);
    return { o: mesh, a: i * 0.9, y: 17 + ((i * 7) % 5) * 5 };
  });
  return { clouds };
}
