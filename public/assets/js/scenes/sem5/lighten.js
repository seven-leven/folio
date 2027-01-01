/**
 * Less work for the same picture, so the scene runs on a phone: the roof's height without searching all of it, still
 * things of one material drawn in one go, and, on a phone, neighbours with fewer faces than could be seen from here.
 */
import * as T from "three";
import { members } from "./design/steel.js";

/** A phone or a tablet: drawn with smaller shadows, a smaller outline mask and lighter neighbours. */
export const PHONE = matchMedia("(pointer: coarse)").matches;

/**
 * Where a plumb line at x, z meets a mesh, in the mesh's own axes: every height, in no order. Its faces are sorted
 * into squares once, so each question looks at a few of them.
 */
export function plumb(mesh, square = 0.25) {
  const { index, attributes } = mesh.geometry;
  const at = attributes.position;
  const squares = new Map();
  const key = (i, j) => i * 4096 + j;
  for (let f = 0; f < index.count; f += 3) {
    const [a, b, c] = [index.getX(f), index.getX(f + 1), index.getX(f + 2)];
    const [ax, az, bx, bz, cx, cz] = [at.getX(a), at.getZ(a), at.getX(b), at.getZ(b), at.getX(c), at.getZ(c)];
    const double = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (!double) continue; // upright: the line runs along it
    const face = [ax, at.getY(a), az, bx, at.getY(b), bz, cx, at.getY(c), cz, double];
    const [low, high] = [Math.min, Math.max].map((m) =>
      [m(ax, bx, cx), m(az, bz, cz)].map((v) => Math.floor(v / square)),
    );
    for (let i = low[0]; i <= high[0]; i++)
      for (let j = low[1]; j <= high[1]; j++) {
        const list = squares.get(key(i, j));
        if (list) list.push(face);
        else squares.set(key(i, j), [face]);
      }
  }
  return (x, z) => {
    const heights = [];
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz, double] of squares.get(
      key(Math.floor(x / square), Math.floor(z / square)),
    ) ?? []) {
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / double;
      const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / double;
      if (u >= 0 && v >= 0 && u + v <= 1) heights.push(ay + u * (by - ay) + v * (cy - ay));
    }
    return heights;
  };
}

/**
 * Draws the still things under `root` in one go where they are made alike: same parent, same material (its
 * userData.same says so), same shadows and layers. A solid has to sit at its parent's own origin, as its texture is
 * laid in its own axes; a picture may stand anywhere, if its userData.still says it stays there.
 */
export function join(root) {
  const alike = new Map();
  root.traverse((mesh) => {
    const same = mesh.material?.userData?.same;
    if (!same || mesh.constructor !== T.Mesh || mesh.name || mesh.children.length || mesh.customDepthMaterial) return;
    if (!mesh.frustumCulled || !mesh.visible) return;
    mesh.updateMatrix();
    if (!mesh.userData.still && !mesh.matrix.equals(new T.Matrix4())) return;
    const key = [
      mesh.parent.id,
      same,
      mesh.castShadow,
      mesh.receiveShadow,
      mesh.layers.mask,
      mesh.renderOrder,
      Object.keys(mesh.geometry.attributes).sort(),
    ].join("|");
    if (alike.has(key)) alike.get(key).push(mesh);
    else alike.set(key, [mesh]);
  });
  for (const list of alike.values()) {
    if (list.length < 2) continue;
    const [first] = list;
    const geometries = list.map((mesh) =>
      mesh.userData.still ? mesh.geometry.applyMatrix4(mesh.matrix) : mesh.geometry,
    );
    const geometry = new T.BufferGeometry();
    const total = geometries.reduce((sum, g) => sum + g.attributes.position.count, 0);
    for (const [name, { itemSize }] of Object.entries(first.geometry.attributes)) {
      const all = new Float32Array(total * itemSize);
      let at = 0;
      for (const g of geometries) {
        all.set(g.attributes[name].array, at);
        at += g.attributes[name].array.length;
      }
      geometry.setAttribute(name, new T.BufferAttribute(all, itemSize));
    }
    const faces = new Uint32Array(geometries.reduce((sum, g) => sum + (g.index ?? g.attributes.position).count, 0));
    let [at, base] = [0, 0];
    for (const g of geometries) {
      const { count } = g.attributes.position;
      if (g.index) for (let i = 0; i < g.index.count; i++) faces[at++] = base + g.index.array[i];
      else for (let i = 0; i < count; i++) faces[at++] = base + i;
      base += count;
    }
    geometry.setIndex(new T.BufferAttribute(faces, 1));
    const mesh = new T.Mesh(geometry, first.material);
    Object.assign(mesh, {
      castShadow: first.castShadow,
      receiveShadow: first.receiveShadow,
      renderOrder: first.renderOrder,
    });
    mesh.layers.mask = first.layers.mask;
    first.parent.add(mesh);
    for (const old of list) old.removeFromParent();
  }
}

const areaOf = (at, a, b, c) => {
  const [ux, uy, uz] = [at.getX(b) - at.getX(a), at.getY(b) - at.getY(a), at.getZ(b) - at.getZ(a)];
  const [vx, vy, vz] = [at.getX(c) - at.getX(a), at.getY(c) - at.getY(a), at.getZ(c) - at.getZ(a)];
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
};

/**
 * The same shape with fewer faces: corners of a piece within `cells[0]` metres that face the same way become one. A
 * piece that would lose more than a tenth of its surface, such as a thin bar, tries the next cell, then stays as it is.
 */
export function coarser(geometry, cells) {
  const { position: at, normal } = geometry.attributes;
  const old = geometry.index.array;
  const piece = new Int32Array(at.count);
  const pieces = members(geometry).map((corners) => ({ corners, faces: [] }));
  pieces.forEach(({ corners }, n) => {
    for (const i of corners) piece[i] = n;
  });
  for (let f = 0; f < old.length; f += 3) pieces[piece[old[f]]].faces.push(f);
  const stands = new Uint32Array(at.count); // which corner each one becomes
  const same = (i) => i;
  const taken = (i) => stands[i];
  const area = (faces, as) => faces.reduce((sum, f) => sum + areaOf(at, as(old[f]), as(old[f + 1]), as(old[f + 2])), 0);
  const out = [];
  for (const { corners, faces } of pieces) {
    const all = area(faces, same);
    const fits = cells.some((cell) => {
      const first = new Map();
      for (const i of corners) {
        const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => Math.round(v / cell) + 512);
        const [a, b, c] = [normal.getX(i), normal.getY(i), normal.getZ(i)].map((v) => Math.round(v * 2) + 2);
        const key = (((x * 1024 + y) * 1024 + z) * 5 + a) * 25 + b * 5 + c;
        if (!first.has(key)) first.set(key, i);
        stands[i] = first.get(key);
      }
      return Math.abs(area(faces, taken) / all - 1) < 0.1;
    });
    const as = fits ? taken : same;
    for (const f of faces) {
      const [a, b, c] = [as(old[f]), as(old[f + 1]), as(old[f + 2])];
      if (a !== b && b !== c && c !== a) out.push(a, b, c);
    }
  }
  const light = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) light.setAttribute(name, attribute);
  light.setIndex(out);
  return light;
}
