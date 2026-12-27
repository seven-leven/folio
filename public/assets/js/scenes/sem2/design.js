/** The design itself: the hexagon from first block to furnished studio (pieces in design/). */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { rails, solar, stairs, windows } from "./design/envelope.js";
import { first } from "./design/first-floor.js";
import { nodes } from "./design/nodes.js";
import { LAYERS, bar, box, dress, hexa, joint, skylight } from "./design/parts.js";
import { furnish, upstairs } from "./design/rooms.js";
import { ROUTES, floors } from "./design/structure.js";
import { CRAYON, art, scroll } from "./design/art.js";
import { FRAMES } from "./life/drawings.js";
import { MARK, PEN, mark, handFrom } from "./look/pen.js";

/**
 * The three blocks the form grows from
 * @param {Made} made
 */
export function massing({ groups, group, add }) {
  handFrom(9, 5222);
  const mass = [
    [0, 3],
    [3, 6.2],
    [6.2, 9.4],
  ].map(([a, b], i) => {
    group("mass" + i);
    add("mass" + i, MARK.mass, hexa(6.5, 0, b - a, Math.PI / 6), { lo: a, hi: b });
    groups["mass" + i].userData.y = a;
    return groups["mass" + i];
  });
  return { mass };
}

/**
 * In the Rhino model the walls between the rooms run up to 7 cm out through the outside walls: a thin fin at the corner,
 * which blinks. This brings everything that ends near a corner to the corner itself, so the two outside walls meet there
 * @param {number} face how far the outside walls stand from the middle
 */
const meet = (geometry, face) => {
  const p = geometry.attributes.position,
    corner = face / Math.cos(Math.PI / 6);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      out = Math.max(Math.abs(x), Math.abs(x * 0.5 + z * 0.866025), Math.abs(x * 0.5 - z * 0.866025)),
      turn = (Math.round(Math.atan2(z, x) / (Math.PI / 3) - 0.5) + 0.5) * (Math.PI / 3),
      [cx, cz] = [Math.cos(turn) * corner, Math.sin(turn) * corner];
    if (out > face - 0.001 && Math.hypot(x - cx, z - cz) < 0.2) p.setXYZ(i, cx, p.getY(i), cz);
  }
  return geometry;
};

/**
 * The building: floors, walls, timber frame, stair, roof
 * @param {Made} made
 */
export function building({ rhino, group, add, join }) {
  handFrom(12, 5225);
  group("floors");
  add(
    "floors",
    MARK.slab,
    rhino("slab", (y) => y < 9),
    { hole: 1, lo: 2, hi: 7 },
  );
  group("roof");
  add(
    "roof",
    MARK.slab,
    rhino("slab", (y) => y > 9),
    { lo: 9.2, hi: 9.5 },
  );
  group("pier");
  add("pier", MARK.plaster, rhino("pier"), { lo: 0, hi: 3 });
  group("upper");
  add("upper", MARK.plaster, meet(rhino("upper"), 5.625), { win: 1, lo: 6.3, hi: 9.3 });
  group("frame");
  add("frame", MARK.timber, rhino("frame"), { lo: 0, hi: 9.4 });
  group("stair");
  {
    const k = stairs(),
      o = { lo: 0, hi: 7.4 };
    add("stair", MARK.steel, join(k.steel), { ...o, edge: 0.8 });
    add("stair", MARK.timber, join(k.wood), o);
    add("stair", MARK.steel, join(k.rail), { ...o, edge: 0.5 });
    add("stair", MARK.steel, join(k.hand), { ...o, edge: 0.5 });
  }
  let starM, spokeM, ringM;
  {
    const f = floors();
    group("beams");
    add("beams", MARK.steel, join([...f.steel1, ...f.steel2, ...f.roof]), { lo: 2.7, hi: 9.3, edge: 0.8 });
    add("beams", MARK.timber, join([...f.wood1, ...f.wood2, ...f.woodR]), { lo: 2.7, hi: 9.3, edge: 0.6 });
    add("beams", MARK.slab, join(f.rims), { lo: 2.7, hi: 9.3 });
    ringM = add("beams", MARK.steel, join(f.ring), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    starM = add("beams", MARK.steel, join(f.star), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    spokeM = add("beams", MARK.steel, join(f.spokes), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    group("ties");
    add("ties", MARK.flash, join(f.ties), { lo: 5.9, hi: 9.3 });
  }
  group("rail");
  {
    const k = rails(),
      o = { lo: 3.1, hi: 7.5 };
    add("rail", MARK.steel, join(k.steel), { ...o, edge: 0.7 });
    add("rail", MARK.flash, join(k.fix), { ...o, edge: 0.4 });
    add("rail", MARK.glass, k.glass, { ...o, prio: -1, shade: false });
  }
  {
    const k = windows(),
      o = { lo: 6.3, hi: 9.3 };
    add("upper", MARK.steel, join(k.steel), { ...o, edge: 0.7 });
    add("upper", MARK.plaster, join(k.wall), o);
    add("upper", MARK.art, join([...k.white, ...k.bath]), { ...o, edge: 0.8 });
    add("upper", MARK.timber, join(k.wood), o);
    add("upper", MARK.glass, k.glass, { ...o, prio: -1, shade: false });
  }
  {
    const k = solar();
    group("solar");
    add("solar", MARK.solar, join(k.panel), { lo: 9.4, hi: 10.2, col: 0x7fa9cf, warm: 0.75 });
    add("solar", MARK.steel, join(k.steel), { lo: 9.4, hi: 10.2, edge: 0.5 });
  }
  group("pod");
  add("pod", MARK.slat, rhino("pod"), { lo: 3.1, hi: 5.5 });
  {
    const k = skylight();
    group("sky");
    add("sky", MARK.timber, join(k.timber), { lo: 9, hi: 10.5 });
    add("sky", MARK.steel, join([...k.steel, ...k.fix]), { lo: 9, hi: 10.5 });
    add("sky", MARK.flash, join(k.flash), { lo: 9, hi: 10.5 });
    group("pane");
    add("pane", MARK.glass, k.glass, { prio: -1, lo: 9.6, hi: 10.5, shade: false });
  }
  const NODE = PEN.uNode.value;
  {
    const k = joint([NODE.x, NODE.y, NODE.z]);
    group("joint");
    add("joint", MARK.steel, join(k.steel));
    add("joint", MARK.flash, join(k.plate));
    add("joint", MARK.membrane, join(k.duct));
  }
  {
    const k = nodes(),
      o = { lo: 0, hi: 9.6 };
    group("node");
    group("node0");
    add("node", MARK.steel, join(k.shoes), { ...o, edge: 0.7 });
    add("node", MARK.flash, join(k.plates), { ...o, edge: 0.8 });
    add("beams", MARK.flash, join(k.floor), { lo: 2.7, hi: 9.3, edge: 0.7 });
    add("node0", MARK.steel, join(k.front.shoes), { ...o, edge: 0.7 });
    add("node0", MARK.flash, join(k.front.plates), { ...o, edge: 0.8 });
  }
  return { starM, spokeM, ringM };
}

/**
 * A piece of floor, lifted out in front and pulled apart
 * @param {Made} made
 */
export function floorSample({ groups, group }) {
  handFrom(51, 8558);
  const SAMPLE = [0.7, 8.9];
  group("sample");
  const lifts = LAYERS.map(([k, t]) => {
    const g = new T.Group();
    groups.sample.add(g);
    const paint = mark(MARK[k]);
    groups.sample.userData.m.push(paint);
    const mesh = new T.Mesh(box(2.3, t, 1.6), paint);
    mesh.frustumCulled = false;
    mesh.userData.shade = true;
    g.add(mesh);
    g.position.set(SAMPLE[0], 0, SAMPLE[1]);
    return g;
  });
  return { SAMPLE, lifts };
}

/**
 * Furniture, pots and pictures
 * @param {Made} made
 */
export function insides({ groups, group, add, join, tex }) {
  handFrom(56, 8563);
  const furniture = furnish(),
    upperRooms = upstairs();
  group("things");
  add("things", MARK.art, join(furniture.white), { edge: 0.8 });
  add("things", MARK.timber, join(furniture.wood), { lo: 0, hi: 3, edge: 0.6 });
  add("things", MARK.art, join(upperRooms.white), { edge: 0.8 });
  add("things", MARK.timber, join(upperRooms.wood));
  add("things", MARK.steel, join(furniture.steel), { edge: 0.5 });
  add("things", MARK.glass, furniture.glass, { prio: -1, shade: false });
  furniture.pots.forEach(
    (p, i) => p.length && add("things", MARK.plaster, join(p), { col: new T.Color(CRAYON[i]).getHex(), warm: 0.92 }),
  );
  const artT = tex(art()),
    scrollT = tex(scroll()),
    plane = (w, h, m4, uvf) => {
      const geometry = new T.PlaneGeometry(w, h).toNonIndexed();
      if (uvf) {
        const u = geometry.attributes.uv;
        for (let i = 0; i < u.count; i++)
          u.setXY(i, .../** @type {[u: number, v: number]} */ (uvf(u.getX(i), u.getY(i))));
      }
      return dress(geometry.applyMatrix4(m4));
    },
    artRows = 8;
  const cellUV = (k, f) => (u, v) => [(f + u) / FRAMES, 1 - (k + 1 - v) / artRows],
    turnedTo = (x, y, z, rx, ry, rz) =>
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
        new T.Vector3(1, 1, 1),
      );
  add(
    "things",
    MARK.art,
    join(
      furniture.sheets.map((s) =>
        s.flat !== undefined
          ? plane(s.w, s.h, turnedTo(...s.p, -Math.PI / 2, -s.flat - Math.PI / 2, 0), cellUV(s.k, FRAMES - 1))
          : plane(s.w, s.h, turnedTo(...s.p, 0, s.a, s.tilt), cellUV(s.k, FRAMES - 1)),
      ),
    ),
    { pic: artT, shade: false },
  );
  const live = furniture.easels.map((e, i) => ({
    m: add("things", MARK.art, plane(e.w, e.h, turnedTo(...e.p, -0.16, e.a, 0)), { pic: artT }),
    k: [2, 5, 0][i],
    off: i * 0.31,
    tempo: 0.075,
  }));
  const floorArt = add("things", MARK.art, plane(3.6, 0.79, turnedTo(1.85, 0.012, 2.62, -Math.PI / 2, 0.16, 0)), {
    pic: scrollT,
    shade: false,
  });
  {
    const x = -3.3,
      z = -2.25,
      a = 0.97;
    add("things", MARK.art, [box(1.25, 1.5, 0.05, x, 1.25, z, a)], { col: 0xb9dbf1, warm: 0.85 });
    add(
      "things",
      MARK.timber,
      join([
        bar([x - 0.45, 0, z + 0.55], [x - 0.3, 1.7, z + 0.4], 0.05, 0.05),
        bar([x + 0.45, 0, z - 0.55], [x + 0.3, 1.7, z - 0.4], 0.05, 0.05),
        bar([x - 0.45, 0, z - 0.4], [x - 0.1, 1.6, z - 0.1], 0.05, 0.05),
      ]),
    );
  }
  // a mobile of folded paper birds, hung in the void where the light comes down
  const mobile = [],
    mob = new T.Group();
  groups.things.add(mob);
  for (let i = 0; i < 15; i++) {
    const angle = i * 2.4,
      radius = 0.55 + 1.75 * Math.sqrt(i / 15),
      y = 3.3 + ((i * 0.53) % 1.9),
      mobileGroup = new T.Group();
    mobileGroup.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.85 - 0.1);
    mob.add(mobileGroup);
    const paint = mark(MARK.plaster, { col: new T.Color(CRAYON[i % 6]).getHex(), warm: 0.92 }),
      threadMark = mark(MARK.membrane, { edge: 0.3 });
    groups.things.userData.m.push(paint, threadMark);
    const wing = (s) => {
        const geometry = new T.BufferGeometry().setFromPoints(
          [
            [0, 0, 0.16],
            [0, 0, -0.14],
            [s * 0.23, 0.06, -0.05],
          ].map((p) => new T.Vector3(...p)),
        );
        geometry.computeVertexNormals();
        return new T.Mesh(dress(geometry), paint);
      },
      leftWing = wing(1),
      rightWing = wing(-1),
      thread = new T.Mesh(box(0.008, 6.15 - y, 0.008, 0, (6.15 - y) / 2, 0), threadMark);
    for (const o of [leftWing, rightWing, thread]) {
      o.frustumCulled = false;
      mobileGroup.add(o);
    }
    mobile.push({ g: mobileGroup, leftWing, rightWing, i });
  }
  const firstFloor = first();
  add("things", MARK.art, join(firstFloor.white), { edge: 0.8 });
  add("things", MARK.timber, join(firstFloor.wood));
  add("things", MARK.steel, join(firstFloor.steel), { edge: 0.6 });
  add("things", MARK.art, join(firstFloor.canvas), { col: 0xb9dbf1, warm: 0.85 });
  return { furniture, artRows, live, floorArt, mobile, mob, firstFloor };
}

/**
 * Arrows that carry the weight down to the ground
 * @param {Made} made
 */
export function loads({ groups, group }) {
  handFrom(218, 9241);
  group("loads");
  const loadM = mark(MARK.plaster, { col: 0x2f5cc0, warm: 0.95, edge: 0.5 }),
    coneQ = dress(new T.ConeGeometry(0.13, 0.36, 7)),
    loads = [];
  ROUTES.forEach((r, k) => {
    const len = [0];
    for (let i = 1; i < r.length; i++) len.push(len[i - 1] + r[i].distanceTo(r[i - 1]));
    for (let i = 0; i < 11; i++) {
      const mesh = new T.Mesh(coneQ, loadM);
      mesh.frustumCulled = false;
      groups.loads.add(mesh);
      loads.push({ o: mesh, r, len, off: i / 11, k });
    }
  });
  return { loads };
}
