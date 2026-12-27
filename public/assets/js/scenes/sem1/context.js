/** Around the design: the ground. */
/** @import { Made } from "types/sem1.ts" */
import * as T from "three";

/**
 * The ground its shadow falls on (the garden and tree come with the model)
 * @param {Made} made
 */
export function ground({ scene, box, span }) {
  const ground = new T.Mesh(new T.PlaneGeometry(span * 6, span * 6), new T.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = box.min.y - 0.002;
  ground.receiveShadow = true;
  scene.add(ground);
  return { ground };
}
