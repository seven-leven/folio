/**
 * What lives on the lagoon's bed and in the water over it: seagrass, garden eels, a stingray, bubbles, drifting specks
 * and the sun's shafts. All of it is drawn here, in the drawing's own muted colours; none of it is on the boards. The
 * grass keeps to beds with bare sand between, as in the lagoon, and stays out from under the house, where it is dark.
 */
import * as T from "three";
import { WATERLINE } from "../measures.js";
import { steady } from "../../kit/chance.js";
import {
  algaeFragment,
  algaeVertex,
  bladeFragment,
  bladeVertex,
  bubbleFragment,
  bubbleVertex,
  rayFragment,
  rayVertex,
  shaftFragment,
  shaftVertex,
} from "../shaders/seabed.js";

const GRASS = [0x8fa86a, 0x7a9a62, 0xa6b678, 0x6c8f68, 0xb0b67c].map((c) => new T.Color(c));
const EEL = new T.Color(0xcdc3a4);

/** Many copies of one shape, each with its own numbers. */
function copies(shape, count, numbers) {
  const g = new T.InstancedBufferGeometry();
  g.index = shape.index;
  for (const k of ["position", "uv"]) if (shape.attributes[k]) g.setAttribute(k, shape.attributes[k]);
  for (const [k, list] of Object.entries(numbers))
    g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(list), list.length / count));
  g.instanceCount = count;
  return g;
}

/**
 * `ground` lies on the bed round the house, its sand at `sand`; `floor` is the ground cut in section, always turned to
 * the viewer, its sand at `bed(x)`; `sea` stays put as the floor goes up and down. `clear` says where nothing may grow.
 */
export function seabed({ ground, sand, clear, sea, floor, bed, wake, SHARED, night }) {
  const rnd = steady(977);
  const uniforms = (slack) => ({
    un: SHARED.n,
    ud: SHARED.d,
    t: SHARED.t,
    night,
    slack: { value: slack },
  });
  const put = (into, geometry, vertexShader, fragmentShader, slack, more = {}, own = {}) => {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { ...uniforms(slack), ...own },
        vertexShader,
        fragmentShader,
        ...more,
      }),
    );
    mesh.frustumCulled = false;
    into.add(mesh);
    return mesh;
  };

  // ---- blades: grass in beds, and garden eels in two colonies
  const blade = new T.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  function grow(into, marks, slack) {
    put(
      into,
      copies(blade, marks.length, {
        at: marks.flatMap((m) => [...m.at, m.turn]),
        kind: marks.flatMap((m) => [m.tall, m.wide, rnd(), m.curl]),
        paint: marks.flatMap((m) => m.colour.toArray()),
      }),
      bladeVertex,
      bladeFragment,
      slack,
    );
  }
  const tuft = (x, y, z, tall) => ({
    at: [x, y - 0.03, z],
    turn: rnd() * Math.PI,
    tall: tall * (0.6 + 0.7 * rnd()),
    wide: 0.05 + 0.04 * rnd(),
    curl: 0.1 + 0.45 * rnd(),
    colour: GRASS[Math.floor(rnd() * GRASS.length)],
  });
  const eel = (x, y, z) => ({
    at: [x, y - 0.03, z],
    turn: rnd() * 0.5,
    tall: 0.4 + 0.25 * rnd(),
    wide: 0.038,
    curl: -1,
    colour: EEL,
  });
  const beds = (x, z) => Math.sin(x * 0.42 + 1.3) * Math.sin(z * 0.37 + 0.4) + 0.45 * Math.sin(x * 0.9 - z * 0.7);
  const field = [];
  for (let i = 0; i < 26000 && field.length < 6200; i++) {
    const [r, a] = [6 + 19 * Math.sqrt(rnd()), rnd() * Math.PI * 2];
    const [x, z] = [r * Math.cos(a), r * Math.sin(a)];
    const thick = beds(x, z) - 0.12;
    if (thick < rnd() * 0.4 || clear(x, z)) continue;
    field.push(tuft(x, sand, z, 0.42 + 0.35 * Math.min(1, thick)));
  }
  for (const [x, z] of [
    [-9.5, 3.5],
    [3.5, -10],
  ])
    for (let i = 0; i < 16; i++) field.push(eel(x + 2.4 * (rnd() - 0.5), sand, z + 2.4 * (rnd() - 0.5)));
  grow(ground, field, 0);
  const front = [];
  for (let i = 0; i < 900; i++) {
    const x = (rnd() - 0.5) * 64;
    if (Math.sin(x * 0.61 + 0.8) + 0.5 * Math.sin(x * 1.7) < 0.25 + 0.5 * rnd()) continue;
    front.push(tuft(x, bed(x), 0.03 + 0.05 * rnd(), 0.5));
  }
  for (let i = 0; i < 9; i++) {
    const x = -2.6 + 0.42 * i + 0.2 * rnd();
    front.push(eel(x, bed(x), 0.05));
  }
  grow(floor, front, 0.3);

  // ---- bubbles in strings, from the grass and the frames, and specks everywhere
  const clean = { transparent: true, depthWrite: false };
  const square = new T.PlaneGeometry(1, 1);
  function rise(into, marks, slack, order) {
    put(
      into,
      copies(square, marks.length, {
        at: marks.flatMap((m) => m.at),
        kind: marks.flatMap((m) => m.kind),
      }),
      bubbleVertex,
      bubbleFragment,
      slack,
      clean,
    ).renderOrder = order;
  }
  const string = (x, y, z, many) =>
    Array.from({ length: many }, () => ({
      at: [x + 0.2 * (rnd() - 0.5), y, z + 0.03 * rnd(), WATERLINE - 0.12 - y],
      kind: [0.07 + 0.13 * rnd() ** 2, 0.32 + 0.06 * rnd(), rnd(), 0],
    }));
  const speck = (x, y, z) => ({ at: [x, y, z, 1], kind: [0.025 + 0.03 * rnd(), 0, rnd(), 1] });
  const wild = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.3;
    const r = 9 + 6 * rnd();
    wild.push(...string(r * Math.cos(a), sand + 0.2, r * Math.sin(a), 9));
  }
  for (let i = 0; i < 160; i++) {
    const [r, a] = [7.5 + 12 * rnd(), rnd() * Math.PI * 2];
    wild.push(speck(r * Math.cos(a), sand + 0.4 + 3.6 * rnd(), r * Math.sin(a)));
  }
  rise(ground, wild, 0, 7);
  const near = [-14.2, -11.3, -8.4, 7.9, 10.6, 15.1].flatMap((x, i) => string(x, -5.2, 0.05, 10 + (i % 3) * 4));
  rise(sea, near, 0.3, 11);

  // ---- algae that glow at night: through the water round the house, and near the cut, where the shark swims
  const algae = (into, spots, stirred, slack) => {
    const g = copies(square, spots.length, {
      at: spots.flatMap(([x, y, z]) => [x, y, z, (y - sand) / (WATERLINE - sand)]),
      kind: spots.flatMap(() => [0.1 + 0.13 * rnd() ** 2, 0, rnd(), 0]),
    });
    const more = { ...clean, blending: T.AdditiveBlending };
    put(into, g, algaeVertex, algaeFragment, slack, more, { wake, stirred: { value: stirred } }).renderOrder = 12;
  };
  const between = (from, to) => from + (to - from) * rnd();
  algae(
    ground,
    Array.from({ length: 2600 }, () => {
      const [r, a] = [6.7 + 11 * rnd() ** 1.4, rnd() * Math.PI * 2];
      return [r * Math.cos(a), between(sand + 0.2, WATERLINE - 0.1), r * Math.sin(a)];
    }),
    0,
    0,
  );
  algae(
    sea,
    Array.from({ length: 1500 }, () => [between(-20, 20), between(-5.4, WATERLINE - 0.1), 0.05]),
    1,
    0.3,
  );

  // ---- the sun's shafts
  const shafts = Array.from({ length: 13 }, (_, i) => [
    -19 + i * 3.2 + rnd(),
    WATERLINE - 0.04,
    0.5 + 1.1 * rnd(),
    rnd(),
  ]);
  put(sea, copies(square, shafts.length, { at: shafts.flat() }), shaftVertex, shaftFragment, 0, {
    ...clean,
    blending: T.AdditiveBlending,
  }).renderOrder = 5;

  // ---- the stingray: a rounded kite of a body, and a tail. Like the shark it goes round in front of the viewer
  const body = new T.PlaneGeometry(2, 2, 18, 18).rotateX(-Math.PI / 2);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i), p.getZ(i)];
    const wide = Math.max(0, 1 - Math.abs(v - 0.12) ** 1.6 / (v > 0.12 ? 0.82 : 1.25)) ** 0.8;
    const x = u * wide * 0.72;
    p.setXYZ(i, x, 0.1 * (1 - u * u) * wide * (1 - 0.4 * v * v), v * 0.62);
  }
  const tail = new T.PlaneGeometry(1, 1, 1, 10).rotateX(-Math.PI / 2);
  const q = tail.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const v = q.getZ(i) + 0.5; // from its tip to the body
    q.setXYZ(i, q.getX(i) * (0.012 + 0.05 * v * v), 0.03, -1.75 + 1.25 * v);
  }
  for (const g of [body, tail]) {
    const moved = new T.Group();
    moved.position.y = sand;
    sea.add(moved);
    put(moved, g, rayVertex, rayFragment, 0);
  }
}
