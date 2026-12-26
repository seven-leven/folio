/** Who is in Semester 4's courtyard: a cook, a guest, a child, hens. */
import { sheet } from "../look/sheet.js";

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
export const cook = () =>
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
export const guest = () =>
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
export const child = () =>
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
export const hen = (down) =>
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
