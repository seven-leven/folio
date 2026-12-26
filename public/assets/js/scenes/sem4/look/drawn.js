/** Semester 4's additions, drawn here in the project's inks: palms, a bicycle, a washing line, butterflies. */
import * as T from "three";
import {
  skyVertex,
  skyFragment,
  soilVertex,
  soilFragment,
  footingsVertex,
  footingsFragment,
  curtainVertex,
  curtainFragment,
  screenDoorVertex,
  screenDoorFragment,
  buntingVertex,
  buntingFragment,
} from "../shaders/drawn.js";

export const sheet = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = "#222";
  g.fillStyle = "#fff";
  g.lineWidth = 4;
  draw(g);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = 8;
  return t;
};
const path = (g, pts, { close = false, fill = false } = {}) => {
  g.beginPath();
  pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p));
  if (close) g.closePath();
  if (fill) g.fill();
  g.stroke();
};

export function palm(seed = 0) {
  return sheet(720, 1100, (g) => {
    const bend = seed % 2 ? -70 : 80;
    const trunk = (k) => [360 - bend + bend * k * k * 1.2, 1090 - 760 * k];
    const wide = (k) => 24 - 11 * k + 12 * Math.max(0, 0.08 - k) * 10;
    const N = 26;
    const side = (s) => Array.from({ length: N + 1 }, (_, i) => [trunk(i / N)[0] + s * wide(i / N), trunk(i / N)[1]]);
    path(g, [...side(-1), ...side(1).reverse()], { close: true, fill: true });
    g.lineWidth = 1.7;
    for (let i = 1; i < N; i++) {
      const [x, y] = trunk(i / N);
      const w = wide(i / N);
      path(g, [
        [x - w, y],
        [x, y + 6],
        [x + w, y],
      ]);
    }
    const [cx, cy] = trunk(1);
    const fronds = [-2.95, -0.2, -2.55, -0.6, 0.12, 3.02, -2.15, -1.0, -1.6];
    fronds.forEach((a, n) => {
      const long = 285 + 35 * Math.sin(n * 2.3 + seed);
      const drop = 150 + 50 * Math.cos(n * 1.7 + seed);
      const at = (k) => [cx + Math.cos(a) * long * k, cy + Math.sin(a) * long * 0.75 * k + drop * k * k];
      const M = 17;
      const edge = [];
      const back = [];
      for (let i = 0; i < M; i++) {
        const k = i / M;
        const [x, y] = at(k);
        const [u, v] = at(k + 0.01);
        const d = Math.hypot(u - x, v - y);
        const [tx, ty] = [(u - x) / d, (v - y) / d];
        const len = 20 + 52 * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.12));
        const tip = (s) => [
          x + tx * len * 0.75 - ty * s * len * 0.8,
          y + ty * len * 0.75 + tx * s * len * 0.8 + len * 0.25,
        ];
        edge.push([x, y], tip(1));
        back.unshift(tip(-1), [x, y]);
      }
      g.lineWidth = 2;
      path(g, [...edge, at(1.03), ...back], { close: true, fill: true });
      path(
        g,
        Array.from({ length: 12 }, (_, i) => at(i / 11)),
      );
    });
    g.lineWidth = 4;
    for (const [x, y] of [
      [-20, 18],
      [16, 24],
      [-2, 40],
    ]) {
      g.beginPath();
      g.ellipse(cx + x, cy + y, 17, 20, 0, 0, 7);
      g.fill();
      g.stroke();
    }
  });
}

export function bicycle() {
  return sheet(560, 370, (g) => {
    const [a, b] = [
      [125, 245],
      [435, 245],
    ];
    for (const [x, y] of [a, b]) {
      g.lineWidth = 7;
      g.beginPath();
      g.arc(x, y, 108, 0, 7);
      g.stroke();
      g.lineWidth = 1.5;
      for (let i = 0; i < 18; i++)
        path(g, [
          [x, y],
          [x + 104 * Math.cos(i * 0.349), y + 104 * Math.sin(i * 0.349)],
        ]);
    }
    g.lineWidth = 8;
    path(g, [a, [205, 105], [385, 95], [262, 250], a]); // prettier-ignore
    path(g, [
      [190, 65],
      [262, 250],
    ]); // prettier-ignore
    path(g, [b, [380, 60], [335, 48]]); // prettier-ignore
    g.lineWidth = 14;
    path(g, [
      [160, 62],
      [218, 60],
    ]); // prettier-ignore
    g.lineWidth = 5;
    path(
      g,
      [
        [392, 62],
        [505, 62],
        [488, 135],
        [406, 135],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    for (let i = 1; i < 6; i++)
      path(g, [
        [392 + i * 19, 62],
        [404 + i * 14, 135],
      ]); // prettier-ignore
    g.beginPath();
    g.arc(262, 250, 24, 0, 7);
    g.stroke();
  });
}

export function washing() {
  return sheet(900, 460, (g) => {
    g.lineWidth = 9;
    path(g, [
      [30, 455],
      [30, 20],
    ]); // prettier-ignore
    path(g, [
      [870, 455],
      [870, 20],
    ]); // prettier-ignore
    g.lineWidth = 3;
    const rope = (x) => 40 + 42 * (1 - ((x - 450) / 420) ** 2);
    path(
      g,
      Array.from({ length: 30 }, (_, i) => [30 + i * 28.97, rope(30 + i * 28.97)]),
    );
    g.lineWidth = 5;
    const hang = (x, shape) => {
      const y = rope(x);
      path(
        g,
        shape.map(([u, v]) => [x + u, y + v]),
        { close: true, fill: true },
      );
    };
    hang(95, [
      [0, 0],
      [130, 18],
      [126, 235],
      [62, 226],
      [-4, 232],
    ]); // prettier-ignore
    path(g, [
      [94, rope(95) + 196],
      [222, rope(95) + 200],
    ]); // prettier-ignore
    path(g, [
      [94, rope(95) + 180],
      [222, rope(95) + 184],
    ]); // prettier-ignore
    hang(265, [
      [0, 0],
      [40, 0],
      [58, 16],
      [76, 0],
      [116, 2],
      [160, 70],
      [128, 92],
      [112, 70],
      [112, 190],
      [6, 188],
      [6, 68],
      [-12, 90],
      [-44, 66],
    ]); // prettier-ignore
    hang(470, [
      [0, 0],
      [92, 0],
      [102, 226],
      [62, 226],
      [47, 74],
      [32, 226],
      [-8, 224],
    ]); // prettier-ignore
    hang(620, [
      [0, 0],
      [190, -14],
      [184, 170],
      [100, 180],
      [4, 176],
    ]); // prettier-ignore
    for (let i = 1; i < 6; i++)
      path(g, [
        [620 + i * 31, rope(620) - i * 2 + 6],
        [620 + i * 31, rope(620) + 168],
      ]); // prettier-ignore
  });
}

export function butterfly() {
  return sheet(200, 170, (g) => {
    g.lineWidth = 7;
    for (const s of [-1, 1]) {
      for (const [x, y, a, b, r] of [
        [46, 58, 44, 34, -0.7],
        [36, 112, 30, 24, 0.6],
      ]) {
        g.beginPath();
        g.ellipse(100 + s * x, y, a, b, s * r, 0, 7);
        g.fill();
        g.stroke();
      }
    }
    path(g, [
      [100, 50],
      [100, 130],
    ]); // prettier-ignore
  });
}

/** The sky behind the page: a watercolour wash with a sun, clouds and birds in the drawing's ink. */
export function sky(uniforms) {
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: skyVertex,
      // p is metres on a page standing at the house, so the sky keeps its place as the view turns
      fragmentShader: skyFragment,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -5;
  return m;
}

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
  const n = 512;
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
  const data = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++)
    SOIL.forEach((line, k) => {
      let sum = 0; // a few steps to either side, so corners are rounded as a pen rounds them
      for (let j = -4; j <= 4; j++) sum += depth(line, FROM + ((i + j) / n) * SPAN);
      data[i * 4 + k] = T.DataUtils.toHalfFloat(sum / 9);
    });
  const strata = new T.DataTexture(data, n, 1, T.RGBAFormat, T.HalfFloatType);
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
  let n = 11;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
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

/**
 * The family house's floor and footings, cut: 5 mm finish, 100 mm screed, 100 mm compacted sand, and each
 * wall carried down to a 200 x 200 beam. floor: [from, to, top]; walls: [from, to, beam's middle]. Metres.
 */
export function floorAndFootings([from, to, top], walls, uniforms) {
  const low = -0.65; // underside of the beams
  const f = (v) => v.toFixed(3);
  const [x0, x1, y0, y1] = [from - 0.3, to + 0.3, low - 0.1, top + 0.03];
  const g = new T.PlaneGeometry(x1 - x0, y1 - y0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: footingsVertex,
      fragmentShader: footingsFragment({ f, from, top, to, walls, low }),
    }),
  );
}

/** A sheer curtain seen from its side, hung at (x, y) and blown to the left; the wave runs down the cloth. */
export function curtain({ x, y, long, wide, blow, phase }, uniforms) {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1, 30, 70),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        ...uniforms,
        at: { value: new T.Vector4(x, y, long, wide) },
        how: { value: new T.Vector2(blow, phase) },
      },
      vertexShader: curtainVertex,
      fragmentShader: curtainFragment,
    }),
  );
  m.frustumCulled = false;
  return m;
}

/**
 * The perforated screen between the guests' side and the family's: four leaves on one track, stacked by
 * the house until it is wanted. slide(0) is open, slide(1) closed. Metres.
 */
export function screenDoor({ x, to, y, z, wide = 1.09, high = 2.1 }, uniforms) {
  const group = new T.Group();
  const reach = (to - x - wide) / 3;
  const leaves = [0, 1, 2, 3].map((i) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(wide, high).translate(wide / 2, high / 2, 0),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneMinusSrcAlphaFactor,
        transparent: true,
        uniforms: { ...uniforms, leaf: { value: i }, size: { value: new T.Vector2(wide, high) } },
        vertexShader: screenDoorVertex,
        fragmentShader: screenDoorFragment,
      }),
    );
    m.renderOrder = 2.5;
    m.position.set(x, y, z - i * 0.05);
    group.add(m);
    return m;
  });
  // stacked, each leaf shows a little past the one in front, as the section draws them
  const rest = [0, 0.05, 0.13, 0.26];
  return {
    group,
    slide: (k) => {
      leaves.forEach((m, i) => {
        m.position.x = x + rest[i] + (reach * i - rest[i]) * k;
      });
    },
  };
}

/** A fish for a weathervane. */
export function vane() {
  return sheet(330, 330, (g) => {
    g.lineWidth = 7;
    path(g, [
      [165, 325],
      [165, 150],
    ]); // prettier-ignore
    path(g, [
      [105, 215],
      [225, 215],
    ]); // prettier-ignore
    g.lineWidth = 5;
    path(
      g,
      [
        [30, 100],
        [80, 58],
        [150, 46],
        [220, 74],
        [258, 98],
        [310, 50],
        [298, 104],
        [312, 158],
        [256, 116],
        [214, 140],
        [146, 154],
        [76, 140],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    g.lineWidth = 3;
    for (const x of [118, 146, 174, 200])
      path(g, [
        [x, 70],
        [x + 13, 100],
        [x, 130],
      ]); // prettier-ignore
    g.beginPath();
    g.arc(72, 92, 6, 0, 7);
    g.stroke();
  });
}

/** A kite with a paper tail. */
export function kite() {
  return sheet(300, 430, (g) => {
    g.lineWidth = 6;
    path(
      g,
      [
        [150, 12],
        [262, 122],
        [150, 262],
        [38, 122],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    g.lineWidth = 4;
    path(g, [
      [150, 12],
      [150, 262],
    ]); // prettier-ignore
    path(g, [
      [38, 122],
      [262, 122],
    ]); // prettier-ignore
    path(g, [
      [150, 262],
      [172, 300],
      [138, 338],
      [168, 376],
      [146, 420],
    ]); // prettier-ignore
    for (const [x, y] of [
      [166, 300],
      [144, 338],
      [162, 376],
    ])
      path(
        g,
        [
          [x - 20, y - 12],
          [x + 20, y + 12],
          [x + 20, y - 12],
          [x - 20, y + 12],
        ],
        { close: true, fill: true },
      ); // prettier-ignore
  });
}

/** Paper flags on a line from a to b, each flapping on its own. */
export function bunting(a, b, n, sag, uniforms) {
  const P = [];
  const V = [];
  const rope = [];
  const at = (k) => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k),
    a[2] + (b[2] - a[2]) * k,
  ];
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)];
    rope.push(...p, ...q);
    const [u, v] = [at((i + 0.12) / n), at((i + 0.88) / n)];
    P.push(...u, ...v, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.27, (u[2] + v[2]) / 2);
    V.push(0, 0, i, 1, 0, i, 0.5, 1, i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("f", new T.Float32BufferAttribute(V, 3));
  const flags = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      blending: T.CustomBlending,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneMinusSrcAlphaFactor,
      uniforms,
      vertexShader: buntingVertex,
      fragmentShader: buntingFragment,
    }),
  );
  flags.renderOrder = 4;
  flags.frustumCulled = false;
  return { flags, rope };
}

/** The outline of the block of ground the house stands on, cut by hand: [x, z] in metres. */
export function plotOutline([x0, x1, z0, z1], r) {
  const out = [];
  const edge = (a, b) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    for (let i = 0; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  const turn = (cx, cz, from) => {
    for (let i = 0; i < 8; i++) {
      const a = from + (i / 8) * 1.5708;
      out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  };
  turn(x0 + r, z0 + r, Math.PI);
  edge([x0 + r, z0], [x1 - r, z0]);
  turn(x1 - r, z0 + r, 4.7124);
  edge([x1, z0 + r], [x1, z1 - r]);
  turn(x1 - r, z1 - r, 0);
  edge([x1 - r, z1], [x0 + r, z1]);
  turn(x0 + r, z1 - r, 1.5708);
  edge([x0, z1 - r], [x0, z0 + r]);
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  return out.map(([x, z], i) => {
    const k = 0.1 * Math.sin(i * 0.9) + 0.09 * Math.sin(i * 2.3 + 1) + 0.12 * Math.sin(i * 0.31);
    const l = Math.hypot(x - cx, z - cz);
    return [x + ((x - cx) / l) * k, z + ((z - cz) / l) * k];
  });
}

/** Its sides, for soil(): each corner knows how far round it is, and how the light falls. */
export function plotSides(outline) {
  const P = [];
  const A = [];
  let s = 0;
  outline.forEach(([x, z], i) => {
    const [u, w] = outline[(i + 1) % outline.length];
    const l = Math.hypot(u - x, w - z);
    const lit = 0.9 + 0.1 * ((w - z) / l) * 0.6 - 0.09 * Math.max(0, -(u - x) / l);
    for (const [a, b, c, d] of [
      [x, 0, z, s],
      [x, -4, z, s],
      [u, -4, w, s + l],
      [x, 0, z, s],
      [u, -4, w, s + l],
      [u, 0, w, s + l],
    ]) {
      P.push(a, b, c);
      A.push(d, lit);
    }
    s += l;
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("along", new T.Float32BufferAttribute(A, 2));
  return g;
}

/** A scooter on its stand. */
export function scooter() {
  return sheet(460, 330, (g) => {
    for (const x of [92, 360]) {
      g.lineWidth = 11;
      g.beginPath();
      g.arc(x, 262, 50, 0, 7);
      g.fill();
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x, 262, 22, 0, 7);
      g.stroke();
    }
    g.lineWidth = 6;
    path(
      g,
      [
        [62, 206],
        [96, 190],
        [132, 214],
        [154, 252],
        [268, 254],
        [290, 214],
        [340, 196],
        [412, 206],
        [424, 170],
        [392, 146],
        [268, 146],
        [236, 172],
        [214, 216],
        [172, 216],
        [140, 92],
        [112, 100],
        [112, 176],
        [62, 206],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(
      g,
      [
        [256, 146],
        [268, 122],
        [392, 118],
        [418, 142],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(g, [
      [142, 92],
      [128, 58],
      [92, 44],
    ]); // prettier-ignore
    path(g, [
      [128, 58],
      [166, 50],
    ]); // prettier-ignore
    g.beginPath();
    g.arc(104, 104, 17, 0, 7);
    g.fill();
    g.stroke();
    path(
      g,
      [
        [92, 44],
        [84, 14],
        [108, 12],
        [110, 40],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(g, [
      [240, 254],
      [222, 312],
    ]); // prettier-ignore
  });
}

/** A flat outline given a thickness: corners [x, y, z] in order round it, and the way it is thickened. */
export function prism(corners, by) {
  const back = corners.map((c) => c.map((v, i) => v + by[i]));
  const all = [...corners, ...back];
  const mid = [0, 1, 2].map((i) => all.reduce((a, c) => a + c[i], 0) / all.length);
  const P = [];
  const face = (list) => {
    for (let i = 1; i < list.length - 1; i++) {
      const [a, b, c] = [list[0], list[i], list[i + 1]];
      const [u, v] = [b.map((n, k) => n - a[k]), c.map((n, k) => n - a[k])];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = n.reduce((q, w, k) => q + w * (a[k] - mid[k]), 0) > 0;
      P.push(...a, ...(out ? b : c), ...(out ? c : b));
    }
  };
  face(corners);
  face(back);
  corners.forEach((c, i) => {
    const j = (i + 1) % corners.length;
    face([c, corners[j], back[j], back[i]]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}

/** A round pipe or rail through points, with elbows. */
export function pipe(points, r) {
  const path = new T.CurvePath();
  const v = points.map((p) => new T.Vector3(...p));
  for (let i = 1; i < v.length; i++) path.add(new T.LineCurve3(v[i - 1], v[i]));
  return new T.TubeGeometry(path, Math.max(12, points.length * 14), r, 10, false);
}
