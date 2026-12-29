/** What lives in it: cut-outs, people, birds, fish (pieces in life/). */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { breeze, gustAt } from "./background/breeze.js";
import { RIM } from "./design/hull.js";
import { brushes } from "./life/brushes.js";
import { kite as flyingKite } from "./life/kite.js";
import { seabed } from "./life/seabed.js";
import { cranes } from "./life/crane.js";
import { shark } from "./life/shark.js";
import { WATERLINE } from "./measures.js";
import { steady } from "../kit/chance.js";

/**
 * Cut-outs, where the drawing has them
 * @param {Made} made
 */
export function cutOuts({ card, far, cut, inside }) {
  ["shirt", "clothes", "box1", "box2", "bollards", "heron"].forEach((n, i) =>
    cut(n, card, { z: -0.12 + i * 0.004, fade: true }),
  );
  ["plants"].forEach((n) => cut(n, card, { z: -0.05, fade: true, order: 6 }));
  const ppl = ["p-living", "p-deck", "p-hull"].map((n) => cut(n, card, { z: -0.03, fade: true, order: 7, op: 0.95 }));
  ppl[2].position.y -= 0.55; // on the hull's floor, clear of the names on the wall
  ppl[2].position.x = -2.95;
  // the drawing's bollards and heron, out with them to the ring beam
  inside[4].scale.x = RIM / 5.75;
  inside[5].position.x -= RIM - 5.75;
  for (const m of inside.slice(2, 4)) {
    m.position.x += 1.9;
    m.position.y -= 0.5;
  }
  const fixed = new Set([...inside.slice(0, 2), ...inside.slice(4, 6)]); // these belong to the drawing's own angle
  cut("oysters", card, { z: 0.03, op: 0.8, fade: true, order: 9 });
  const plane = cut("plane", far, { file: "plane2", z: -30, x: -3, y: 15.6, w: 4.2, h: 2, op: 0.75 });
  const boat = cut("boat", far, {
    file: "v33_person-2",
    z: -9,
    x: -10,
    y: WATERLINE + 0.4,
    w: 4.6,
    h: 1.12,
    op: 1,
    order: 3,
  });
  return { fixed, plane, boat };
}

/**
 * People, always turned to you, and the child flying the kite
 * @param {Made} made
 */
export function people({ house, pic, faces, state }) {
  for (const [f, w, h, x, z] of /** @type {[string, number, number, number, number][]} */ ([
    ["v32_person", 1.05, 1.05, 4.5, -3.1],
    ["v34_layer-1", 1.25, 1.34, 5.0, 0.5],
  ])) {
    const m = pic(f, w, h, house);
    m.position.set(x, h / 2, z);
    faces.push(m);
  }
  // the child flying the kite: on the front balcony, and on the one behind it when the slice takes the front away
  const flyers = [
    [4.9, -4.1],
    [-3, -4.35],
  ].map(([x, z]) => {
    const m = pic("p-balcony", 0.5, 0.96, house);
    m.position.set(x, 5.99 + 0.48, z);
    faces.push(m);
    return m;
  });
  const grip = new T.Vector3(); // the end of the string, in the hand
  state.held = 0;
  return { flyers, grip };
}

/**
 * The kite, the cranes, the fish, the shark and the painted strokes
 * @param {Made} made
 */
export function seaAndAir({
  tex,
  scene,
  SHARED,
  night,
  house,
  card,
  sea,
  far,
  inside,
  cut,
  vec,
  pic,
  hullR,
  faces,
  walks,
  bottom,
}) {
  const rnd = steady(1277087001);
  // the kite, held from the balcony; and a crane passing
  const kite = flyingKite({ far, gustAt });
  const heron2 = cut("birds", far, { file: "v35_layer-2", z: -12, x: -9, y: 8.2, w: 2.1, h: 1.56, op: 0.95 });
  heron2.scale.x = -1;
  // the one on its post is there from the start, on a bollard; when the slice takes that away the section has its own
  const fisher = pic("heron", 0.526, 0.677, house);
  fisher.position.set(Math.cos(1.178) * RIM, 1.02, Math.sin(1.178) * RIM);
  faces.push(fisher);
  const beat = cranes(heron2, [inside[5], fisher]);
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints(Array.from({ length: 17 }, () => vec())),
    new T.LineBasicMaterial({ color: 0xf2ead8, transparent: true, opacity: 0.7 }),
  );
  far.add(line);
  line.frustumCulled = false;
  const reefFish = /** @type {[string, number, number, number, number][]} */ ([
    ["d111_fish-1", 0.95, 0.43, 3.6, -4.1],
    ["d19_fish-3", 0.95, 0.53, -4.6, -3.9],
    ["d110_fish-2", 1.05, 0.64, 6.6, -4.7],
  ]).map(([f, w, h, x, y], _i) => cut("fish", sea, { file: f, x, y, z: 0.05, w, h, op: 0.95, order: 11 }));
  const wake = { value: vec(0, 0, 99) }; // where the shark is
  const hunt = shark({ sea, SHARED, wake, fish: reefFish });
  const plan = new T.Group();
  plan.rotation.y = Math.PI / 2; // the plans' own axes
  house.add(plan);
  const { alive, floor, bed } = brushes({ far, sea, card, plan, scene, SHARED, tex, night, rnd, hullR, walks, wake });
  seabed({ ...bottom, sea, floor, bed, wake, SHARED, night });
  const blow = breeze({ far, card, SHARED, rnd });
  reefFish.forEach((m, i) => {
    m.userData.faces = i === 0 ? -1 : 1; // which way its picture looks
  });
  return { kite, beat, line, reefFish, hunt, alive, blow };
}
