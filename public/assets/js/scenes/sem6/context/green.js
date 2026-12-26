// Planting, people and the climbing line. Everything here is drawn fresh, placed where the 4A model places it.
import * as T from "three";
import { mat, col, FACE } from "../look/paint.js";
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const INST = (body, extra = "") =>
  `in vec3 tint;in vec4 at;in vec3 sz;in float kind;uniform float uTime,uGrow;out vec3 wp,vc;out float leaf;${extra}void main(){float g=clamp(uGrow*1.6-fract(at.x*.37+at.z*.21)*.6,0.,1.);g=g*g*(3.-2.*g);vec3 p=position;vc=tint;leaf=kind;if(distance(at.xyz,cameraPosition)<2.6&&projectionMatrix[3][3]<.5)leaf=10.;${body}float c=cos(at.w),s=sin(at.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+at.xyz;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const grow = { value: 0 };
const plantMat = (body) =>
  mat({
    uniforms: { uGrow: grow },
    vert: INST(body),
    decl: "in vec3 vc;in float leaf;",
    frag: `if(leaf>9.)discard;${FACE}n=normalize(n+vec3(0,.9,0));put(toon(vc*mix(1.05,1.4,fract(leaf*7.3)),n,wp),n,.35+.2*fract(leaf*3.1),.3);`,
  });
function inst(geo, mt, list) {
  // list: [x,y,z,turn, sx,sy,sz, colour]
  const g = new T.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const a = new Float32Array(list.length * 4),
    s = new Float32Array(list.length * 3),
    t = new Float32Array(list.length * 3);
  list.forEach((l, i) => {
    a.set(l.slice(0, 4), i * 4);
    s.set(l.slice(4, 7), i * 3);
    t.set(l[7].toArray(), i * 3);
  });
  g.setAttribute("at", new T.InstancedBufferAttribute(a, 4));
  g.setAttribute("sz", new T.InstancedBufferAttribute(s, 3));
  g.setAttribute("tint", new T.InstancedBufferAttribute(t, 3));
  g.instanceCount = list.length;
  const m = new T.Mesh(g, mt);
  m.frustumCulled = false;
  return m;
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
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("kind", new T.BufferAttribute(new Float32Array(k), 1));
  return g;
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
  const s = new T.IcosahedronGeometry(r, 1),
    p = s.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * flat + flat * 0.5);
  const a = [...g.attributes.position.array, ...p.array],
    k = [...g.attributes.kind.array, ...Array(p.count).fill(0.02)],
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
  const g = new T.Group(),
    G = ["#7f9e52", "#5f7d3c", "#9ab56a", "#6d8f48"].map(col),
    any = () => G[Math.floor(rnd() * G.length)];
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
  const L = [];
  for (const r of head.rails)
    if (rnd() < 0.8)
      L.push([r[0] + -Math.sin(0), r[1] - 0.45, r[2], turn(r), r[5] * 1.25, 0.7 + rnd() ** 2 * 1.9, 1, any()]);
  for (const r of head.outer)
    if (rnd() < 0.55) L.push([r[0], r[1] + 0.35, r[2], turn(r), r[5] * 1.1, 0.4 + rnd() * 0.6, 1, any()]);
  g.add(inst(vine, hang, L));
  const up = plantMat("p*=sz*g;p.x+=sin(uTime*.9+at.x*.7+p.y*.6)*.015*p.y;if(g<.02)leaf=10.;");
  const bush = blob(46, 0.5, 0.42);
  g.add(
    inst(bush, up, [
      ...head.roof
        .filter(open)
        .map((p) => [p[0], p[1], p[2], rnd() * 6, 1.1 + rnd(), 1 + rnd() * 0.9, 1.1 + rnd(), any()]),
      ...head.shrubs.map((p) => [p[0], p[1], p[2], rnd() * 6, 1.6 + rnd(), 1.5 + rnd(), 1.6 + rnd(), any()]),
    ]),
  );
  const crown = solid(blob(820, 0.5, 0.085, 0.62), 0.4, 0.62),
    bark = col("#8a6a4f");
  const trunk = (() => {
    const c = new T.CylinderGeometry(0.6, 1, 1, 7, 1, true).toNonIndexed();
    c.translate(0, 0.5, 0);
    c.setAttribute("kind", new T.BufferAttribute(new Float32Array(c.attributes.position.count).fill(0.5), 1));
    return c;
  })();
  const trees = head.trees.filter((t) => {
      const d = Math.hypot(t[0], t[2]);
      return d > 41 && d < 120;
    }),
    T1 = [],
    C1 = [];
  for (const t of trees) {
    const w = Math.min(t[3], 4.4) * 1.5,
      h = 2.6 + rnd() * 2;
    T1.push([t[0], 0, t[2], 0, 0.16, h + 1, 0.16, bark]);
    C1.push([t[0], h, t[2], rnd() * 6, w, w * 0.85, w, any()]);
  }
  const f = head.funa;
  for (const [a, b, c, s] of [
    [0, 4, 0, 8.6],
    [2.4, 5.2, 1.2, 6],
    [-2.1, 5.6, -1, 6.4],
    [0.4, 7.4, -0.6, 5.4],
  ])
    C1.push([f[0] + a, f[1] + b, f[2] + c, rnd() * 6, s, s * 0.8, s, G[1]]);
  T1.push([f[0], f[1], f[2], 0, 0.42, 8, 0.42, bark]);
  const palm = shape(
    [...Array(11)].flatMap((_, i) => {
      const a = i * 0.571,
        l = 0.85 + 0.3 * rnd(),
        out = [];
      for (let s = 0; s < 4; s++) {
        const at = (u) => [Math.cos(a) * u * l, 0.32 * Math.sin(u * 2.3) - 0.42 * u * u * u, Math.sin(a) * u * l];
        const w = (u) => 0.16 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1));
        const p0 = at(s / 4),
          p1 = at((s + 1) / 4),
          n = [-Math.sin(a), 0, Math.cos(a)];
        for (const k of [-1, 1])
          out.push([
            [
              p0,
              p1,
              p1.map((v, j) => v + n[j] * k * w((s + 1) / 4) - (j === 1 ? w((s + 1) / 4) * 0.5 : 0)),
              p0.map((v, j) => v + n[j] * k * w(s / 4) - (j === 1 ? w(s / 4) * 0.5 : 0)),
            ],
            (i * 0.13 + (k > 0 ? 0.3 : 0)) % 1,
          ]);
      }
      return out;
    }),
  );
  const PL = [],
    around = [...head.palms];
  for (let i = 0; i < 34; i++) {
    const a = 1.9 + rnd() * 4.3,
      d = 41 + rnd() * 22;
    around.push([Math.cos(a) * d, 0, -Math.sin(a) * d]);
  }
  for (const p of around) {
    const h = 5 + rnd() * 5;
    T1.push([p[0], 0, p[2], 0, 0.17, h, 0.17, bark]);
    PL.push([p[0], h, p[2], rnd() * 6, 3.4 + rnd(), 3.4, 3.4 + rnd(), any()]);
  }
  g.add(inst(crown, up, C1), inst(trunk, up, T1), inst(palm, up, PL));
  return { group: g, grow };
}
/** One walk round, climbing: building A's corridor, a bridge, building B's half a storey up, a bridge, and on. */
export function climb(head) {
  const lv = [...new Set(head.rails.map((r) => r[1]))].sort((a, b) => a - b),
    pts = [];
  lv.forEach((y, i) => {
    const row = head.rails
      .filter((r) => r[1] === y)
      .map((r) => {
        let a = Math.atan2(-r[2], r[0]);
        if (i % 2 === 0 && a < 0) a += Math.PI * 2;
        return [a, r];
      })
      .sort((p, q) => p[0] - q[0]);
    for (let k = 0; k < row.length; k += 2) {
      const [, r] = row[k],
        d = Math.hypot(r[0], r[2]);
      pts.push(new T.Vector3(r[0] * (1 + 1.15 / d), y - 0.62, r[2] * (1 + 1.15 / d)));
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
  const lap = len[pts.findIndex((p) => p.y > lv[1] + 0.5)];
  return { pts, at, total: len.at(-1), lap };
}
export function ribbon(path) {
  const c = new T.CatmullRomCurve3(
    path.pts
      .filter((_, i) => i % 3 === 0)
      .map((p) => {
        const d = Math.hypot(p.x, p.z);
        return new T.Vector3(p.x * (1 - 3.1 / d), p.y + 0.6, p.z * (1 - 3.1 / d));
      }),
  );
  const g = new T.TubeGeometry(c, 1400, 0.24, 6),
    u = { uDraw: { value: 0 }, uGone: { value: 0 } };
  const m = new T.Mesh(
    g,
    mat({
      uniforms: u,
      vert: "out vec3 wp;out float k;void main(){k=uv.x;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      decl: "in float k;uniform float uDraw,uGone;",
      frag: "if(k>uDraw||k<uGone)discard;put(vec3(.78,.22,.24),vec3(0,1,0),.7,0.);",
    }),
  );
  m.frustumCulled = false;
  return { mesh: m, u };
}
