/** What hangs: vine, planters, string lights. */
import * as T from "three";
import { leavesVertex, leavesFragment } from "../shaders/hanging.js";
import { random } from "../look/board.js";

/** Leaves on stems: each turns a little on its own. list: [x, y, angle, size, phase] */
export function leaves(list, uniforms) {
  const geometry = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(1, 1);
  geometry.setIndex(quad.index);
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute(
    "spot",
    new T.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(0, 2))), 2),
  );
  geometry.setAttribute("leaf", new T.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.slice(2))), 3));
  geometry.instanceCount = list.length;
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms,
      vertexShader: leavesVertex,
      fragmentShader: leavesFragment,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

/** A vine twining up a column at x: { stems: points for a pen, list: leaves }. */
export function vine(x, top) {
  const rnd = random(23);
  const stems = [];
  const list = [];
  for (const s of [0, 1]) {
    const high = top - s * 0.7;
    const at = (y) => x + 0.135 * Math.sin(y * 3.1 + s * Math.PI) * (1 - 0.2 * s) + 0.02 * Math.sin(y * 11);
    for (let y = 0; y < high; y += 0.05) stems.push(at(y), y, 0, at(y + 0.05), y + 0.05, 0);
    for (let y = 0.12, i = 0; y < high; y += 0.085 + 0.05 * rnd(), i++) {
      const a = (i % 2 ? 0.35 : 2.8) + (rnd() - 0.5) * 0.9;
      list.push([at(y), y, a, (0.13 + 0.08 * rnd()) * (1 - 0.35 * (y / high)), rnd()]);
    }
  }
  // and a runner along the underside of the beam
  const run = (u) => [x + 0.05 - u, top - 0.03 - 0.05 * Math.abs(Math.sin(u * 4.5))];
  for (let u = 0; u < 1.1; u += 0.05) stems.push(...run(u), 0, ...run(u + 0.05), 0);
  for (let u = 0.05; u < 1.12; u += 0.09)
    list.push([...run(u), -1.57 + (rnd() - 0.5) * 1.5, 0.1 + 0.06 * rnd(), rnd()]);
  return { stems, list };
}

/** A planter on three cords, hung from (0, 0): { lines, shape: the pot's corners, list: leaves }. */
export function planter(long, seed) {
  const rnd = random(seed);
  const [w, h] = [0.17, 0.24];
  const rim = -long + h;
  const lines = [];
  const seg = (...pts) => pts.slice(1).forEach((p, i) => lines.push(...pts[i], 0, ...p, 0));
  for (let i = 0; i < 10; i++)
    seg(
      [0.022 * Math.cos(i * 0.6283), -0.022 + 0.022 * Math.sin(i * 0.6283)],
      [0.022 * Math.cos((i + 1) * 0.6283), -0.022 + 0.022 * Math.sin((i + 1) * 0.6283)],
    ); // prettier-ignore
  seg([0, -0.044], [-w * 0.96, rim], [-w * 0.72, -long + 0.02]);
  seg([0, -0.044], [w * 0.96, rim], [w * 0.72, -long + 0.02]);
  seg([0, -0.044], [0.01, rim + 0.04]);
  const shape = [
    [-w, rim],
    [w, rim],
    [w * 0.7, -long],
    [-w * 0.7, -long],
  ]; // prettier-ignore
  seg(...shape, shape[0]);
  seg([-w * 0.95, rim - 0.045], [w * 0.95, rim - 0.045]);
  for (let i = 0; i < 8; i++)
    seg(
      [-w * 0.86 + i * w * 0.215, rim - 0.075],
      [-w * 0.75 + i * w * 0.215, rim - 0.12],
      [-w * 0.645 + i * w * 0.215, rim - 0.075],
    ); // prettier-ignore
  seg([0, -long], [-0.015, -long - 0.09]);
  seg([0, -long], [0.018, -long - 0.085]);
  const list = [];
  for (let i = 0; i < 9; i++) {
    const s = (i - 4) / 4; // stems arch out of the pot, the outer ones trail down past it
    const reach = 0.1 + 0.2 * Math.abs(s) + 0.05 * rnd();
    const fall = 0.12 + 0.5 * Math.abs(s) * (0.6 + 0.6 * rnd());
    const at = (k) => [
      s * w * 0.6 + Math.sign(s || 1) * reach * k,
      rim + 0.02 + (0.24 - 0.1 * Math.abs(s)) * Math.sin(k * 2.2) - fall * k * k,
    ];
    for (let k = 0; k < 0.98; k += 0.1) seg(at(k), at(k + 0.1));
    for (let k = 0.22, j = 0; k <= 1.02; k += 0.13, j++) {
      const [a, b] = [at(k), at(k + 0.02)];
      const along = Math.atan2(b[1] - a[1], b[0] - a[0]);
      list.push([...a, along + (k > 0.95 ? 0 : j % 2 ? 0.95 : -0.95), 0.1 + 0.045 * rnd(), rnd()]);
    }
  }
  return { lines, shape, list };
}

/** String lights slung between hooks: cord(t) and bulbs(t) give their points as they swing. */
export function garland(spans, y) {
  const STEPS = 22;
  const at = ([a, b, sag], k, t) => {
    const hang = 4 * k * (1 - k);
    const swing = Math.sin(t * 1.15 + a * 2) * 0.6 + Math.sin(t * 1.9 + a * 5) * 0.3 - 0.25;
    return [a + (b - a) * k + hang * 0.06 * swing, y - sag * hang * (1 + 0.05 * Math.sin(t * 1.6 + a * 3))];
  };
  const counts = spans.map(([a, b, sag]) => Math.max(2, Math.round((b - a + sag) / 0.155)));
  return {
    cord: (t, out) => {
      let i = 0;
      for (const s of spans)
        for (let j = 0; j < STEPS; j++) {
          const [p, q] = [at(s, j / STEPS, t), at(s, (j + 1) / STEPS, t)];
          out.set([p[0], p[1], 0, q[0], q[1], 0], i);
          i += 6;
        }
      return out;
    },
    cords: spans.length * STEPS * 6,
    bulbs: (t, out) => {
      let i = 0;
      spans.forEach((s, n) => {
        for (let j = 0; j < counts[n]; j++) {
          const p = at(s, (j + 0.5) / counts[n], t);
          out.set([p[0], p[1] - 0.045, 0], i);
          i += 3;
        }
      });
      return out;
    },
    count: counts.reduce((a, b) => a + b),
  };
}
