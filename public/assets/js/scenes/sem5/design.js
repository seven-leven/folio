/** The design itself: the floating house and everything built in it (pieces in design/). */
/** @import { AnyMesh } from "types/kit.ts" */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { deck } from "./design/deck.js";
import { doors } from "./design/doors.js";
import { clearDeck, floors } from "./design/floors.js";
import { hull, trimWall } from "./design/hull.js";
import { roofFrame } from "./design/roof.js";
import { joints, plantStems, trueUp } from "./design/steel.js";
import { systems } from "./design/systems.js";
import { steady } from "../kit/chance.js";
import { plumb } from "./lighten.js";
import { TINT } from "./palette.js";

/**
 * The house, from the Rhino model
 * @param {Made} made
 */
export function house({ pack, SHARED, house, skin }) {
  SHARED.prof.value = pack.head.hull.map((v) => v || 6.49);
  const main = [];
  clearDeck(pack.parts.wood);
  trimWall(pack.parts.concrete);
  trueUp(pack.parts.frame);
  plantStems(pack.parts.steel);
  for (const [k, g] of Object.entries(pack.parts)) {
    const mesh = new T.Mesh(g, skin(k));
    mesh.name = k;
    mesh.castShadow = k !== "roof";
    mesh.receiveShadow = true;
    house.add(mesh);
    main.push(mesh);
  }
  return { main };
}

/**
 * Solar strips that fan out over the green roof
 * @param {Made} made
 */
export function solarStrips({ house, look, solid, vec, pic }) {
  const rnd = steady(921637489);
  {
    house.updateMatrixWorld(true);
    const roof = house.getObjectByName("roof"),
      points = [],
      normals = [],
      _uv = [],
      over = plumb(roof),
      h = (x, z) => {
        const heights = over(x, z);
        return heights.length ? Math.max(...heights) : undefined;
      };
    const stands = [];
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      for (let j = 0; j < 8; j++) {
        const inner = 2 + j * 0.44,
          outer = inner + 0.41,
          halfWide = (r) => Math.min(0.34, r * 0.12),
          corners = [
            [inner, -halfWide(inner)],
            [outer, -halfWide(outer)],
            [outer, halfWide(outer)],
            [inner, halfWide(inner)],
          ].map(([r, w]) => {
            const x = cos * r - sin * w,
              z = sin * r + cos * w,
              y = h(x, z);
            return y === undefined ? null : vec(x, y + 0.16, z);
          });
        if (corners.includes(null)) continue;
        for (const k of [0, 2, 1, 0, 3, 2]) {
          points.push(...corners[k].toArray());
          normals.push(0, 1, 0);
        }
        // on brackets, clear of the green
        for (const k of [0, 1, 2, 3]) {
          const { x, y, z } = corners[k].clone().lerp(corners[(k + 2) % 4], 0.16);
          stands.push(new T.BoxGeometry(0.03, 0.15, 0.03).translate(x, y - 0.085, z).toNonIndexed());
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    look.solar = ["steel", 1.2, ...TINT.solar];
    solid(geometry, "solar");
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
    const leafPoints = [],
      leafUvs = [],
      put = (origin, across, along) => {
        const corners = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => origin.clone().addScaledVector(across, u).addScaledVector(along, v)),
          cornerUvs = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          leafPoints.push(...corners[k].toArray());
          leafUvs.push(...cornerUvs[k]);
        }
      };
    for (let i = 0; i < 420; i++) {
      const angle = i * 2.39996,
        radius = 6.35 * Math.sqrt((i + 0.5) / 420),
        x = Math.cos(angle) * radius,
        z = Math.sin(angle) * radius,
        y = h(x, z);
      if (y === undefined) continue;
      const slopeX = h(x + 0.2, z) ?? y,
        slopeZ = h(x, z + 0.2) ?? y,
        normal = vec(y - slopeX, 0.2, y - slopeZ).normalize(),
        turn = rnd() * 6.28,
        across = vec(Math.cos(turn), 0, Math.sin(turn)).cross(normal).normalize(),
        along = vec().crossVectors(normal, across),
        w = 0.38 + 0.3 * rnd();
      put(
        vec(x, y + 0.03 + 0.05 * rnd(), z),
        across.multiplyScalar(w),
        along.applyAxisAngle(across.clone().normalize(), (rnd() - 0.5) * 0.9).multiplyScalar(w * 0.8),
      );
    }
    for (let i = 0; i < 90; i++) {
      const angle = (i / 90) * 6.283;
      let radius = 6.4;
      while (radius > 5 && h(Math.cos(angle) * radius, Math.sin(angle) * radius) === undefined) radius -= 0.1;
      const cos = Math.cos(angle),
        sin = Math.sin(angle),
        y = h(cos * radius, sin * radius);
      if (y === undefined) continue;
      const w = 0.3 + 0.28 * rnd(),
        trail = 0.25 + 0.4 * rnd() * rnd();
      put(
        vec(cos * radius, y - trail * 0.75, sin * radius),
        vec(-sin, 0, cos).multiplyScalar(w),
        vec(cos * 0.15, 1, sin * 0.15).multiplyScalar(trail + 0.1),
      );
    }
    const leafGeometry = new T.BufferGeometry();
    leafGeometry.setAttribute("position", new T.Float32BufferAttribute(leafPoints, 3));
    leafGeometry.setAttribute("uv", new T.Float32BufferAttribute(leafUvs, 2));
    const leaves = pic("vine", 1, 1, house, { lit: 0.92, give: 0.07 });
    /** @type {AnyMesh} */ (leaves).geometry = leafGeometry;
    leaves.castShadow = true;
    leaves.material.alphaTest = 0.4;
    leaves.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: leaves.material.map,
      alphaTest: 0.4,
      side: T.DoubleSide,
    });
    const tern = pic("d32_bird", 0.95, 0.49, house);
    tern.position.set(3.9, (h(3.9, 2.2) ?? 8.6) + 0.24, 2.2);
    tern.userData.face = 1;
  }
}

/**
 * Ivy up the core, and pots
 * @param {Made} made
 */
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
  house.traverse((child) => child.userData.face && faces.push(child));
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
    const geometry = new T.CylinderGeometry(0.2 * w, 0.15 * w, 0.32 * w, 18);
    geometry.translate(x, y + 0.16 * w, z);
    solid(geometry, "concrete");
    for (const q of [0, 1]) {
      const m = pic("d22_pottend-plant", 0.95 * w, 0.74 * w, house);
      m.position.set(x, y + 0.6 * w, z);
      m.rotation.y = (q * Math.PI) / 2;
      m.userData.still = true;
    }
  }
  return { faces };
}

/**
 * Floors, steel joints, roof frame, deck, hull and sliding doors
 * @param {Made} made
 */
export function details({ scene, SHARED, house, skin, main, solid }) {
  floors({ house, solid, timber: main.find((m) => m.name === "wood").material }).layers.enable(1);
  const made = (k) => main.find((m) => m.name === k).material;
  const parts = { house, solid, steel: made("frame"), dark: skin("iron") };
  joints(parts);
  roofFrame({ ...parts, panel: skin("tray") });
  const gangway = deck({ ...parts, scene, rope: skin("rope"), wood: made("wood"), sub: skin("tray"), landing: -150.5 });
  hull({ ...parts, concrete: made("concrete"), profile: SHARED.prof.value });
  const slide = doors({ house, solid, timber: skin("walnut"), slats: made("wood"), steel: made("frame"), SHARED });
  return { gangway, slide };
}

/**
 * Water, air and power through the house
 * @param {Made} made
 */
export function services({ SHARED, night, house, card, look, pic, room }) {
  const flow = systems({ house, card, room, pic, SHARED, night, look });
  return { flow };
}
