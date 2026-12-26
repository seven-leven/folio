/**
 * The balcony doors of the three upper rooms. The Rhino model leaves the openings empty, so these are new: two
 * glazed leaves on the curve of the wall, one fixed and one that slides behind it, each room in its own time.
 * Timber louvres fill the wall over each door, as in the student's detail 3.
 * A linen curtain hangs inside each; when the door slides back the breeze fills it and it billows into the room.
 */
import * as T from "three";
import { doorOpening, glassVertex, glassFragment, curtainVertex, curtainFragment } from "../shaders/doors.js";

// the opening, measured from the model: the middle of its wall is an arc of radius R, centred OUT from the axis
const RADIUS = 1.015;
const OUT = 4.955;
const HALF = 0.755; // half the opening, in radians round the arc
const [SILL, HEAD] = [6.02, 7.9];
const LAP = 0.03;
const TOP = 8.72; // the louvres over the door run up to here, under the ceiling

/** For the plaster's shader: the wall over each door is left out, for the louvres. Distant houses keep theirs. */
export const OPENING = doorOpening({ HEAD, TOP, OUT, HALF });

// a curved bar or pane between two angles
function curve(r0, r1, a0, a1, y0, y1) {
  const shape = new T.Shape();
  // the shape is laid flat afterwards, which turns its y into -z
  shape.absarc(0, 0, r1, a0 - Math.PI / 2, a1 - Math.PI / 2, false);
  shape.absarc(0, 0, r0, a1 - Math.PI / 2, a0 - Math.PI / 2, true);
  const geometry = new T.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 14 });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y0, 0);
  return geometry;
}

export function doors({ house, solid, timber, slats, steel, SHARED }) {
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { un: SHARED.n, ud: SHARED.d, night: SHARED.night },
    vertexShader: glassVertex,
    // a cool wash, with the two slanting strokes a hand puts on glass
    fragmentShader: glassFragment,
  });
  // the curtain hangs from a rail over the side that opens; `open` lets the wind in
  const linen = (open, seed) =>
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: { un: SHARED.n, ud: SHARED.d, t: SHARED.t, open, seed: { value: seed } },
      vertexShader: curtainVertex,
      fragmentShader: curtainFragment,
    });
  const leaves = [0, 1, 2].map((i) => {
    const room = new T.Group();
    room.rotation.y = (i * 2 * Math.PI) / 3;
    if (i === 0) room.scale.x = -1; // so its curtain is on the half the section keeps
    house.add(room);
    const leaf = (radius, from, until) => {
      const leafGroup = new T.Group();
      leafGroup.position.z = OUT;
      room.add(leafGroup);
      const bar = (...at) => solid(curve(radius - 0.02, radius + 0.02, ...at), timber, leafGroup);
      const w = 0.05 / RADIUS;
      bar(from, from + w, SILL, HEAD);
      bar(until - w, until, SILL, HEAD);
      bar(from + w, until - w, SILL, SILL + 0.08);
      bar(from + w, until - w, HEAD - 0.06, HEAD);
      const pane = new T.CylinderGeometry(
        radius,
        radius,
        HEAD - SILL - 0.14,
        14,
        1,
        true,
        from + w,
        until - from - 2 * w,
      );
      const glassPane = new T.Mesh(pane.translate(0, (SILL + HEAD + 0.02) / 2, 0), glass);
      glassPane.renderOrder = 4;
      leafGroup.add(glassPane);
      return leafGroup;
    };
    leaf(RADIUS + 0.024, -HALF, LAP);
    // over the door, as in detail 3: flat timber louvres standing out past both faces of the wall, between the
    // steel over the door's head and the ring beam under the roof, on slim rods
    const over = new T.Group();
    over.position.z = OUT;
    room.add(over);
    solid(curve(0.96, 1.095, -HALF, HALF, HEAD, HEAD + 0.06), steel, over);
    solid(curve(0.96, 1.095, -HALF, HALF, TOP - 0.11, TOP), steel, over);
    for (const s of [-1, 1]) {
      const [a, b] = [s * HALF, s * (HALF - 0.04)];
      solid(curve(0.955, 1.1, Math.min(a, b), Math.max(a, b), HEAD + 0.06, TOP - 0.11), timber, over);
    }
    for (let y = HEAD + 0.125; y < TOP - 0.14; y += 0.083)
      solid(curve(0.9, 1.165, 0.045 - HALF, HALF - 0.045, y, y + 0.02), slats, over);
    for (const a of [-0.38, 0, 0.38]) {
      const rod = new T.CylinderGeometry(0.011, 0.011, TOP - HEAD - 0.17, 8);
      solid(rod.translate(Math.sin(a) * RADIUS, (TOP + HEAD - 0.05) / 2, Math.cos(a) * RADIUS), steel, over);
    }
    for (const m of over.children) m.layers.enable(1); // in the white outline, like the wall it replaces
    const open = { value: 0 };
    const drape = new T.CylinderGeometry(
      RADIUS - 0.13,
      RADIUS - 0.13,
      HEAD - SILL - 0.08,
      72,
      28,
      true,
      0.02,
      HALF - 0.02,
    );
    const cloth = new T.Mesh(drape.translate(0, (SILL + HEAD) / 2 + 0.02, 0), linen(open, i * 2.4));
    cloth.position.z = OUT; // the shader bends it round its own origin, the centre of the arc
    cloth.renderOrder = 3;
    cloth.frustumCulled = false;
    room.add(cloth);
    return { g: leaf(RADIUS - 0.024, -LAP, HALF), wind: open, at: [5, 16.5, 10][i] };
  });
  return (t) => {
    for (const { g, wind, at } of leaves) {
      // open for a while, then shut for a while; a door takes about two seconds
      const s = (t + at) % 19;
      const open = T.MathUtils.smootherstep(s, 0, 2.2) * (1 - T.MathUtils.smootherstep(s, 11, 13.2));
      g.rotation.y = -open * (HALF - 0.09);
      // the cloth fills a little after the door, and falls back as it shuts
      wind.value = T.MathUtils.smootherstep(s, 0.5, 4) * (1 - T.MathUtils.smootherstep(s, 11, 13.6));
    }
  };
}
