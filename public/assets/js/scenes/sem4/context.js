/** Around the design: ground, garden, next door, the street. */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { courtyard } from "./context/garden.js";
import { planting } from "./context/hedge.js";
import { neighbours, street } from "./context/street.js";
import { palm } from "./context/palm.js";
import { plotOutline, plotSides, soil } from "./context/plot.js";
import { gardenNoise, gardenStipple, houseVertex, houseFragment } from "./shaders/context.js";

/**
 * The ground: the garden's stipple, the earth below, and where the block ends
 * @param {Made} made
 */
export function ground({ scene, clip, sliced, time, cutZ, paper, NOISE, pen, red }) {
  // ---- the ground: the garden's stipple inside the coral wall, plain paper beyond it
  const garden = new T.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: clip, transparent: true });
  garden.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { e: sliced, t: time, bg: { value: paper } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", gardenNoise({ NOISE }))
      .replace("#include <opaque_fragment>", gardenStipple);
  };
  const outline = plotOutline([-14, 21, -19, 11.5], 3);
  const lid = new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2);
  const ground = new T.Mesh(lid, garden);
  ground.position.y = -0.005;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  scene.add(ground);
  const under = new T.Mesh(ground.geometry, new T.MeshBasicMaterial({ colorWrite: false, clippingPlanes: clip }));
  under.position.y = -0.012;
  under.layers.enable(1);
  under.renderOrder = -2;
  scene.add(under);
  const range = { value: new T.Vector2(-14, 21) };
  const grow = { value: 0 };
  const earth = soil({ e: sliced, cutZ, range, grow });
  earth.renderOrder = -1;
  scene.add(earth);
  const flanks = soil({ e: sliced, cutZ, range, grow }, plotSides(outline));
  flanks.position.y = -0.005;
  flanks.material.side = T.BackSide; // only the sides that face the reader
  flanks.renderOrder = -1.5; // before the cut face, which covers the sides behind it
  scene.add(flanks);
  const rim = pen(
    outline.flatMap(([x, z], i) => [
      x,
      0,
      z,
      outline[(i + 1) % outline.length][0],
      0,
      outline[(i + 1) % outline.length][1],
    ]),
    red,
    2.2,
  );
  /** Where the block starts and ends, along a cut at z. */
  const across = (z) => {
    const at = [];
    outline.forEach(([x, a], i) => {
      const [u, b] = outline[(i + 1) % outline.length];
      if (a > z !== b > z) at.push(x + ((u - x) * (z - a)) / (b - a));
    });
    return at.length > 1 ? [Math.min(...at), Math.max(...at)] : null;
  };
  return { ground, under, range, grow, earth, flanks, rim, across };
}

/**
 * The neighbour, dashed
 * @param {Made} made
 */
export function nextDoor({ pen, green }) {
  const next = (() => {
    const [x0, x1, z0, z1] = [-2.8, 15.7, 8.9, 11.45];
    const [hip, high_] = [2.4, 3.95]; // the roof, where the block is cut through it
    const L = [];
    const run = (...p) => p.slice(1).forEach((q, i) => L.push(...p[i], ...q));
    for (const y of [0, 3]) run([x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]);
    run([x0, 0, z0], [x0, 3, z0], [x0 + hip, high_, z1]);
    run([x1, 0, z0], [x1, 3, z0], [x1 - hip, high_, z1]);
    run([x0, 0, z1], [x0, 3, z1], [x0 + hip, high_, z1], [x1 - hip, high_, z1], [x1, 3, z1], [x1, 0, z1]);
    return pen(L, green, 0.8, { dash: 0.3, clipped: false });
  })();
  return { next };
}

/**
 * The trees, where the plan has them, and the hedge
 * @param {Made} made
 */
export function trees({ plant, stand }) {
  const plan = (px, py) => [15.9 - (1560 - px) / 48.5, -7.5 + (py - 650) / 48.5];
  [
    [997, 790, 2.9, 1],
    [1185, 787, 2.5, 3],
    [1300, 787, 2.1, 2],
    [980, 955, 2.0, 2],
    [1120, 958, 2.7, 1],
    [1000, 1113, 2.1, 3],
    [1120, 1270, 2.9, 1],
    [1257, 1252, 2.2, 2],
  ].forEach(([px, py, h, n], i) => {
    stand(`tree${n}`, ...plan(px, py), h, { ...plant, op: 0.86, sway: 0.012, flip: i % 2 ? -1 : 1 });
  });
  stand("hedge", 12.2, 1.6, 1.8, { lo: 0.42, hi: 0.86 });
}

/**
 * Palms behind the wall
 * @param {Made} made
 */
export function palms({ plant, stand }) {
  // beyond the drawing: palms behind the wall, washing out, a bicycle by the gate, butterflies
  const palms = [palm(0), palm(1)];
  [
    [-12.6, -12.4, 6.8, 0],
    [-9, -12.4, 7.8, 1],
    [4.2, -12.4, 6.4, 1],
    [7.3, -12.4, 7.6, 0],
    [13.4, -12.4, 6.2, 1],
    [16.5, -4.9, 5.6, 0],
  ].forEach(([x, z, h, n], i) => {
    stand(palms[n], x, z, h, { ...plant, op: 0.9, sway: 0.03, keep: 0.62, flip: i % 3 ? 1 : -1 });
  });
}

/**
 * The hedge, the beds and the courtyard
 * @param {Made} made
 */
export function gardenBeds({ scene, sliced, time, cutZ, skin, pen, red, redSoft, green, blue, over, life, stand }) {
  planting({ scene, over, time, cutZ, sliced });
  const lively = courtyard({ scene, skin, pen, stand, over, time, life, red, soft: redSoft, blue, green });
  return { lively };
}

/**
 * The houses across the road, the street and its lamp posts
 * @param {Made} made
 */
export function acrossTheRoad({ sharp, scene, sliced, pen, green, blueDark, over, flat, grow }) {
  // ---- across the road: the same houses the section shows behind the wall, with some depth
  const [fronts, roofs] = neighbours(sharp * 0.55);
  for (const [geometry, map] of [...fronts, ...roofs]) {
    const above = roofs.some(([o]) => o === geometry);
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        ...over,
        uniforms: {
          map: { value: map },
          e: sliced,
          grow,
          above: { value: above ? 1 : 0 },
          line: { value: new T.Color(0x3f7359) },
        },
        vertexShader: houseVertex,
        fragmentShader: houseFragment,
      }),
    );
    mesh.position.z = above ? -12.89 : -12.9;
    mesh.renderOrder = above ? 1.1 : 1;
    scene.add(mesh);
  }
  const outdoors = []; // what the section leaves out: [material, how strong]
  {
    outdoors.push(...street({ scene, flat, pen, green, blue: blueDark }));
    // lamp posts along the far pavement, and the cable slung between them
    const postLines = [];
    const posts = [-11.2, -4.4, 2.6, 9.7, 16.2];
    for (const [i, x] of posts.entries()) {
      postLines.push(x, 0, -12.35, x, 5, -12.35, x + 0.05, 0, -12.35, x + 0.05, 5, -12.35);
      postLines.push(x, 4.75, -12.35, x + 0.1, 4.95, -11.6, x + 0.1, 4.95, -11.6, x + 0.1, 4.88, -11.2);
      postLines.push(x - 0.3, 4.55, -12.35, x + 0.35, 4.55, -12.35);
      const to = posts[i + 1];
      if (to === undefined) continue;
      for (const [o, sag] of [
        [-0.28, 0.5],
        [0.3, 0.62],
      ]) // prettier-ignore
        for (let n = 0; n < 12; n++)
          for (const k of [n / 12, (n + 1) / 12])
            postLines.push(x + o + (to - x) * k, 4.55 - sag * 4 * k * (1 - k), -12.35);
    }
    const wires = pen(postLines, blueDark, 0.9);
    outdoors.push([wires.material, 0.85]);
  }
  return { outdoors };
}
