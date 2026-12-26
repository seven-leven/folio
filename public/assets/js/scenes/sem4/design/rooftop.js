/** What stands on the roof: a fish for a vane, a kite, paper flags. */
import { sheet, path } from "../look/sheet.js";
import * as T from "three";
import { buntingVertex, buntingFragment } from "../shaders/rooftop.js";

/** A fish for a weathervane. */
export function vane() {
  return sheet(330, 330, (pen) => {
    pen.lineWidth = 7;
    path(pen, [
      [165, 325],
      [165, 150],
    ]); // prettier-ignore
    path(pen, [
      [105, 215],
      [225, 215],
    ]); // prettier-ignore
    pen.lineWidth = 5;
    path(
      pen,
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
    pen.lineWidth = 3;
    for (const x of [118, 146, 174, 200])
      path(pen, [
        [x, 70],
        [x + 13, 100],
        [x, 130],
      ]); // prettier-ignore
    pen.beginPath();
    pen.arc(72, 92, 6, 0, 7);
    pen.stroke();
  });
}

/** A kite with a paper tail. */
export function kite() {
  return sheet(300, 430, (pen) => {
    pen.lineWidth = 6;
    path(
      pen,
      [
        [150, 12],
        [262, 122],
        [150, 262],
        [38, 122],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    pen.lineWidth = 4;
    path(pen, [
      [150, 12],
      [150, 262],
    ]); // prettier-ignore
    path(pen, [
      [38, 122],
      [262, 122],
    ]); // prettier-ignore
    path(pen, [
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
        pen,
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
export function bunting(start, end, count, sag, uniforms) {
  const points = [];
  const values = [];
  const rope = [];
  const at = (k) => [
    start[0] + (end[0] - start[0]) * k,
    start[1] + (end[1] - start[1]) * k - sag * 4 * k * (1 - k),
    start[2] + (end[2] - start[2]) * k,
  ];
  for (let i = 0; i < count; i++) {
    const [p, q] = [at(i / count), at((i + 1) / count)];
    rope.push(...p, ...q);
    const [u, v] = [at((i + 0.12) / count), at((i + 0.88) / count)];
    points.push(...u, ...v, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.27, (u[2] + v[2]) / 2);
    values.push(0, 0, i, 1, 0, i, 0.5, 1, i);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("f", new T.Float32BufferAttribute(values, 3));
  const flags = new T.Mesh(
    geometry,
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
