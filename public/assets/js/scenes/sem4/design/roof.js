/**
 * The family house's roof, framed as it could stand: timber trusses across the house with a king post, a post
 * either side and struts between them, on the walls; hip and jack rafters round the back; purlins under the
 * sheets. And the toilet's own ceiling, hung below the ties. Metres.
 */
import { prism } from "../look/drawn.js";

const RIDGE = -6.85; // the ridge's x
const HIP = -2.88; // where the ridge stops and the back hip starts
const EAVE = 4.52; // from the ridge out to the ends of the rafters
const FALL = 0.364;
const WALL = 3.02; // the tops of the walls
const TIE = WALL + 0.125;
export const CEILING = 2.345; // the toilet's, just over its door
const top = (out) => 4.674 - FALL * out; // the rafters' upper edge, and their lower one
const low = (out) => top(out) - 0.138;
const POST = 1.6; // the side posts; the right one stands over the toilet's wall
const TRUSSES = [HIP, -1.42, 0.04, 1.5, 2.96, 4.42, 5.88, 7.62];

/** The part of a convex outline on the side of a line where a*x + b*y <= c. */
const trim = (pts, a, b, c) =>
  pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const [u, v] = [a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c];
    const cross = [p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)];
    return [...(u <= 0 ? [p] : []), ...(u * v < 0 ? [cross] : [])];
  });

/** One truss: outlines as [out from the ridge (left is negative), height]. */
function truss() {
  const heel = (4.674 - TIE) / FALL;
  const end = (4.674 - WALL) / FALL;
  const seat = (4.536 - TIE) / FALL;
  const out = [
    [
      [-end, WALL],
      [end, WALL],
      [heel, TIE],
      [-heel, TIE],
    ],
  ]; // prettier-ignore
  out.push([
    [-0.065, TIE],
    [0.065, TIE],
    [0.065, low(0.065)],
    [0, low(0)],
    [-0.065, low(0.065)],
  ]); // prettier-ignore
  for (const sign of [-1, 1]) {
    out.push([
      [0, top(0)],
      [0, low(0)],
      [sign * seat, TIE],
      [sign * heel, TIE],
    ]); // prettier-ignore
    const [left, right] = [POST - 0.05, POST + 0.05];
    out.push([
      [sign * left, TIE],
      [sign * right, TIE],
      [sign * right, low(right)],
      [sign * left, low(left)],
    ]); // prettier-ignore
    // the strut, from the foot of the king post up to the head of the side post
    const [rise, run] = [low(left) - TIE - 0.1, left - 0.065];
    const long = Math.hypot(rise, run);
    const [normalX, normalY] = [-rise / long, run / long];
    const mid = normalX * 0.065 + normalY * (TIE + 0.05);
    let strut = [
      [0.065, TIE],
      [left, TIE],
      [left, low(left)],
      [0.065, low(0.065)],
    ]; // prettier-ignore
    strut = trim(trim(strut, normalX, normalY, mid + 0.05), -normalX, -normalY, 0.05 - mid);
    out.push(strut.map(([x, y]) => [sign * x, y]));
  }
  // over the toilet's outer wall, a stub up to the rafter
  const [left, right] = [3.23, 3.32];
  out.push([
    [left, TIE],
    [right, TIE],
    [right, low(right)],
    [left, low(left)],
  ]); // prettier-ignore
  return out;
}

/** Everything as { frame, ceiling }, each { solids, lines }. */
export function houseRoof() {
  const part = () => ({ solids: [], lines: [] });
  const [frame, ceiling] = [part(), part()];
  const add = ({ solids, lines }, corners, by) => {
    solids.push(prism(corners, by));
    const back = corners.map((c) => c.map((v, i) => v + by[i]));
    corners.forEach((c, i) => {
      const j = (i + 1) % corners.length;
      lines.push(...c, ...corners[j], ...back[i], ...back[j], ...c, ...back[i]);
    });
  };
  for (const z of TRUSSES)
    for (const shape of truss())
      add(
        frame,
        shape.map(([x, y]) => [RIDGE + x, y, z]),
        [0, 0, -0.05],
      );

  // a rafter running down and out from (x, z), notched over the wall: `way` is its direction on plan
  const rafter = (x, z, way, from, to = EAVE, slope = 1) => {
    const at = (d, y) => [x + way[0] * (d - from), y, z + way[1] * (d - from)];
    const notch = (4.536 - WALL) / FALL;
    const pts = to < EAVE ? [at(to, top(to)), at(to, low(to))] : [at(to, top(to)), at(to, WALL), at(notch, WALL)];
    const w = 0.05 / slope;
    add(frame, [at(from, low(from)), at(from, top(from)), ...pts], [-way[1] * w, 0, way[0] * w]);
  };
  rafter(RIDGE, HIP, [-1, -1], 0, EAVE, Math.SQRT2);
  rafter(RIDGE, HIP, [1, -1], 0, 2.56, Math.SQRT2); // cut short where the roof is
  rafter(RIDGE, HIP - 0.05, [0, -1], 0.05);
  for (const d of [1.46, 2.92]) {
    rafter(RIDGE - d, HIP - d, [-1, 0], d);
    rafter(RIDGE - d, HIP - d, [0, -1], d);
  }
  rafter(RIDGE + 1.46, HIP - 1.46, [0, -1], 1.46);
  rafter(RIDGE + 1.46, HIP - 1.46, [1, 0], 1.46);

  // purlins on the rafters, along each slope
  const lean = [Math.cos(Math.atan(FALL)), Math.sin(Math.atan(FALL))];
  for (let along = 0.1; along < 4.5; along += 0.6) {
    const box = (place, by) =>
      add(
        frame,
        [
          [along, 0],
          [along + 0.05 * lean[0], -0.05 * lean[1]],
          [along + 0.05 * lean[0] + 0.05 * lean[1], -0.05 * lean[1] + 0.05 * lean[0]],
          [along + 0.05 * lean[1], 0.05 * lean[0]],
        ].map(([o, y]) => place(o, top(along) + y)),
        by,
      ); // prettier-ignore
    const z = HIP - along;
    box((o, y) => [RIDGE - o, y, z], [0, 0, 7.7 - z]);
    const right = Math.max(z, -4.53);
    box((o, y) => [RIDGE + o, y, right], [0, 0, 7.7 - right]);
    box((o, y) => [RIDGE - along, y, HIP - o], [along + Math.min(along, 2.56), 0, 0]);
  }

  // the toilet's ceiling: boards on battens, under joists carried by a ledger on each wall and by hangers
  // from the truss above
  const [left, right, back, front] = [-5.1, -3.65, 1.12, 1.71];
  const block = (into, x, y, z, w, h, l) =>
    add(
      into,
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + h, z],
        [x, y + h, z],
      ],
      [0, 0, l],
    ); // prettier-ignore
  const batten = CEILING + 0.02;
  const joist = batten + 0.035;
  block(ceiling, left, CEILING, back, right - left, 0.02, front - back);
  for (const x of [-4.83, -4.4, -3.97]) block(frame, x, batten, back, 0.045, 0.035, front - back);
  for (const x of [left, right - 0.045]) block(frame, x, batten, back, 0.045, 0.125, front - back);
  for (const z of [back, 1.45]) block(frame, left + 0.045, joist, z, right - left - 0.09, 0.09, 0.045);
  for (const x of [-4.72, -4.07]) block(frame, x, joist, 1.5, 0.045, WALL + 0.1 - joist, 0.03);
  return { frame, ceiling };
}
