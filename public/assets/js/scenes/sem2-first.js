// First floor, the artists' work floor: pods at the outer corners (from the Rhino model), tables of supplies and coffee along the
// middle of each inner edge, a shared table for six, and a clear loop to walk between them.
import * as T from "three";
import { bar, box, dress } from "./sem2-parts.js";
const D = Math.PI / 180,
  Y = 3.15;
export const spot = (deg, s, d) => {
  const c = Math.cos(deg * D),
    n = Math.sin(deg * D);
  return [c * d - n * s, n * d + c * s];
};
export function first() {
  const white = [],
    wood = [],
    steel = [],
    canvas = [],
    plants = [],
    h = [[], [], []];
  const at = (deg) => {
    const R = -deg * D,
      B = (s, d, y, L, dep, H) => {
        const [x, z] = spot(deg, s, d);
        return box(dep, H, L, x, Y + y + H / 2, z, R);
      },
      C = (s, d, y, r, H, r2 = r) => {
        const [x, z] = spot(deg, s, d);
        return dress(new T.CylinderGeometry(r2, r, H, 14).translate(x, Y + y + H / 2, z));
      };
    return { B, C };
  };
  const unit = (deg, L = 2.3) => {
    const { B } = at(deg),
      d = 3.7;
    white.push(B(0, d, 0.08, L, 0.5, 0.8));
    steel.push(B(0, d, 0, L - 0.1, 0.4, 0.08));
    wood.push(B(0, d, 0.88, L + 0.06, 0.56, 0.04));
    for (let i = 1; i < 4; i++) steel.push(B(-L / 2 + (L * i) / 4, d + 0.255, 0.12, 0.012, 0.01, 0.72));
    return at(deg);
  };
  const d = 3.7,
    top = 0.92;
  {
    const { B, C } = unit(30); // coffee and pastries
    steel.push(
      B(-0.72, d - 0.04, top, 0.62, 0.38, 0.1),
      B(-0.72, d - 0.12, top + 0.1, 0.62, 0.2, 0.26),
      B(-0.72, d - 0.02, top + 0.34, 0.62, 0.42, 0.07),
    );
    for (const s of [-0.88, -0.56]) steel.push(B(s, d + 0.12, top + 0.25, 0.05, 0.2, 0.04));
    steel.push(C(-0.24, d, top, 0.07, 0.24, 0.09), C(-0.24, d, top + 0.24, 0.05, 0.12, 0.085));
    for (let i = 0; i < 6; i++)
      white.push(C(-0.9 + (i % 3) * 0.12, d - 0.1 + Math.floor(i / 3) * 0.12, top + 0.41, 0.035, 0.07, 0.045));
    for (const [s, r] of [
      [0.2, 0.17],
      [0.62, 0.2],
      [1.0, 0.15],
    ]) {
      white.push(C(s, d, top + 0.09, r, 0.02), C(s, d, top, 0.05, 0.09, 0.03));
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        wood.push(C(s + Math.cos(a) * r * 0.62, d + Math.sin(a) * r * 0.62, top + 0.11, 0.04, 0.045, 0.028));
      }
    }
  }
  {
    const { B, C } = unit(90); // supplies: paper rolls, brush jars, paint tins, a stack of sheets
    for (let i = 0; i < 6; i++) {
      const [x, z] = spot(90, -0.85 + (i % 3) * 0.1 + (i > 2 ? 0.05 : 0), d);
      white.push(
        bar(
          [x, Y + top + 0.05 + (i > 2 ? 0.09 : 0), z - 0.24],
          [x, Y + top + 0.05 + (i > 2 ? 0.09 : 0), z + 0.24],
          0.09,
          0.09,
        ),
      );
    }
    for (const s of [-0.35, -0.15, 0.05]) {
      white.push(C(s, d, top, 0.055, 0.14, 0.06));
      for (let i = 0; i < 5; i++) {
        const [x, z] = spot(90, s, d),
          a = i * 1.3;
        wood.push(
          bar(
            [x + Math.cos(a) * 0.02, Y + top + 0.05, z + Math.sin(a) * 0.02],
            [x + Math.cos(a) * 0.06, Y + top + 0.34 + (i % 2) * 0.05, z + Math.sin(a) * 0.06],
            0.012,
            0.012,
          ),
        );
      }
    }
    for (let i = 0; i < 7; i++)
      steel.push(C(0.35 + (i % 4) * 0.15, d - 0.08 + (i > 3 ? 0.03 : 0.08), top + (i > 3 ? 0.13 : 0), 0.06, 0.12));
    white.push(B(1.0, d, top, 0.3, 0.42, 0.1));
  }
  {
    const { B } = unit(150); // models and books, with a small model of the building itself
    const [x, z] = spot(150, 0.35, d),
      hex = (r, y, H, l) =>
        l.push(dress(new T.CylinderGeometry(r, r, H, 6).rotateY(Math.PI / 6).translate(x, Y + top + y, z)));
    wood.push(B(0.35, d, top, 0.62, 0.46, 0.03));
    hex(0.14, 0.1, 0.13, white);
    hex(0.2, 0.175, 0.02, wood);
    hex(0.05, 0.22, 0.08, steel);
    hex(0.2, 0.27, 0.02, wood);
    hex(0.165, 0.34, 0.12, white);
    for (let i = 0; i < 9; i++)
      (i % 3 ? white : wood).push(
        B(-0.98 + i * 0.075, d, top, 0.05 + (i % 2) * 0.015, 0.2, 0.24 + ((i * 7) % 4) * 0.025),
      );
  }
  {
    const { B } = unit(210); // plan chest and printer
    for (let i = 1; i < 5; i++) steel.push(B(0, d + 0.26, 0.08 + i * 0.16, 2.2, 0.01, 0.012));
    white.push(B(-0.6, d, top, 0.75, 0.42, 0.24));
    steel.push(B(-0.6, d + 0.2, top + 0.1, 0.6, 0.06, 0.03));
    white.push(B(0.5, d, top, 0.85, 0.44, 0.015), B(0.55, d + 0.02, top + 0.015, 0.7, 0.4, 0.01));
  }
  {
    const { B, C } = at(-30),
      s0 = 0.5,
      e = 5.3;
    wood.push(B(s0, e, 0.7, 2.1, 0.85, 0.05));
    for (const s of [-0.95, 0.95]) for (const q of [-0.35, 0.35]) steel.push(B(s0 + s, e + q, 0, 0.05, 0.05, 0.7));
    for (const s of [-0.65, 0, 0.65])
      for (const q of [-0.68, 0.62]) {
        wood.push(C(s0 + s, e + q, 0.4, 0.16, 0.04));
        steel.push(C(s0 + s, e + q, 0, 0.12, 0.4, 0.03));
      }
    for (const [s, q] of [
      [-0.6, -0.2],
      [0.05, -0.18],
      [0.7, -0.2],
      [-0.3, 0.2],
      [0.45, 0.2],
    ])
      white.push(B(s0 + s, e + q, 0.75, 0.36, 0.26, 0.012));
  }
  {
    const c = spot(-60, 0.1, 6.25),
      { C } = at(-60);
    wood.push(C(0.1, 6.25, 0.7, 0.36, 0.04));
    steel.push(C(0.1, 6.25, 0, 0.16, 0.03), C(0.1, 6.25, 0, 0.03, 0.7));
    white.push(C(0.0, 6.2, 0.74, 0.035, 0.07, 0.045), C(0.2, 6.3, 0.74, 0.035, 0.07, 0.045));
    h[0].push(c);
  }
  for (const [deg, s, w, H] of [
    [150, -0.1, 1.5, 1.15],
    [90, 1.35, 0.8, 1.1],
  ]) {
    const { B } = at(deg);
    canvas.push(B(s, 5.55, 0.75, w, 0.04, H));
    for (const q of [-0.32, 0.32]) {
      const a = spot(deg, s + q * w, 5.42),
        b = spot(deg, s + q * w * 0.75, 5.62);
      wood.push(bar([a[0], Y, a[1]], [b[0], Y + 2.05, b[1]], 0.045, 0.045));
    }
    const a = spot(deg, s, 6.0),
      b = spot(deg, s, 5.62);
    wood.push(bar([a[0], Y, a[1]], [b[0], Y + 1.9, b[1]], 0.04, 0.04));
    wood.push(B(s, 5.52, 0.71, w * 0.9, 0.12, 0.03));
  }
  for (const [deg, s, q] of [
    [30, 0.95, 5.85],
    [30, -1.0, 5.85],
    [90, -0.95, 5.85],
    [210, 0.9, 5.85],
    [150, 1.35, 5.8],
  ]) {
    const { C } = at(deg),
      p = spot(deg, s, q);
    white.push(C(s, q, 0, 0.17, 0.42, 0.23));
    plants.push([p[0], Y + 0.36, p[1]]);
  }
  for (const deg of [30, 90, 150, 210])
    for (const s of [-0.6, 0.6]) {
      const { C } = at(deg);
      steel.push(C(s, d, 1.95, 0.17, 0.16, 0.03), C(s, d, 2.1, 0.008, 0.62));
    } // pendant shades
  return { white, wood, steel, canvas, plants };
}
