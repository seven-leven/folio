// The City that Forgets: one grey slab, cut into flakes that hold together until they are let go.
import * as T from "three";
import { mat } from "../look/paint.js";
import { clayVertex, clayDeclare, clayFragment } from "../shaders/clay.js";
const PI2 = Math.PI * 2,
  mix = (a, b, t) => a + (b - a) * t;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** How far each point is from the nearest crack: cells in a cube that repeats every nine cells. */
function cracks() {
  const CELLS = 9,
    SIZE = 90,
    pts = [...Array(CELLS * CELLS * CELLS * 3)].map(rnd),
    out = new Uint8Array(SIZE * SIZE * SIZE);
  for (let z = 0, at = 0; z < SIZE; z++)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++, at++) {
        const cellX = (x + 0.5) / 10,
          cellY = (y + 0.5) / 10,
          cellZ = (z + 0.5) / 10,
          ix = Math.floor(cellX),
          wholeY = Math.floor(cellY),
          wholeZ = Math.floor(cellZ);
        let nearest = 9,
          second = 9;
        for (let k = -1; k < 2; k++)
          for (let j = -1; j < 2; j++)
            for (let i = -1; i < 2; i++) {
              const q =
                  (((wholeZ + k + CELLS) % CELLS) * CELLS + ((wholeY + j + CELLS) % CELLS)) * CELLS +
                  ((ix + i + CELLS) % CELLS),
                dx = ix + i + pts[q * 3] - cellX,
                dy = wholeY + j + pts[q * 3 + 1] - cellY,
                dz = wholeZ + k + pts[q * 3 + 2] - cellZ,
                d = dx * dx + dy * dy + dz * dz;
              if (d < nearest) [nearest, second] = [d, nearest];
              else if (d < second) second = d;
            }
        out[at] = Math.min(255, (Math.sqrt(second) - Math.sqrt(nearest)) * 255);
      }
  const texture = new T.Data3DTexture(out, SIZE, SIZE, SIZE);
  texture.format = T.RedFormat;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
/** The clay's roughness: two noises in a cube that repeats every eight units. */
function rough() {
  const SIZE = 64,
    layers = [8, 16, 32, 64].map((p) => ({ p, v: Float32Array.from({ length: p ** 3 }, rnd) })),
    out = new Uint8Array(SIZE ** 3 * 2),
    smooth = (t) => t * t * (3 - 2 * t);
  const at = ({ p: period, v: values }, x, y, z) => {
    x *= period / SIZE;
    y *= period / SIZE;
    z *= period / SIZE;
    const i = x | 0,
      j = y | 0,
      k = z | 0,
      mixX = smooth(x - i),
      mixY = smooth(y - j),
      mixZ = smooth(z - k),
      valueAt = (I, J, K) => values[((K % period) * period + (J % period)) * period + (I % period)];
    return mix(
      mix(
        mix(valueAt(i, j, k), valueAt(i + 1, j, k), mixX),
        mix(valueAt(i, j + 1, k), valueAt(i + 1, j + 1, k), mixX),
        mixY,
      ),
      mix(
        mix(valueAt(i, j, k + 1), valueAt(i + 1, j, k + 1), mixX),
        mix(valueAt(i, j + 1, k + 1), valueAt(i + 1, j + 1, k + 1), mixX),
        mixY,
      ),
      mixZ,
    );
  };
  for (let z = 0, o = 0; z < SIZE; z++)
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++) {
        const a = at(layers[0], x, y, z);
        out[o++] =
          255 *
          (a * 0.5 + at(layers[1], x, y, z) * 0.28 + at(layers[2], x, y, z) * 0.15 + at(layers[3], x, y, z) * 0.07);
        out[o++] = 255 * a;
      }
  const texture = new T.Data3DTexture(out, SIZE, SIZE, SIZE);
  texture.format = T.RGFormat;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
export function clay(head) {
  const COUNT = head.outline.length;
  const fix = (src, lo) => {
    // holes in the outline (the two gaps) are bridged from both sides, then softened
    const v = src.map((x) => (x > lo ? x : 0)),
      out = v.map((x, i) => {
        if (x) return x;
        let a = 1,
          b = 1;
        while (!v[(i - a + COUNT) % COUNT]) a++;
        while (!v[(i + b) % COUNT]) b++;
        return mix(v[(i - a + COUNT) % COUNT], v[(i + b) % COUNT], a / (a + b));
      });
    return out.map((_, i) => (out[(i + COUNT - 1) % COUNT] + 2 * out[i] + out[(i + 1) % COUNT]) / 4);
  };
  const outerEdge = fix(
      head.outline.map((r, i) => Math.max(r, head.outline[(i + 1) % COUNT], head.outline[(i + COUNT - 1) % COUNT])),
      21,
    ),
    innerEdge = fix(head.inline, 6);
  const at = (A, th) => {
    const x = (((((th + Math.PI) / PI2) % 1) + 1) % 1) * COUNT - 0.5,
      i = Math.floor(x);
    return mix(A[(i + COUNT) % COUNT], A[(i + 1) % COUNT], x - i);
  };
  const rect = (th) => {
    const a = th + 0.09,
      c = Math.abs(Math.cos(a)) / 28,
      s = Math.abs(Math.sin(a)) / 19;
    return 1 / (c ** 9 + s ** 9) ** (1 / 9);
  };
  // each half: where it starts and ends, at the courtyard and at the street
  const halves = [
      { a: [0.65, 0.98], b: [3.9, 3.56] },
      { a: [-2.14, -1.72], b: [0.6, 0.31] },
    ],
    NORTH_EAST = 0.64,
    SOUTH_WEST = -2.29;
  const wob = (r, h) => 0.12 * Math.sin(r * 9 + h * 1.5) + 0.05 * Math.sin(r * 23 + h * 3 + 1);
  const verts = [],
    tris = [];
  halves.forEach((half, side) => {
    const from = side ? SOUTH_WEST : NORTH_EAST,
      until = side ? NORTH_EAST : SOUTH_WEST + PI2;
    const put = (across, deep, h, face) => {
      const cut =
        mix(from, until, across) +
        mix(wob(deep, h), wob(deep + 3, h), side ? across : 1 - across) *
          (side ? (across < 0.5 ? 1 - 2 * across : 2 * across - 1) : Math.abs(1 - 2 * across)) *
          0;
      const jag = across < 0.5 ? wob(deep + 0, h) : wob(deep + 3, h),
        near = Math.abs(1 - 2 * across) ** 3,
        swap = side ? 1 - across : across;
      const th0 = cut + (swap < 0.5 ? wob(deep, h) : wob(deep + 3, h)) * near + jag * 0;
      const th1 = mix(mix(half.a[0], half.a[1], deep) - 0.02, mix(half.b[0], half.b[1], deep) + 0.02, across);
      const onPlan = (th, R) => [Math.cos(th) * R, -Math.sin(th) * R];
      const normal =
        face === "t0" || face === "t1"
          ? (() => {
              const s = face === "t0" ? 1 : -1;
              return [Math.sin(th1) * s, 0, Math.cos(th1) * s];
            })()
          : face === "in"
            ? [-Math.cos(th1), 0, Math.sin(th1)]
            : face === "out"
              ? [Math.cos(th1), 0, -Math.sin(th1)]
              : [0, face === "top" ? 1 : -1, 0];
      verts.push({
        a0: onPlan(th0, rect(th0) * deep),
        a1: onPlan(th0, (at(outerEdge, th0) + 0.9) * deep),
        a2: onPlan(th1, mix(at(innerEdge, th1) - 1.1, at(outerEdge, th1) + 0.9, deep)),
        h,
        n: normal,
        side,
      });
      return verts.length - 1;
    };
    const sheet = (nu, nv, f) => {
      const id = [];
      for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) id.push(f(u / nu, v / nv));
      for (let u = 0; u < nu; u++)
        for (let v = 0; v < nv; v++) {
          const p = u * (nv + 1) + v,
            q = p + nv + 1;
          tris.push([id[p], id[q], id[p + 1]], [id[p + 1], id[q], id[q + 1]]);
        }
    };
    sheet(84, 26, (t, v) => put(t, 0, v, "in"));
    sheet(84, 20, (t, v) => put(t, v, 1, "top"));
    sheet(84, 26, (t, v) => put(t, 1, v, "out"));
    sheet(84, 4, (t, v) => put(t, v, 0, "bot"));
    for (const e of [0, 1]) sheet(14, 26, (r, v) => put(e, r, v, "t" + e));
  });
  const HEIGHT = 33.4,
    points = verts.map((v) => [v.a2[0], v.h * HEIGHT, v.a2[1]]);
  const meet = new Map(),
    key = (i) => verts[i].side + "|" + points[i].map((x) => Math.round(x * 50)).join(); // where two faces meet, inner layers step in from both
  verts.forEach((v, i) => {
    const k = key(i),
      m = meet.get(k) ?? meet.set(k, new Map()).get(k);
    m.set(v.n.map((x) => x.toFixed(1)).join(), v.n);
  });
  const off = verts.map((_, i) =>
    [...meet.get(key(i)).values()].reduce((a, n) => [a[0] + n[0], a[1] + n[1], a[2] + n[2]], [0, 0, 0]),
  );
  const seeds = [];
  for (let k = 0; k < 520; k++) {
    const t = tris[Math.floor(rnd() * tris.length)];
    seeds.push({ p: points[t[0]], side: verts[t[0]].side, n: verts[t[0]].n, r: rnd(), c: rnd() });
  }
  const hash = (p) =>
    Math.sin(p[0] * 0.9 + p[1] * 0.7) * 0.7 +
    Math.sin(p[2] * 1.1 - p[1] * 0.8 + 2) * 0.7 +
    Math.sin(p[0] * 2.3 + p[2] * 1.9) * 0.3;
  const distances = verts.map((v, i) =>
    seeds.map((s, k) =>
      s.side !== v.side
        ? 1e3
        : Math.hypot(points[i][0] - s.p[0], points[i][1] - s.p[1], points[i][2] - s.p[2]) +
          hash([points[i][0] + k, points[i][1], points[i][2] - k]) * 0.35,
    ),
  );
  const best = distances.map((d) => {
    let a = 0,
      b = 1;
    if (d[b] < d[a]) [a, b] = [b, a];
    for (let k = 2; k < d.length; k++)
      if (d[k] < d[a]) [a, b] = [k, a];
      else if (d[k] < d[b]) b = k;
    return [a, b];
  });
  const out = { a0: [], a1: [], a2: [], hh: [], nn: [], ff: [], w: [], cc: [], rr: [] };
  for (const triangle of tris)
    for (const piece of new Set(triangle.map((i) => best[i][0]))) {
      const seed = seeds[piece],
        ang = Math.atan2(-seed.p[2], seed.p[0]),
        nearCrack = Math.min(Math.abs(Math.sin((ang - NORTH_EAST) / 2)), Math.abs(Math.sin((ang - SOUTH_WEST) / 2)));
      const leaves = ((0.62 * nearCrack) / 0.72) * 0.75 + 0.22 * seed.r + 0.12 * (1 - seed.p[1] / HEIGHT);
      for (const i of triangle) {
        const v = verts[i];
        out.a0.push(...v.a0);
        out.a1.push(...v.a1);
        out.a2.push(...v.a2);
        out.hh.push(v.h, v.side);
        out.nn.push(...v.n);
        out.ff.push(...off[i]);
        const other = best[i][0] === piece ? best[i][1] : best[i][0];
        out.w.push((distances[i][other] - distances[i][piece]) * 0.5);
        out.cc.push(...seed.p);
        out.rr.push(Math.min(0.78, leaves), seed.r, seed.c);
      }
    }
  const geometry = new T.InstancedBufferGeometry();
  geometry.instanceCount = 8;
  const add = (n, a, k) => geometry.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
  add("position", out.nn, 3);
  add("ff", out.ff, 3);
  add("a0", out.a0, 2);
  add("a1", out.a1, 2);
  add("a2", out.a2, 2);
  add("hh", out.hh, 2);
  add("w", out.w, 1);
  add("cc", out.cc, 3);
  add("rr", out.rr, 3);
  const uniforms = {
    uForm: { value: 0 },
    uOpen: { value: 0 },
    uLift: { value: 0 },
    uGap: { value: 0 },
    uBreak: { value: 0 },
    uCrack: { value: cracks() },
    uRough: { value: rough() },
  };
  const material = mat({
    uniforms: uniforms,
    side: T.DoubleSide,
    vert: clayVertex({ HEIGHT }),
    decl: clayDeclare,
    frag: clayFragment,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, u: uniforms };
}
