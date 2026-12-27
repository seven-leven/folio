/** What lives in it: the board's white cut-out people. */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { FRONT, KERB, ROAD } from "./measures.js";
import { storey } from "./views/story.js";

/**
 * The white cut-out people from the board's own interior views
 * @param {Made} made
 */
export function people({ people, scene, storeys }) {
  const folk = [];
  for (const [name, h, x, y, z] of /** @type {[string, number, number, number, number][]} */ ([
    ["stand", 1.72, 1.3, 11.85, 1.9],
    ["sofa", 1.32, 2.55, 8.87, 4.3],
    ["yoga", 0.98, 2.05, 5.92, -1.2],
    ["stand", 1.7, -1.4, ROAD, FRONT + 2.6],
    ["look", 1.72, 0.1, 3.05, -2.6],
    ["look", 1.74, 1.9, KERB, FRONT + 0.32],
    ["stand", 1.7, -1.2, 8.85, -3.3],
    ["stand", 1.7, -0.9, 0, -2.1],
    ["sofa", 1.3, 1.45, 3.05, -1.35],
    ["look", 1.7, 1.2, 14.9, -4.1],
  ])) {
    const t = people[name];
    const mesh = new T.Mesh(
      new T.PlaneGeometry((h * t.image.width) / t.image.height, h),
      new T.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: T.DoubleSide, color: 0xe0dce0 }),
    );
    mesh.position.set(x, y + h / 2, z);
    mesh.userData = { x, y: y + h / 2, h, i: folk.length, walk: z > FRONT ? (x > 0 ? 9 : -10) : 0 };
    (z > FRONT ? scene : storeys[storey(y + 0.3)]).add(mesh);
    folk.push(mesh);
  }
  return { folk };
}
