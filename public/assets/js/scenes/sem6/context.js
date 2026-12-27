/** Around the design: green, the climbing ribbon, the soil under a section. */
/** @import { Made } from "types/sem6.ts" */
import { climb, planting, ribbon } from "./context/green.js";
import { soil } from "./views/section.js";

/**
 * Plants, except where someone walks or looks, and the climbing walk's ribbon
 * @param {Made} made
 */
export function greenery({ head, way, scene }) {
  const green = planting(
      {
        ...head,
        shrubs: head.shrubs.filter((p) =>
          head.stops.every((s) => {
            const [a, , c] = s.eye,
              dx = s.at[0] - a,
              dz = s.at[2] - c,
              k = Math.min(1, Math.max(0, ((p[0] - a) * dx + (p[2] - c) * dz) / (dx * dx + dz * dz)));
            return Math.hypot(p[0] - a - dx * k, p[2] - c - dz * k) > 3.2;
          }),
        ),
      },
      way,
    ),
    path = climb(head),
    line = ribbon(path);
  scene.add(green.group, line.mesh);
  return { green, line };
}

/**
 * The soil a section cuts through
 * @param {Made} made
 */
export function ground({ scene }) {
  const earth = soil();
  scene.add(earth);
  return { earth };
}
