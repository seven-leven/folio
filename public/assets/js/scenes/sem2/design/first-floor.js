// First floor, the artists' work floor: pods at the outer corners (from the Rhino model), tables of supplies and coffee along the
// middle of each inner edge, a shared table for six, and a clear loop to walk between them.
import * as T from "three";
import { bar, box, dress } from "./parts.js";
const RAD = Math.PI / 180,
  LEVEL = 3.15;
export const spot = (deg, s, d) => {
  const cos = Math.cos(deg * RAD),
    sin = Math.sin(deg * RAD);
  return [cos * d - sin * s, sin * d + cos * s];
};
export function first() {
  const white = [],
    wood = [],
    steel = [],
    canvas = [],
    plants = [],
    h = [[], [], []];
  const at = (deg) => {
    const R = -deg * RAD,
      boxAt = (s, d, y, L, dep, H) => {
        const [x, z] = spot(deg, s, d);
        return box(dep, H, L, x, LEVEL + y + H / 2, z, R);
      },
      cylinderAt = (s, d, y, r, H, r2 = r) => {
        const [x, z] = spot(deg, s, d);
        return dress(new T.CylinderGeometry(r2, r, H, 14).translate(x, LEVEL + y + H / 2, z));
      };
    return { boxAt, cylinderAt };
  };
  const unit = (deg, L = 2.3) => {
    const { boxAt } = at(deg),
      d = 3.7;
    white.push(boxAt(0, d, 0.08, L, 0.5, 0.8));
    steel.push(boxAt(0, d, 0, L - 0.1, 0.4, 0.08));
    wood.push(boxAt(0, d, 0.88, L + 0.06, 0.56, 0.04));
    for (let i = 1; i < 4; i++) steel.push(boxAt(-L / 2 + (L * i) / 4, d + 0.255, 0.12, 0.012, 0.01, 0.72));
    return at(deg);
  };
  const sofaDepth = 3.7,
    top = 0.92;
  {
    const { boxAt, cylinderAt } = unit(30); // coffee and pastries
    steel.push(
      boxAt(-0.72, sofaDepth - 0.04, top, 0.62, 0.38, 0.1),
      boxAt(-0.72, sofaDepth - 0.12, top + 0.1, 0.62, 0.2, 0.26),
      boxAt(-0.72, sofaDepth - 0.02, top + 0.34, 0.62, 0.42, 0.07),
    );
    for (const s of [-0.88, -0.56]) steel.push(boxAt(s, sofaDepth + 0.12, top + 0.25, 0.05, 0.2, 0.04));
    steel.push(
      cylinderAt(-0.24, sofaDepth, top, 0.07, 0.24, 0.09),
      cylinderAt(-0.24, sofaDepth, top + 0.24, 0.05, 0.12, 0.085),
    );
    for (let i = 0; i < 6; i++)
      white.push(
        cylinderAt(-0.9 + (i % 3) * 0.12, sofaDepth - 0.1 + Math.floor(i / 3) * 0.12, top + 0.41, 0.035, 0.07, 0.045),
      );
    for (const [s, r] of [
      [0.2, 0.17],
      [0.62, 0.2],
      [1.0, 0.15],
    ]) {
      white.push(cylinderAt(s, sofaDepth, top + 0.09, r, 0.02), cylinderAt(s, sofaDepth, top, 0.05, 0.09, 0.03));
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        wood.push(
          cylinderAt(s + Math.cos(a) * r * 0.62, sofaDepth + Math.sin(a) * r * 0.62, top + 0.11, 0.04, 0.045, 0.028),
        );
      }
    }
  }
  {
    const { boxAt, cylinderAt } = unit(90); // supplies: paper rolls, brush jars, paint tins, a stack of sheets
    for (let i = 0; i < 6; i++) {
      const [x, z] = spot(90, -0.85 + (i % 3) * 0.1 + (i > 2 ? 0.05 : 0), sofaDepth);
      white.push(
        bar(
          [x, LEVEL + top + 0.05 + (i > 2 ? 0.09 : 0), z - 0.24],
          [x, LEVEL + top + 0.05 + (i > 2 ? 0.09 : 0), z + 0.24],
          0.09,
          0.09,
        ),
      );
    }
    for (const s of [-0.35, -0.15, 0.05]) {
      white.push(cylinderAt(s, sofaDepth, top, 0.055, 0.14, 0.06));
      for (let i = 0; i < 5; i++) {
        const [x, z] = spot(90, s, sofaDepth),
          a = i * 1.3;
        wood.push(
          bar(
            [x + Math.cos(a) * 0.02, LEVEL + top + 0.05, z + Math.sin(a) * 0.02],
            [x + Math.cos(a) * 0.06, LEVEL + top + 0.34 + (i % 2) * 0.05, z + Math.sin(a) * 0.06],
            0.012,
            0.012,
          ),
        );
      }
    }
    for (let i = 0; i < 7; i++)
      steel.push(
        cylinderAt(
          0.35 + (i % 4) * 0.15,
          sofaDepth - 0.08 + (i > 3 ? 0.03 : 0.08),
          top + (i > 3 ? 0.13 : 0),
          0.06,
          0.12,
        ),
      );
    white.push(boxAt(1.0, sofaDepth, top, 0.3, 0.42, 0.1));
  }
  {
    const { boxAt } = unit(150); // models and books, with a small model of the building itself
    const [x, z] = spot(150, 0.35, sofaDepth),
      hex = (r, y, H, l) =>
        l.push(dress(new T.CylinderGeometry(r, r, H, 6).rotateY(Math.PI / 6).translate(x, LEVEL + top + y, z)));
    wood.push(boxAt(0.35, sofaDepth, top, 0.62, 0.46, 0.03));
    hex(0.14, 0.1, 0.13, white);
    hex(0.2, 0.175, 0.02, wood);
    hex(0.05, 0.22, 0.08, steel);
    hex(0.2, 0.27, 0.02, wood);
    hex(0.165, 0.34, 0.12, white);
    for (let i = 0; i < 9; i++)
      (i % 3 ? white : wood).push(
        boxAt(-0.98 + i * 0.075, sofaDepth, top, 0.05 + (i % 2) * 0.015, 0.2, 0.24 + ((i * 7) % 4) * 0.025),
      );
  }
  {
    const { boxAt } = unit(210); // plan chest and printer
    for (let i = 1; i < 5; i++) steel.push(boxAt(0, sofaDepth + 0.26, 0.08 + i * 0.16, 2.2, 0.01, 0.012));
    white.push(boxAt(-0.6, sofaDepth, top, 0.75, 0.42, 0.24));
    steel.push(boxAt(-0.6, sofaDepth + 0.2, top + 0.1, 0.6, 0.06, 0.03));
    white.push(
      boxAt(0.5, sofaDepth, top, 0.85, 0.44, 0.015),
      boxAt(0.55, sofaDepth + 0.02, top + 0.015, 0.7, 0.4, 0.01),
    );
  }
  {
    const { boxAt, cylinderAt } = at(-30),
      tableSide = 0.5,
      tableDepth = 5.3;
    wood.push(boxAt(tableSide, tableDepth, 0.7, 2.1, 0.85, 0.05));
    for (const s of [-0.95, 0.95])
      for (const q of [-0.35, 0.35]) steel.push(boxAt(tableSide + s, tableDepth + q, 0, 0.05, 0.05, 0.7));
    for (const s of [-0.65, 0, 0.65])
      for (const q of [-0.68, 0.62]) {
        wood.push(cylinderAt(tableSide + s, tableDepth + q, 0.4, 0.16, 0.04));
        steel.push(cylinderAt(tableSide + s, tableDepth + q, 0, 0.12, 0.4, 0.03));
      }
    for (const [s, q] of [
      [-0.6, -0.2],
      [0.05, -0.18],
      [0.7, -0.2],
      [-0.3, 0.2],
      [0.45, 0.2],
    ])
      white.push(boxAt(tableSide + s, tableDepth + q, 0.75, 0.36, 0.26, 0.012));
  }
  {
    const c = spot(-60, 0.1, 6.25),
      { cylinderAt } = at(-60);
    wood.push(cylinderAt(0.1, 6.25, 0.7, 0.36, 0.04));
    steel.push(cylinderAt(0.1, 6.25, 0, 0.16, 0.03), cylinderAt(0.1, 6.25, 0, 0.03, 0.7));
    white.push(cylinderAt(0.0, 6.2, 0.74, 0.035, 0.07, 0.045), cylinderAt(0.2, 6.3, 0.74, 0.035, 0.07, 0.045));
    h[0].push(c);
  }
  for (const [deg, side, w, high] of [
    [150, -0.1, 1.5, 1.15],
    [90, 1.35, 0.8, 1.1],
  ]) {
    const { boxAt } = at(deg);
    canvas.push(boxAt(side, 5.55, 0.75, w, 0.04, high));
    for (const q of [-0.32, 0.32]) {
      const a = spot(deg, side + q * w, 5.42),
        b = spot(deg, side + q * w * 0.75, 5.62);
      wood.push(bar([a[0], LEVEL, a[1]], [b[0], LEVEL + 2.05, b[1]], 0.045, 0.045));
    }
    const a = spot(deg, side, 6.0),
      b = spot(deg, side, 5.62);
    wood.push(bar([a[0], LEVEL, a[1]], [b[0], LEVEL + 1.9, b[1]], 0.04, 0.04));
    wood.push(boxAt(side, 5.52, 0.71, w * 0.9, 0.12, 0.03));
  }
  for (const [deg, s, q] of [
    [30, 0.95, 5.85],
    [30, -1.0, 5.85],
    [90, -0.95, 5.85],
    [210, 0.9, 5.85],
    [150, 1.35, 5.8],
  ]) {
    const { cylinderAt } = at(deg),
      p = spot(deg, s, q);
    white.push(cylinderAt(s, q, 0, 0.17, 0.42, 0.23));
    plants.push([p[0], LEVEL + 0.36, p[1]]);
  }
  for (const deg of [30, 90, 150, 210])
    for (const s of [-0.6, 0.6]) {
      const { cylinderAt } = at(deg);
      steel.push(cylinderAt(s, sofaDepth, 1.95, 0.17, 0.16, 0.03), cylinderAt(s, sofaDepth, 2.1, 0.008, 0.62));
    } // pendant shades
  return { white, wood, steel, canvas, plants };
}
