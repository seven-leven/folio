/**
 * How the house floats: 199 t on a round hull, pushed about by the waves under it. What it weighs was added up from the
 * Rhino model part by part (volume times density), with allowances for what the model has no solid for: planting,
 * stored water, furniture and five people. A spring for each way it can move, as stiff as the water makes it.
 */
import { swell } from "../waves.js";

/** Tonnes, metres, kilonewtons. The model's own figures but for the last four, which are usual ones for a hull like it. */
export const WEIGHT = {
  mass: 199, // hull 137, water aboard 19, timber 16, roof 8, steel 8, contents 6, walls 5
  centre: -0.52, // the centre of mass, just under the deck
  radius: 6.37, // of the hull at the waterline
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

// places spread evenly under the hull: short waves lift one side as they drop the other, and hardly move it
const UNDER = Array.from({ length: 24 }, (_, i) => {
  const r = WEIGHT.radius * Math.sqrt((Math.floor(i / 8) + 0.5) / 3);
  const a = ((i % 8) + Math.floor(i / 8) / 3) * (Math.PI / 4);
  return [r * Math.cos(a), r * Math.sin(a)];
});
const SPREAD = UNDER.reduce((sum, [x]) => sum + x * x, 0);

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
      let [rise, slopeX, slopeZ] = [0, 0, 0];
      for (const [x, z] of UNDER) {
        const h = swell(atX + x, atZ + z, time);
        rise += h / UNDER.length;
        slopeX += (h * x) / SPREAD;
        slopeZ += (h * z) / SPREAD;
      }
      const steps = Math.ceil(dt / 0.02);
      const d = dt / steps;
      for (let i = 0; i < steps; i++) {
        speed.y += ((rise - at.y) * RISE * RISE - 2 * WEIGHT.settle * RISE * speed.y) * d;
        speed.x += ((hand.x - slopeZ - at.x) * ROLL * ROLL - 2 * WEIGHT.settleLean * ROLL * speed.x) * d;
        speed.z += ((hand.z + slopeX - at.z) * ROLL * ROLL - 2 * WEIGHT.settleLean * ROLL * speed.z) * d;
        for (const k of ["x", "y", "z"]) at[k] += speed[k] * d;
      }
    },
  };
}
