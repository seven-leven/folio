/**
 * A grey reef shark that keeps circling the hull, and the bigger fish that make way for it. Modelled here: a lofted
 * body with flat fins, bent by its own swimming. Everything is in the sea's frame, which turns with the viewer:
 * x across the picture, z out of it, 0 where the water is cut.
 */
import * as T from "three";
import { sharkBend, sharkInk } from "../shaders/shark.js";

const LONG = 3.5;
// from the nose: how far along, half height above, half height below, half width
const BODY = [
  [0, 0.003, 0.003, 0.004],
  [0.012, 0.013, 0.008, 0.016],
  [0.05, 0.027, 0.02, 0.034],
  [0.12, 0.045, 0.038, 0.05],
  [0.22, 0.066, 0.058, 0.062],
  [0.34, 0.078, 0.076, 0.066],
  [0.46, 0.07, 0.072, 0.056],
  [0.58, 0.05, 0.053, 0.04],
  [0.68, 0.033, 0.033, 0.026],
  [0.76, 0.021, 0.02, 0.016],
  [0.82, 0.017, 0.015, 0.009],
  [0.86, 0.01, 0.009, 0.003],
];
// flat fins: along, up, out; the last number is how dark the edge is there
const FINS = [
  [
    [0.345, 0.07, 0, 0],
    [0.385, 0.125, 0, 0.1],
    [0.42, 0.172, 0, 0.35],
    [0.436, 0.168, 0, 0.5],
    [0.44, 0.115, 0, 0.35],
    [0.485, 0.066, 0, 0.3],
  ],
  [
    [0.66, 0.034, 0, 0.2],
    [0.69, 0.056, 0, 0.8],
    [0.7, 0.042, 0, 0.8],
    [0.725, 0.024, 0, 0.6],
  ],
  [
    [0.66, -0.032, 0, 0.2],
    [0.695, -0.066, 0, 0.9],
    [0.7, -0.046, 0, 0.9],
    [0.722, -0.024, 0, 0.6],
  ],
  [
    [0.8, 0.012, 0, 0],
    [0.9, 0.052, 0, 0.1],
    [1, 0.1, 0, 0.9],
    [0.985, 0.068, 0, 1],
    [0.955, 0.052, 0, 1],
    [0.905, 0.004, 0, 0.9],
    [0.868, -0.022, 0, 0.9],
    [0.888, -0.125, 0, 1],
    [0.862, -0.1, 0, 0.5],
    [0.8, -0.012, 0, 0],
  ],
  ...[1, -1].flatMap((sign) => [
    [
      [0.27, -0.04, 0.05 * sign, 0],
      [0.34, -0.066, 0.13 * sign, 0.05],
      [0.43, -0.09, 0.2 * sign, 0.7],
      [0.435, -0.085, 0.185 * sign, 0.9],
      [0.385, -0.062, 0.1 * sign, 0.5],
      [0.355, -0.05, 0.045 * sign, 0.1],
    ],
    [
      [0.535, -0.052, 0.03 * sign, 0],
      [0.575, -0.076, 0.062 * sign, 0.6],
      [0.595, -0.07, 0.055 * sign, 0.8],
      [0.595, -0.046, 0.022 * sign, 0.2],
    ],
  ]),
];

function shape() {
  const [points, colours, along, faces] = [[], [], [], []];
  const line = [1, 2, 3].map(
    (k) =>
      new T.CatmullRomCurve3(
        BODY.map((b) => new T.Vector3(b[0], b[k], 0)),
        false,
        "centripetal",
      ),
  );
  const [rows, round] = [56, 28];
  for (let i = 0; i <= rows; i++) {
    const [up, down, wide] = line.map((c) => c.getPoint((i / rows) ** 1.15));
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      points.push((0.5 - up.x) * LONG, s * (s > 0 ? up.y : down.y) * LONG, c * wide.y * LONG);
      along.push(up.x, s);
      colours.push(0);
      if (i < rows && j < round) {
        const q = i * (round + 1) + j;
        faces.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1);
      }
    }
  }
  for (const fin of FINS) {
    const flat = Math.abs(fin[1][2]) > 0; // the paired ones lie flat
    const first = points.length / 3;
    for (const [s, y, z, dark] of fin) {
      points.push((0.5 - s) * LONG, y * LONG, z * LONG);
      along.push(s, flat ? 0.4 : y > 0 ? 1 : 0.2);
      colours.push(dark);
    }
    const on = fin.map(([s, y, z]) => new T.Vector2(s, flat ? Math.abs(z) : y));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(on, [])) faces.push(first + a, first + b, first + c);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("dark", new T.Float32BufferAttribute(colours, 1));
  geometry.setAttribute("place", new T.Float32BufferAttribute(along, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export function shark({ sea, SHARED, wake, fish }) {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
  material.customProgramCacheKey = () => "sem5-shark";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.t = SHARED.t;
    shader.vertexShader =
      `attribute float dark;attribute vec2 place;varying float vD;varying vec2 vS;varying vec3 vP;uniform float t;\n${shader.vertexShader}`.replace(
        "#include <begin_vertex>",
        sharkBend({ LONG }),
      );
    shader.fragmentShader =
      `varying float vD;varying vec2 vS;varying vec3 vP;uniform float t;\n${shader.fragmentShader}`.replace(
        "#include <color_fragment>",
        sharkInk,
      );
  };
  const body = new T.Mesh(shape(), material);
  body.frustumCulled = false;
  body.rotation.order = "YZX";
  const black = new T.MeshBasicMaterial({ color: 0x15181a });
  const pale = new T.MeshBasicMaterial({ color: 0xb9beb4 });
  for (const s of [1, -1]) {
    for (const [r, out, paint] of /** @type {[number, number, T.Material][]} */ ([
      [0.03, 0, pale],
      [0.02, 0.013, black],
    ])) {
      const eye = new T.Mesh(new T.SphereGeometry(r, 14, 10), paint);
      eye.position.set((0.5 - 0.085) * LONG, 0.012 * LONG, s * (0.0415 * LONG + out));
      body.add(eye);
    }
  }
  sea.add(body);

  const dart = fish.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const at = (a, back, deep, to) => {
    const sin = Math.sin(a);
    return to.set(
      10.4 * Math.cos(a),
      -2.75 - (1.5 - 0.14 * deep) * sin * sin,
      sin > 0 ? 0.75 * sin ** 0.5 : back * -sin,
    );
  };
  const [here, next] = [wake.value, new T.Vector3()];

  /** Once a frame, after the fish have moved. `deep` is how far the cut is in front of the house's middle. */
  return (time, dt, deep) => {
    const angle = 1.35 + time * 0.2;
    const back = -8.5 - deep;
    at(angle, back, deep, here);
    at(angle + 0.03, back, deep, next).sub(here);
    body.position.copy(here);
    body.rotation.set(
      0.12 * Math.sin(angle * 2),
      Math.atan2(-next.z, next.x),
      Math.atan2(next.y, Math.hypot(next.x, next.z)),
    );
    fish.forEach((q, i) => {
      const d = dart[i];
      const [x, y] = [q.position.x + d.x - here.x, q.position.y + d.y - here.y];
      const near = Math.exp(-(x * x * 0.16 + y * y * 0.35 + here.z * here.z * 0.12));
      const l = Math.hypot(x, y) + 0.01;
      d.vx += ((x / l) * near * 26 - d.x * 1.5 - d.vx * 2.1) * dt;
      d.vy += ((y / l) * near * 13 - d.y * 1.8 - d.vy * 2.3) * dt;
      d.x += d.vx * dt;
      d.y = Math.max(-0.9, Math.min(1.1, d.y + d.vy * dt));
      q.position.x += d.x;
      q.position.y += d.y;
      const fast = Math.min(1, Math.hypot(d.vx, d.vy) / 1.4);
      if (Math.abs(d.vx) > 0.7) q.scale.x = Math.sign(d.vx) * q.userData.faces; // turn and go
      q.rotation.z = fast * 0.22 * Math.sin(time * 24 + i);
    });
  };
}
