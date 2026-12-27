/** The design itself: the homestay outside and in (pieces in design/). */
/** @import { Point } from "types/kit.ts" */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { houseRoof } from "./design/roof.js";
import { screenDoor } from "./design/cloth.js";

/**
 * The house: walls, floors, ceilings and roof timbers
 * @param {Made} made
 */
export function house({ pack, scene, KIND, skin, pen, red, redSoft, green }) {
  // the toilet's walls stop under the roof's ties, like the walls around them
  const lowered = (list, of) => {
    for (let i = 0; i < list.length; i += 3)
      if (list[i] > -5.3 && list[i] < -3.4 && Math.abs(list[i + 1] - 3.171) < 0.01) list[i + 1] = 3.02;
    // and stand a hair clear of the wall they touch
    for (let i = 0; i < list.length; i += 3)
      if (Math.abs(list[i] + 5.25) < 0.003 && list[i + 2] > 0.9 && list[i + 2] < 1.9) list[i] = -5.24;
    if (of) of.needsUpdate = true;
  };
  lowered(pack.parts.wall.attributes.position.array, pack.parts.wall.attributes.position);
  lowered(pack.lines.wall);
  const oldParts = [];
  for (const [k, g] of Object.entries(pack.parts)) {
    if (!KIND[k] || k === "extruss") continue; // the roof is framed afresh below
    const old = k.startsWith("ex");
    const mesh = new T.Mesh(g, skin(k, old));
    mesh.castShadow = !old || k === "exwall";
    mesh.receiveShadow = true;
    if (old) {
      mesh.renderOrder = 1;
      oldParts.push(mesh);
    } else mesh.layers.enable(1);
    if (k === "footing") mesh.layers.disable(1);
    scene.add(mesh);
  }
  let deckPen;
  let innerPen;
  const fine = new Set(["rail", "frame", "glass", "stair"]);
  for (const [k, p] of Object.entries(pack.lines)) {
    if (k === "tank" || k === "extruss") continue;
    if (k.startsWith("ex")) pen(p, green, 1.15, { dash: 0.2 });
    else if (k === "deck") {
      const [inside, outside] = [[], []];
      for (let i = 0; i < p.length; i += 6) {
        // the two ground decks are built up below, piece by piece
        const [x, y, z] = [0, 1, 2].map((k) => (p[i + k] + p[i + 3 + k]) / 2);
        if (x > -2.17 && y > 0.28 && y < 0.48 && z > -4.37) continue;
        (p[i] < -2.1 && p[i + 3] < -2.1 ? inside : outside).push(...p.subarray(i, i + 6));
      }
      deckPen = pen(outside, redSoft, 0.7);
      innerPen = pen(inside, redSoft, 0.7);
    } else pen(p, fine.has(k) ? redSoft : red, fine.has(k) ? 0.75 : 1.1);
  }
  const { frame: timber, ceiling } = houseRoof();
  for (const [kind, { solids }] of /** @type {[string, { solids: any[] }][]} */ ([
    ["extruss", timber],
    ["ceiling", ceiling],
  ])) {
    const geometry = new T.BufferGeometry();
    for (const name of ["position", "normal"])
      geometry.setAttribute(
        name,
        new T.Float32BufferAttribute(
          solids.flatMap((s) => [...s.attributes[name].array]),
          3,
        ),
      );
    const mesh = new T.Mesh(geometry, skin(kind, true));
    mesh.receiveShadow = true;
    mesh.renderOrder = 1;
    oldParts.push(mesh);
    scene.add(mesh);
  }
  const truss = pen([...timber.lines, ...ceiling.lines], green, 0.7);
  return { oldParts, deckPen, innerPen, truss };
}

/**
 * Glass, and the rain water tank
 * @param {Made} made
 */
export function glassAndTank({ pack, scene, over, flat }) {
  const glass = new T.Mesh(pack.parts.glass, flat(0xbfd4d6, 0.22));
  glass.renderOrder = 2;
  scene.add(glass);
  const tankWet = new T.Color(0xd3e3e4);
  const TANK_AT = [-0.93, 0, 6.43];
  const tank = new T.Group();
  tank.position.set(.../** @type {Point} */ (TANK_AT));
  scene.add(tank);
  const tankSkin = flat(0xf1ebbd, 1, { transparent: false, depthWrite: true, ...over });
  const tankLines = [];
  {
    const side = [
      [0.92, 0.17],
      [0.92, 2.3],
      [0.86, 2.44],
      [0.62, 2.6],
      [0.3, 2.68],
      [0.3, 2.8],
      [0, 2.82],
    ]; // prettier-ignore
    const body = new T.Mesh(
      new T.LatheGeometry(
        side.map((p) => new T.Vector2(...p)),
        48,
      ),
      tankSkin,
    ); // prettier-ignore
    const plinth = new T.Mesh(
      new T.CylinderGeometry(1.02, 1.02, 0.17, 40).translate(0, 0.085, 0),
      flat(0xeeeae0, 1, { transparent: false, depthWrite: true, ...over }),
    ); // prettier-ignore
    tank.add(body, plinth);
    const ring = (r, y) => {
      for (let i = 0; i < 40; i++)
        for (const k of [i, i + 1]) tankLines.push(r * Math.cos(k * 0.15708), y, r * Math.sin(k * 0.15708));
    };
    for (const [r, y] of [
      [1.025, 0.01],
      [1.025, 0.17],
      [0.925, 0.18],
      ...[0.5, 0.86, 1.22, 1.58, 1.94].flatMap((y) => [
        [0.925, y],
        [0.925, y + 0.05],
      ]),
      [0.925, 2.3],
      [0.865, 2.44],
      [0.62, 2.605],
      [0.305, 2.685],
      [0.305, 2.8],
    ])
      ring(r, y); // prettier-ignore
    // its tap
    tankLines.push(
      0.92,
      0.42,
      0,
      1.12,
      0.42,
      0,
      1.12,
      0.42,
      0,
      1.12,
      0.3,
      0,
      1.04,
      0.5,
      0,
      1.04,
      0.42,
      0,
      0.98,
      0.5,
      0,
      1.1,
      0.5,
      0,
    );
  }
  const outer_ = []; // the two sides of it, wherever they are seen from
  for (const sign of [-1, 1])
    for (const [start, end] of [
      [
        [0.925, 0.17],
        [0.925, 2.3],
      ],
      [
        [0.925, 2.3],
        [0.865, 2.44],
      ],
      [
        [0.865, 2.44],
        [0.62, 2.605],
      ],
      [
        [1.025, 0],
        [1.025, 0.17],
      ],
      [
        [0.305, 2.685],
        [0.305, 2.8],
      ],
    ]) // prettier-ignore
      outer_.push(sign * start[0], start[1], 0, sign * end[0], end[1], 0);
  return { tankWet, TANK_AT, tankSkin, tankLines, outer_ };
}

/**
 * The perforated screen that can part the guests from the family
 * @param {Made} made
 */
export function partingScreen({ scene, sliced, skin, pen, red }) {
  const parting = screenDoor({ x: -2.18, to: 1.3, y: 0.48, z: 0.945 }, { e: sliced, line: { value: red } });
  scene.add(parting.group);
  for (const [y, h] of [
    [0.45, 0.03],
    [2.58, 0.07],
  ]) {
    const geometry = new T.BoxGeometry(3.5, h, 0.24).translate(-0.44, y + h / 2, 0.87);
    scene.add(new T.Mesh(geometry, skin("frame", false)));
    pen(new T.EdgesGeometry(geometry).attributes.position.array, red, 0.9);
  }
  /** Open for a good while, then drawn across, held, and pushed back. */
  const parted = (t) => {
    const s = t % 24;
    return T.MathUtils.smootherstep(s, 8, 11.5) - T.MathUtils.smootherstep(s, 18, 21.5);
  };
  return { parting, parted };
}
