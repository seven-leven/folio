/** Semester 4's electric buggy, built in metres (nose to +x), and its round along the road. */
import * as T from "three";
import { pipe, prism } from "../look/sheet.js";

/** The buggy: { group, roll(metres, steer) }. */
function build({ flat, ink, over, pen, blue }) {
  const group = new T.Group();
  const solid = (outside, sliced, more = {}) => {
    const m = flat(0xffffff, 1, {
      transparent: false,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: 1.2,
      polygonOffsetUnits: 2,
      ...over,
      ...more,
    }); // prettier-ignore
    m.color = ink(outside, sliced);
    return m;
  };
  const shell = solid(0xffffff, 0xfdfbf8);
  const shade = solid(0xdfe6f2, 0xdde5e4);
  const seat = solid(0xc9d8f0, 0xf0ddd5);
  const tyre = solid(0x5f7bc4, 0x6f8584);
  const cases = [solid(0xf3d9cf, 0xe8b7a4), solid(0xd5e6da, 0xb9d3c4)];
  const rimline = solid(0x2f55cc, 0x4f6765, { side: T.BackSide });
  const add = (g, material, { parent = group, edges = true, to = lines } = {}) => {
    parent.add(new T.Mesh(g, material));
    if (edges) to.push(...new T.EdgesGeometry(g, 25).attributes.position.array);
    return g;
  };
  /** Round things have no edges to ink: a slightly larger dark copy, seen from behind, outlines them. */
  const round = (g, material, parent = group) => {
    add(g, material, { parent, edges: false });
    const big = g.clone();
    const [p, n] = [big.attributes.position, big.attributes.normal];
    for (let i = 0; i < p.count; i++)
      p.setXYZ(i, p.getX(i) + n.getX(i) * 0.012, p.getY(i) + n.getY(i) * 0.012, p.getZ(i) + n.getZ(i) * 0.012);
    parent.add(new T.Mesh(big, rimline));
  };
  const lines = [];
  /** A side view [x, y] given a width about z. */
  const slab = (side, half, material, z = 0) =>
    add(
      prism(
        side.map(([x, y]) => [x, y, z - half]),
        [0, 0, half * 2],
      ),
      material,
    ); // prettier-ignore
  const tube = (points, r = 0.017) => {
    add(pipe(points, r), shell, { edges: false });
    for (let i = 1; i < points.length; i++) lines.push(...points[i - 1], ...points[i]);
  };

  // the tub: tail, floor, nose
  slab(
    [
      [-1.2, 0.36],
      [-1.24, 0.6],
      [-1.12, 0.74],
      [-0.32, 0.74],
      [-0.28, 0.32],
      [-1.1, 0.32],
    ],
    0.42,
    shell,
  ); // prettier-ignore
  slab(
    [
      [-0.3, 0.28],
      [0.52, 0.28],
      [0.52, 0.36],
      [-0.3, 0.36],
    ],
    0.52,
    shade,
  ); // prettier-ignore
  slab(
    [
      [0.48, 0.3],
      [0.48, 0.84],
      [0.62, 0.88],
      [0.94, 0.76],
      [1.2, 0.58],
      [1.27, 0.46],
      [1.2, 0.3],
    ],
    0.42,
    shell,
  ); // prettier-ignore
  slab(
    [
      [1.2, 0.27],
      [1.33, 0.27],
      [1.33, 0.36],
      [1.2, 0.36],
    ],
    0.46,
    shade,
  ); // prettier-ignore
  slab(
    [
      [-1.32, 0.3],
      [-1.2, 0.3],
      [-1.2, 0.4],
      [-1.32, 0.4],
    ],
    0.46,
    shade,
  ); // prettier-ignore
  const axles = [0.82, -0.82];
  for (const x of axles)
    for (const z of [-0.52, 0.52])
      for (let i = 0; i < 6; i++) {
        const at = (k, r) => [x + r * Math.cos(k), 0.23 + r * Math.sin(k), z - 0.12];
        const [a, b] = [0.12 + (i / 6) * 2.9, 0.12 + ((i + 1) / 6) * 2.9];
        add(prism([at(a, 0.3), at(b, 0.3), at(b, 0.335), at(a, 0.335)], [0, 0, 0.24]), shell, { edges: false });
        for (const e of [0, 0.24])
          for (const k of [a, b]) {
            const [u, v, w] = at(k, 0.335);
            lines.push(u, v, w + e);
          }
      }
  // lamps and the line of the bonnet
  for (const z of [-0.28, 0.28]) {
    const lamp = new T.CylinderGeometry(0.075, 0.075, 0.03, 18).rotateZ(-1.0).translate(1.16, 0.62, z);
    add(lamp, shade);
  }
  lines.push(0.63, 0.885, 0, 0.94, 0.765, 0, 0.94, 0.765, 0, 1.2, 0.585, 0);
  // seats, and the wheel on its column
  slab(
    [
      [-0.86, 0.72],
      [-0.86, 0.86],
      [-0.3, 0.88],
      [-0.28, 0.74],
    ],
    0.44,
    seat,
  ); // prettier-ignore
  slab(
    [
      [-0.9, 0.84],
      [-1.02, 1.3],
      [-0.93, 1.32],
      [-0.78, 0.86],
    ],
    0.44,
    seat,
  ); // prettier-ignore
  tube([
    [0.52, 0.84, -0.2],
    [0.28, 1.08, -0.2],
  ]); // prettier-ignore
  const wheel = new T.TorusGeometry(0.16, 0.016, 6, 22).rotateY(Math.PI / 2).rotateZ(0.75);
  add(wheel.translate(0.27, 1.09, -0.2), tyre, { edges: false });
  // posts, windscreen and roof
  for (const z of [-0.43, 0.43]) {
    tube([
      [0.6, 0.86, z],
      [0.36, 1.86, z],
    ]); // prettier-ignore
    tube([
      [-1.06, 0.74, z],
      [-1.02, 1.86, z],
    ]); // prettier-ignore
  }
  const glass = flat(0xffffff, 0.3, { ...over });
  glass.color = ink(0xbcd3f3, 0xc3e2e4);
  add(
    prism(
      [
        [0.59, 0.92, -0.42],
        [0.59, 0.92, 0.42],
        [0.385, 1.78, 0.42],
        [0.385, 1.78, -0.42],
      ],
      [0.008, 0, 0],
    ),
    glass,
  ); // prettier-ignore
  lines.push(0.5, 1.3, -0.42, 0.5, 1.3, 0.42);
  slab(
    [
      [-1.3, 1.84],
      [-1.28, 1.9],
      [-0.9, 1.95],
      [0.3, 1.95],
      [0.58, 1.89],
      [0.6, 1.84],
    ],
    0.56,
    shell,
  ); // prettier-ignore
  for (const x of [-0.95, -0.5, -0.05, 0.4]) lines.push(x, 1.945, -0.52, x, 1.945, 0.52);
  // guests' luggage strapped on behind
  add(new T.BoxGeometry(0.2, 0.42, 0.36).translate(-1.24, 0.97, -0.2), cases[0]);
  add(new T.BoxGeometry(0.22, 0.32, 0.34).translate(-1.23, 0.92, 0.2), cases[1]);
  tube(
    [
      [-1.05, 0.76, 0.42],
      [-1.4, 0.76, 0.42],
      [-1.4, 0.76, -0.42],
      [-1.05, 0.76, -0.42],
    ],
    0.014,
  ); // prettier-ignore
  tube(
    [
      [-1.4, 0.95, 0.42],
      [-1.4, 0.95, -0.42],
    ],
    0.012,
  ); // prettier-ignore

  // whoever drives, and a guest beside them
  for (const [z, drives] of /** @type {[number, boolean][]} */ ([
    [-0.2, true],
    [0.21, false],
  ])) {
    round(new T.CapsuleGeometry(0.135, 0.3, 6, 16).rotateZ(0.12).translate(-0.62, 1.12, z), shell);
    round(new T.SphereGeometry(0.115, 18, 14).translate(-0.6, 1.53, z), shell);
    if (drives) {
      add(new T.CylinderGeometry(0.118, 0.122, 0.07, 18).translate(-0.6, 1.6, z), seat);
      add(new T.BoxGeometry(0.13, 0.015, 0.16).translate(-0.46, 1.575, z), seat);
    } else round(new T.SphereGeometry(0.128, 18, 12, 0, 6.3, 0, 1.75).rotateZ(0.5).translate(-0.615, 1.55, z), seat);
    for (const sign of [-1, 1]) {
      const [front, back] = [z + sign * 0.13, z + sign * 0.08];
      round(
        pipe(
          drives
            ? [
                [-0.6, 1.28, front],
                [-0.3, 1.1, front],
                [0.22, 1.12, back],
              ]
            : [
                [-0.6, 1.28, front],
                [-0.42, 1.0, front],
                [-0.2, 0.96, back],
              ],
          0.038,
        ),
        shell,
      ); // prettier-ignore
      round(
        pipe(
          [
            [-0.6, 0.94, back],
            [-0.16, 0.93, back],
            [-0.08, 0.4, back],
            [0.06, 0.39, back],
          ],
          0.055,
        ),
        shell,
      ); // prettier-ignore
    }
  }
  pen(lines, blue, 0.75, { parent: group });

  // wheels that turn, the front pair steering
  const wheels = [];
  for (const x of axles)
    for (const z of [-0.52, 0.52]) {
      const steer = new T.Group();
      steer.position.set(x, 0.23, z);
      const spin = new T.Group();
      steer.add(spin);
      group.add(steer);
      const wheelLines = [];
      add(new T.CylinderGeometry(0.23, 0.23, 0.16, 26).rotateX(Math.PI / 2), tyre, { parent: spin, to: wheelLines });
      add(new T.CylinderGeometry(0.125, 0.125, 0.17, 20).rotateX(Math.PI / 2), shell, { parent: spin, to: wheelLines });
      for (const e of [-0.087, 0.087])
        for (let i = 0; i < 5; i++) {
          const a = i * 1.2566;
          wheelLines.push(0.03 * Math.cos(a), 0.03 * Math.sin(a), e, 0.115 * Math.cos(a), 0.115 * Math.sin(a), e);
        }
      pen(wheelLines, blue, 0.7, { parent: spin });
      wheels.push({ steer, spin, front: x > 0 });
    }
  const under = flat(0x6f7680, 0.2, { polygonOffset: true, polygonOffsetFactor: -1 });
  const pool = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(1.5, 1, 0.75), under);
  pool.position.set(-0.12, 0.014, -0.1);
  pool.renderOrder = 1;
  group.add(pool);
  return {
    group,
    roll: (metres, angle) => {
      for (const w of wheels) {
        w.spin.rotation.z = -metres / 0.23;
        if (w.front) w.steer.rotation.y = angle;
      }
    },
  };
}

/**
 * Puts the buggy on the road and returns it with what drives it: call with the seconds. Traffic keeps left.
 * @returns {[T.Group, (time: number) => void]}
 */
export function buggy(kit) {
  const { group, roll } = build(kit);
  kit.scene.add(group);
  // out along the far lane, round the corner, back in the near one, turning at either end of the road
  const [cornerX, cornerZ, west, south] = [12.35, -4, -11.4, 8.6];
  const [far, near] = [7.2, 5.45];
  const path = /** @type {T.CurvePath<T.Vector3>} */ (new T.CurvePath());
  const onGround = (x, z) => new T.Vector3(x, 0, z);
  const arc = (x, z, r, from, to, n = 20) => {
    const at = (k) => onGround(x + r * Math.cos(from + (to - from) * k), z + r * Math.sin(from + (to - from) * k));
    for (let i = 0; i < n; i++) path.add(new T.LineCurve3(at(i / n), at((i + 1) / n)));
  };
  const mid = (far + near) / 2;
  const turn = (far - near) / 2;
  path.add(new T.LineCurve3(onGround(west, cornerZ - far), onGround(cornerX, cornerZ - far)));
  arc(cornerX, cornerZ, far, -Math.PI / 2, 0);
  path.add(new T.LineCurve3(onGround(cornerX + far, cornerZ), onGround(cornerX + far, south)));
  arc(cornerX + mid, south, turn, 0, Math.PI);
  path.add(new T.LineCurve3(onGround(cornerX + near, south), onGround(cornerX + near, cornerZ)));
  arc(cornerX, cornerZ, near, 0, -Math.PI / 2);
  path.add(new T.LineCurve3(onGround(cornerX, cornerZ - near), onGround(west, cornerZ - near)));
  arc(west, cornerZ - mid, turn, Math.PI / 2, Math.PI * 1.5);
  // where it is every tenth of a metre, and when: slower through the bends and over the crossing
  const long = path.getLength();
  const STEPS = Math.round(long / 0.1);
  const spots = path.getSpacedPoints(STEPS);
  const when = [0];
  const pace = Array.from({ length: STEPS }, (_, i) => {
    const [a, b, c] = [spots[(i + STEPS - 8) % STEPS], spots[i], spots[(i + 8) % STEPS]];
    const bend = b.clone().sub(a).angleTo(c.clone().sub(b));
    return Math.min(2.6, 0.9 + 1.7 * Math.exp(-bend * 3), Math.abs(b.x - 10.4) < 2.2 ? 1.5 : 9);
  });
  for (let i = 0; i < STEPS; i++) {
    let sum = 0; // it eases off before a bend, not at it
    for (let j = -12; j <= 12; j++) sum += pace[(i + j + STEPS) % STEPS];
    when.push(when[i] + long / STEPS / (sum / 25));
  }
  const at = (s) => {
    const k = (((s / long) % 1) + 1) % 1;
    const i = Math.floor(k * STEPS);
    return spots[i].clone().lerp(spots[i + 1], k * STEPS - i);
  };
  const BASE = 0.82;
  const drive = (time) => {
    const now = (time + 6) % when[STEPS];
    let [lo, hi] = [0, STEPS];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (when[m] <= now) lo = m;
      else hi = m;
    }
    const along = ((lo + (now - when[lo]) / (when[hi] - when[lo])) * long) / STEPS;
    const [front, back, ahead] = [at(along + BASE), at(along - BASE), at(along + BASE + 0.7)];
    const heading = Math.atan2(-(front.z - back.z), front.x - back.x);
    const wanted = Math.atan2(-(ahead.z - front.z), ahead.x - front.x);
    const steer = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
    group.position.set((front.x + back.x) / 2, 0.006 * Math.sin(time * 11), (front.z + back.z) / 2);
    group.rotation.y = heading;
    roll(along, Math.max(-0.6, Math.min(0.6, steer)));
  };
  return [group, drive];
}
