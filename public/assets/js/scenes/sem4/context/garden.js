/** Semester 4's courtyard: the outdoor shower, a barbecue, a hammock, stepping stones, beds and hens. */
/** @import { Point } from "types/kit.ts" */
import * as T from "three";
import { pipe, prism } from "../look/sheet.js";
import { BEDS } from "./hedge.js";
import { movingVertex, movingFragment, waterMoves, swingMoves } from "../shaders/garden.js";
import { cook, guest, child, hen } from "../life/courtyard.js";

/** Everything in the courtyard. Returns what moves it: call with the seconds. */
export function courtyard({ scene, skin, pen, stand, over, time, life, inkDark, inkSoft, inkPale }) {
  const timber = skin("timber", false);
  const metal = skin("metal", false);
  const plastic = skin("plastic", false);
  const stone = skin("paver", false);
  const cloth = skin("cloth", false);
  const lines = { dark: [], thin: [], pale: [], leaf: [] };
  const add = (g, material, to = lines.dark, parent = scene) => {
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    if (to) to.push(...new T.EdgesGeometry(g, 24).attributes.position.array);
    return mesh;
  };
  const box = (w, h, d, x, y, z, material = timber, to = lines.dark) =>
    add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), material, to);
  /** A drawn thing that moves by itself: always turned to the reader, like the people. */
  const moving = (w, h, at, fragment) => {
    const geometry = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        ...over,
        uniforms: { t: time, a: { value: 0 }, line: { value: inkPale } },
        vertexShader: movingVertex,
        fragmentShader: movingFragment({ fragment }),
      }),
    );
    mesh.position.set(.../** @type {Point} */ (at));
    mesh.renderOrder = 5;
    mesh.userData = { h, flip: 1, op: 1, keep: 0.1, map: { image: { width: w, height: h } } };
    scene.add(mesh);
    life.push(mesh);
  };

  // ---- the outdoor shower: slats, a tray with a drain, pipe and rose, a towel over the side
  {
    const [x0, x1, z0, z1, top] = [12.09, 13.29, 4.57, 5.77, 2.12];
    const leafLines = lines.leaf;
    for (let k = 0.1; k < 1.15; k += 0.1) {
      leafLines.push(
        x0 + k,
        0.06,
        z1 + 0.005,
        x0 + k,
        top,
        z1 + 0.005,
        x1 + 0.005,
        0.06,
        z0 + k,
        x1 + 0.005,
        top,
        z0 + k,
      );
      leafLines.push(x0 - 0.005, 0.06, z0 + k, x0 - 0.005, top, z0 + k);
    }
    for (const y of [0.3, 1.86]) {
      leafLines.push(x0, y, z1 + 0.01, x1, y, z1 + 0.01, x1 + 0.01, y, z0, x1 + 0.01, y, z1);
    }
    box(1.02, 0.06, 1.02, 12.69, 0, 5.17, stone);
    for (const r of [0.07, 0.04])
      for (let i = 0; i < 12; i++)
        for (const k of [i, i + 1])
          lines.pale.push(12.69 + r * Math.cos(k * 0.5236), 0.064, 5.17 + r * Math.sin(k * 0.5236));
    const run = [
      [12.25, 0.06, 5.62],
      [12.25, 2.72, 5.62],
      [12.69, 2.72, 5.17],
      [12.69, 2.6, 5.17],
    ]; // prettier-ignore
    add(pipe(run, 0.028), metal, null);
    add(new T.CylinderGeometry(0.06, 0.17, 0.07, 20).translate(12.69, 2.56, 5.17), metal);
    for (let i = 1; i < run.length; i++) lines.pale.push(...run[i - 1], ...run[i]);
    // a towel over the wall, sandals and a bucket by the way in
    add(
      prism(
        [
          [12.5, 1.36, 5.79],
          [12.98, 1.36, 5.79],
          [12.98, 2.14, 5.79],
          [12.5, 2.14, 5.79],
        ],
        [0, 0, 0.03],
      ),
      stone,
      lines.pale,
    ); // prettier-ignore
    for (const y of [1.44, 1.48, 1.9]) lines.pale.push(12.5, y, 5.825, 12.98, y, 5.825);
    for (const x of [13.5, 13.64]) box(0.09, 0.03, 0.24, x, 0, 4.9, plastic, lines.pale);
    add(new T.CylinderGeometry(0.15, 0.11, 0.27, 18).translate(13.62, 0.135, 5.4), metal, lines.pale);
    moving(0.42, 2.5, [12.69, 0.06, 5.17], waterMoves); // prettier-ignore
  }

  // ---- the barbecue: half an oil drum on legs, a table and bench, someone cooking and someone waiting
  {
    const [x, z] = [12.1, -4.3];
    const drum = new T.CylinderGeometry(0.29, 0.29, 0.95, 24, 1, false, 0, Math.PI).rotateX(-Math.PI / 2);
    drum.rotateZ(-Math.PI / 2).rotateY(Math.PI / 2);
    add(drum.translate(x, 0.86, z), metal);
    box(0.95, 0.02, 0.56, x, 0.845, z, plastic);
    for (const a of [-0.36, 0.36])
      for (const b of [-0.2, 0.2])
        add(
          pipe(
            [
              [x + a, 0.68, z + b],
              [x + a * 1.15, 0, z + b * 1.4],
            ],
            0.018,
          ),
          metal,
          null,
        ); // prettier-ignore
    for (const a of [-0.36, 0.36])
      for (const b of [-0.2, 0.2]) lines.dark.push(x + a, 0.68, z + b, x + a * 1.15, 0, z + b * 1.4);
    for (let k = -0.42; k <= 0.43; k += 0.07) lines.thin.push(x + k, 0.88, z - 0.27, x + k, 0.88, z + 0.27);
    // three fish on the bars
    for (const k of [-0.28, 0, 0.28]) {
      const o = [];
      for (let i = 0; i <= 14; i++) {
        const q = (i / 14) * 6.2832;
        o.push([x + k + 0.055 * Math.sin(q) * (1 + 0.2 * Math.cos(q)), 0.9, z + 0.15 * Math.cos(q)]);
      }
      for (let i = 1; i < o.length; i++) lines.pale.push(...o[i - 1], ...o[i]);
      lines.pale.push(x + k, 0.9, z - 0.15, x + k - 0.05, 0.9, z - 0.23, x + k - 0.05, 0.9, z - 0.23);
      lines.pale.push(x + k + 0.05, 0.9, z - 0.23, x + k + 0.05, 0.9, z - 0.23, x + k, 0.9, z - 0.15);
    }
    moving(1.5, 2.6, [x, 0.9, z], swingMoves); // prettier-ignore
    stand(cook(), x - 0.75, z + 0.25, 1.72, { lo: 0.45, hi: 0.9 });
    // the table: a top on trestles, with plates, a bottle and a halved coconut; benches either side
    const [tableX, tableZ] = [x + 1.95, z + 1.55];
    for (let i = 0; i < 5; i++) box(1.7, 0.035, 0.14, tableX, 0.72, tableZ - 0.31 + i * 0.155, timber, lines.thin);
    for (const a of [-0.65, 0.65]) {
      box(0.06, 0.72, 0.5, tableX + a, 0, tableZ, timber);
      for (const b of [-0.72, 0.72]) box(0.05, 0.42, 0.24, tableX + a, 0, tableZ + b, timber);
    }
    for (const b of [-0.72, 0.72]) box(1.6, 0.035, 0.28, tableX, 0.42, tableZ + b, timber);
    for (const [a, b, r] of [
      [-0.5, 0.12, 0.12],
      [0.1, -0.14, 0.12],
      [0.55, 0.14, 0.12],
    ])
      add(new T.CylinderGeometry(r, r * 0.7, 0.02, 18).translate(tableX + a, 0.767, tableZ + b), stone, lines.pale); // prettier-ignore
    for (const [a, b] of [
      [-0.2, 0.1],
      [0.32, -0.05],
      [-0.62, -0.16],
    ])
      add(new T.CylinderGeometry(0.035, 0.03, 0.13, 10).translate(tableX + a, 0.82, tableZ + b), metal, lines.pale); // prettier-ignore
    stand(guest(), x + 1.1, z + 0.75, 1.25, { lo: 0.45, hi: 0.9 });
    // a stack of firewood and a few coconuts
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [2, 0],
      [0.5, 1],
      [1.5, 1],
      [1, 2],
    ])
      add(
        new T.CylinderGeometry(0.075, 0.075, 0.6, 9)
          .rotateX(Math.PI / 2)
          .translate(x + 0.75 + i * 0.155, 0.08 + j * 0.135, z - 0.75),
        timber,
        lines.thin,
      ); // prettier-ignore
  }

  // ---- a hammock slung from the column to the nearest tree
  const hammock = new T.Group();
  {
    const [left, right, y, z] = [0.1, 2.8, 1.45, 3.2];
    hammock.position.set(1.72, y, z);
    hammock.rotation.set(0, 0.41, 0, "YXZ");
    scene.add(hammock);
    const [columns, rows] = [16, 6];
    const at = (i, j) => {
      const k = i / columns;
      const wide = 0.52 * Math.sin(Math.PI * Math.min(1, Math.max(0, k * 1.24 - 0.12))) ** 0.45;
      const v = (j / rows) * 2 - 1;
      return [
        left + (right - left) * (0.12 + 0.76 * k),
        -0.72 * (1 - (2 * k - 1) ** 2) - 0.12 + 0.16 * v * v,
        v * wide,
      ];
    };
    const points = [];
    const lines = [];
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < rows; j++) {
        const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        points.push(...p, ...q, ...r, ...p, ...r, ...s);
        if (j % 2 === 0) lines.push(...p, ...q);
        if (j === rows - 1) lines.push(...s, ...r);
        if (i === 0) lines.push(...p, ...s);
        if (i === columns - 1) lines.push(...q, ...r);
      }
    for (let j = 0; j <= rows; j++) lines.push(left, 0, 0, ...at(0, j), right, 0, 0, ...at(columns, j));
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    cloth.side = T.DoubleSide;
    add(geometry, cloth, null, hammock);
    pen(lines, inkPale, 1, { parent: hammock });
  }

  // ---- stepping stones from the gate to the deck, and raised beds along the side wall
  {
    const from = [15.6, 0.95];
    for (let i = 0; i < 20; i++) {
      const k = i / 19;
      const x = from[0] + (1.75 - from[0]) * k;
      const z = 0.42 + 0.5 * Math.cos(k * 5.2) + (i % 2 ? 0.13 : -0.13) - 0.55 * k * k * k;
      const o = Array.from({ length: 7 }, (_, j) => {
        const r = 0.25 + 0.06 * Math.sin(i * 7.1 + j * 2.3);
        return [x + r * 1.15 * Math.cos(j * 0.8976), 0.012, z + r * Math.sin(-j * 0.8976)];
      });
      add(prism(o, [0, 0.025, 0]), stone, lines.thin);
    }
    for (const x of BEDS) box(1.9, 0.3, 0.7, x, 0, 6.95, timber);
  }

  // ---- a child with a ball, and hens
  const kid = stand(child(), 8.7, 0.1, 1.15, { lo: 0.45, hi: 0.9 });
  const [up, down] = [hen(false), hen(true)];
  const hens = [
    [10.5, 6.5],
    [9.9, 6.1],
    [5.2, 4.6],
    [12.4, 3.2],
  ].map(([x, z], i) => stand(i % 2 ? down : up, x, z, 0.46, { lo: 0.45, hi: 0.9, flip: i % 3 ? 1 : -1 })); // prettier-ignore

  pen(lines.dark, inkDark, 0.9);
  pen(lines.thin, inkSoft, 0.7);
  pen(lines.pale, inkPale, 0.8);
  pen(lines.leaf, inkDark, 0.7);
  return (t) => {
    hammock.rotation.x = 0.13 * Math.sin(t * 1.15);
    kid.position.y = 0.05 * Math.abs(Math.sin(t * 5));
    hens.forEach((m, i) => {
      const map = Math.sin(t * 1.7 + i * 2.1) > 0.25 ? down : up; // a peck now and then
      m.material.uniforms.map.value = m.userData.map = map;
    });
  };
}
