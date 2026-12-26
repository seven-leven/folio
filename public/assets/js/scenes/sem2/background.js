/** Behind everything: clouds (the flat blue sky is painted by the sheet, look/pen.js). */
import * as T from "three";
import { M, mark, handFrom } from "./look/pen.js";

/** The clouds */
export function clouds({ groups, group, parkT, treeQ }) {
  handFrom(208, 9236);
  group("clouds");
  const clouds = [...Array(7)].map((_, i) => {
    const m = mark(M.sprite, { pic: parkT, cell: [4 + (i % 2), 0, 1 / 6, 1] });
    groups.clouds.userData.m.push(m);
    const o = new T.Mesh(treeQ, m);
    o.scale.setScalar(20 + (i % 3) * 7);
    o.frustumCulled = false;
    groups.clouds.add(o);
    return { o, a: i * 0.9, y: 17 + ((i * 7) % 5) * 5 };
  });
  return { clouds };
}
