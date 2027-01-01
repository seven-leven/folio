/**
 * The eight mooring lines as what they do to the house: how far each is stretched, how hard it then pulls, and where.
 * Each is 4.7 m of 100 mm nylon and 1.5 m of chain, from a bollard out over the fender to a cube on the lagoon bed.
 * A line pulls only when it is tight: slack, it just hangs (context/mooring.js draws that). Metres, kN, seconds.
 */
export const LINES = 8;
export const EDGE = { r: 6.9, y: -0.4 }; // where a rope leaves the fender
export const CUBE = { far: 13, wide: 2.4, beam: 0.4 }; // the middle of each, from the middle of the house
export const SAND = -5.62;
const FOOT = SAND - 0.3; // a cube's underside
export const EYE = { r: CUBE.far - CUBE.wide / 2 + CUBE.beam / 2, y: FOOT + CUBE.wide + 0.1 }; // the ring it is shackled to
const SLACK = 1.035; // longer than the straight way, for the tide
export const LONG = Math.hypot(EYE.r - EDGE.r, EYE.y - EDGE.y) * SLACK;
export const ROPE_SHARE = 16 / 21; // the rest is chain
/** Nylon gives: wet and worked, a 100 mm rope takes about 4,000 kN to double its length. Chain hardly gives at all. */
const NYLON = 4000;
export const STIFF = NYLON / (LONG * ROPE_SHARE); // kN for each metre it is stretched
const LOSS = 0.06; // seconds: the rope's own friction, by how fast it stretches

export const angleOf = (i) => ((i + 0.5) / LINES) * Math.PI * 2;
const ENDS = Array.from({ length: LINES }, (_, i) => [Math.cos(angleOf(i)), Math.sin(angleOf(i))]);

/**
 * What the lines do to a house at `at` (x and z: its lean about those axes; y: its rise; east and south: its drift),
 * moving at `speed`, with the bed `tide` lower: a push along each axis and a turn about x and z, about a centre of
 * mass at height `centre`. `pulls` is filled with each line's tension.
 */
export function held(at, speed, tide, centre, pulls, out) {
  out.east = out.south = out.up = out.turnX = out.turnZ = 0;
  for (let i = 0; i < LINES; i++) {
    const [cos, sin] = ENDS[i];
    // the fender's edge, from the centre of mass, leaned: the turns are small
    const [armX, armY, armZ] = [cos * EDGE.r, EDGE.y - centre, sin * EDGE.r];
    const x = armX - at.z * armY;
    const y = armY + at.z * armX - at.x * armZ;
    const z = armZ + at.x * armY;
    const toX = cos * EYE.r - x - at.east;
    const toY = EYE.y - tide - centre - y - at.y;
    const toZ = sin * EYE.r - z - at.south;
    const way = Math.hypot(toX, toY, toZ);
    pulls[i] = 0;
    if (way <= LONG) continue;
    const goX = speed.east - speed.z * y;
    const goY = speed.y + speed.z * x - speed.x * z;
    const goZ = speed.south + speed.x * y;
    const faster = -(goX * toX + goY * toY + goZ * toZ) / way;
    const pull = Math.max(0, STIFF * (way - LONG + LOSS * faster));
    pulls[i] = pull;
    const [fx, fy, fz] = [(pull * toX) / way, (pull * toY) / way, (pull * toZ) / way];
    out.east += fx;
    out.up += fy;
    out.south += fz;
    out.turnX += y * fz - z * fy;
    out.turnZ += x * fy - y * fx;
  }
  return out;
}
