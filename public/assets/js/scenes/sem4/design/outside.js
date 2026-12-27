/** The homestay's outside: solar panels, decks, rain covers, railings, and what stands on the roof. */
/** @import { Point } from "types/kit.ts" */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { bunting, kite, vane } from "./rooftop.js";
import { pipe, prism } from "../look/sheet.js";
import { PANELS, TURN as SLANT, onRoof, sunlit } from "./energy.js";

/**
 * Solar panels, two rows of five along the roof
 * @param {Made} made
 */
export function solarPanels({ scene, time, night, pen, inkPale, inkDark, flat }) {
  {
    const cellLines = [];
    const frameLines = [];
    const seg = (to, a, b) => to.push(...a, ...b);
    const y = 8.12;
    const on = (u, v, h = y) => onRoof(u, v, h);
    for (const [number, { u: along, v: down, w, d: deep }] of PANELS.entries()) {
      const geometry = new T.BoxGeometry(w, 0.07, deep);
      geometry.rotateY(SLANT);
      geometry.translate(.../** @type {Point} */ (on(along + w / 2, down + deep / 2, y - 0.04)));
      const panel = new T.Mesh(
        geometry,
        sunlit(
          flat(0xf1f4fb, 1, {
            transparent: false,
            depthWrite: true,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 2,
          }),
          number,
          { t: time, night },
        ),
      );
      panel.castShadow = true;
      panel.layers.enable(1);
      scene.add(panel);
      for (let k = 0; k <= 7; k++)
        seg(k % 7 ? cellLines : frameLines, on(along, down + (deep * k) / 7), on(along + w, down + (deep * k) / 7));
      for (let k = 0; k <= 4; k++)
        seg(k % 4 ? cellLines : frameLines, on(along + (w * k) / 4, down), on(along + (w * k) / 4, down + deep));
      for (const [a, b] of [
        [0, 0],
        [w, 0],
        [w, deep],
        [0, deep],
      ])
        seg(frameLines, on(along + a, down + b), on(along + a, down + b, y - 0.08));
    }
    pen(cellLines, inkPale, 0.9);
    pen(frameLines, inkDark, 1.8);
  }
}

/**
 * The two ground decks: plastic blocks, bearers, joists, boards
 * @param {Made} made
 */
export function decks({ scene, skin, pen, inkDark, inkSoft }) {
  {
    const timber = skin("timber", false);
    const plastic = skin("plastic", false);
    const [blockLines, beamLines, boardLines] = [[], [], []];
    const add = (g, material, lines, lit = false) => {
      const mesh = new T.Mesh(g, material);
      mesh.castShadow = mesh.receiveShadow = true;
      if (lit) mesh.layers.enable(1);
      scene.add(mesh);
      if (lines) lines.push(...new T.EdgesGeometry(g, 20).attributes.position.array);
    };
    const [TOP, BOARD, JOIST, BEARER] = [0.46, 0.028, 0.14, 0.19];
    const under_ = TOP - BOARD - JOIST;
    const ground_ = under_ - BEARER;
    const board = (corners) =>
      add(
        prism(
          corners.map(([x, z]) => [x, TOP - BOARD, z]),
          [0, BOARD, 0],
        ),
        timber,
        blockLines,
      ); // prettier-ignore
    const joist = (x0, x1, z) =>
      add(new T.BoxGeometry(x1 - x0, JOIST, 0.05).translate((x0 + x1) / 2, under_ + JOIST / 2, z), timber, beamLines); // prettier-ignore
    // one block: a wide foot, ribbed sloping sides, and four lugs that leave a cross-shaped slot
    const deckBlock = (x, z) => {
      const [foot, top, h] = [0.15, 0.11, ground_ - 0.004];
      const body = new T.CylinderGeometry(top * Math.SQRT2, foot * Math.SQRT2, h - 0.018, 4, 1).rotateY(Math.PI / 4);
      add(body.translate(x, 0.018 + (h - 0.018) / 2, z), plastic, boardLines);
      add(new T.BoxGeometry(0.33, 0.018, 0.33).translate(x, 0.009, z), plastic, boardLines);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          add(
            new T.BoxGeometry(0.052, 0.045, 0.052).translate(x + a * 0.079, h + 0.0225, z + b * 0.079),
            plastic,
            boardLines,
          );
      for (const k of [-0.6, -0.2, 0.2, 0.6])
        for (const q of [-1, 1]) {
          const [u, v, lo] = [foot * 1.01, top * 1.01, 0.018];
          boardLines.push(
            x + k * u,
            lo,
            z + q * u,
            x + k * v,
            h,
            z + q * v,
            x + q * u,
            lo,
            z + k * u,
            x + q * v,
            h,
            z + k * v,
          );
        }
    };
    const bearer = ([x0, z0], [x1, z1], blocks) => {
      const w = 0.045;
      add(
        prism(
          [
            [x0 - w, ground_, z0],
            [x0 + w, ground_, z0],
            [x1 + w, ground_, z1],
            [x1 - w, ground_, z1],
          ],
          [0, BEARER, 0],
        ),
        timber,
        beamLines,
      ); // prettier-ignore
      for (const k of blocks) {
        const [x, z] = [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k];
        deckBlock(x, z);
      }
    };
    // by the garden: boards run away from the section; the far corner is left clear for the water tank
    const TANK = 0.1;
    for (let x = -2.14; x < 1.3; x += 0.12) {
      const to = x + 0.1 < TANK ? 5.42 : 7.37;
      board([
        [x, 1],
        [x + 0.1, 1],
        [x + 0.1, to],
        [x, to],
      ]); // prettier-ignore
    }
    for (let z = 1.04; z < 7.4; z += 0.45) joist(z > 5.4 ? 0.14 : -2.12, 1.3, z);
    joist(-2.12, 0.14, 5.38);
    bearer([-1.9, 1.02], [-1.9, 5.4], [0.05, 0.36, 0.67, 0.97]);
    bearer([-0.4, 1.02], [-0.4, 5.4], [0.05, 0.36, 0.67, 0.97]);
    bearer([1.1, 1.02], [1.1, 7.35], [0.034, 0.25, 0.5, 0.75, 0.97]);
    // by the stair: straight boards, then skewed to the new building's slant
    for (let x = -2.14; x < 0.6; x += 0.12)
      board([
        [x, -4.35],
        [x + 0.1, -4.35],
        [x + 0.1, -3.04],
        [x, -3.04],
      ]); // prettier-ignore
    const lean_ = 0.68;
    for (let x = -2.74; x < 0.6; x += 0.12) {
      const at = (u, z) => [Math.max(-2.14, u + (lean_ * (z + 3.02)) / 2.1), z];
      const cross = (u) => -3.02 + ((-2.14 - u) * 2.1) / lean_; // where a board meets the old floor's edge
      const centres = [];
      for (const [u, z] of [
        [x, -3.02],
        [x + 0.1, -3.02],
        [x + 0.1, -0.92],
        [x, -0.92],
      ])
        centres.push([u, z]); // prettier-ignore
      const line = [];
      if (x + 0.1 < -2.14) line.push([-2.14, cross(x + 0.1)]);
      else line.push(at(x + 0.1, -3.02));
      line.push(at(x + 0.1, -0.92), at(x, -0.92));
      if (x < -2.14) line.push([-2.14, cross(x)]);
      else line.push(at(x, -3.02));
      if (x < -2.14 && x + 0.1 > -2.14) line.push([-2.14, -3.02]);
      board(line);
    }
    for (const z of [-4.31, -3.9, -3.48, -3.07, -2.63, -2.2, -1.78, -1.36, -0.96])
      joist(-2.12, 0.62 + (z > -3.02 ? (lean_ * (z + 3.02)) / 2.1 : 0), z);
    bearer([-1.85, -4.33], [-1.85, -0.94], [0.04, 0.5, 0.96]);
    bearer([-0.6, -4.33], [-0.6, -0.94], [0.04, 0.5, 0.96]);
    bearer([0.45, -4.33], [0.45, -3.02], [0.1, 0.9]);
    bearer([0.45, -3.02], [1.12, -0.94], [0.5, 0.95]);
    pen(blockLines, inkSoft, 0.7);
    pen(beamLines, inkDark, 0.8);
    pen(boardLines, inkDark, 0.6);
  }
}

/**
 * Keeping the rain out of the old house, the tank's outline, and the stair's railing
 * @param {Made} made
 */
export function rainAndRails({ scene, skin, pen, inkDark, inkPale, TANK_AT, tankLines, outer_ }) {
  {
    const metal = skin("metal", false);
    const lines = [];
    const solid = (g, edges = true) => {
      const mesh = new T.Mesh(g, metal);
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      if (edges) lines.push(...new T.EdgesGeometry(g, 20).attributes.position.array);
    };
    // the open ends of the cut, closed from the roof down to the wall
    solid(
      prism(
        [
          [-4.25, 3.0, -7.47],
          [-4.25, 3.08, -7.47],
          [-4.25, 3.82, -5.44],
          [-4.25, 3.82, -4.56],
          [-4.25, 3.0, -4.56],
        ],
        [0.03, 0, 0],
      ),
    ); // prettier-ignore
    solid(
      prism(
        [
          [-4.25, 3.0, -4.57],
          [-4.25, 3.82, -4.57],
          [-2.22, 3.08, -4.57],
          [-2.22, 3.0, -4.57],
        ],
        [0, 0, -0.03],
      ),
    ); // prettier-ignore
    // flashing folded over each cut edge: a strip lying on the roof, and its turned-down lip
    const fold = (a, b, over_, out) => {
      const up = 0.02;
      const at = (p, q, y) => [p[0] + q[0], p[1] + q[1] + y, p[2] + q[2]];
      solid(prism([at(a, over_, up), at(b, over_, up), at(b, out, up), at(a, out, up)], [0, 0.015, 0]));
      solid(
        prism(
          [at(a, out, up), at(b, out, up), at(b, out, -0.15), at(a, out, -0.15)],
          out.map((v) => v * 0.3),
        ),
      );
    };
    fold([-4.26, 3.08, -7.49], [-4.26, 3.83, -5.44], [-0.2, 0, 0], [0.06, 0, 0]);
    fold([-4.26, 3.83, -5.44], [-4.26, 3.83, -4.56], [-0.2, 0.073, 0], [0.06, 0, 0]);
    fold([-4.26, 3.83, -4.56], [-2.2, 3.08, -4.56], [0, 0, 0.2], [0, 0, -0.06]);
    // hip caps; the ridge is left as the bare sheets
    solid(
      pipe(
        [
          [-6.85, 4.79, -2.85],
          [-11.45, 3.11, -7.45],
        ],
        0.04,
      ),
      false,
    ); // prettier-ignore
    solid(
      pipe(
        [
          [-6.85, 4.79, -2.85],
          [-4.27, 3.85, -5.43],
        ],
        0.04,
      ),
      false,
    ); // prettier-ignore
    // collars where the new columns come up through it
    for (const z of [-1.87, 3.24]) {
      solid(new T.BoxGeometry(0.27, 0.34, 0.27).translate(-2.61, 3.34, z));
      solid(
        prism(
          [
            [-2.84, 3.325, z - 0.24],
            [-2.38, 3.158, z - 0.24],
            [-2.38, 3.158, z + 0.24],
            [-2.84, 3.325, z + 0.24],
          ],
          [0, 0.02, 0],
        ),
      ); // prettier-ignore
    }
    // gutters along the eaves
    const gutter = (a, b, n) => {
      const at = (p, k, y) => [p[0] + n[0] * k, 3.055 + y, p[2] + n[2] * k];
      solid(
        prism([at(a, 0.0, 0), at(b, 0.0, 0), at(b, 0.0, -0.12), at(a, 0.0, -0.12)], [n[0] * 0.012, 0, n[2] * 0.012]),
      );
      solid(
        prism(
          [at(a, 0.14, -0.01), at(b, 0.14, -0.01), at(b, 0.14, -0.12), at(a, 0.14, -0.12)],
          [n[0] * 0.012, 0, n[2] * 0.012],
        ),
      );
      solid(prism([at(a, 0, -0.12), at(b, 0, -0.12), at(b, 0.152, -0.12), at(a, 0.152, -0.12)], [0, -0.012, 0]));
    };
    gutter([-2.2, 0, -4.64], [-2.2, 0, 7.75], [1, 0, 0]);
    gutter([-11.49, 0, -7.6], [-11.49, 0, 7.75], [-1, 0, 0]);
    gutter([-11.6, 0, -7.49], [-4.2, 0, -7.49], [0, 0, -1]);
    // downpipes: back to the columns and down, and one that fills the rainwater tank
    const down = (points) => {
      solid(pipe(points, 0.045), false);
    };
    for (const z of [-1.87, 3.24]) {
      down([
        [-2.12, 2.94, z],
        [-2.12, 2.82, z],
        [-2.44, 2.55, z],
        [-2.44, 0.16, z],
        [-2.3, 0.08, z],
      ]); // prettier-ignore
      for (const y of [2.3, 1.3, 0.5]) solid(new T.BoxGeometry(0.14, 0.035, 0.13).translate(-2.46, y, z));
    }
    down([
      [-2.12, 2.94, 6.43],
      [-2.12, 2.86, 6.43],
      [-1.42, 2.78, 6.43],
      [-1.42, 2.5, 6.43],
    ]); // prettier-ignore
    down([
      [-11.56, 2.94, 7.5],
      [-11.56, 0.1, 7.5],
    ]); // prettier-ignore
    pen(lines, inkDark, 0.8);
  }
  pen(
    tankLines.map((v, i) => v + TANK_AT[i % 3]),
    inkPale,
    0.9,
  );
  const tankSides = new T.Group();
  tankSides.position.set(.../** @type {Point} */ (TANK_AT));
  scene.add(tankSides);
  pen(outer_, inkPale, 1.3, { clipped: false, parent: tankSides });
  {
    // the stair's railing: up the outside, round the landing, and one between the flights
    const rail = skin("rail", false);
    const fine_ = [];
    const HIGH = 0.95;
    for (const path of [
      [
        [0.08, 0.74, -4.4],
        [-2.7, 2.59, -4.4],
        [-3.53, 2.59, -4.4],
        [-3.53, 2.59, -5.33],
        [-3.53, 2.74, -5.34],
        [-3.53, 2.74, -6.27],
        [-2.7, 2.74, -6.27],
        [-0.22, 4.39, -6.27],
        [0.4, 4.69, -6.27],
      ], // prettier-ignore
      [
        [-0.22, 0.94, -5.3],
        [-2.66, 2.57, -5.3],
      ], // prettier-ignore
      [
        [-2.66, 2.77, -5.45],
        [-0.22, 4.39, -5.45],
      ], // prettier-ignore
    ]) {
      const up = (h) => path.map(([x, y, z]) => [x, y + h, z]);
      for (const [h, r] of [
        [HIGH, 0.026],
        [0.1, 0.012],
      ])
        scene.add(new T.Mesh(pipe(up(h), r), rail));
      for (let i = 1; i < path.length; i++) {
        const [start, end] = [path[i - 1], path[i]];
        const long = Math.hypot(end[0] - start[0], end[2] - start[2]);
        if (long < 0.1) continue;
        const count = Math.max(2, Math.round(long / 0.125));
        const bays = Math.max(1, Math.round(long / 0.95));
        fine_.push(
          start[0],
          start[1] + HIGH,
          start[2],
          end[0],
          end[1] + HIGH,
          end[2],
          start[0],
          start[1] + 0.1,
          start[2],
          end[0],
          end[1] + 0.1,
          end[2],
        );
        fine_.push(start[0], start[1] + 0.52, start[2], end[0], end[1] + 0.52, end[2]);
        const at = (k) => start.map((v, q) => v + (end[q] - v) * k);
        for (let k = 0; k <= count; k++) {
          const [x, y, z] = at(k / count);
          fine_.push(x, y + 0.1, z, x, y + HIGH, z);
        }
        for (let k = 0; k <= bays; k++) {
          const [x, y, z] = at(k / bays);
          scene.add(
            new T.Mesh(new T.CylinderGeometry(0.02, 0.02, HIGH + 0.1, 8).translate(x, y + HIGH / 2 - 0.05, z), rail),
          );
        }
      }
    }
    pen(fine_, inkDark, 0.75);
  }
  return { tankSides };
}

/**
 * On the roof: spinning vents, a weathervane, flags and a kite
 * @param {Made} made
 */
export function onTheRoof({ scene, time, pen, inkDark, flat, stand }) {
  const ROOF = 8.06;
  const roofAt = (u, v, h = ROOF) => {
    const a = Math.atan(0.31);
    return [-4.72 + u * Math.cos(a) + v * Math.sin(a), h, -4 - u * Math.sin(a) + v * Math.cos(a)];
  };
  const perch = (texture, u, v, h, more) => {
    const [x, y, z] = roofAt(u, v);
    return stand(texture, x, z, h, { y, lo: 0.45, hi: 0.9, op: 1, keep: 1, ...more });
  };
  perch(vane(), -0.4, 4.6, 0.85);
  const vents = [
    [5.25, 0.9],
    [5.35, 3.7],
    [-0.45, 2.2],
  ].map(([along, down]) => {
    const vent = new T.Group();
    vent.position.set(.../** @type {Point} */ (roofAt(along, down)));
    const base = new T.CylinderGeometry(0.15, 0.2, 0.2, 20).translate(0, 0.1, 0);
    const ball = new T.SphereGeometry(1, 20, 14).scale(0.25, 0.2, 0.25).translate(0, 0.38, 0);
    const solid = { transparent: false, depthWrite: true };
    vent.add(new T.Mesh(base, flat(0xeef0ee, 1, solid)), new T.Mesh(ball, flat(0xfafaf8, 1, solid)));
    const lines = [];
    const hoop = (r, y) => {
      for (let i = 0; i < 20; i++)
        for (const k of [i, i + 1]) lines.push(r * Math.cos(k * 0.31416), y, r * Math.sin(k * 0.31416));
    };
    hoop(0.155, 0.2);
    hoop(0.205, 0.005);
    hoop(0.09, 0.575);
    for (let n = 0; n < 12; n++)
      for (let i = 0; i < 8; i++)
        for (const k of [i, i + 1]) {
          const lat = -1.1 + k * 0.29;
          const a = n * 0.5236 + k * 0.07;
          lines.push(
            0.258 * Math.cos(lat) * Math.cos(a),
            0.38 + 0.208 * Math.sin(lat),
            0.258 * Math.cos(lat) * Math.sin(a),
          );
        }
    pen(lines, inkDark, 0.9, { clipped: false, parent: vent });
    scene.add(vent);
    return vent;
  });
  {
    // flags along the garden side, between two poles
    const [a, b] = [roofAt(5.95, 0.2, ROOF + 0.95), roofAt(5.95, 5.1, ROOF + 0.95)];
    const { flags, rope } = bunting(a, b, 15, 0.26, { t: time, line: { value: inkDark } });
    scene.add(flags);
    for (const p of [a, b]) rope.push(p[0], ROOF, p[2], p[0], p[1] + 0.06, p[2]);
    pen(rope, inkDark, 1.3);
  }
  const kiteUp = stand(kite(), 5, -2.4, 1.25, { y: 9, lo: 0.45, hi: 0.9, op: 1, keep: 1 });
  const thread = pen(new Array(60).fill(0), inkDark, 0.6);
  const breezy = (time) => {
    for (const [i, v] of vents.entries()) v.rotation.y = time * (2.6 + 0.5 * i);
    const [x, y, z] = [5 + 0.35 * Math.sin(time * 0.5), 8.6 + 0.22 * Math.sin(time * 0.83 + 1), -2.4];
    kiteUp.position.set(x, y - 0.35, z);
    const from = roofAt(5.35, 4.9, ROOF + 0.55);
    const line = /** @type {T.InterleavedBufferAttribute} */ (thread.geometry.attributes.from).data;
    for (let i = 0; i < 10; i++)
      for (const k of [0, 1]) {
        const s = (i + k) / 10;
        const p = [
          from[0] + (x - from[0]) * s,
          from[1] + (y + 0.25 - from[1]) * s - 0.9 * s * (1 - s),
          from[2] + (z - from[2]) * s,
        ]; // prettier-ignore
        line.array.set(p, i * 6 + k * 3);
      }
    line.needsUpdate = true;
  };
  return { breezy };
}
