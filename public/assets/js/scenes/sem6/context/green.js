// Planting, people and the climbing line. Everything here is drawn fresh, placed where the 4A model places it.
import * as T from "three";
import { mat, col } from "../look/paint.js";
import { plantPlace, plantFragment, ribbonVertex, ribbonFragment } from "../shaders/green.js";
import { BARK, LEAVES } from "../palette.js";
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const INST = (body, extra = "") => plantPlace({ extra, body });
const grow = { value: 0 };
const plantMat = (body) =>
  mat({
    uniforms: { uGrow: grow },
    vert: INST(body),
    decl: "in vec3 vc;in float leaf;",
    frag: plantFragment,
  });
function inst(geo, material, list) {
  // list: [x,y,z,turn, sx,sy,sz, colour]
  const geometry = new T.InstancedBufferGeometry();
  geometry.index = geo.index;
  for (const k in geo.attributes) geometry.setAttribute(k, geo.attributes[k]);
  const places = new Float32Array(list.length * 4),
    sizes = new Float32Array(list.length * 3),
    tints = new Float32Array(list.length * 3);
  list.forEach((l, i) => {
    places.set(l.slice(0, 4), i * 4);
    sizes.set(l.slice(4, 7), i * 3);
    tints.set(l[7].toArray(), i * 3);
  });
  geometry.setAttribute("at", new T.InstancedBufferAttribute(places, 4));
  geometry.setAttribute("sz", new T.InstancedBufferAttribute(sizes, 3));
  geometry.setAttribute("tint", new T.InstancedBufferAttribute(tints, 3));
  geometry.instanceCount = list.length;
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
function shape(polys) {
  const p = [],
    k = [];
  for (const [pts, id] of polys)
    for (let i = 1; i < pts.length - 1; i++)
      for (const q of [pts[0], pts[i], pts[i + 1]]) {
        p.push(...q);
        k.push(id);
      }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3));
  geometry.setAttribute("kind", new T.BufferAttribute(new Float32Array(k), 1));
  return geometry;
}
const leaf = (c, d, w) => {
  const n = Math.hypot(d[0], d[2]) || 1,
    s = [(-d[2] / n) * w, 0, (d[0] / n) * w];
  return [
    c,
    [c[0] + d[0] * 0.45 + s[0], c[1] + d[1] * 0.45, c[2] + d[2] * 0.45 + s[2]],
    [c[0] + d[0], c[1] + d[1], c[2] + d[2]],
    [c[0] + d[0] * 0.45 - s[0], c[1] + d[1] * 0.45, c[2] + d[2] * 0.45 - s[2]],
  ];
};
const blob = (n, r, size, flat = 0.7) =>
  shape(
    [...Array(n)].map((_, i) => {
      const a = i * 2.39996,
        y = 1 - (2 * (i + 0.5)) / n,
        q = Math.sqrt(1 - y * y),
        k = 0.72 + 0.28 * rnd(),
        c = [Math.cos(a) * q * r * k, (y * flat + flat) * r * k, Math.sin(a) * q * r * k];
      return [
        leaf(c, [Math.cos(a + rnd()) * size, size * (0.5 * rnd() - 0.15), Math.sin(a + rnd()) * size], size * 0.36),
        rnd(),
      ];
    }),
  );
const solid = (g, r, flat) => {
  const geometry = new T.IcosahedronGeometry(r, 1),
    positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) positions.setY(i, positions.getY(i) * flat + flat * 0.5);
  const a = [...g.attributes.position.array, ...positions.array],
    k = [...g.attributes.kind.array, ...Array(positions.count).fill(0.02)],
    o = new T.BufferGeometry();
  o.setAttribute("position", new T.BufferAttribute(new Float32Array(a), 3));
  o.setAttribute("kind", new T.BufferAttribute(new Float32Array(k), 1));
  return o;
};
export function planting(head, way) {
  const end = way.pts.at(-1),
    open = (p) =>
      Math.abs(p[1] - end[1]) > 2 ||
      (way.pts.slice(-40).every((e, _i) => Math.hypot(p[0] - e[0], p[2] - e[2]) > 2) &&
        Math.hypot(p[0] - end[0], p[2] - end[2]) > 5.5);
  const group = new T.Group(),
    greens = LEAVES.map(col),
    any = () => greens[Math.floor(rnd() * greens.length)];
  // trailing plants along the corridor edges: x along the edge, hanging down
  const vine = shape(
    [...Array(34)].map((_, i) => {
      const x = (rnd() - 0.5) * 1,
        y = -(rnd() ** 1.3) * (0.55 + 0.45 * Math.sin(i * 1.7));
      return [leaf([x, y + 0.12, (rnd() - 0.5) * 0.25], [(rnd() - 0.5) * 0.2, -0.16, 0.08], 0.075), rnd()];
    }),
  );
  const hang = plantMat(
    "p=vec3(p.x*sz.x,p.y*sz.y*g,p.z*sz.z);p.x+=sin(uTime*1.1+at.x+p.y*2.)*.04*-p.y;if(g<.02)leaf=10.;",
  );
  const turn = (r) => Math.atan2(-r[4], r[3]);
  const vines = [];
  for (const r of head.rails)
    if (rnd() < 0.8)
      vines.push([r[0] + -Math.sin(0), r[1] - 0.45, r[2], turn(r), r[5] * 1.25, 0.7 + rnd() ** 2 * 1.9, 1, any()]);
  for (const r of head.outer)
    if (rnd() < 0.55) vines.push([r[0], r[1] + 0.35, r[2], turn(r), r[5] * 1.1, 0.4 + rnd() * 0.6, 1, any()]);
  group.add(inst(vine, hang, vines));
  const up = plantMat("p*=sz*g;p.x+=sin(uTime*.9+at.x*.7+p.y*.6)*.015*p.y;if(g<.02)leaf=10.;");
  const bush = blob(46, 0.5, 0.42);
  group.add(
    inst(bush, up, [
      ...head.roof
        .filter(open)
        .map((p) => [p[0], p[1], p[2], rnd() * 6, 1.1 + rnd(), 1 + rnd() * 0.9, 1.1 + rnd(), any()]),
      ...head.shrubs.map((p) => [p[0], p[1], p[2], rnd() * 6, 1.6 + rnd(), 1.5 + rnd(), 1.6 + rnd(), any()]),
    ]),
  );
  const crown = solid(blob(820, 0.5, 0.085, 0.62), 0.4, 0.62),
    bark = col(BARK);
  const trunk = (() => {
    const geometry = new T.CylinderGeometry(0.6, 1, 1, 7, 1, true).toNonIndexed();
    geometry.translate(0, 0.5, 0);
    geometry.setAttribute(
      "kind",
      new T.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(0.5), 1),
    );
    return geometry;
  })();
  const trees = head.trees.filter((t) => {
      const long = Math.hypot(t[0], t[2]);
      return long > 41 && long < 120;
    }),
    trunks = [],
    crowns = [];
  for (const t of trees) {
    const w = Math.min(t[3], 4.4) * 1.5,
      h = 2.6 + rnd() * 2;
    trunks.push([t[0], 0, t[2], 0, 0.16, h + 1, 0.16, bark]);
    crowns.push([t[0], h, t[2], rnd() * 6, w, w * 0.85, w, any()]);
  }
  const funa = head.funa;
  for (const [a, b, c, s] of [
    [0, 4, 0, 8.6],
    [2.4, 5.2, 1.2, 6],
    [-2.1, 5.6, -1, 6.4],
    [0.4, 7.4, -0.6, 5.4],
  ])
    crowns.push([funa[0] + a, funa[1] + b, funa[2] + c, rnd() * 6, s, s * 0.8, s, greens[1]]);
  trunks.push([funa[0], funa[1], funa[2], 0, 0.42, 8, 0.42, bark]);
  const palm = shape(
    [...Array(11)].flatMap((_leaf, i) => {
      const angle = i * 0.571,
        long = 0.85 + 0.3 * rnd(),
        out = [];
      for (let step = 0; step < 4; step++) {
        const at = (u) => [
          Math.cos(angle) * u * long,
          0.32 * Math.sin(u * 2.3) - 0.42 * u * u * u,
          Math.sin(angle) * u * long,
        ];
        const w = (u) => 0.16 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1));
        const start = at(step / 4),
          end = at((step + 1) / 4),
          across = [-Math.sin(angle), 0, Math.cos(angle)];
        for (const k of [-1, 1])
          out.push([
            [
              start,
              end,
              end.map((v, j) => v + across[j] * k * w((step + 1) / 4) - (j === 1 ? w((step + 1) / 4) * 0.5 : 0)),
              start.map((v, j) => v + across[j] * k * w(step / 4) - (j === 1 ? w(step / 4) * 0.5 : 0)),
            ],
            (i * 0.13 + (k > 0 ? 0.3 : 0)) % 1,
          ]);
      }
      return out;
    }),
  );
  const palms = [],
    around = [...head.palms];
  for (let i = 0; i < 34; i++) {
    const a = 1.9 + rnd() * 4.3,
      d = 41 + rnd() * 22;
    around.push([Math.cos(a) * d, 0, -Math.sin(a) * d]);
  }
  for (const p of around) {
    const h = 5 + rnd() * 5;
    trunks.push([p[0], 0, p[2], 0, 0.17, h, 0.17, bark]);
    palms.push([p[0], h, p[2], rnd() * 6, 3.4 + rnd(), 3.4, 3.4 + rnd(), any()]);
  }
  group.add(inst(crown, up, crowns), inst(trunk, up, trunks), inst(palm, up, palms));
  return { group: group, grow };
}
/** One walk round, climbing: building A's corridor, a bridge, building B's half a storey up, a bridge, and on. */
export function climb(head) {
  const levels = [...new Set(head.rails.map((r) => r[1]))].sort((a, b) => a - b),
    pts = [];
  levels.forEach((y, i) => {
    const row = head.rails
      .filter((r) => r[1] === y)
      .map((r) => {
        let angle = Math.atan2(-r[2], r[0]);
        if (i % 2 === 0 && angle < 0) angle += Math.PI * 2;
        return [angle, r];
      })
      .sort((p, q) => p[0] - q[0]);
    for (let k = 0; k < row.length; k += 2) {
      const [, r] = row[k],
        long = Math.hypot(r[0], r[2]);
      pts.push(new T.Vector3(r[0] * (1 + 1.15 / long), y - 0.62, r[2] * (1 + 1.15 / long)));
    }
  });
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const at = (s, out = new T.Vector3()) => {
    s = ((s % len.at(-1)) + len.at(-1)) % len.at(-1);
    let a = 0,
      b = len.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      len[m] <= s ? (a = m) : (b = m);
    }
    return out.lerpVectors(pts[a], pts[b], (s - len[a]) / (len[b] - len[a] || 1));
  };
  const lap = len[pts.findIndex((p) => p.y > levels[1] + 0.5)];
  return { pts, at, total: len.at(-1), lap };
}
export function ribbon(path) {
  const curve = new T.CatmullRomCurve3(
    path.pts
      .filter((_, i) => i % 3 === 0)
      .map((p) => {
        const long = Math.hypot(p.x, p.z);
        return new T.Vector3(p.x * (1 - 3.1 / long), p.y + 0.6, p.z * (1 - 3.1 / long));
      }),
  );
  const geometry = new T.TubeGeometry(curve, 1400, 0.24, 6),
    uniforms = { uDraw: { value: 0 }, uGone: { value: 0 } };
  const mesh = new T.Mesh(
    geometry,
    mat({
      uniforms: uniforms,
      vert: ribbonVertex,
      decl: "in float k;uniform float uDraw,uGone;",
      frag: ribbonFragment,
    }),
  );
  mesh.frustumCulled = false;
  return { mesh: mesh, u: uniforms };
}
