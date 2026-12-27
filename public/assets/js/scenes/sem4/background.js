/** Behind everything: the sky and the wind. */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { sky } from "./background/sky.js";
import { at19 } from "./measures.js";
import { windVertex, windFragment } from "./shaders/background.js";

/**
 * The sky: the drawing's sun by day, the moon at night
 * @param {Made} made
 */
export function skies({ scene, sliced, time, night, ink, paper }) {
  const air = {
    half_: { value: new T.Vector2() },
    mid: { value: new T.Vector2() },
    t: time,
    e: sliced,
    dot_: { value: 0.01 },
  };
  scene.add(sky({ ...air, night, paper: { value: paper }, ink: { value: ink(0x5f7fcf, 0x6f8b8b) } }));
  return { air };
}

/**
 * The wind through it: cool from the garden, warm as it leaves
 * @param {Made} made
 */
export function wind({ time, night, over, put, hub }) {
  const TURN = 1.8; // how fast the fan's pushes come round, radians a second
  const winds = [
    [
      [1490, 384],
      [1400, 345],
      [1310, 336],
      [1240, 350],
      [1160, 368],
      [1040, 352],
      [930, 345],
      [850, 362],
      [770, 415],
      [690, 444],
      [610, 425],
      [522, 385],
    ],
    [
      [1668, 1031],
      [1600, 1003],
      [1540, 1006],
      [1470, 1045],
      [1400, 1066],
      [1330, 1048],
      [1250, 1010],
      [1180, 1002],
      [1110, 1024],
      [1050, 1034],
      [965, 1002],
      [925, 940],
      [900, 860],
      [830, 832],
      [740, 838],
      [650, 812],
      [560, 790],
      [430, 745],
      [340, 718],
      // and on over the old roof, up one slope and down the other
      [219, 661],
      [111, 623],
      [-10, 658],
      [-239, 744],
      [-509, 836],
      [-711, 855],
    ],
    // along the top of the new roof, over the panels
    [
      [1769, 255],
      [1621, 228],
      [1486, 167],
      [1351, 151],
      [1190, 167],
      [1001, 154],
      [812, 173],
      [624, 159],
      [448, 181],
      [287, 181],
      [138, 221],
      [-10, 219],
    ],
  ].map((pts, row) => {
    const curve = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(...at19(x, y), 0)));
    const len = curve.getLength();
    const steps = Math.ceil(len * 14);
    const points = [];
    const uvs = [];
    const faces = [];
    for (let i = 0; i <= steps; i++) {
      const point = curve.getPointAt(i / steps);
      const along = curve.getTangentAt(i / steps);
      for (const s of [-1, 1]) {
        points.push(point.x - along.y * s * 0.2, point.y + along.x * s * 0.2, 0);
        uvs.push((i / steps) * len, s);
      }
      if (i < steps) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(faces);
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      ...over,
      side: T.DoubleSide,
      uniforms: { t: time, len: { value: len }, night, opacity: { value: 0 } },
      vertexShader: windVertex({ row, hub, TURN }),
      // dashes that travel, with an arrowhead every few metres
      fragmentShader: windFragment({ row }),
    });
    return put(new T.Mesh(geometry, material), 0.03, 9, row === 2 ? 0.7 : 1);
  });
  return { TURN, winds };
}
