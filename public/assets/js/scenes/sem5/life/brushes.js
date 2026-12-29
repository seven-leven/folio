/**
 * Brush strokes that live. The drawings' fish, corals and footprints were painted with stamp brushes, so here they
 * are strokes again: one tip placed many times along a path, each with its own size, colour and turn. The fish
 * school and the birds flock by the rules in flock.js; corals sway one by one; footprints
 * land in step. The sea bed they grow on is here too. The tips are the drawings' own brushes, except the fish
 * and bird, redrawn from the painted schools and flock.
 */
import * as T from "three";
import { LEVEL } from "../context/pontoon.js";
import { SWELL } from "../shaders/pontoon.js";
import { flock } from "./flock.js";
import {
  strokeVertex,
  strokeFragment,
  sandVertex,
  sandFragment,
  coralSway,
  walkAhead,
  fishSwim,
  birdFly,
  footstepVertex,
  footstepFragment,
} from "../shaders/brushes.js";

const [FOOT, CORAL] = [0, 2];
const [BIRD, FISH] = [3, 4];
const lin = (hex) => new T.Color(hex);
const REEF = [0x8a6f85, 0x6b5274, 0x86506f, 0x5c4250, 0x5f6a62, 0x7d9670, 0x6e7289, 0x8c5a63].map(lin);

/** The top of the sand across the picture. */
const bed = (x) => -5.72 + 0.34 * Math.sin(x * 0.21 + 0.6) + 0.15 * Math.sin(x * 0.53 + 2) + 0.05 * Math.sin(x * 1.7);

export function brushes({ far, sea, card, plan, scene, SHARED, tex, night, rnd, hullR, walks, wake }) {
  const tip = tex("brush", false);

  /** Many copies of one tip in one draw. `marks`: at, size, tile, turn, colour, opacity, own number. */
  function stroke(
    marks,
    group,
    { vertex, fragment = "", head = "", above = "", order, cut = false, depth = true, heading = false, uniforms = {} },
  ) {
    const geometry = new T.InstancedBufferGeometry();
    const flat = new T.PlaneGeometry(1, 1, 5, 5);
    geometry.setIndex(flat.index);
    geometry.setAttribute("position", flat.attributes.position);
    geometry.setAttribute("uv", flat.attributes.uv);
    const fill = (n, f) => new T.InstancedBufferAttribute(new Float32Array(marks.flatMap(f)), n);
    const at = fill(4, (m) => [...m.at, m.turn ?? 0]);
    at.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute("at", at);
    geometry.setAttribute(
      "size",
      fill(4, (m) => [...m.size, m.tile, m.own ?? 0]),
    );
    geometry.setAttribute(
      "paint",
      fill(4, (m) => [m.colour.r, m.colour.g, m.colour.b, m.op ?? 1]),
    );
    const way = new T.InstancedBufferAttribute(new Float32Array(marks.length * 3).fill(1), 3);
    if (heading) {
      way.setUsage(T.DynamicDrawUsage);
      geometry.setAttribute("way", way);
    }
    geometry.instanceCount = marks.length;
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: depth,
        side: T.DoubleSide,
        polygonOffset: cut,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -4,
        uniforms: { t: SHARED.t, un: SHARED.n, ud: SHARED.d, night, tip: { value: tip }, wake, ...uniforms },
        vertexShader: strokeVertex({ heading, above, vertex }),
        fragmentShader: strokeFragment({ head, cut, fragment }),
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return { mesh, at, way };
  }

  // ---- the sea bed: a pale bank behind, and in front the ground cut in section: loose sand, coral
  // rubble, shelly sand, then coral stone, with a pen line between
  const sand = (z, order, far) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(150, 14).translate(0, -10.6, 0),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: !far, // hides what is buried in it
        uniforms: { t: SHARED.t, water: { value: tex("water") } },
        vertexShader: sandVertex,
        fragmentShader: sandFragment({ far }),
      }),
    );
    mesh.position.z = z;
    mesh.renderOrder = order;
    return mesh;
  };
  const floor = new T.Group();
  sea.add(floor);
  floor.add(sand(0.012, 9, true), sand(0.02, 9.4, false));

  // ---- corals along it, in clumps with sand between, swaying, and leaning away as the shark goes by
  const sway = coralSway;
  const reef = [];
  for (const [count, low, high, sink, pale] of [
    [58, 1.3, 2.5, 0.05, 0.42],
    [86, 0.6, 1.5, 0.45, 0],
  ])
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.8 * rnd()) / count - 0.5) * 74;
      const thick = 0.5 + 0.5 * Math.sin(x * 0.55 + 1.2) * Math.sin(x * 0.23 + (pale ? 2 : 0.4));
      const roll = [rnd(), rnd(), rnd(), rnd()];
      if (roll[0] > 0.25 + thick) continue;
      const h = (low + (high - low) * roll[1] ** 1.6) * (0.65 + 0.5 * thick);
      reef.push({
        at: [x, bed(x) - sink * roll[2] - 0.08, 0.03 + reef.length * 0.0001],
        size: [h * 1.45 * (roll[3] > 0.5 ? 1 : -1), h * 1.45], // the tip fills two thirds of its square
        tile: CORAL,
        turn: (roll[2] - 0.5) * 0.35,
        colour: REEF[Math.floor(roll[3] * 7.99)].clone().lerp(lin(0x5f7f98), pale),
        op: pale ? 0.75 : 0.93,
        own: roll[1] * 6.3,
      });
    }
  stroke(reef, floor, { vertex: sway, order: 10 });
  // and the stroke of coral that hugs the hull where it is cut
  const skirt = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const y = -1.5 - 1.42 * (i / 12) ** 0.62;
      const [x, x2] = [hullR(y), hullR(Math.min(-0.1, y + 0.12))];
      const turn = Math.atan2(-side * 0.12, x - x2); // square to the hull
      const h = 0.34 + 0.4 * rnd();
      skirt.push({
        at: [side * (x - 0.04), y, 0.02],
        size: [h * 1.45, h * 1.45],
        tile: CORAL,
        turn: turn + (rnd() - 0.5) * 0.4,
        colour: REEF[(i * 5 + (side > 0 ? 2 : 0)) % 8],
        op: 0.9,
        own: rnd() * 6.3,
      });
    }
  const onHull = { value: 0 };
  stroke(skirt, card, {
    vertex: sway,
    order: 6.5,
    head: "uniform float on;",
    fragment: "k*=on;",
    uniforms: { on: onHull },
  }); // drawn with the section

  // ---- schools and the flock: boids, each drawn along its own heading, so a turn shows as a turn
  const AHEAD = walkAhead;
  let lift = 0;
  const schools = [
    {
      n: 74,
      gap: 0.4,
      cruise: 0.85,
      size: 0.27,
      round: { x: -7.2, y: -3.9, z: -0.9, a: 5.4, b: 1.5, rise: 0.45, from: 2.2 },
    },
    {
      n: 62,
      gap: 0.38,
      cruise: 0.8,
      way: -1,
      size: 0.25,
      round: { x: 7.6, y: -3.7, z: -0.9, a: 4.8, b: 1.5, rise: 0.5, from: 0.9 },
    },
    {
      n: 40,
      gap: 0.36,
      cruise: 0.7,
      size: 0.23,
      round: { x: 0.5, y: -4.7, z: -2.2, a: 11, b: 1.2, rise: 0.2, from: 4.4 },
    },
  ];
  const fish = schools.flatMap((s) =>
    Array.from({ length: s.n }, () => ({
      at: [0, 0, 0],
      size: Array(2).fill(s.size * (0.88 + 0.24 * rnd())),
      tile: FISH + Math.floor(rnd() * 3.99),
      colour: lin(0xf3efe2),
      op: 0.94,
      own: rnd() * 6.3,
    })),
  );
  const swim = stroke(fish, sea, {
    order: 11,
    heading: true,
    // the tail beats, faster when it hurries; those further back are paler
    vertex: fishSwim({ AHEAD }),
  });
  const school = flock(schools, rnd, (q, dt) => {
    // under the hull they stay below it, and nobody swims into the sand
    const x = Math.abs(q.x);
    const top = -3.4 + 1.8 * T.MathUtils.smoothstep(x, 5.8, 8.6) + lift * 0.2;
    const low = bed(q.x) + 0.28 + lift * 0.17;
    if (q.y > top - 0.25) q.vy -= (q.y - top + 0.25) * 14 * dt;
    if (q.y < low + 0.25) q.vy += (low + 0.25 - q.y) * 14 * dt;
    q.y = Math.max(low, Math.min(top, q.y));
    q.z = Math.max(-4, Math.min(0.9, q.z));
  });
  const flocks = [
    { n: 38, gap: 1.35, cruise: 2.8, size: 1.15, round: { x: -2, y: 12, z: -17, a: 15, b: 5, rise: 1, from: 2.3 } },
  ];
  const birds = Array.from({ length: flocks[0].n }, () => ({
    at: [0, 0, 0],
    size: Array(2).fill(flocks[0].size * (0.85 + 0.3 * rnd())),
    tile: BIRD,
    colour: lin(0xf6f3e8),
    op: 0.95,
    own: rnd() * 6.3,
  }));
  const fly = stroke(birds, far, {
    order: 5,
    heading: true,
    // wings beat in bursts with a glide between, up past the back and down past the belly
    vertex: birdFly({ AHEAD }),
  });
  const soar = flock(flocks, rnd);

  // ---- footprints: a few people walking, each print landing in turn and fading behind them
  const prints = { deck: [], path: [] };
  const lengths = [];
  function walker(curve, into, y, { pace = 0.6, wide = 0.1, colour = 0xf6efdf } = {}) {
    const long = curve.getLength();
    const count = Math.floor(long / pace);
    const who = lengths.push(long) - 1;
    for (let i = 0; i < count; i++) {
      const point = curve.getPointAt(i / count);
      const along = curve.getTangentAt(i / count);
      const s = i % 2 ? 1 : -1;
      into.push({
        at: [point.x - along.z * wide * s, y ?? point.y, point.z + along.x * wide * s],
        turn: Math.atan2(-along.x, -along.z),
        size: [0.31, 0.31],
        tile: FOOT + (i % 2),
        colour: lin(colour),
        own: who + i / count,
      });
    }
  }
  const round = (r, from, to, squash = 1) =>
    new T.CatmullRomCurve3(
      Array.from({ length: 24 }, (_, i) => {
        const a = from + ((to - from) * i) / 23;
        const R = r + 0.16 * Math.sin(i * 1.3);
        return new T.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R * squash);
      }),
    );
  walker(round(5.45, 0.4, 5.6), prints.deck, 0.03);
  walker(round(4.75, 6.4, 2.6), prints.deck, 0.03);
  walker(round(1.5, 0.2, 5.9), prints.deck, 0.03);
  walker(round(1.75, 6, 0.4), prints.deck, 2.96);
  walker(round(1.3, 0.3, 5.8), prints.deck, 6.03);
  for (const c of walks) {
    walker(c, prints.path, LEVEL + 0.03, { wide: 0.12 });
    walker(
      new T.CatmullRomCurve3(
        c.points.map((p, i) => p.clone().add(new T.Vector3(0.45 * Math.sin(i * 2), 0, 0.4))).reverse(),
      ),
      prints.path,
      LEVEL + 0.03,
      { wide: 0.12 },
    ); // prettier-ignore
  }
  const step = {
    head: `uniform float len[${lengths.length}];`,
    cut: true,
    order: 3,
    vertex: footstepVertex,
    fragment: footstepFragment,
    uniforms: { len: { value: lengths } },
  };
  for (const [marks, group] of [
    [prints.deck, plan],
    [prints.path, scene],
  ]) {
    // those on the paths ride with them
    const rides = { ...step, above: SWELL, vertex: `${step.vertex}p.y+=swell(at.xz);` };
    stroke(marks, group, group === scene ? rides : step);
  }

  /** Once a frame: time, the step, how far the cut is in front of the middle, how much of the section shows, the tide. */
  const alive = (t, dt, deep, shown, tide) => {
    floor.position.y = -tide + deep * 0.17;
    onHull.value = shown;
    lift = deep;
    school(t, dt, swim.at, swim.way, wake.value);
    soar(t, dt, fly.at, fly.way);
  };
  return { alive, floor, bed };
}
