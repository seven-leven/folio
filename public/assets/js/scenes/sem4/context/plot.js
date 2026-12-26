/** The block of ground Semester 4's house stands on, and what is in it. */
import * as T from "three";
import { soilVertex, soilFragment } from "../shaders/plot.js";

// The soil's three boundaries, as marked up by hand on a picture of the section: [x, depth] in metres
const SOIL = [
  "60,167 250,165 340,165 440,172 500,172 620,158 720,150 830,160 950,152 1270,150",
  "70,224 160,203 250,182 340,205 430,222 543,262 640,253 715,238 773,215 855,257 950,228 1030,208 1090,205 1120,240 1170,262 1230,245 1275,222",
  "35,423 140,399 210,396 295,420 312,390 340,383 430,413 515,425 540,390 610,420 760,467 810,465 885,421 950,440 1020,475 1190,528 1275,548",
].map((line) =>
  line.split(" ").map((p) => {
    const [x, y] = p.split(",").map(Number);
    return [(x - 282) / 79 - 6.41, (y - 137) / 79];
  }),
);

const FROM = -9.5;

const SPAN = 15.6;

/** What the cut shows of the ground: topsoil, sand, coral rubble and coral rock, loosely drawn. */
export function soil(uniforms, side = null) {
  const SAMPLES = 512;
  const depth = (line, x) => {
    const i = Math.max(
      1,
      Math.min(
        line.length - 1,
        line.findIndex(([u]) => u > x),
      ),
    );
    const [[a, b], [c, d]] = [line[i - 1], line[i]];
    return b + (d - b) * Math.max(0, Math.min(1, (x - a) / (c - a)));
  };
  const data = new Uint16Array(SAMPLES * 4);
  for (let i = 0; i < SAMPLES; i++)
    SOIL.forEach((line, k) => {
      let sum = 0; // a few steps to either side, so corners are rounded as a pen rounds them
      for (let j = -4; j <= 4; j++) sum += depth(line, FROM + ((i + j) / SAMPLES) * SPAN);
      data[i * 4 + k] = T.DataUtils.toHalfFloat(sum / 9);
    });
  const strata = new T.DataTexture(data, SAMPLES, 1, T.RGBAFormat, T.HalfFloatType);
  strata.wrapS = T.MirroredRepeatWrapping;
  strata.magFilter = strata.minFilter = T.LinearFilter;
  strata.needsUpdate = true;
  return new T.Mesh(
    side ?? new T.PlaneGeometry(400, 30),
    new T.ShaderMaterial({
      depthWrite: Boolean(side),
      side: T.DoubleSide,
      defines: side ? { SIDE: 1 } : {},
      uniforms: { ...uniforms, strata: { value: strata } },
      vertexShader: soilVertex,
      fragmentShader: soilFragment({ FROM, SPAN }),
    }),
  );
}

/** Roots wandering down from the surface at x: points for a pen, in metres. */
export function roots(at) {
  const out = [];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grow = (x, y, a, long) => {
    let k = 0;
    while (k < long) {
      const s = 0.06 + 0.05 * rnd();
      a += (rnd() - 0.5) * 0.9 + (-1.57 - a) * 0.08;
      const [u, v] = [x + Math.cos(a) * s, y + Math.sin(a) * s];
      out.push(x, y, 0, u, v, 0);
      [x, y] = [u, v];
      k += s;
      if (long > 0.35 && rnd() < 0.22) grow(x, y, a + (rnd() < 0.5 ? -0.8 : 0.8), (long - k) * 0.55);
    }
  };
  for (const [x, long] of at)
    for (const a of [-2.7, -2.1, -1.6, -1.1, -0.5]) grow(x + 0.1 * Math.cos(a), 0, a, long * (0.7 + 0.5 * rnd()));
  return out;
}

/** The outline of the block of ground the house stands on, cut by hand: [x, z] in metres. */
export function plotOutline([x0, x1, z0, z1], radius) {
  const out = [];
  const edge = (a, b) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    for (let i = 0; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  const turn = (cx, cz, from) => {
    for (let i = 0; i < 8; i++) {
      const a = from + (i / 8) * 1.5708;
      out.push([cx + radius * Math.cos(a), cz + radius * Math.sin(a)]);
    }
  };
  turn(x0 + radius, z0 + radius, Math.PI);
  edge([x0 + radius, z0], [x1 - radius, z0]);
  turn(x1 - radius, z0 + radius, 4.7124);
  edge([x1, z0 + radius], [x1, z1 - radius]);
  turn(x1 - radius, z1 - radius, 0);
  edge([x1 - radius, z1], [x0 + radius, z1]);
  turn(x0 + radius, z1 - radius, 1.5708);
  edge([x0, z1 - radius], [x0, z0 + radius]);
  const [centreX, centreZ] = [(x0 + x1) / 2, (z0 + z1) / 2];
  return out.map(([x, z], i) => {
    const k = 0.1 * Math.sin(i * 0.9) + 0.09 * Math.sin(i * 2.3 + 1) + 0.12 * Math.sin(i * 0.31);
    const long = Math.hypot(x - centreX, z - centreZ);
    return [x + ((x - centreX) / long) * k, z + ((z - centreZ) / long) * k];
  });
}

/** Its sides, for soil(): each corner knows how far round it is, and how the light falls. */
export function plotSides(outline) {
  const points = [];
  const shades = [];
  let along = 0;
  outline.forEach(([x, z], i) => {
    const [nextX, w] = outline[(i + 1) % outline.length];
    const long = Math.hypot(nextX - x, w - z);
    const lit = 0.9 + 0.1 * ((w - z) / long) * 0.6 - 0.09 * Math.max(0, -(nextX - x) / long);
    for (const [a, b, c, d] of [
      [x, 0, z, along],
      [x, -4, z, along],
      [nextX, -4, w, along + long],
      [x, 0, z, along],
      [nextX, -4, w, along + long],
      [nextX, 0, w, along + long],
    ]) {
      points.push(a, b, c);
      shades.push(d, lit);
    }
    along += long;
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("along", new T.Float32BufferAttribute(shades, 2));
  return geometry;
}
