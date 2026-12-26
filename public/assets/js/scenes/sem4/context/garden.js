/** Semester 4's courtyard: the outdoor shower, a barbecue, a hammock, stepping stones, beds and hens. */
import * as T from "three";
import { pipe, prism, sheet } from "../look/drawn.js";
import { BEDS } from "./hedge.js";
import { movingVertex, movingFragment, waterMoves, swingMoves } from "../shaders/garden.js";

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
  sheet(420, 700, (pen) => {
    pen.lineWidth = 7;
    soft(
      pen,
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
      pen,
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
      pen,
      [
        [118, 664],
        [118, 692],
        [200, 692],
        [188, 668],
      ],
      shape,
    ); // prettier-ignore
    soft(
      pen,
      [
        [188, 668],
        [188, 694],
        [274, 694],
        [250, 670],
      ],
      shape,
    ); // prettier-ignore
    soft(
      pen,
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
      pen,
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
    soft(pen, [
      [116, 350],
      [160, 356],
      [204, 346],
    ]); // prettier-ignore
    soft(
      pen,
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
      pen,
      [
        [296, 288],
        [326, 284],
        [330, 312],
        [300, 322],
      ],
      shape,
    ); // prettier-ignore
    pen.lineWidth = 6;
    soft(pen, [
      [322, 296],
      [360, 316],
      [402, 352],
    ]); // prettier-ignore
    soft(pen, [
      [322, 304],
      [356, 332],
      [392, 362],
    ]); // prettier-ignore
    pen.lineWidth = 7;
    soft(
      pen,
      [
        [160, 160],
        [158, 196],
        [196, 200],
        [200, 160],
      ],
      shape,
    ); // prettier-ignore
    soft(
      pen,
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
      pen,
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
  sheet(460, 560, (pen) => {
    pen.lineWidth = 7;
    for (const x of [96, 216])
      soft(pen, [
        [x, 384],
        [x + (x < 150 ? -14 : 14), 546],
      ]); // prettier-ignore
    soft(
      pen,
      [
        [76, 366],
        [76, 392],
        [240, 392],
        [240, 366],
      ],
      shape,
    ); // prettier-ignore
    soft(
      pen,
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
      pen,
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
      pen,
      [
        [280, 524],
        [282, 550],
        [376, 550],
        [330, 520],
      ],
      shape,
    ); // prettier-ignore
    soft(
      pen,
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
    pen.beginPath();
    pen.ellipse(322, 278, 58, 14, 0, 0, 7);
    pen.fill();
    pen.stroke();
    soft(pen, [
      [292, 270],
      [320, 250],
      [354, 268],
      [370, 254],
      [368, 280],
    ]); // prettier-ignore
    soft(
      pen,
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
      pen,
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
  sheet(520, 520, (pen) => {
    pen.lineWidth = 7;
    soft(
      pen,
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
      pen,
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
      pen,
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
      pen,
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
      pen,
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
      pen,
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
      pen,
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
    pen.beginPath();
    pen.arc(444, 456, 42, 0, 7);
    pen.fill();
    pen.stroke();
    pen.lineWidth = 4;
    soft(pen, [
      [410, 432],
      [444, 456],
      [474, 428],
    ]); // prettier-ignore
    soft(pen, [
      [444, 456],
      [440, 496],
    ]); // prettier-ignore
  });

/** A hen, head up or pecking. */
const hen = (down) =>
  sheet(300, 280, (pen) => {
    pen.lineWidth = 8;
    soft(pen, [
      [140, 200],
      [140, 268],
      [164, 270],
    ]); // prettier-ignore
    soft(pen, [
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
      pen,
      [[34, 60], [30, 120], [84, 206], [180, 222], [232, 170], ...head.slice(1), [170, 116], [100, 116], [66, 60]],
      shape,
    ); // prettier-ignore
    soft(pen, [
      [96, 146],
      [140, 188],
      [188, 158],
    ]); // prettier-ignore
    const [x, y] = down ? [244, 242] : [254, 58];
    soft(
      pen,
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
      soft(pen, [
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
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    if (to) to.push(...new T.EdgesGeometry(g, 24).attributes.position.array);
    return mesh;
  };
  const box = (w, h, d, x, y, z, material = timber, to = lines.red) =>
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
        uniforms: { t: time, a: { value: 0 }, line: { value: blue } },
        vertexShader: movingVertex,
        fragmentShader: movingFragment({ fragment }),
      }),
    );
    mesh.position.set(...at);
    mesh.renderOrder = 5;
    mesh.userData = { h, flip: 1, op: 1, keep: 0.1, map: { image: { width: w, height: h } } };
    scene.add(mesh);
    life.push(mesh);
  };

  // ---- the outdoor shower: slats, a tray with a drain, pipe and rose, a towel over the side
  {
    const [x0, x1, z0, z1, top] = [12.09, 13.29, 4.57, 5.77, 2.12];
    const greenLines = lines.green;
    for (let k = 0.1; k < 1.15; k += 0.1) {
      greenLines.push(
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
      greenLines.push(x0 - 0.005, 0.06, z0 + k, x0 - 0.005, top, z0 + k);
    }
    for (const y of [0.3, 1.86]) {
      greenLines.push(x0, y, z1 + 0.01, x1, y, z1 + 0.01, x1 + 0.01, y, z0, x1 + 0.01, y, z1);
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
      add(new T.CylinderGeometry(r, r * 0.7, 0.02, 18).translate(tableX + a, 0.767, tableZ + b), stone, lines.blue); // prettier-ignore
    for (const [a, b] of [
      [-0.2, 0.1],
      [0.32, -0.05],
      [-0.62, -0.16],
    ])
      add(new T.CylinderGeometry(0.035, 0.03, 0.13, 10).translate(tableX + a, 0.82, tableZ + b), metal, lines.blue); // prettier-ignore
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
    pen(lines, blue, 1, { parent: hammock });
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
