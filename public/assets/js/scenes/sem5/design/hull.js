/**
 * The hull's concrete, resolved, and where steel meets it. The model has the shell, the tanks' lid and a ring wall;
 * here are a ring beam at the rim for the deck to bear on, walls between the six chambers, a splayed kicker under
 * the ring wall, a pier with anchors under each stem, hatches, and bollards anchored in the ring beam.
 */
import * as T from "three";
import { bench, PIER } from "./steel.js";

const RAD = Math.PI / 180;
export const RIM = 6.33; // the middle of the ring beam, where the bollards stand

// a profile, as radius and height, turned round the axis, with its faces outward
export function turned(profile) {
  const geometry = new T.LatheGeometry(
    [...profile, profile[0]].map(([r, y]) => new T.Vector2(r, y)),
    96,
  );
  const area = profile.reduce((sum, [r, y], i) => {
    const [r1, y1] = profile[(i + 1) % profile.length];
    return sum + r * y1 - r1 * y;
  }, 0);
  if (area < 0) {
    const ix = geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  }
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// a wall standing on a radius: its outline as radius and height
const wall = (outline, thick, deg) =>
  new T.ExtrudeGeometry(new T.Shape(outline.map(([r, y]) => new T.Vector2(r, y))), {
    depth: thick,
    bevelEnabled: false,
  })
    .rotateY(-Math.PI / 2)
    .translate(thick / 2, 0, 0)
    .rotateY(deg * RAD);

/** The model's hull wall runs up to the deck: stop it under the ring beam that is cast on it. */
export function trimWall(g) {
  const positions = g.attributes.position;
  for (let i = 0; i < positions.count; i++)
    if (positions.getY(i) > -0.56 && Math.hypot(positions.getX(i), positions.getZ(i)) > 6.1) positions.setY(i, -0.56);
}

export function hull({ house, solid, concrete, steel, dark, profile }) {
  const shell = (y) => {
    const f = (y + 3) * 10;
    return T.MathUtils.lerp(profile[Math.floor(f)], profile[Math.floor(f) + 1], f % 1);
  };
  const cast = (g) => {
    // nothing below the ring beam may come through the hull's skin
    const positions = g.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const y = Math.max(positions.getY(i), -2.94);
      if (y > -0.6) continue;
      // the measured profile runs a step wide, so read it a step lower
      const most = shell(Math.max(-3, y - 0.1)) - 0.04;
      const pull = Math.min(1, most / Math.hypot(positions.getX(i), positions.getZ(i)));
      positions.setXYZ(i, positions.getX(i) * pull, y, positions.getZ(i) * pull);
    }
    solid(g, concrete, house).layers.enable(1); // in the white outline too
  };
  // the ring beam at the rim, square as in the detail, with the deck's tray over it and the fender on its face
  cast(
    turned([
      [6.16, -0.155],
      [6.16, -0.56],
      [6.5, -0.56],
      [6.5, -0.155],
    ]),
  );
  // the kicker under the ring wall, splayed into the tanks
  cast(
    turned([
      [3.77, -2.36],
      [3.77, -2.74],
      [4.3, -2.74],
      [4.3, -2.42],
      [4.03, -2.2],
    ]),
  );
  const { at, done } = bench();
  for (let i = 0; i < 6; i++) {
    const deg = 30 + i * 60;
    const outline = [
      [4.0, -1.68],
      [4.0, -2.72],
    ];
    for (let y = -2.7; y < -1.69; y += 0.1) outline.push([shell(y) - 0.08, y]);
    cast(wall([...outline, [5.8, -1.68]], 0.12, deg));
    // the deck's beam, cleated to a plate anchored in the ring beam
    const frame = at(deg);
    frame.box(0, -0.225, 6.15, 0.34, 0.14, 0.016);
    for (const x of [-1, 1]) {
      frame.box(x * 0.058, -0.205, 6.08, 0.012, 0.09, 0.13);
      for (const y of [-0.19, -0.26]) frame.bolt(x * 0.13, y, 6.142, 2);
    }
    // a hatch in each chamber's lid
    const h = at(197 + i * 60);
    for (const [r, top] of [
      [0.27, 0.025],
      [0.2, 0.05],
    ])
      h.disc(0, -1.635, 4.75, r, top);
    h.box(0, -1.57, 4.75, 0.16, 0.02, 0.02);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      h.bolt(Math.cos(a) * 0.236, -1.61, 4.75 + Math.sin(a) * 0.236, 1);
    }
  }
  for (const deg of [30, 150, -90]) {
    // a pier cast with the ring wall, and the grout under the stem's base plate
    cast(new T.BoxGeometry(0.6, 1.12, 0.56).translate(0, PIER - 0.6, 4).rotateY(deg * RAD));
    cast(new T.BoxGeometry(0.52, 0.04, 0.46).translate(0, PIER - 0.02, 4).rotateY(deg * RAD));
  }
  for (let i = 0; i < 8; i++) {
    // bollards: standing on the ring beam, a flange on the deck's edge and anchors down into the concrete
    const frame = at(22.5 + i * 45);
    frame.disc(0, 0, RIM, 0.2, 0.012);
    frame.disc(0, -0.155, RIM, 0.13, 0.155);
    frame.box(0, -0.143, RIM, 0.34, 0.024, 0.32);
    for (const [x, z] of [
      [-0.13, -0.11],
      [0.13, -0.11],
      [-0.13, 0.11],
      [0.13, 0.11],
    ])
      frame.disc(x, -0.5, RIM + z, 0.012, 0.4);
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.5) * Math.PI) / 3;
      frame.bolt(Math.cos(a) * 0.178, 0.012, RIM + Math.sin(a) * 0.178, 1);
    }
  }
  done({ house, solid, steel, dark });
}
