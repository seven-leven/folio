/**
 * The parts of a model that move: a soft one to press (createSoft) pages turning in the wind (createPages), and
 * the fan that blows them (createFan).
 *
 * createSoft makes one part of a model soft, like Semester 1's bean bag: it breathes, sinks under the pointer, squashes and
 * jiggles when pressed, and leans when the phone is tipped. The figure names the part by its material:
 * data-soft="color i03".
 *
 * It moves the mesh's own points on the processor (a couple of thousand), so every look, shadow and
 * reflection follows without knowing about it.
 */
import * as T from "three";

export function createSoft({ mesh }) {
  const place = mesh.geometry.attributes.position;
  place.setUsage(T.DynamicDrawUsage);
  const rest = Float32Array.from({ length: place.count * 3 }, (_, i) => place.getComponent(Math.floor(i / 3), i % 3));
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox.clone();
  const middle = new T.Vector3((min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2);
  const height = max.y - min.y;
  const wide = (max.x - min.x) / 2;
  mesh.geometry.boundingSphere = new T.Sphere(middle.clone(), wide * 2);

  // Springs: [value, speed], pulled towards a target
  const squash = [0, 0];
  const dent = [0, 0];
  const lean = [
    [0, 0],
    [0, 0],
  ];
  const at = middle.clone();
  let press = 0;
  let tipped = [0, 0];
  let since = 9;
  let clock = 0;
  const spring = (s, target, stiff, drag, dt) => {
    s[1] += ((target - s[0]) * stiff - s[1] * drag) * dt;
    s[0] += s[1] * dt;
  };

  function shape() {
    const breath = 0.011 * Math.sin(clock * 1.35);
    const inward = middle.clone().sub(at).normalize();
    const reach = 0.24 * wide;
    for (let i = 0; i < place.count; i++) {
      const [x, y, z] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]];
      const up = Math.max(0, Math.min(1, (y - min.y) / height));
      // Pressed down, it spreads at the waist: beans move, they don't shrink
      const spread = 1 + (0.34 * squash[0] - 0.5 * breath) * Math.sin(Math.PI * Math.min(1, up * 0.85 + 0.1));
      let newX = middle.x + (x - middle.x) * spread + lean[0][0] * up * up * 0.12;
      let newY = min.y + (y - min.y) * (1 - 0.42 * squash[0] + breath);
      let newZ = middle.z + (z - middle.z) * spread - lean[1][0] * up * up * 0.12;
      const far = Math.hypot(x - at.x, y - at.y, z - at.z);
      // The dent, a raised lip round it, and a ripple running outwards after a press
      const dip = dent[0] * Math.exp(-(far * far) / (2 * reach * reach));
      const lip = dent[0] * 0.3 * Math.exp(-((far - 2.1 * reach) ** 2) / (0.8 * reach * reach));
      const ripple =
        since < 2 ? 0.016 * Math.sin(far * 17 - since * 15) * Math.exp(-since * 2.8) * Math.min(1, up * 3) : 0;
      newX += inward.x * (dip - lip - ripple);
      newY = Math.max(min.y, newY + inward.y * (dip - lip - ripple));
      newZ += inward.z * (dip - lip - ripple);
      place.setXYZ(i, newX, newY, newZ);
    }
    place.needsUpdate = true;
  }

  return {
    mesh,
    /** Moves on by dt seconds and reshapes the mesh */
    step(dt) {
      clock += dt;
      since += dt;
      for (let left = dt; left > 0; left -= 1 / 120) {
        const d = Math.min(left, 1 / 120);
        spring(squash, 0, 150, 6.5, d);
        spring(dent, press, 170, 11, d);
        spring(lean[0], tipped[0], 70, 5, d);
        spring(lean[1], tipped[1], 70, 5, d);
      }
      shape();
    },
    /** The pointer rests on it at this point (in the mesh's own space), or has left it (null) */
    touch(point) {
      if (point) at.copy(point);
      press = point ? 0.05 : 0;
    },
    poke(point) {
      at.copy(point);
      since = 0;
      dent[1] += 5.6;
      squash[1] += 8.5;
    },
    tip(x, y) {
      tipped = [x, y];
    },
  };
}

/**
 * Pages of an open book turning in the wind. The model holds one flat page called "Page", its spine along its own
 * z axis; this hides it and turns copies, with lines of print on both sides. A gust turns one page, riffles
 * several, or only lifts one and lets it fall.
 */
export function createPages({ page, print }) {
  page.geometry.computeBoundingBox();
  const { min, max } = page.geometry.boundingBox;
  const wide = max.x;
  const long = max.z - min.z;
  const BENDS = 14;
  const leaves = Array.from({ length: 4 }, () => {
    const group = new T.Group();
    const paper = new T.Mesh(new T.PlaneGeometry(1, 1, BENDS, 1), page.material.clone());
    // Print: rows of thin strips on each side, as [along the page, down the page, side]
    const spots = [];
    const index = [];
    for (const side of [1, -1]) {
      for (let row = 0; row < 18; row++) {
        const z = min.z + long * (0.13 + row * 0.043);
        const end = row % 5 === 4 ? 8 : BENDS - 1;
        for (let i = 2; i < end; i++) {
          const n = spots.length;
          spots.push([i, z, side], [i + 1, z, side], [i + 1, z + long * 0.014, side], [i, z + long * 0.014, side]);
          index.push(n, n + 1, n + 2, n, n + 2, n + 3);
        }
      }
    }
    const ink = new T.BufferGeometry();
    ink.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(spots.length * 3), 3));
    ink.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(spots.length * 3), 3));
    ink.setIndex(index);
    const lines = new T.Mesh(ink, print);
    group.add(paper, lines);
    group.visible = false;
    for (const mesh of [paper, lines]) mesh.frustumCulled = false;
    page.parent.add(group);
    group.position.copy(page.position);
    group.quaternion.copy(page.quaternion);
    group.scale.copy(page.scale);
    return { group, paper, lines, spots, at: 1, lasts: 1, wait: 0, lift: 0 };
  });
  page.removeFromParent();

  // Bends one leaf: `turn` goes from 0 (lying on the right) to 1 (lying on the left)
  function bend(leaf, root, lag) {
    const curve = [[0, 0, 0, 1]];
    let x = 0;
    let y = 0;
    for (let i = 1; i <= BENDS; i++) {
      const s = i / BENDS;
      // The free edge trails behind the spine as the page goes over
      const a = Math.max(0, Math.min(Math.PI, root - lag * s * s));
      x += (Math.cos(a) * wide) / BENDS;
      y += (Math.sin(a) * wide) / BENDS;
      const rise =
        0.021 * Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.88)) ** 0.8 * (1 - 0.35 * s) * Math.abs(Math.cos(a));
      curve.push([x, y + rise + 0.0025, -Math.sin(a), Math.cos(a)]);
    }
    const place = leaf.paper.geometry.attributes.position;
    const face = leaf.paper.geometry.attributes.normal;
    for (let i = 0; i <= BENDS; i++) {
      const [px, py, nx, ny] = curve[i];
      for (const row of [0, 1]) {
        place.setXYZ(row * (BENDS + 1) + i, px, py, row ? max.z : min.z);
        face.setXYZ(row * (BENDS + 1) + i, nx, ny, 0);
      }
    }
    place.needsUpdate = face.needsUpdate = true;
    const ink = leaf.lines.geometry.attributes.position;
    const inkFace = leaf.lines.geometry.attributes.normal;
    leaf.spots.forEach(([i, z, side], n) => {
      const [px, py, nx, ny] = curve[i];
      ink.setXYZ(n, px + nx * 0.0012 * side, py + ny * 0.0012 * side, z);
      inkFace.setXYZ(n, nx * side, ny * side, 0);
    });
    ink.needsUpdate = inkFace.needsUpdate = true;
  }

  let calm = 0.6;
  const start = (wait, lift) => {
    const leaf = leaves.find((l) => l.at >= 1);
    if (leaf)
      Object.assign(leaf, { at: 0, wait, lift, lasts: lift ? 1.1 + Math.random() * 0.6 : 1.15 + Math.random() * 0.5 });
  };
  const pose = (leaf) => {
    const t = leaf.at;
    leaf.group.visible = t > 0 && t < 1;
    if (!leaf.group.visible) return;
    if (leaf.lift)
      bend(leaf, leaf.lift * Math.sin(Math.PI * t) ** 1.4, 0.35 * Math.sin(t * 19) * Math.sin(Math.PI * t));
    else {
      const eased = t * t * (3 - 2 * t);
      bend(
        leaf,
        Math.PI * Math.min(1, eased * 1.12),
        1.7 * Math.sin(Math.PI * t) ** 1.2 + 0.12 * Math.sin(t * 23) * Math.sin(Math.PI * t),
      );
    }
  };

  return {
    /** A gust arrives now */
    gust() {
      calm = Math.min(calm, 0);
    },
    step(dt) {
      calm -= dt;
      if (calm < 0) {
        const gust = Math.random();
        if (gust < 0.3) for (const k of [0, 1, 2]) start(k * 0.2, 0);
        else start(0, gust < 0.55 ? 0.35 + Math.random() * 0.7 : 0);
        calm = 1.1 + Math.random() * 2.2;
      }
      for (const leaf of leaves) {
        if (leaf.wait > 0) leaf.wait -= dt;
        else if (leaf.at < 1) leaf.at = Math.min(1, leaf.at + dt / leaf.lasts);
        pose(leaf);
      }
    },
    /** Without motion: one page standing half turned */
    still() {
      Object.assign(leaves[0], { at: 0.42, lift: 0 });
      pose(leaves[0]);
    },
  };
}

/**
 * A desk fan: the head ("Fan head") swings from side to side, the blades ("Fan blades") spin, and brush strokes of
 * air leave it, loop once and cross the room. `rest` and `swing` are the middle and reach of its turn, in radians
 * to the right of straight ahead; onTarget(angle) is told where it points.
 */
export function createFan({ head, blades, camera, room, rest = 0.5, swing = 0.68 }) {
  const BITS = 34;
  const from = head.getWorldPosition(new T.Vector3());
  const material = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    side: T.DoubleSide,
  });
  material.name = "Air";
  const strokes = Array.from({ length: 6 }, (_, k) => {
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(BITS * 6), 3));
    shape.setIndex(
      Array.from({ length: BITS - 1 }, (_, i) => [2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2]).flat(),
    );
    const mesh = new T.Mesh(shape, material);
    mesh.frustumCulled = false;
    room.add(mesh);
    return { mesh, at: -k * 0.42, aim: rest, seed: k * 2.4, side: 0, lift: 0, fast: 0.36 };
  });
  let clock = 0;
  const angle = () => rest + swing * Math.sin(clock * 0.55);
  const spot = new T.Vector3();
  const next = new T.Vector3();
  const eye = new T.Vector3();
  const across = new T.Vector3();

  // A stroke's path, s from 0 at the fan to 1 across the room, with one curl on the way
  function along(k, s, out) {
    const start = 0.5 + 0.12 * Math.sin(k.seed);
    const t = Math.max(0, Math.min(1, (s - start) / 0.2));
    const curl = t * Math.PI * 2;
    const r = 0.07 + 0.02 * Math.sin(k.seed * 3);
    const ahead = 0.06 + s * 1.55 - t * 0.31 + r * Math.sin(curl);
    const up = k.lift + 0.045 * Math.sin(s * 7 + k.seed) - 0.1 * s + r * (1 - Math.cos(curl));
    const aside = k.side * (0.4 + s) + 0.05 * Math.sin(s * 5 + k.seed * 2);
    const [sin, cos] = [Math.sin(k.aim), Math.cos(k.aim)];
    return out.set(from.x + sin * ahead + cos * aside, from.y + up, from.z - cos * ahead + sin * aside);
  }

  return {
    /** Where it points now, in radians to the right of straight ahead */
    angle,
    step(dt) {
      clock += dt;
      head.rotation.y = -angle();
      blades.rotation.z -= dt * 21;
      camera.getWorldPosition(eye);
      for (const stroke of strokes) {
        stroke.at += dt * stroke.fast;
        if (stroke.at > 1.32 || stroke.at < 0) {
          if (stroke.at > 1.32) stroke.at = 0;
          stroke.aim = angle();
          stroke.side = (Math.random() - 0.5) * 0.09;
          stroke.lift = (Math.random() - 0.5) * 0.08;
          stroke.fast = 0.3 + Math.random() * 0.14;
        }
        const place = stroke.mesh.geometry.attributes.position;
        for (let i = 0; i < BITS; i++) {
          const share = i / (BITS - 1);
          const amount = Math.max(0, Math.min(1, stroke.at - 0.32 * (1 - share)));
          along(stroke, amount, spot);
          along(stroke, Math.min(1.01, amount + 0.01), next);
          across.subVectors(next, spot).cross(eye.clone().sub(spot)).normalize();
          // A brush stroke: pointed at both ends, thinning as it dies away
          const wide =
            stroke.at < 0
              ? 0
              : 0.0085 *
                Math.sin(Math.PI * share) ** 0.7 *
                Math.min(1, stroke.at * 5) *
                Math.max(0, Math.min(1, (1.3 - stroke.at) * 3));
          place.setXYZ(2 * i, spot.x + across.x * wide, spot.y + across.y * wide, spot.z + across.z * wide);
          place.setXYZ(2 * i + 1, spot.x - across.x * wide, spot.y - across.y * wide, spot.z - across.z * wide);
        }
        place.needsUpdate = true;
      }
    },
  };
}
