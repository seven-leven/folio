/** Semester 4's courtyard: the outdoor shower, a barbecue, a hammock, stepping stones, beds and hens. */
import * as T from "three";
import { pipe, prism, sheet } from "./sem4-extras.js";
import { BEDS } from "./sem4-hedge.js";

/** A soft closed or open pen stroke through points. */
const soft = (g, pts, { close = false, fill = false } = {}) => {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath();
  if (close) {
    g.moveTo(...mid(pts.at(-1), pts[0]));
    pts.forEach((p, i) => g.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % pts.length])));
  } else {
    g.moveTo(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], ...mid(pts[i], pts[i + 1]));
    g.lineTo(...pts.at(-1));
  }
  if (fill) g.fill();
  g.stroke();
};
const shape = { close: true, fill: true };

/** Someone at the grill, tongs in hand. */
const cook = () =>
  sheet(420, 700, (g) => {
    g.lineWidth = 7;
    soft(
      g,
      [
        [128, 420],
        [120, 540],
        [122, 672],
        [172, 676],
        [176, 560],
        [196, 440],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [176, 420],
        [184, 540],
        [192, 672],
        [246, 680],
        [238, 560],
        [246, 420],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [118, 664],
        [118, 692],
        [200, 692],
        [188, 668],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [188, 668],
        [188, 694],
        [274, 694],
        [250, 670],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [130, 190],
        [108, 260],
        [104, 380],
        [112, 450],
        [250, 450],
        [250, 360],
        [246, 240],
        [214, 178],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [206, 214],
        [200, 330],
        [196, 480],
        [262, 500],
        [266, 360],
        [240, 220],
      ],
      shape,
    ); // the apron
    soft(g, [
      [116, 350],
      [160, 356],
      [204, 346],
    ]); // prettier-ignore
    soft(
      g,
      [
        [150, 200],
        [136, 270],
        [190, 336],
        [300, 318],
        [306, 292],
        [214, 286],
        [192, 214],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [296, 288],
        [326, 284],
        [330, 312],
        [300, 322],
      ],
      shape,
    ); // prettier-ignore
    g.lineWidth = 6;
    soft(g, [
      [322, 296],
      [360, 316],
      [402, 352],
    ]); // prettier-ignore
    soft(g, [
      [322, 304],
      [356, 332],
      [392, 362],
    ]); // prettier-ignore
    g.lineWidth = 7;
    soft(
      g,
      [
        [160, 160],
        [158, 196],
        [196, 200],
        [200, 160],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [140, 88],
        [142, 160],
        [196, 180],
        [232, 142],
        [228, 72],
        [180, 48],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [134, 84],
        [150, 40],
        [204, 28],
        [240, 66],
        [292, 76],
        [230, 84],
      ],
      shape,
    ); // a cap
  });

/** Someone on a low stool with a plate. */
const guest = () =>
  sheet(460, 560, (g) => {
    g.lineWidth = 7;
    for (const x of [96, 216])
      soft(g, [
        [x, 384],
        [x + (x < 150 ? -14 : 14), 546],
      ]); // prettier-ignore
    soft(
      g,
      [
        [76, 366],
        [76, 392],
        [240, 392],
        [240, 366],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [116, 186],
        [86, 260],
        [92, 372],
        [210, 372],
        [222, 280],
        [206, 180],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [130, 330],
        [130, 384],
        [270, 390],
        [282, 540],
        [330, 540],
        [332, 350],
        [270, 326],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [280, 524],
        [282, 550],
        [376, 550],
        [330, 520],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [136, 206],
        [122, 270],
        [180, 312],
        [290, 298],
        [288, 272],
        [196, 262],
        [178, 204],
      ],
      shape,
    ); // prettier-ignore
    g.beginPath();
    g.ellipse(322, 278, 58, 14, 0, 0, 7);
    g.fill();
    g.stroke();
    soft(g, [
      [292, 270],
      [320, 250],
      [354, 268],
      [370, 254],
      [368, 280],
    ]); // prettier-ignore
    soft(
      g,
      [
        [118, 92],
        [118, 164],
        [170, 184],
        [210, 150],
        [208, 82],
        [160, 56],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [112, 100],
        [90, 170],
        [96, 236],
        [134, 216],
        [136, 130],
        [190, 96],
        [214, 104],
        [196, 48],
        [140, 42],
      ],
      shape,
    ); // prettier-ignore
  });

/** A child after a ball. */
const child = () =>
  sheet(520, 520, (g) => {
    g.lineWidth = 7;
    soft(
      g,
      [
        [196, 320],
        [150, 390],
        [70, 408],
        [66, 440],
        [176, 430],
        [238, 340],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [228, 320],
        [262, 400],
        [250, 496],
        [310, 500],
        [314, 390],
        [276, 310],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [204, 172],
        [172, 250],
        [178, 340],
        [290, 336],
        [284, 250],
        [268, 172],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [212, 190],
        [160, 230],
        [116, 210],
        [106, 232],
        [160, 264],
        [222, 232],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [262, 188],
        [310, 236],
        [362, 206],
        [372, 226],
        [312, 268],
        [252, 230],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [190, 84],
        [194, 158],
        [246, 176],
        [290, 144],
        [288, 76],
        [238, 48],
      ],
      shape,
    ); // prettier-ignore
    soft(
      g,
      [
        [184, 104],
        [180, 48],
        [240, 26],
        [296, 60],
        [282, 84],
        [230, 80],
      ],
      shape,
    ); // prettier-ignore
    g.beginPath();
    g.arc(444, 456, 42, 0, 7);
    g.fill();
    g.stroke();
    g.lineWidth = 4;
    soft(g, [
      [410, 432],
      [444, 456],
      [474, 428],
    ]); // prettier-ignore
    soft(g, [
      [444, 456],
      [440, 496],
    ]); // prettier-ignore
  });

/** A hen, head up or pecking. */
const hen = (down) =>
  sheet(300, 280, (g) => {
    g.lineWidth = 8;
    soft(g, [
      [140, 200],
      [140, 268],
      [164, 270],
    ]); // prettier-ignore
    soft(g, [
      [172, 200],
      [174, 268],
      [198, 270],
    ]); // prettier-ignore
    const head = down
      ? [
          [232, 150],
          [258, 214],
          [246, 244],
          [216, 230],
          [196, 180],
        ]
      : [
          [204, 120],
          [206, 50],
          [238, 34],
          [256, 62],
          [240, 130],
        ]; // prettier-ignore
    soft(
      g,
      [[34, 60], [30, 120], [84, 206], [180, 222], [232, 170], ...head.slice(1), [170, 116], [100, 116], [66, 60]],
      shape,
    ); // prettier-ignore
    soft(g, [
      [96, 146],
      [140, 188],
      [188, 158],
    ]); // prettier-ignore
    const [x, y] = down ? [244, 242] : [254, 58];
    soft(
      g,
      down
        ? [
            [x, y],
            [x + 6, y + 20],
            [x - 14, y + 4],
          ]
        : [
            [x, y],
            [x + 24, y + 8],
            [x - 2, y + 16],
          ],
      shape,
    ); // prettier-ignore
    if (!down)
      soft(g, [
        [212, 42],
        [214, 16],
        [228, 30],
        [238, 12],
        [246, 40],
      ]); // prettier-ignore
  });

/** Everything in the courtyard. Returns what moves it: call with the seconds. */
export function courtyard({ scene, skin, pen, stand, over, time, life, red, soft: thin, blue, green }) {
  const timber = skin("timber", false);
  const metal = skin("metal", false);
  const plastic = skin("plastic", false);
  const stone = skin("paver", false);
  const cloth = skin("cloth", false);
  const lines = { red: [], thin: [], blue: [], green: [] };
  const add = (g, material, to = lines.red, parent = scene) => {
    const m = new T.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    if (to) to.push(...new T.EdgesGeometry(g, 24).attributes.position.array);
    return m;
  };
  const box = (w, h, d, x, y, z, material = timber, to = lines.red) =>
    add(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), material, to);
  /** A drawn thing that moves by itself: always turned to the reader, like the people. */
  const moving = (w, h, at, fragment) => {
    const g = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        ...over,
        uniforms: { t: time, a: { value: 0 }, line: { value: blue } },
        vertexShader:
          "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 u;uniform float t,a;uniform vec3 line;void main(){${fragment}}`,
      }),
    );
    m.position.set(...at);
    m.renderOrder = 5;
    m.userData = { h, flip: 1, op: 1, keep: 0.1, map: { image: { width: w, height: h } } };
    scene.add(m);
    life.push(m);
  };

  // ---- the outdoor shower: slats, a tray with a drain, pipe and rose, a towel over the side
  {
    const [x0, x1, z0, z1, top] = [12.09, 13.29, 4.57, 5.77, 2.12];
    const L = lines.green;
    for (let k = 0.1; k < 1.15; k += 0.1) {
      L.push(x0 + k, 0.06, z1 + 0.005, x0 + k, top, z1 + 0.005, x1 + 0.005, 0.06, z0 + k, x1 + 0.005, top, z0 + k);
      L.push(x0 - 0.005, 0.06, z0 + k, x0 - 0.005, top, z0 + k);
    }
    for (const y of [0.3, 1.86]) {
      L.push(x0, y, z1 + 0.01, x1, y, z1 + 0.01, x1 + 0.01, y, z0, x1 + 0.01, y, z1);
    }
    box(1.02, 0.06, 1.02, 12.69, 0, 5.17, stone);
    for (const r of [0.07, 0.04])
      for (let i = 0; i < 12; i++)
        for (const k of [i, i + 1])
          lines.blue.push(12.69 + r * Math.cos(k * 0.5236), 0.064, 5.17 + r * Math.sin(k * 0.5236));
    const run = [
      [12.25, 0.06, 5.62],
      [12.25, 2.72, 5.62],
      [12.69, 2.72, 5.17],
      [12.69, 2.6, 5.17],
    ]; // prettier-ignore
    add(pipe(run, 0.028), metal, null);
    add(new T.CylinderGeometry(0.06, 0.17, 0.07, 20).translate(12.69, 2.56, 5.17), metal);
    for (let i = 1; i < run.length; i++) lines.blue.push(...run[i - 1], ...run[i]);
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
      lines.blue,
    ); // prettier-ignore
    for (const y of [1.44, 1.48, 1.9]) lines.blue.push(12.5, y, 5.825, 12.98, y, 5.825);
    for (const x of [13.5, 13.64]) box(0.09, 0.03, 0.24, x, 0, 4.9, plastic, lines.blue);
    add(new T.CylinderGeometry(0.15, 0.11, 0.27, 18).translate(13.62, 0.135, 5.4), metal, lines.blue);
    moving(
      0.42,
      2.5,
      [12.69, 0.06, 5.17],
      `float a_=0.;for(int i=0;i<7;i++){float f=float(i);float x=.5+(f-3.)*(.055+.05*(1.-u.y));float w=fwidth(u.x)*1.3;
float d=step(.45,fract(u.y*5.+t*2.6+f*.37));a_=max(a_,(1.-smoothstep(w*.5,w*1.3,abs(u.x-x)))*d);}gl_FragColor=vec4(.36,.62,.82,a_*a);`,
    ); // prettier-ignore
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
      for (const b of [-0.2, 0.2]) lines.red.push(x + a, 0.68, z + b, x + a * 1.15, 0, z + b * 1.4);
    for (let k = -0.42; k <= 0.43; k += 0.07) lines.thin.push(x + k, 0.88, z - 0.27, x + k, 0.88, z + 0.27);
    // three fish on the bars
    for (const k of [-0.28, 0, 0.28]) {
      const o = [];
      for (let i = 0; i <= 14; i++) {
        const q = (i / 14) * 6.2832;
        o.push([x + k + 0.055 * Math.sin(q) * (1 + 0.2 * Math.cos(q)), 0.9, z + 0.15 * Math.cos(q)]);
      }
      for (let i = 1; i < o.length; i++) lines.blue.push(...o[i - 1], ...o[i]);
      lines.blue.push(x + k, 0.9, z - 0.15, x + k - 0.05, 0.9, z - 0.23, x + k - 0.05, 0.9, z - 0.23);
      lines.blue.push(x + k + 0.05, 0.9, z - 0.23, x + k + 0.05, 0.9, z - 0.23, x + k, 0.9, z - 0.15);
    }
    moving(
      1.5,
      2.6,
      [x, 0.9, z],
      `float a_=0.;for(int i=0;i<4;i++){float f=float(i);float y=u.y;
float x=.5+(f-1.5)*.07+(.02+.17*y)*sin(y*7.-t*1.3+f*1.7)+.12*y*y;float w=.004+.007*y;
a_=max(a_,(1.-smoothstep(w,w+fwidth(u.x)*1.6,abs(u.x-x)))*smoothstep(.0,.08,y)*(1.-smoothstep(.35+.12*f,.6+.12*f,y+.06*sin(t*.8+f))));}gl_FragColor=vec4(mix(line,vec3(.62,.68,.74),.75),a_*.7*a);`,
    ); // prettier-ignore
    stand(cook(), x - 0.75, z + 0.25, 1.72, { lo: 0.45, hi: 0.9 });
    // the table: a top on trestles, with plates, a bottle and a halved coconut; benches either side
    const [u, v] = [x + 1.95, z + 1.55];
    for (let i = 0; i < 5; i++) box(1.7, 0.035, 0.14, u, 0.72, v - 0.31 + i * 0.155, timber, lines.thin);
    for (const a of [-0.65, 0.65]) {
      box(0.06, 0.72, 0.5, u + a, 0, v, timber);
      for (const b of [-0.72, 0.72]) box(0.05, 0.42, 0.24, u + a, 0, v + b, timber);
    }
    for (const b of [-0.72, 0.72]) box(1.6, 0.035, 0.28, u, 0.42, v + b, timber);
    for (const [a, b, r] of [
      [-0.5, 0.12, 0.12],
      [0.1, -0.14, 0.12],
      [0.55, 0.14, 0.12],
    ])
      add(new T.CylinderGeometry(r, r * 0.7, 0.02, 18).translate(u + a, 0.767, v + b), stone, lines.blue); // prettier-ignore
    for (const [a, b] of [
      [-0.2, 0.1],
      [0.32, -0.05],
      [-0.62, -0.16],
    ])
      add(new T.CylinderGeometry(0.035, 0.03, 0.13, 10).translate(u + a, 0.82, v + b), metal, lines.blue); // prettier-ignore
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
    const [a, b, y, z] = [0.1, 2.8, 1.45, 3.2];
    hammock.position.set(1.72, y, z);
    hammock.rotation.set(0, 0.41, 0, "YXZ");
    scene.add(hammock);
    const [n, m] = [16, 6];
    const at = (i, j) => {
      const k = i / n;
      const wide = 0.52 * Math.sin(Math.PI * Math.min(1, Math.max(0, k * 1.24 - 0.12))) ** 0.45;
      const v = (j / m) * 2 - 1;
      return [a + (b - a) * (0.12 + 0.76 * k), -0.72 * (1 - (2 * k - 1) ** 2) - 0.12 + 0.16 * v * v, v * wide];
    };
    const P = [];
    const L = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        P.push(...p, ...q, ...r, ...p, ...r, ...s);
        if (j % 2 === 0) L.push(...p, ...q);
        if (j === m - 1) L.push(...s, ...r);
        if (i === 0) L.push(...p, ...s);
        if (i === n - 1) L.push(...q, ...r);
      }
    for (let j = 0; j <= m; j++) L.push(a, 0, 0, ...at(0, j), b, 0, 0, ...at(n, j));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    cloth.side = T.DoubleSide;
    add(g, cloth, null, hammock);
    pen(L, blue, 1, { parent: hammock });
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

  pen(lines.red, red, 0.9);
  pen(lines.thin, thin, 0.7);
  pen(lines.blue, blue, 0.8);
  pen(lines.green, green, 0.7);
  return (t) => {
    hammock.rotation.x = 0.13 * Math.sin(t * 1.15);
    kid.position.y = 0.05 * Math.abs(Math.sin(t * 5));
    hens.forEach((m, i) => {
      const map = Math.sin(t * 1.7 + i * 2.1) > 0.25 ? down : up; // a peck now and then
      m.material.uniforms.map.value = m.userData.map = map;
    });
  };
}
