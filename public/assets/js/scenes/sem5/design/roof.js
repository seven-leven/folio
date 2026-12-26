/**
 * What holds the roof up, after the student's detail 3. The model's roof is a thin wave lying on nothing: here a
 * steel tube follows its edge, plated to the crowns of the three arches; a second ring stands on the posts round
 * the core; and the panel's stiffening ribs run between the two, three of them over the posts further out.
 */
import * as T from "three";
import { bench } from "./steel.js";

const RAD = Math.PI / 180;
const EDGE = 6.19;
const CORE = 1.57;
const CROWNS = [0, 120, -120];
const POSTS = [32.2, 152.2, -87.8];

// a rectangular bar through pairs of points along its two top edges, hanging `deep` below them
function bar(pairs, deep, closed) {
  const at = [];
  const quad = (a, b, c, d) => at.push(a, b, c, a, c, d);
  const down = (p) => [p[0], p[1] - deep, p[2]];
  const count = pairs.length;
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [[a, b], [c, d]] = [pairs[i], pairs[(i + 1) % count]];
    quad(a, b, d, c);
    quad(down(b), down(a), down(c), down(d));
    quad(b, down(b), down(d), d);
    quad(down(a), a, c, down(c));
  }
  if (!closed) {
    const [[a, b], [c, d]] = [pairs[0], pairs[count - 1]];
    quad(a, down(a), down(b), b);
    quad(d, down(d), down(c), c);
  }
  // faces outward: the volume they enclose has to come out positive
  let volume = 0;
  for (let i = 0; i < at.length; i += 3) {
    const [a, b, c] = [at[i], at[i + 1], at[i + 2]];
    volume +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  if (volume < 0) for (let i = 0; i < at.length; i += 3) [at[i], at[i + 1]] = [at[i + 1], at[i]];
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(at.flat(), 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function roofFrame({ house, solid, steel, dark, panel }) {
  house.updateMatrixWorld(true);
  const roof = house.getObjectByName("roof");
  const ray = new T.Raycaster();
  const UP = new T.Vector3(0, 1, 0);
  // the underside of the roof at a radius and an angle
  const under = (r, deg) => {
    for (let q = r; q > r - 0.5; q -= 0.05) {
      ray.set(new T.Vector3(Math.sin(deg * RAD) * q, 8, Math.cos(deg * RAD) * q), UP);
      const hit = ray.intersectObject(roof)[0];
      if (hit) return hit.point.y - 0.004;
    }
    return 8.4;
  };
  const place = (r, deg, y, x = 0) => {
    const [s, c] = [Math.sin(deg * RAD), Math.cos(deg * RAD)];
    return [s * r + c * x, y, c * r - s * x];
  };
  const ring = (r, wide, deep) => {
    const pairs = Array.from({ length: 120 }, (_, i) => {
      const y = under(r, i * 3);
      return [place(r - wide / 2, i * 3, y), place(r + wide / 2, i * 3, y)];
    });
    solid(bar(pairs, deep, true), steel, house).layers.enable(1);
  };
  ring(EDGE, 0.1, 0.16);
  ring(CORE, 0.1, 0.12);

  for (let deg = 12.2; deg < 360; deg += 20) {
    const pairs = Array.from({ length: 24 }, (_, i) => {
      const r = CORE + 0.05 + ((EDGE - CORE - 0.1) * i) / 23;
      const y = under(r, deg);
      return [place(r, deg, y, -0.028), place(r, deg, y, 0.028)];
    });
    solid(bar(pairs, 0.08, false), panel, house);
  }

  const { at, done } = bench();
  for (const deg of CROWNS) {
    // the crown of an arch and the edge beam: a block between them, a plate over both, bolts through
    const f = at(deg);
    const y = under(EDGE, deg) - 0.08;
    f.box(0, y, 6.12, 0.5, 0.12, 0.06);
    f.box(0, y, 6.248, 0.62, 0.15, 0.016);
    for (const x of [-0.24, -0.08, 0.08, 0.24]) for (const s of [-0.04, 0.04]) f.bolt(x, y + s, 6.256);
  }
  for (const deg of [...POSTS]) {
    // a head plate on the post, and a cleat each side of the rib
    const f = at(deg);
    const y = under(3.96, deg) - 0.08;
    f.box(0, y - 0.01, 3.96, 0.24, 0.02, 0.24);
    for (const x of [-0.045, 0.045]) f.box(x, y + 0.03, 3.96, 0.014, 0.07, 0.2);
  }
  for (let deg = 12.2; deg < 360; deg += 20) {
    // each rib is held to the edge beam by an angle
    const f = at(deg);
    const y = under(EDGE - 0.1, deg) - 0.05;
    for (const s of [-1, 1]) {
      f.box(s * 0.075, y, 6.132, 0.09, 0.08, 0.012);
      f.bolt(s * 0.085, y, 6.126, 2);
    }
  }
  done({ house, solid, steel, dark });
}
