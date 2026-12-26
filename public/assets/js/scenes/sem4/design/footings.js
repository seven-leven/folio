/** What the section cuts below Semester 4's floor. */
import * as T from "three";
import { footingsVertex, footingsFragment } from "../shaders/footings.js";

/**
 * The family house's floor and footings, cut: 5 mm finish, 100 mm screed, 100 mm compacted sand, and each
 * wall carried down to a 200 x 200 beam. floor: [from, to, top]; walls: [from, to, beam's middle]. Metres.
 */
export function floorAndFootings([from, to, top], walls, uniforms) {
  const low = -0.65; // underside of the beams
  const decimal = (v) => v.toFixed(3);
  const [x0, x1, y0, y1] = [from - 0.3, to + 0.3, low - 0.1, top + 0.03];
  const geometry = new T.PlaneGeometry(x1 - x0, y1 - y0);
  geometry.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: footingsVertex,
      fragmentShader: footingsFragment({ decimal, from, top, to, walls, low }),
    }),
  );
}
