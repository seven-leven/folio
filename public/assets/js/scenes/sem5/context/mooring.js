/**
 * What holds the house: eight lines, each from a bollard to an open cube of cast concrete on the lagoon bed. A cube is
 * 2.4 m each way with beams 40 cm thick, 9 t, its lowest beams sunk in the sand so that it digs in: by a rough sum, the
 * eight hold the house through a 30 m/s storm. Coral only takes on what never moves, so the frames are its ground, and
 * fish go in and out of them. What the lines do to the house is in design/lines.js. The last stretch of each line is chain, whose weight eases the pull; the rest is rope
 * with oysters lashed to it. Lines hang by their weight, are slowed by the water, go with the waves, and pull tight as
 * the house and the tide move.
 */
import * as T from "three";
import { steady } from "../../kit/chance.js";
import { current } from "../waves.js";
import { groundFragment, groundVertex } from "../shaders/mooring.js";
import { PHONE } from "../lighten.js";
import { angleOf, CUBE as SHAPE, EDGE, EYE, LINES, LONG, SAND } from "../design/lines.js";
import { forCopies } from "./copies.js";

const NODES = 22; // along each line
const CHAIN = 5; // of its stretches, these last ones
const { far: FAR, wide: CUBE, beam: BEAM } = SHAPE;
const FOOT = SAND - 0.3; // a cube's underside
const ROPE = 0.05; // half its thickness
const SIDES = 8;
const LINK = 0.19;
const STEP = 1 / 60;
const PULL = { rope: 1.1, chain: 7.5 }; // how fast each would start to sink, m/s2: a loaded rope nearly floats
const DRAG = { rope: 3.2, chain: 1.3 }; // how soon each goes with the water, a second

// how readily a bead is moved: one of chain is three times as heavy as one of rope
const EASE = Array.from({ length: NODES }, (_, j) => (j === 0 || j === NODES - 1 ? 0 : j >= NODES - CHAIN ? 1 : 3));

/** An oyster: two cupped shells, one deeper, with a pointed hinge and a frilled edge. Hangs from the hinge, 1 long. */
function oyster(rnd) {
  const [ROUND, OUT] = [22, PHONE ? 3 : 6];
  const points = [];
  const faces = [];
  const frill = Array.from({ length: ROUND }, () => rnd());
  for (const side of [1, -1]) {
    const from = points.length / 3;
    for (let j = 0; j <= OUT; j++)
      for (let i = 0; i < ROUND; i++) {
        const [f, a] = [j / OUT, (i / ROUND) * Math.PI * 2];
        const wide = 0.33 * (1 - 0.42 * Math.cos(a)) * (1 + 0.13 * (frill[i] - 0.5) * f); // narrow at the hinge
        const cup = (side > 0 ? 0.2 : 0.1) * (1 - f ** 2.4);
        const growth = 0.014 * Math.sin(f * 21) * f + 0.03 * (frill[(i + j) % ROUND] - 0.5) * f; // its rings
        points.push(Math.sin(a) * wide * f, -0.46 + Math.cos(a) * 0.46 * f, side * (cup + growth * 0.8) + 0.012 * side);
        if (j === OUT) continue;
        const [p, q] = [from + j * ROUND + i, from + j * ROUND + ((i + 1) % ROUND)];
        const quad = [p, p + ROUND, q, q, p + ROUND, q + ROUND];
        faces.push(...(side > 0 ? quad : quad.reverse()));
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

/** The open cube: twelve beams with their edges taken off, and a knee in every corner. Its underside is y = 0. */
function cube() {
  const [b, c] = [BEAM / 2, 0.045];
  const cross = new T.Shape(
    [
      [-b + c, -b],
      [b - c, -b],
      [b, -b + c],
      [b, b - c],
      [b - c, b],
      [-b + c, b],
      [-b, b - c],
      [-b, -b + c],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  const at = CUBE / 2 - b;
  const knee = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.34, 0), new T.Vector2(0, 0.34)]);
  const parts = [];
  // the beams that run along z, then the same turned to run along x and y
  const ways = [
    new T.Matrix4(),
    new T.Matrix4().makeRotationY(Math.PI / 2),
    new T.Matrix4().makeRotationX(Math.PI / 2),
  ];
  for (const [w, way] of ways.entries())
    for (const x of [-at, at])
      for (const y of [-at, at]) {
        // the upright ones run between the others
        const long = w === 2 ? CUBE - 2 * BEAM + 0.02 : w === 1 ? CUBE - 2 * BEAM + 0.02 : CUBE;
        parts.push(
          new T.ExtrudeGeometry(cross, { depth: long, bevelEnabled: false })
            .translate(x, y, -long / 2)
            .applyMatrix4(way),
        );
        if (w === 2) continue;
        for (const end of [-1, 1])
          parts.push(
            new T.ExtrudeGeometry(knee, { depth: 0.16, bevelEnabled: false })
              .translate(0, 0, -0.08)
              .scale(1, y > 0 ? -1 : 1, 1)
              .rotateY((end * Math.PI) / 2)
              .translate(x, y - Math.sign(y) * (b - 0.01), end * (CUBE / 2 - BEAM + 0.01))
              .applyMatrix4(way),
          );
      }
  return merged(parts).translate(0, CUBE / 2, 0);
}

function merged(parts) {
  const g = new T.BufferGeometry();
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  for (const [name, size] of /** @type {[string, number][]} */ ([
    ["position", 3],
    ["normal", 3],
    ["uv", 2],
  ]))
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(
        flat.flatMap((p) => [...p.attributes[name].array]),
        size,
      ),
    );
  return g;
}

export function mooring({ scene, house, solid, skin, pic, rope, strand, vec, look, SHARED, night }) {
  const rnd = steady(41);
  Object.assign(look, {
    shell: ["concrete", 3.2, 0xa9a892, 0xe9e6dd],
    chain: ["steel", 0.9, 0x6d6157, 0x4a4039],
    cast: ["concrete", 0.5, 0xc9c6b2, 0xd9b6a8],
    rock: ["concrete", 0.8, 0xbdb19a, 0xb9ad98],
  });
  // the cubes stay with the ground and the lines run between them and the house, in the house's own axes at rest
  const ground = new T.Group();
  const lines = new T.Group();
  scene.add(ground, lines);
  const bed = new T.Mesh(
    new T.CircleGeometry(90, 64).rotateX(-Math.PI / 2).translate(0, SAND, 0),
    new T.ShaderMaterial({
      uniforms: { un: SHARED.n, ud: SHARED.d, t: SHARED.t, night, water: SHARED.water },
      vertexShader: groundVertex,
      fragmentShader: groundFragment({ lines: LINES, far: FAR }),
    }),
  );
  ground.add(bed);

  const edges = [];
  const eyes = [];
  const stones = [];
  const corals = { "d112_coral-3": [], "d113_coral-2": [], "d114_coral-1": [] };
  const kinds = Object.keys(corals);
  const cast = skin("cast");
  const shape = cube();
  for (let i = 0; i < LINES; i++) {
    const a = angleOf(i);
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const out = (r, y) => vec(cos * r, y, sin * r);
    // round the bollard's foot, over the deck's edge and down the fender
    rope([out(6.49, 0.36), out(6.66, 0.1), out(6.85, -0.16), out(EDGE.r, EDGE.y)], ROPE);
    edges.push(out(EDGE.r, EDGE.y));
    eyes.push(out(EYE.r, EYE.y));

    const at = new T.Matrix4().makeRotationY(-a).setPosition(out(FAR, FOOT));
    solid(shape, cast, ground).applyMatrix4(at);
    solid(new T.TorusGeometry(0.12, 0.032, 8, 20).rotateY(-a), "chain", ground).position.copy(eyes[i]);
    // coral on the beams, thickest on top: crossed cut-outs, each standing out from the face it grew on
    const half = CUBE / 2;
    for (let j = 0; j < 17; j++) {
      const face = Math.floor(rnd() * 4);
      const along = (rnd() - 0.5) * (CUBE - 0.3);
      const top = j < 9;
      const upright = !top && j < 14;
      // on the front face, then turned to one of the four
      const foot = top
        ? vec(along, CUBE - 0.02, half - BEAM * (0.2 + 0.6 * rnd()))
        : upright
          ? vec((half - BEAM / 2) * Math.sign(along), 0.7 + 1.2 * rnd(), half - 0.02)
          : vec(along, CUBE - BEAM * 0.6, half - 0.02);
      if (top && face === 2 && Math.abs(along) < 0.35) continue; // clear of the ring
      const lean = vec((rnd() - 0.5) * 0.6, top ? 1 : 0.55, top ? 0.25 * rnd() : 1).normalize();
      const across = vec(1, 0, 0).addScaledVector(lean, -lean.x).normalize();
      const high = (top ? 0.42 : 0.32) + 0.42 * rnd();
      const list = corals[kinds[Math.floor(rnd() * 3)]];
      const quarter = new T.Matrix4().makeRotationY((face * Math.PI) / 2 + Math.PI / 2);
      for (const flat of [across, vec().crossVectors(lean, across)])
        list.push(
          new T.PlaneGeometry(high, high)
            .rotateZ(Math.PI / 2)
            .applyMatrix4(
              new T.Matrix4()
                .makeBasis(flat, lean, vec().crossVectors(flat, lean))
                .setPosition(foot.clone().addScaledVector(lean, high * 0.45)),
            )
            .applyMatrix4(quarter)
            .applyMatrix4(at),
        );
    }
  }
  // ---- lumps of old reef between the cubes, with coral on them
  const lumps = [];
  for (let i = 0; i < 26; i++) {
    const a = angleOf(Math.floor(rnd() * LINES)) + (0.3 + 0.18 * rnd()) * (rnd() > 0.5 ? 1 : -1);
    const r = 8.6 + 9 * rnd();
    const size = 0.35 + 0.65 * rnd() ** 2;
    const lump = new T.IcosahedronGeometry(size, 3);
    const p = lump.attributes.position;
    const own = rnd() * 9;
    for (let j = 0; j < p.count; j++) {
      const [x, y, z] = [p.getX(j) / size, p.getY(j) / size, p.getZ(j) / size];
      const out =
        1 +
        0.2 * Math.sin(3.1 * x + own) * Math.sin(2.7 * z - own) +
        0.09 * Math.sin(7 * y + 5 * x + own) * Math.sin(6 * z);
      p.setXYZ(j, x * size * out * 1.25, y * size * out * 0.72, z * size * out);
    }
    lump.computeVertexNormals();
    const spot = vec(Math.cos(a) * r, SAND + size * 0.22, Math.sin(a) * r);
    lumps.push(lump.translate(spot.x, spot.y, spot.z));
    stones.push({ x: spot.x, z: spot.z, size });
    for (let j = 0; j < 3; j++) {
      const high = size * (0.7 + 0.5 * rnd());
      const turn = rnd() * Math.PI;
      const foot = vec(spot.x + (rnd() - 0.5) * size, spot.y + size * 0.6 + high * 0.38, spot.z + (rnd() - 0.5) * size);
      for (const q of [0, Math.PI / 2])
        corals[kinds[Math.floor(rnd() * 3)]].push(
          new T.PlaneGeometry(high, high)
            .rotateZ(Math.PI / 2)
            .rotateY(turn + q)
            .translate(foot.x, foot.y, foot.z),
        );
    }
  }
  solid(merged(lumps), "rock", ground);
  for (const [file, list] of Object.entries(corals)) {
    if (!list.length) continue;
    const mesh = pic(file, 1, 1, ground, { lit: 1, sunk: true });
    mesh.geometry = merged(list);
  }

  // ---- the lines: beads a set way apart. A bead goes on as it went, less what the water takes, and sinks
  const reach = LONG;
  const gap = reach / (NODES - 1);
  const isChain = (j) => j >= NODES - CHAIN;
  const beads = edges.map((from, i) =>
    Array.from({ length: NODES }, (_, j) => {
      const p = from.clone().lerp(eyes[i], j / (NODES - 1));
      return { p, was: p.clone(), flow: vec() }; // flow: what the water does there
    }),
  );
  const [go, place] = [vec(), vec()];
  // a pull at one end of a tight line is felt along all of it at once, so its stretches are worked out together: each
  // shares a bead with the next, which makes a row of sums that is solved in one pass there and one back
  const ways = Array.from({ length: NODES - 1 }, () => vec());
  const [over, next, pull] = [0, 0, 0].map(() => new Float64Array(NODES));
  function tighten(line) {
    for (let round = 0; round < 3; round++) {
      let any = false;
      for (let j = 0; j < NODES - 1; j++) {
        const way = ways[j].subVectors(line[j + 1].p, line[j].p);
        const long = way.length();
        way.divideScalar(long || 1);
        over[j] = Math.max(0, long - gap); // a rope pulls, it never pushes
        any ||= over[j] > 1e-5;
      }
      if (!any) return;
      for (let j = 0; j < NODES - 1; j++) {
        const tied = j && over[j] && over[j - 1] ? -EASE[j] * ways[j].dot(ways[j - 1]) : 0;
        const own = over[j] ? EASE[j] + EASE[j + 1] : 1;
        const rest = own - tied * (j ? next[j - 1] : 0);
        const ahead = j < NODES - 2 && over[j] && over[j + 1] ? -EASE[j + 1] * ways[j].dot(ways[j + 1]) : 0;
        next[j] = ahead / rest;
        pull[j] = (over[j] - tied * (j ? pull[j - 1] : 0)) / rest;
      }
      for (let j = NODES - 3; j >= 0; j--) pull[j] -= next[j] * pull[j + 1];
      for (let j = 0; j < NODES - 1; j++) {
        if (pull[j] <= 0) continue;
        line[j].p.addScaledVector(ways[j], pull[j] * EASE[j]);
        line[j + 1].p.addScaledVector(ways[j], -pull[j] * EASE[j + 1]);
      }
    }
  }
  function swing(time, turn, back, tide, fresh = true) {
    beads.forEach((line, i) => {
      line.forEach(({ p, was, flow }, j) => {
        if (j === 0 || j === NODES - 1) return;
        const k = isChain(j) ? "chain" : "rope";
        go.subVectors(p, was);
        was.copy(p);
        if (fresh) current(place.copy(p).applyQuaternion(turn), time, flow).applyQuaternion(back).multiplyScalar(STEP);
        go.lerp(flow, 1 - Math.exp(-DRAG[k] * STEP));
        p.add(go);
        p.y -= PULL[k] * STEP * STEP;
      });
      line[0].p.copy(edges[i]).applyMatrix4(atRest);
      line[NODES - 1].p.copy(eyes[i]).y -= tide;
      tighten(line);
      for (const { p } of line) p.y = Math.max(p.y, SAND + 0.05 - tide); // it lies on the sand
    });
  }

  // ---- how they are drawn: one tube for all the ropes, and copies of a link and of a shell
  const ropeEnd = NODES - CHAIN;
  const RINGS = (ropeEnd - 1) * 3 + 1;
  const around = RINGS * (SIDES + 1);
  const tube = new T.BufferGeometry();
  const [spots, normals] = [0, 0].map(() => new T.BufferAttribute(new Float32Array(LINES * around * 3), 3));
  const lay = new Float32Array(LINES * around * 2);
  const faces = [];
  for (let i = 0; i < LINES; i++)
    for (let r = 0; r < RINGS; r++)
      for (let s = 0; s <= SIDES; s++) {
        const n = i * around + r * (SIDES + 1) + s;
        lay.set([(r / 3) * gap, s / SIDES], n * 2);
        if (r < RINGS - 1 && s < SIDES) faces.push(n, n + 1, n + SIDES + 1, n + 1, n + SIDES + 2, n + SIDES + 1);
      }
  for (const b of [spots, normals]) b.setUsage(T.DynamicDrawUsage);
  tube.setAttribute("position", spots);
  tube.setAttribute("normal", normals);
  tube.setAttribute("rope", new T.BufferAttribute(lay, 2));
  tube.setIndex(faces);
  solid(tube, strand, lines).frustumCulled = false;

  const many = (g, kind, count) => {
    const mesh = new T.InstancedMesh(g, forCopies(skin(kind)), count);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    lines.add(mesh);
    return mesh;
  };
  const each = Math.floor(((CHAIN + 0.4) * gap) / LINK);
  const links = many(new T.TorusGeometry(0.052, 0.019, 6, 12).scale(1, 2.05, 1), "chain", LINES * each);
  // oysters in clumps of three below the water, the older and bigger ones lower down
  const shells = [];
  for (let i = 0; i < LINES; i++)
    for (let c = 0; c < 9; c++)
      for (let s = 0; s < 3; s++)
        shells.push({
          i,
          at: 3.6 + c * 1.42 + (rnd() - 0.5) * 0.5,
          turn: (s / 3) * Math.PI * 2 + c * 1.1 + rnd() * 0.7,
          size: (0.17 + 0.012 * c) * (0.75 + 0.5 * rnd()),
          open: 0.35 + 0.5 * rnd(),
        });
  const grown = many(oyster(rnd), "shell", shells.length);

  const curves = beads.map((line) => new T.CatmullRomCurve3(line.map(({ p }) => p)));
  const [p, along, side, up, lean] = [vec(), vec(), vec(), vec(), vec()];
  const m = new T.Matrix4();
  // which way the line runs there, and two ways square to it that never flip
  const frame = (i, u) => {
    curves[i].getPoint(u, p);
    curves[i].getTangent(u, along);
    side.set(-Math.sin(angleOf(i)), 0, Math.cos(angleOf(i)));
    up.crossVectors(side, along).normalize();
    side.crossVectors(along, up);
  };
  function draw() {
    for (let i = 0; i < LINES; i++) {
      for (let r = 0; r < RINGS; r++) {
        frame(i, r / 3 / (NODES - 1));
        for (let s = 0; s <= SIDES; s++) {
          const [c, d] = [Math.cos((s / SIDES) * Math.PI * 2), Math.sin((s / SIDES) * Math.PI * 2)];
          const n = i * around + r * (SIDES + 1) + s;
          const [nx, ny, nz] = [side.x * c + up.x * d, side.y * c + up.y * d, side.z * c + up.z * d];
          normals.setXYZ(n, nx, ny, nz);
          spots.setXYZ(n, p.x + nx * ROPE, p.y + ny * ROPE, p.z + nz * ROPE);
        }
      }
      for (let k = 0; k < each; k++) {
        frame(i, 1 - ((k + 0.4) * LINK) / reach);
        // every other link stands across the one before
        m.makeBasis(k % 2 ? side : up, along, k % 2 ? up : side);
        if (k % 2) m.scale(place.set(1, 1, -1));
        links.setMatrixAt(i * each + k, m.setPosition(p));
      }
    }
    shells.forEach(({ i, at, turn, size, open }, n) => {
      frame(i, at / (NODES - 1));
      // lashed by the hinge, it hangs down and a little out from the rope
      lean.copy(side).multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn));
      p.addScaledVector(lean, ROPE * 0.7);
      up.set(-lean.x * open, 1, -lean.z * open).normalize();
      side.crossVectors(up, lean).normalize();
      lean.crossVectors(side, up);
      m.makeBasis(side, up, lean).scale(place.setScalar(size));
      grown.setMatrixAt(n, m.setPosition(p));
    });
    for (const b of [spots, normals, links.instanceMatrix, grown.instanceMatrix]) b.needsUpdate = true;
  }

  const atRest = new T.Matrix4(); // the house's lean and rise, seen in its own axes at rest
  const back = new T.Quaternion();
  const none = new T.Matrix4();
  let left = 0;
  let settled = false;
  /** Once a frame: how the house is turned at rest, and how far the tide is up. */
  const tether = (time, dt, turn, tide) => {
    back.copy(turn).invert();
    house.updateMatrix();
    atRest.multiplyMatrices(none.makeRotationFromQuaternion(back), house.matrix);
    if (!settled) {
      ground.quaternion.copy(turn);
      lines.quaternion.copy(turn);
      for (let i = 0; i < 500; i++) swing(0, turn, back, tide, i % 10 === 0); // the water stands still meanwhile
      draw();
      settled = true;
    }
    ground.position.y = -tide;
    if (!dt) return;
    left = Math.min(left + dt, STEP * 4);
    for (; left >= STEP; left -= STEP) swing(time, turn, back, tide);
    draw();
  };
  /** Whether something stands here already: a cube, or a lump of reef. */
  const clear = (x, z) =>
    stones.some((s) => Math.hypot(x - s.x, z - s.z) < s.size * 0.9) ||
    Array.from({ length: LINES }, (_, i) => angleOf(i)).some(
      (a) => Math.hypot(x - Math.cos(a) * FAR, z - Math.sin(a) * FAR) < CUBE * 0.72,
    );
  return { tether, bottom: { ground, sand: SAND, clear } };
}
