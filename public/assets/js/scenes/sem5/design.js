/** The design itself: the floating house and everything built in it (pieces in design/). */
import * as T from "three";
import { deck } from "./design/deck.js";
import { doors } from "./design/doors.js";
import { clearDeck, floors } from "./design/floors.js";
import { hull, trimWall } from "./design/hull.js";
import { roofFrame } from "./design/roof.js";
import { joints, plantStems, trueUp } from "./design/steel.js";
import { systems } from "./design/systems.js";
import { steady } from "../kit/chance.js";

/** The house, from the Rhino model */
export function house({ pack, U, house, skin }) {
  U.prof.value = pack.head.hull.map((v) => v || 6.49);
  const main = [];
  clearDeck(pack.parts.wood);
  trimWall(pack.parts.concrete);
  trueUp(pack.parts.frame);
  plantStems(pack.parts.steel);
  for (const [k, g] of Object.entries(pack.parts)) {
    const m = new T.Mesh(g, skin(k));
    m.name = k;
    m.castShadow = k !== "roof";
    m.receiveShadow = true;
    house.add(m);
    main.push(m);
  }
  return { main };
}

/** Solar strips that fan out over the green roof */
export function solarStrips({ house, look, solid, V, pic }) {
  const rnd = steady(921637489);
  {
    house.updateMatrixWorld(true);
    const roof = house.getObjectByName("roof"),
      ray = new T.Raycaster(),
      P = [],
      N = [],
      _uv = [],
      h = (x, z) => {
        ray.set(V(x, 20, z), V(0, -1, 0));
        return ray.intersectObject(roof)[0]?.point.y;
      };
    const stands = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let j = 0; j < 8; j++) {
        const r0 = 2 + j * 0.44,
          r1 = r0 + 0.41,
          wd = (r) => Math.min(0.34, r * 0.12),
          q = [
            [r0, -wd(r0)],
            [r1, -wd(r1)],
            [r1, wd(r1)],
            [r0, wd(r0)],
          ].map(([r, w]) => {
            const x = c * r - s * w,
              z = s * r + c * w,
              y = h(x, z);
            return y === undefined ? null : V(x, y + 0.16, z);
          });
        if (q.includes(null)) continue;
        for (const k of [0, 2, 1, 0, 3, 2]) {
          P.push(...q[k].toArray());
          N.push(0, 1, 0);
        }
        // on brackets, clear of the green
        for (const k of [0, 1, 2, 3]) {
          const { x, y, z } = q[k].clone().lerp(q[(k + 2) % 4], 0.16);
          stands.push(new T.BoxGeometry(0.03, 0.15, 0.03).translate(x, y - 0.085, z).toNonIndexed());
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    look.solar = ["steel", 1.2, 0x2f4f8c, 0x22386a];
    solid(g, "solar");
    const legs = new T.BufferGeometry();
    for (const name of ["position", "normal"])
      legs.setAttribute(
        name,
        new T.Float32BufferAttribute(
          stands.flatMap((b) => [...b.attributes[name].array]),
          3,
        ),
      );
    solid(legs, "frame");
    // the net's ivy: one mesh of many leaves-on-a-stem cut-outs, lying on it and trailing over the rim
    const LP = [],
      LU = [],
      put = (o, ax, ay) => {
        const q = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => o.clone().addScaledVector(ax, u).addScaledVector(ay, v)),
          U4 = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          LP.push(...q[k].toArray());
          LU.push(...U4[k]);
        }
      };
    for (let i = 0; i < 420; i++) {
      const a = i * 2.39996,
        r = 6.35 * Math.sqrt((i + 0.5) / 420),
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        y = h(x, z);
      if (y === undefined) continue;
      const hx = h(x + 0.2, z) ?? y,
        hz = h(x, z + 0.2) ?? y,
        nn = V(y - hx, 0.2, y - hz).normalize(),
        b = rnd() * 6.28,
        ax = V(Math.cos(b), 0, Math.sin(b)).cross(nn).normalize(),
        ay = V().crossVectors(nn, ax),
        w = 0.38 + 0.3 * rnd();
      put(
        V(x, y + 0.03 + 0.05 * rnd(), z),
        ax.multiplyScalar(w),
        ay.applyAxisAngle(ax.clone().normalize(), (rnd() - 0.5) * 0.9).multiplyScalar(w * 0.8),
      );
    }
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 6.283;
      let r = 6.4;
      while (r > 5 && h(Math.cos(a) * r, Math.sin(a) * r) === undefined) r -= 0.1;
      const c = Math.cos(a),
        s = Math.sin(a),
        y = h(c * r, s * r);
      if (y === undefined) continue;
      const w = 0.3 + 0.28 * rnd(),
        L2 = 0.25 + 0.4 * rnd() * rnd();
      put(
        V(c * r, y - L2 * 0.75, s * r),
        V(-s, 0, c).multiplyScalar(w),
        V(c * 0.15, 1, s * 0.15).multiplyScalar(L2 + 0.1),
      );
    }
    const lg = new T.BufferGeometry();
    lg.setAttribute("position", new T.Float32BufferAttribute(LP, 3));
    lg.setAttribute("uv", new T.Float32BufferAttribute(LU, 2));
    const lm = pic("vine", 1, 1, house, { lit: 0.92, give: 0.07 });
    lm.geometry = lg;
    lm.castShadow = true;
    lm.material.alphaTest = 0.4;
    lm.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: lm.material.map,
      alphaTest: 0.4,
      side: T.DoubleSide,
    });
    const tern = pic("d32_bird", 0.95, 0.49, house);
    tern.position.set(3.9, (h(3.9, 2.2) ?? 8.6) + 0.24, 2.2);
    tern.userData.face = 1;
  }
}

/** Ivy up the core, and pots */
export function plants({ house, solid, pic }) {
  const rnd = steady(1744791423);
  // ivy climbs the core; pots stand about
  for (let i = 0; i < 22; i++)
    for (const q of [0, 1]) {
      const w = 0.95 + 0.45 * rnd(),
        m = pic("vine", w, w * 0.82, house, { lit: 0.95, give: 0.06, from: -0.4 });
      m.position.set((rnd() - 0.5) * 0.25, 0.7 + i * 0.375, (rnd() - 0.5) * 0.25);
      m.rotation.set(0, i * 1.3 + (q * Math.PI) / 2, (rnd() - 0.5) * 1.6 + (i % 2 ? 1.2 : -1.2));
    }
  const faces = [];
  house.traverse((o) => o.userData.face && faces.push(o));
  for (const [x, y, z, w] of [
    [4.7, 0, 2.6, 1],
    [-4.9, 0, -2.2, 1.1],
    [1.2, 0, -5.3, 1],
    [-3.42, 2.9, 0.4, 0.75],
    [-3.0, 2.9, -1.75, 0.7],
    [-1.9, 2.9, 2.85, 0.75],
    [-0.6, 2.9, 3.4, 0.65],
    [2.35, 2.9, 2.7, 0.75],
  ]) {
    const g = new T.CylinderGeometry(0.2 * w, 0.15 * w, 0.32 * w, 18);
    g.translate(x, y + 0.16 * w, z);
    solid(g, "concrete");
    for (const q of [0, 1]) {
      const m = pic("d22_pottend-plant", 0.95 * w, 0.74 * w, house);
      m.position.set(x, y + 0.6 * w, z);
      m.rotation.y = (q * Math.PI) / 2;
    }
  }
  return { faces };
}

/** Floors, steel joints, roof frame, deck, hull and sliding doors */
export function details({ scene, U, house, skin, main, solid }) {
  floors({ house, solid, timber: main.find((m) => m.name === "wood").material }).layers.enable(1);
  const made = (k) => main.find((m) => m.name === k).material;
  const parts = { house, solid, steel: made("frame"), dark: skin("iron") };
  joints(parts);
  roofFrame({ ...parts, panel: skin("tray") });
  const gangway = deck({ ...parts, scene, rope: skin("rope"), wood: made("wood"), sub: skin("tray"), landing: -150.5 });
  hull({ ...parts, concrete: made("concrete"), profile: U.prof.value });
  const slide = doors({ house, solid, timber: skin("walnut"), slats: made("wood"), steel: made("frame"), U });
  return { gangway, slide };
}

/** Water, air and power through the house */
export function services({ U, night, house, card, look, solid, pic, room }) {
  const flow = systems({ house, card, solid, room, pic, U, night, look });
  return { flow };
}
