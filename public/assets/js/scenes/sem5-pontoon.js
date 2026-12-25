/**
 * The paths between the houses: pontoons, level with the decks. Each path is a chain of short timber units on two
 * floats, pinned to the next, and every joint rides the same swell as the sea, so a wave passes down the line.
 */
import * as T from "three";

export const LEVEL = -0.05; // the boards, a step below the houses' own decks
const UNIT = 2.4;
const GAP = 0.1;

// the long part of the sea's waves; the short ripples are too small to lift a pontoon
export const SWELL = "float swell(vec2 p){return 1.5*(.10*sin(p.x*.42+t*.9)+.07*sin(p.y*.55-t*.7+p.x*.2));}";
export const swell = (x, z, t) =>
  1.5 * (0.1 * Math.sin(x * 0.42 + t * 0.9) + 0.07 * Math.sin(z * 0.55 - t * 0.7 + x * 0.2));

function merged(list) {
  const g = new T.BufferGeometry();
  const flat = list.map((b) => b.toNonIndexed());
  for (const [name, size] of [
    ["position", 3],
    ["normal", 3],
  ])
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(
        flat.flatMap((b) => [...b.attributes[name].array]),
        size,
      ),
    );
  return g;
}

// one unit, `long` metres along z, its boards at y = 0
function unit(w, long) {
  const box = (x, y, z, a, b, c) => new T.BoxGeometry(a, b, c).translate(x, y + b / 2, z);
  const across = (r, y, z, l, n) => new T.CylinderGeometry(r, r, l, n).rotateZ(Math.PI / 2).translate(0, y, z);
  const deck = long - GAP;
  const sides = [-1, 1];
  return {
    walk: [box(0, -0.07, 0, w, 0.07, deck)],
    wood: [
      ...sides.map((s) => box(s * (w / 2 - 0.07), -0.27, 0, 0.09, 0.2, deck - 0.04)),
      ...sides.map((s) => box(0, -0.25, s * (deck / 2 - 0.09), w - 0.24, 0.18, 0.1)),
    ],
    concrete: sides.map((s) => box(0, -1.4, s * long * 0.235, w * 0.8, 1.14, long * 0.36)),
    rubber: [across(0.05, -0.1, long / 2, w * 0.9, 12)],
    iron: sides.flatMap((s) => [
      box(s * w * 0.32, -0.21, long / 2, 0.09, 0.05, 0.42),
      ...sides.map((e) =>
        new T.CylinderGeometry(0.035, 0.035, 0.1, 8).translate(s * w * 0.32, -0.17, long / 2 + e * 0.14),
      ),
    ]),
  };
}

export function pontoons({ scene, skin, dist }) {
  const materials = {};
  // the same skins, for many copies of one unit
  const copies = (k) => {
    if (materials[k]) return materials[k];
    const m = skin(k, null, dist);
    const { onBeforeCompile, customProgramCacheKey } = m;
    m.onBeforeCompile = (o) => {
      onBeforeCompile.call(m, o);
      o.vertexShader = o.vertexShader.replace("modelMatrix*vec4(position", "modelMatrix*instanceMatrix*vec4(position");
    };
    m.customProgramCacheKey = () => `${customProgramCacheKey.call(m)}-copies`;
    materials[k] = m;
    return m;
  };
  const chains = [];
  const lights = [];
  const walks = [];
  const [ahead, side, up] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];

  /** A path through these places, as wide as this. */
  function walk(pts, w = 2) {
    const curve = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)));
    const n = Math.max(1, Math.round(curve.getLength() / UNIT));
    const joints = curve.getSpacedPoints(n);
    const meshes = Object.entries(unit(w, curve.getLength() / n)).map(([k, list]) => {
      const m = new T.InstancedMesh(merged(list), copies(k), n);
      m.frustumCulled = false;
      m.receiveShadow = true;
      scene.add(m);
      return m;
    });
    const seats = Array.from({ length: n }, () => new T.Matrix4());
    walks.push(curve);
    chains.push({ joints, seats, meshes });
    // a lamp on every other unit, on alternate sides
    for (let i = 1; i < n; i += 2) {
      const [a, b] = [joints[i], joints[i + 1]];
      const out = new T.Vector3(b.z - a.z, 0, a.x - b.x)
        .normalize()
        .multiplyScalar((w / 2 - 0.09) * (i % 4 === 1 ? 1 : -1));
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const p = mid.clone().add(out);
      lights.push({ p, q: mid.clone().sub(out), foot: () => seats[i].elements[13] });
    }
  }

  /** Once a frame: lift every joint, and lay each unit between its two. */
  function ride(t) {
    for (const { joints, seats, meshes } of chains) {
      for (const p of joints) p.y = LEVEL + swell(p.x, p.z, t);
      seats.forEach((m, i) => {
        const [a, b] = [joints[i], joints[i + 1]];
        ahead.subVectors(b, a).normalize();
        side.set(ahead.z, 0, -ahead.x).normalize();
        // and heel a little to the wave from the side
        const x = (a.x + b.x) / 2;
        const z = (a.z + b.z) / 2;
        side.y = (swell(x + side.x, z + side.z, t) - swell(x - side.x, z - side.z, t)) * 0.35;
        side.normalize();
        up.crossVectors(ahead, side).normalize();
        m.makeBasis(side, up, ahead).setPosition(x, (a.y + b.y) / 2, z);
        for (const q of meshes) q.setMatrixAt(i, m);
      });
      for (const q of meshes) q.instanceMatrix.needsUpdate = true;
    }
  }
  return { walk, walks, lights, ride };
}
