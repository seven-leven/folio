/**
 * The kite, as the drawing has it but built: two sails on a bowed cross of sticks, banded red to teal with dark ribs,
 * and a tail that parts into a yellow and a red ribbon. The wind fills the sails; the tail is beads on a line that the
 * wind drags out and their weight pulls down. The string is tied where a kite's bridle is, a third of the way down.
 */
import * as T from "three";

const [TALL, WIDE, ABOVE] = [2.0, 1.86, 0.55]; // metres: twice a real one, to read from here as the drawn one did
const BANDS = [
  [0, 0xc2433f],
  [0.13, 0xd9683c],
  [0.27, 0xe2b45e],
  [0.42, 0x9a9a45],
  [0.58, 0x6c8748],
  [0.74, 0x3f7a66],
  [0.88, 0x3f8c92],
  [1, 0x8fb9b8],
].map(([at, c]) => ({ at, c: new T.Color(c) }));
const RIB = new T.Color(0x2b2a25);
const [ROWS, COLS] = [44, 24];

/** The colour at this place: bands that sag towards the spine, each with a dark rib under it. */
function dye(down, side, out) {
  const at = T.MathUtils.clamp(down + 0.13 * (1 - Math.abs(side)) - 0.09, 0, 1);
  const i = Math.max(
    1,
    BANDS.findIndex((b) => b.at >= at),
  );
  out.lerpColors(BANDS[i - 1].c, BANDS[i].c, (at - BANDS[i - 1].at) / (BANDS[i].at - BANDS[i - 1].at));
  const rib = Math.abs(((at * 9) % 1) - 0.5) * 2;
  return out.lerp(
    RIB,
    0.75 * T.MathUtils.smoothstep(rib, 0.72, 0.9) * T.MathUtils.smoothstep(Math.abs(side), 0.12, 0.5),
  );
}

export function kite({ far, gustAt }) {
  const group = new T.Group();
  far.add(group);
  const lit = (color, more = {}) => new T.MeshLambertMaterial({ color, side: T.DoubleSide, ...more });

  // ---- the sails: a grid squeezed into a diamond
  const sail = new T.PlaneGeometry(1, 1, COLS, ROWS);
  const p = /** @type {T.BufferAttribute} */ (sail.attributes.position);
  const colours = new Float32Array(p.count * 3);
  const flat = [];
  const c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const [side, down] = [p.getX(i) * 2, 0.5 - p.getY(i)];
    const cross = ABOVE / TALL;
    const half = (WIDE / 2) * (down < cross ? down / cross : (1 - down) / (1 - cross));
    flat.push({ side, x: side * half, y: ABOVE - down * TALL, half });
    dye(down, side, c).toArray(colours, i * 3);
  }
  sail.setAttribute("color", new T.BufferAttribute(colours, 3));
  p.setUsage(T.DynamicDrawUsage);
  const cloth = lit(0xffffff, { vertexColors: true });
  const sails = new T.Mesh(sail, cloth);
  sails.frustumCulled = false;
  group.add(sails);
  const bow = (x) => -0.2 * (x / (WIDE / 2)) ** 2; // the cross stick is bent back
  function fill(now, puff) {
    for (let i = 0; i < flat.length; i++) {
      const { side, x, y, half } = flat[i];
      const s = Math.abs(side);
      const belly = -0.34 * half * s * (1 - s) * 4.2 * (0.6 + 0.6 * puff);
      const flap = 0.012 * s * Math.sin(now * 17 + y * 9 + side * 3) * (0.4 + puff);
      p.setXYZ(i, x, y, bow(x) + belly + flap);
    }
    p.needsUpdate = true;
    sail.computeVertexNormals();
  }

  // ---- the sticks, behind the cloth, and the bridle in front
  const wood = lit(0x6d4a30);
  const stick = (points, r) => {
    const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    group.add(new T.Mesh(new T.TubeGeometry(curve, 16, r, 6), wood));
  };
  stick(
    [
      [0, ABOVE + 0.03, -0.015],
      [0, 0, -0.02],
      [0, ABOVE - TALL - 0.03, -0.015],
    ],
    0.017,
  ); // prettier-ignore
  stick(
    [-1, -0.5, 0, 0.5, 1].map((k) => [(k * WIDE) / 2, 0, bow((k * WIDE) / 2) - 0.03]),
    0.015,
  );
  const knot = new T.Vector3(0, -0.12, 0.62);
  const cord = new T.LineBasicMaterial({ color: 0xf2ead8, transparent: true, opacity: 0.45 });
  const bridle = [0.34, -0.95].flatMap((y) => [new T.Vector3(0, y, 0), knot]);
  group.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(bridle), cord));

  // ---- the tail: one ribbon to begin with, then two, in the far group's own axes so that it trails
  const GAP = 0.19;
  const ribbon = (count, colour, wide, part = 0) => {
    const g = new T.PlaneGeometry(1, 1, 1, count - 1);
    /** @type {T.BufferAttribute} */ (g.attributes.position).setUsage(T.DynamicDrawUsage);
    const mesh = new T.Mesh(g, lit(colour));
    mesh.frustumCulled = false;
    far.add(mesh);
    const beads = Array.from({ length: count }, () => ({ p: new T.Vector3(), was: new T.Vector3() }));
    return { g, wide, beads, own: count, part };
  };
  const stem = ribbon(8, 0x6b2f27, 0.075);
  const ends = [ribbon(14, 0xc9c04a, 0.1, 1), ribbon(13, 0x93404a, 0.1, -1)];
  const [go, apart, along, across] = [0, 0, 0, 0].map(() => new T.Vector3());
  const STEP = 1 / 60;
  function trail(line, from, now, blow) {
    line.beads.forEach(({ p, was }, j) => {
      if (!j) return;
      go.subVectors(p, was);
      was.copy(p);
      // the wind, tumbling a little more towards the end
      const loose = j / line.beads.length;
      apart.set(
        blow * 2.1,
        0.55 * Math.sin(now * 3.1 - j * 0.55 + line.own) * loose + 0.15 + 1.1 * line.part * (1 - 0.7 * loose), // the two ends keep apart
        0.7 * Math.sin(now * 2.3 - j * 0.48 + line.own * 2) * loose,
      );
      go.lerp(apart.multiplyScalar(STEP), 1 - Math.exp(-2.6 * STEP));
      p.add(go);
      p.y -= 6.5 * STEP * STEP;
    });
    for (let round = 0; round < 10; round++) {
      line.beads[0].p.copy(from);
      for (let j = 1; j < line.beads.length; j++) {
        const [a, b] = [line.beads[j - 1].p, line.beads[j].p];
        apart.subVectors(b, a);
        const long = apart.length();
        if (long <= GAP) continue;
        apart.multiplyScalar((long - GAP) / long / (j === 1 ? 1 : 2));
        if (j > 1) a.add(apart);
        b.sub(apart);
      }
    }
  }
  function lay({ g, wide, beads, own }, now) {
    const at = g.attributes.position;
    beads.forEach(({ p }, j) => {
      along.subVectors(beads[Math.min(j + 1, beads.length - 1)].p, beads[Math.max(j - 1, 0)].p).normalize();
      const twist = 0.5 * Math.sin(now * 1.7 - j * 0.6 + own); // ribbons turn over as they stream
      across.set(-along.y * Math.cos(twist), along.x * Math.cos(twist), Math.sin(twist)).multiplyScalar(wide / 2);
      at.setXYZ(j * 2, p.x - across.x, p.y - across.y, p.z - across.z);
      at.setXYZ(j * 2 + 1, p.x + across.x, p.y + across.y, p.z + across.z);
    });
    at.needsUpdate = true;
    g.computeVertexNormals();
  }

  const foot = new T.Vector3();
  const tied = new T.Vector3();
  let left = 0;
  let begun = false;
  /** Once a frame. Gives the place its string is tied, in the far group's axes. */
  return (now, dt) => {
    const puff = gustAt(8, -1, now);
    group.position.set(
      7.6 + 0.5 * Math.sin(now * 0.7) + 0.12 * Math.sin(now * 2.9),
      9.55 + 0.45 * Math.sin(now * 1.1) + 0.1 * Math.sin(now * 3.7) + 0.3 * puff,
      -1,
    );
    // it leans back on the wind and faces down its string, turned enough towards us to be seen
    group.rotation.set(
      0.34 + 0.1 * puff,
      -0.55 + 0.12 * Math.sin(now * 0.9),
      0.12 + 0.1 * Math.sin(now * 1.3) + 0.04 * Math.sin(now * 5.1),
      "YXZ",
    );
    group.updateMatrix();
    fill(now, puff);
    foot.set(0, ABOVE - TALL, 0).applyMatrix4(group.matrix);
    const all = [stem, ...ends];
    const step = (time, blow) => {
      trail(stem, foot, time, blow);
      for (const e of ends) trail(e, stem.beads.at(-1).p, time, blow);
    };
    if (!begun) {
      for (const { beads } of all)
        beads.forEach((b, j) => b.was.copy(b.p.copy(foot).add(new T.Vector3(j * 0.1, -j * 0.15, 0))));
      for (let i = 0; i < 240; i++) step(now, 0.5 + puff);
      begun = true;
    }
    left = Math.min(left + dt, STEP * 4);
    for (; left >= STEP; left -= STEP) step(now, 0.5 + puff);
    for (const l of all) lay(l, now);
    return tied.copy(knot).applyMatrix4(group.matrix);
  };
}
