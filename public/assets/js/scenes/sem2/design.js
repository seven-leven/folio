/** The design itself: the hexagon from first block to furnished studio (pieces in design/). */
import * as T from "three";
import { rails, solar, stairs, windows } from "./design/envelope.js";
import { first } from "./design/first-floor.js";
import { nodes } from "./design/nodes.js";
import { LAYERS, bar, box, dress, hexa, joint, skylight } from "./design/parts.js";
import { furnish, upstairs } from "./design/rooms.js";
import { ROUTES, floors } from "./design/structure.js";
import { CRAYON, FR, art, scroll } from "./life/drawings.js";
import { M, U, mark, handFrom } from "./look/pen.js";

/** The three blocks the form grows from */
export function massing({ groups, group, add }) {
  handFrom(9, 5222);
  const mass = [
    [0, 3],
    [3, 6.2],
    [6.2, 9.4],
  ].map(([a, b], i) => {
    group("mass" + i);
    add("mass" + i, M.mass, hexa(6.5, 0, b - a, Math.PI / 6), { lo: a, hi: b });
    groups["mass" + i].userData.y = a;
    return groups["mass" + i];
  });
  return { mass };
}

/** The building: floors, walls, timber frame, stair, roof */
export function building({ rhino, group, add, join }) {
  handFrom(12, 5225);
  group("floors");
  add(
    "floors",
    M.slab,
    rhino("slab", (y) => y < 9),
    { hole: 1, lo: 2, hi: 7 },
  );
  group("roof");
  add(
    "roof",
    M.slab,
    rhino("slab", (y) => y > 9),
    { lo: 9.2, hi: 9.5 },
  );
  group("pier");
  add("pier", M.plaster, rhino("pier"), { lo: 0, hi: 3 });
  group("upper");
  add("upper", M.plaster, rhino("upper"), { win: 1, lo: 6.3, hi: 9.3 });
  group("frame");
  add("frame", M.timber, rhino("frame"), { lo: 0, hi: 9.4 });
  group("stair");
  {
    const k = stairs(),
      o = { lo: 0, hi: 7.4 };
    add("stair", M.steel, join(k.steel), { ...o, edge: 0.8 });
    add("stair", M.timber, join(k.wood), o);
    add("stair", M.steel, join(k.rail), { ...o, edge: 0.5 });
    add("stair", M.steel, join(k.hand), { ...o, edge: 0.5 });
  }
  let starM, spokeM, ringM;
  {
    const f = floors();
    group("beams");
    add("beams", M.steel, join([...f.steel1, ...f.steel2, ...f.roof]), { lo: 2.7, hi: 9.3, edge: 0.8 });
    add("beams", M.timber, join([...f.wood1, ...f.wood2, ...f.woodR]), { lo: 2.7, hi: 9.3, edge: 0.6 });
    add("beams", M.slab, join(f.rims), { lo: 2.7, hi: 9.3 });
    ringM = add("beams", M.steel, join(f.ring), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    starM = add("beams", M.steel, join(f.star), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    spokeM = add("beams", M.steel, join(f.spokes), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    group("ties");
    add("ties", M.flash, join(f.ties), { lo: 5.9, hi: 9.3 });
  }
  group("rail");
  {
    const k = rails(),
      o = { lo: 3.1, hi: 7.5 };
    add("rail", M.steel, join(k.steel), { ...o, edge: 0.7 });
    add("rail", M.flash, join(k.fix), { ...o, edge: 0.4 });
    add("rail", M.glass, k.glass, { ...o, prio: -1, shade: false });
  }
  {
    const k = windows(),
      o = { lo: 6.3, hi: 9.3 };
    add("upper", M.steel, join(k.steel), { ...o, edge: 0.7 });
    add("upper", M.plaster, join(k.wall), o);
    add("upper", M.art, join([...k.white, ...k.bath]), { ...o, edge: 0.8 });
    add("upper", M.timber, join(k.wood), o);
    add("upper", M.glass, k.glass, { ...o, prio: -1, shade: false });
  }
  {
    const k = solar();
    group("solar");
    add("solar", M.solar, join(k.panel), { lo: 9.4, hi: 10.2, col: 0x7fa9cf, warm: 0.75 });
    add("solar", M.steel, join(k.steel), { lo: 9.4, hi: 10.2, edge: 0.5 });
  }
  group("pod");
  add("pod", M.slat, rhino("pod"), { lo: 3.1, hi: 5.5 });
  {
    const k = skylight();
    group("sky");
    add("sky", M.timber, join(k.timber), { lo: 9, hi: 10.5 });
    add("sky", M.steel, join([...k.steel, ...k.fix]), { lo: 9, hi: 10.5 });
    add("sky", M.flash, join(k.flash), { lo: 9, hi: 10.5 });
    group("pane");
    add("pane", M.glass, k.glass, { prio: -1, lo: 9.6, hi: 10.5, shade: false });
  }
  const NODE = U.uNode.value;
  {
    const k = joint([NODE.x, NODE.y, NODE.z]);
    group("joint");
    add("joint", M.steel, join(k.steel));
    add("joint", M.flash, join(k.plate));
    add("joint", M.membrane, join(k.duct));
  }
  {
    const k = nodes(),
      o = { lo: 0, hi: 9.6 };
    group("node");
    group("node0");
    add("node", M.steel, join(k.shoes), { ...o, edge: 0.7 });
    add("node", M.flash, join(k.plates), { ...o, edge: 0.8 });
    add("beams", M.flash, join(k.floor), { lo: 2.7, hi: 9.3, edge: 0.7 });
    add("node0", M.steel, join(k.front.shoes), { ...o, edge: 0.7 });
    add("node0", M.flash, join(k.front.plates), { ...o, edge: 0.8 });
  }
  return { starM, spokeM, ringM };
}

/** A piece of floor, lifted out in front and pulled apart */
export function floorSample({ groups, group }) {
  handFrom(51, 8558);
  const SAMPLE = [0.7, 8.9];
  group("sample");
  const lifts = LAYERS.map(([k, t]) => {
    const g = new T.Group();
    groups.sample.add(g);
    const m = mark(M[k]);
    groups.sample.userData.m.push(m);
    const x = new T.Mesh(box(2.3, t, 1.6), m);
    x.frustumCulled = false;
    x.userData.shade = true;
    g.add(x);
    g.position.set(SAMPLE[0], 0, SAMPLE[1]);
    return g;
  });
  return { SAMPLE, lifts };
}

/** Furniture, pots and pictures */
export function insides({ groups, group, add, join, tex }) {
  handFrom(56, 8563);
  const F = furnish(),
    Up = upstairs();
  group("things");
  add("things", M.art, join(F.white), { edge: 0.8 });
  add("things", M.timber, join(F.wood), { lo: 0, hi: 3, edge: 0.6 });
  add("things", M.art, join(Up.white), { edge: 0.8 });
  add("things", M.timber, join(Up.wood));
  add("things", M.steel, join(F.steel), { edge: 0.5 });
  add("things", M.glass, F.glass, { prio: -1, shade: false });
  F.pots.forEach(
    (p, i) => p.length && add("things", M.plaster, join(p), { col: new T.Color(CRAYON[i]).getHex(), warm: 0.92 }),
  );
  const artT = tex(art()),
    scrollT = tex(scroll()),
    plane = (w, h, m4, uvf) => {
      const g = new T.PlaneGeometry(w, h).toNonIndexed();
      if (uvf) {
        const u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, ...uvf(u.getX(i), u.getY(i)));
      }
      return dress(g.applyMatrix4(m4));
    },
    nA = 8;
  const cellUV = (k, f) => (u, v) => [(f + u) / FR, 1 - (k + 1 - v) / nA],
    E4 = (x, y, z, rx, ry, rz) =>
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
        new T.Vector3(1, 1, 1),
      );
  add(
    "things",
    M.art,
    join(
      F.sheets.map((s) =>
        s.flat !== undefined
          ? plane(s.w, s.h, E4(...s.p, -Math.PI / 2, -s.flat - Math.PI / 2, 0), cellUV(s.k, FR - 1))
          : plane(s.w, s.h, E4(...s.p, 0, s.a, s.tilt), cellUV(s.k, FR - 1)),
      ),
    ),
    { pic: artT, shade: false },
  );
  const live = F.easels.map((e, i) => ({
    m: add("things", M.art, plane(e.w, e.h, E4(...e.p, -0.16, e.a, 0)), { pic: artT }),
    k: [2, 5, 0][i],
    off: i * 0.31,
    tempo: 0.075,
  }));
  const floorArt = add("things", M.art, plane(3.6, 0.79, E4(1.85, 0.012, 2.62, -Math.PI / 2, 0.16, 0)), {
    pic: scrollT,
    shade: false,
  });
  {
    const x = -3.3,
      z = -2.25,
      a = 0.97;
    add("things", M.art, [box(1.25, 1.5, 0.05, x, 1.25, z, a)], { col: 0xb9dbf1, warm: 0.85 });
    add(
      "things",
      M.timber,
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
    const a = i * 2.4,
      r = 0.55 + 1.75 * Math.sqrt(i / 15),
      y = 3.3 + ((i * 0.53) % 1.9),
      g = new T.Group();
    g.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.85 - 0.1);
    mob.add(g);
    const m = mark(M.plaster, { col: new T.Color(CRAYON[i % 6]).getHex(), warm: 0.92 }),
      th = mark(M.membrane, { edge: 0.3 });
    groups.things.userData.m.push(m, th);
    const wing = (s) => {
        const w = new T.BufferGeometry().setFromPoints(
          [
            [0, 0, 0.16],
            [0, 0, -0.14],
            [s * 0.23, 0.06, -0.05],
          ].map((p) => new T.Vector3(...p)),
        );
        w.computeVertexNormals();
        return new T.Mesh(dress(w), m);
      },
      wl = wing(1),
      wr = wing(-1),
      t = new T.Mesh(box(0.008, 6.15 - y, 0.008, 0, (6.15 - y) / 2, 0), th);
    for (const o of [wl, wr, t]) {
      o.frustumCulled = false;
      g.add(o);
    }
    mobile.push({ g, wl, wr, i });
  }
  const W1 = first();
  add("things", M.art, join(W1.white), { edge: 0.8 });
  add("things", M.timber, join(W1.wood));
  add("things", M.steel, join(W1.steel), { edge: 0.6 });
  add("things", M.art, join(W1.canvas), { col: 0xb9dbf1, warm: 0.85 });
  return { F, nA, live, floorArt, mobile, mob, W1 };
}

/** Arrows that carry the weight down to the ground */
export function loads({ groups, group }) {
  handFrom(218, 9241);
  group("loads");
  const loadM = mark(M.plaster, { col: 0x2f5cc0, warm: 0.95, edge: 0.5 }),
    coneQ = dress(new T.ConeGeometry(0.13, 0.36, 7)),
    loads = [];
  ROUTES.forEach((r, k) => {
    const len = [0];
    for (let i = 1; i < r.length; i++) len.push(len[i - 1] + r[i].distanceTo(r[i - 1]));
    for (let i = 0; i < 11; i++) {
      const o = new T.Mesh(coneQ, loadM);
      o.frustumCulled = false;
      groups.loads.add(o);
      loads.push({ o, r, len, off: i / 11, k });
    }
  });
  return { loads };
}
