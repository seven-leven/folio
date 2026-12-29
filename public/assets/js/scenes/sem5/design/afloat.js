/**
 * How the house floats: 199 t on a round hull, pushed about by the waves under it. What it weighs was added up from the
 * Rhino model part by part (volume times density), with allowances for what the model has no solid for: planting,
 * stored water, furniture and five people. A spring for each way it can move, as stiff as the water makes it.
 */
import { SEA, TRAINS, passing } from "../waves.js";

/** Tonnes, metres, kilonewtons. The model's own figures but for the last four, which are usual ones for a hull like it. */
export const WEIGHT = {
  mass: 199, // hull 137, water aboard 19, timber 16, roof 8, steel 8, contents 6, walls 5
  centre: -0.52, // the centre of mass, just under the deck
  radius: 6.37, // of the hull at the waterline
  draught: 1.97,
  turning: 4166, // t m2, about a level axis through the centre of mass
  lift: 1283, // kN for each metre it is pushed down
  righting: 9927, // kN m for each radian it leans: weight times a metacentre 5.1 m above the centre of mass
  water: 265, // t of lagoon that has to move with it, up and down
  waterTurning: 971, // the same, leaning
  settle: 0.22, // how soon waves of its own making calm it, as a share of not swinging at all
  settleLean: 0.1,
};
const UP = WEIGHT.mass + WEIGHT.water;
const LEAN = WEIGHT.turning + WEIGHT.waterTurning;
const [RISE, ROLL] = [Math.sqrt(WEIGHT.lift / UP), Math.sqrt(WEIGHT.righting / LEAN)]; // a bob in 3.8 s, a roll in 4.5 s

/**
 * What each wave does to the hull. The water's push is added up over its round underside, where a wave is felt less the
 * deeper it is, so one much shorter than the hull lifts one side as it drops the other and hardly moves it. The water
 * that has to move with the house, and what calms it, go by how the two move against each other.
 */
const FELT = TRAINS.map((w) => {
  let [rise, slope, area, spread] = [0, 0, 0, 0];
  for (let i = 0; i < 400; i++) {
    const r = Math.sqrt((i + 0.5) / 400);
    const x = WEIGHT.radius * r * Math.cos(i * 2.399963);
    const deep = WEIGHT.draught * Math.sqrt(1 - r * r);
    const push = Math.cosh(w.k * (SEA.depth - deep)) / Math.cosh(w.k * SEA.depth);
    rise += push * Math.cos(w.k * x);
    slope += (push * Math.sin(w.k * x) * x) / w.k;
    area += 1;
    spread += x * x;
  }
  const lifts = rise / area;
  const leans = slope / spread;
  return {
    lifts: lifts * (RISE * RISE - (w.turn * w.turn * WEIGHT.water) / UP),
    liftsLate: lifts * 2 * WEIGHT.settle * RISE * w.turn,
    leans: leans * (ROLL * ROLL - (w.turn * w.turn * WEIGHT.waterTurning) / LEAN),
    leansLate: leans * 2 * WEIGHT.settleLean * ROLL * w.turn,
  };
});

/** How far it moves for a wave of this period: rise for each metre of water, lean for each radian of slope. */
export const answers = TRAINS.map((w, i) => {
  const f = FELT[i];
  const size = (own, calm, a, b) => Math.hypot(a, b) / Math.hypot(own * own - w.turn * w.turn, 2 * calm * own * w.turn);
  return {
    period: (2 * Math.PI) / w.turn,
    rise: size(RISE, WEIGHT.settle, f.lifts, f.liftsLate),
    lean: size(ROLL, WEIGHT.settleLean, f.leans, f.leansLate),
  };
});

/** A house afloat here. `x` and `z` are its turns about those axes in radians, `y` how far it has risen. */
export function afloat(atX = 0, atZ = 0) {
  const at = { x: 0, y: 0, z: 0 };
  const speed = { x: 0, y: 0, z: 0 };
  return {
    at,
    /** Pushed down with this many tonnes at a metre a second, so far to the side of its middle. */
    knock(blow, x, z) {
      speed.y -= blow / UP;
      speed.x += (blow * z) / LEAN;
      speed.z -= (blow * x) / LEAN;
    },
    /** On by `dt` seconds; `hand` leans it, as the turns it would come to rest at. */
    step(time, dt, hand = { x: 0, z: 0 }) {
      let [up, alongX, alongZ] = [0, 0, 0];
      passing(atX, atZ, time, (w, i, high, sin, cos) => {
        const f = FELT[i];
        up += high * (f.lifts * sin - f.liftsLate * cos);
        const tip = high * (f.leans * cos + f.leansLate * sin);
        alongX += tip * w.x;
        alongZ += tip * w.z;
      });
      const steps = Math.ceil(dt / 0.02);
      const d = dt / steps;
      for (let i = 0; i < steps; i++) {
        speed.y += (up - at.y * RISE * RISE - 2 * WEIGHT.settle * RISE * speed.y) * d;
        speed.x += ((hand.x - at.x) * ROLL * ROLL - alongZ - 2 * WEIGHT.settleLean * ROLL * speed.x) * d;
        speed.z += ((hand.z - at.z) * ROLL * ROLL + alongX - 2 * WEIGHT.settleLean * ROLL * speed.z) * d;
        for (const k of ["x", "y", "z"]) at[k] += speed[k] * d;
      }
    },
  };
}
