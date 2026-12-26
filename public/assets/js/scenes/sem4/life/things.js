/** Things people left about: a bicycle, a scooter, the washing; and butterflies. */
import { sheet, path } from "../look/sheet.js";

export function bicycle() {
  return sheet(560, 370, (pen) => {
    const [left, right] = [
      [125, 245],
      [435, 245],
    ];
    for (const [x, y] of [left, right]) {
      pen.lineWidth = 7;
      pen.beginPath();
      pen.arc(x, y, 108, 0, 7);
      pen.stroke();
      pen.lineWidth = 1.5;
      for (let i = 0; i < 18; i++)
        path(pen, [
          [x, y],
          [x + 104 * Math.cos(i * 0.349), y + 104 * Math.sin(i * 0.349)],
        ]);
    }
    pen.lineWidth = 8;
    path(pen, [left, [205, 105], [385, 95], [262, 250], left]); // prettier-ignore
    path(pen, [
      [190, 65],
      [262, 250],
    ]); // prettier-ignore
    path(pen, [right, [380, 60], [335, 48]]); // prettier-ignore
    pen.lineWidth = 14;
    path(pen, [
      [160, 62],
      [218, 60],
    ]); // prettier-ignore
    pen.lineWidth = 5;
    path(
      pen,
      [
        [392, 62],
        [505, 62],
        [488, 135],
        [406, 135],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    for (let i = 1; i < 6; i++)
      path(pen, [
        [392 + i * 19, 62],
        [404 + i * 14, 135],
      ]); // prettier-ignore
    pen.beginPath();
    pen.arc(262, 250, 24, 0, 7);
    pen.stroke();
  });
}

export function washing() {
  return sheet(900, 460, (pen) => {
    pen.lineWidth = 9;
    path(pen, [
      [30, 455],
      [30, 20],
    ]); // prettier-ignore
    path(pen, [
      [870, 455],
      [870, 20],
    ]); // prettier-ignore
    pen.lineWidth = 3;
    const rope = (x) => 40 + 42 * (1 - ((x - 450) / 420) ** 2);
    path(
      pen,
      Array.from({ length: 30 }, (_, i) => [30 + i * 28.97, rope(30 + i * 28.97)]),
    );
    pen.lineWidth = 5;
    const hang = (x, shape) => {
      const y = rope(x);
      path(
        pen,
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
    path(pen, [
      [94, rope(95) + 196],
      [222, rope(95) + 200],
    ]); // prettier-ignore
    path(pen, [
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
      path(pen, [
        [620 + i * 31, rope(620) - i * 2 + 6],
        [620 + i * 31, rope(620) + 168],
      ]); // prettier-ignore
  });
}

export function butterfly() {
  return sheet(200, 170, (pen) => {
    pen.lineWidth = 7;
    for (const s of [-1, 1]) {
      for (const [x, y, a, b, r] of [
        [46, 58, 44, 34, -0.7],
        [36, 112, 30, 24, 0.6],
      ]) {
        pen.beginPath();
        pen.ellipse(100 + s * x, y, a, b, s * r, 0, 7);
        pen.fill();
        pen.stroke();
      }
    }
    path(pen, [
      [100, 50],
      [100, 130],
    ]); // prettier-ignore
  });
}

/** A scooter on its stand. */
export function scooter() {
  return sheet(460, 330, (pen) => {
    for (const x of [92, 360]) {
      pen.lineWidth = 11;
      pen.beginPath();
      pen.arc(x, 262, 50, 0, 7);
      pen.fill();
      pen.stroke();
      pen.lineWidth = 4;
      pen.beginPath();
      pen.arc(x, 262, 22, 0, 7);
      pen.stroke();
    }
    pen.lineWidth = 6;
    path(
      pen,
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
      pen,
      [
        [256, 146],
        [268, 122],
        [392, 118],
        [418, 142],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(pen, [
      [142, 92],
      [128, 58],
      [92, 44],
    ]); // prettier-ignore
    path(pen, [
      [128, 58],
      [166, 50],
    ]); // prettier-ignore
    pen.beginPath();
    pen.arc(104, 104, 17, 0, 7);
    pen.fill();
    pen.stroke();
    path(
      pen,
      [
        [92, 44],
        [84, 14],
        [108, 12],
        [110, 40],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(pen, [
      [240, 254],
      [222, 312],
    ]); // prettier-ignore
  });
}
