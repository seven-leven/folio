/**
 * How the house floats: 199 t on a round hull, pushed about by the waves under it. What it weighs was added up from the
 * Rhino model part by part (volume times density), with allowances for what the model has no solid for: planting,
 * stored water, furniture and five people. A spring for each way it can move, as stiff as the water makes it.
 */
import { SEA, TRAINS, passing, tideAt } from "../waves.js";
import { held, LINES } from "./lines.js";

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
  waterAlong: 100, // t that has to move with it sideways: half what it displaces
  slows: 30, // kN for each metre a second it slips through the water
  windage: 75, // m2 of it above the water, side on
};
const UP = WEIGHT.mass + WEIGHT.water;
const ALONG = WEIGHT.mass + WEIGHT.waterAlong;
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
    // sideways, the water round it goes to and fro, and takes it along: metres a second for each metre of wave
    carries: (lifts * w.turn) / Math.tanh(w.k * SEA.depth) / w.k,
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

/** The breeze against it, kN, and the way it blows: harder and softer as the gusts go by. */
const WIND = 0.5 * 0.0012 * WEIGHT.windage * SEA.wind ** 2;
const gusty = (t) => (1 + 0.25 * Math.sin(t * 0.43) + 0.15 * Math.sin(t * 1.1 + 2)) ** 2;

/**
 * A house afloat here. `x` and `z` are its turns about those axes in radians, `y` how far it has risen. `moored`, it
 * also drifts, `east` along x and `south` along z, as far as its lines let it, and they pull it straight again.
 */
export function afloat(atX = 0, atZ = 0, moored = false) {
  const at = { x: 0, y: 0, z: 0, east: 0, south: 0 };
  const speed = { x: 0, y: 0, z: 0, east: 0, south: 0 };
  const pulls = new Float32Array(LINES);
  const line = { east: 0, south: 0, up: 0, turnX: 0, turnZ: 0 };
  return {
    at,
    /** How hard each line pulls on its bollard, kN. */
    pulls,
    /** Pushed down with this many tonnes at a metre a second, so far to the side of its middle. */
    knock(blow, x, z) {
      speed.y -= blow / UP;
      speed.x += (blow * z) / LEAN;
      speed.z -= (blow * x) / LEAN;
    },
    /** On by `dt` seconds; `hand` leans it, as the turns it would come to rest at. */
    step(time, dt, hand = { x: 0, z: 0 }) {
      let [up, alongX, alongZ] = [0, 0, 0];
      const sea = { east: 0, south: 0, hurryEast: 0, hurrySouth: 0 }; // how the water goes, and how it speeds up
      passing(atX, atZ, time, (w, i, high, sin, cos) => {
        const f = FELT[i];
        up += high * (f.lifts * sin - f.liftsLate * cos);
        const tip = high * (f.leans * cos + f.leansLate * sin);
        alongX += tip * w.x;
        alongZ += tip * w.z;
        if (!moored) return;
        const [goes, hurries] = [high * f.carries * sin, -high * f.carries * w.turn * cos];
        sea.east += goes * w.x;
        sea.south += goes * w.z;
        sea.hurryEast += hurries * w.x;
        sea.hurrySouth += hurries * w.z;
      });
      const steps = Math.ceil(dt / 0.02);
      const d = dt / steps;
      const tide = tideAt(time);
      const wind = WIND * gusty(time);
      for (let i = 0; i < steps; i++) {
        speed.y += (up - at.y * RISE * RISE - 2 * WEIGHT.settle * RISE * speed.y) * d;
        speed.x += ((hand.x - at.x) * ROLL * ROLL - alongZ - 2 * WEIGHT.settleLean * ROLL * speed.x) * d;
        speed.z += ((hand.z - at.z) * ROLL * ROLL + alongX - 2 * WEIGHT.settleLean * ROLL * speed.z) * d;
        if (moored) {
          held(at, speed, tide, WEIGHT.centre, pulls, line);
          speed.y += (line.up / UP) * d;
          speed.x += (line.turnX / LEAN) * d;
          speed.z += (line.turnZ / LEAN) * d;
          // the water pushes with what the house displaces and what goes with it, so it is carried along
          const east = ALONG * sea.hurryEast + WEIGHT.slows * (sea.east - speed.east) + wind + line.east;
          const south = ALONG * sea.hurrySouth + WEIGHT.slows * (sea.south - speed.south) + line.south;
          speed.east += (east / ALONG) * d;
          speed.south += (south / ALONG) * d;
          at.east += speed.east * d;
          at.south += speed.south * d;
        }
        for (const k of ["x", "y", "z"]) at[k] += speed[k] * d;
      }
    },
  };
}
