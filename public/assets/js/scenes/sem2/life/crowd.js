/** Who is where in Semester 2's building. */
import { spot } from "../design/first-floor.js";
import { at, BOARD, CLASS } from "../design/rooms.js";

// who is where. pose, child?, height in metres, x, y, z, mirrored, tempo, start
export function folk(benches) {
  const crowd = [],
    add = (pose, kid, h, x, y, z, m = 0, tempo = 1, extra = {}) =>
      crowd.push({ pose, kid, h, x, y, z, m, tempo, off: (crowd.length * 0.37) % 1, ...extra }),
    bay = (i, s, d) => at(i, s, d);
  const place = (pose, kid, h, i, s, d, m, tempo) => {
    const [x, z] = bay(i, s, d);
    add(pose, kid, h, x, 0, z, m, tempo);
  };
  place("tip", 1, 1.12, 5, -1.05, 4.2, 1, 0.8);
  place("paint", 1, 1.2, 5, 0.05, 4.7, 1, 0.9);
  place("tip", 1, 1.05, 5, 1.1, 4.15, 1, 1.1);
  place("look", 0, 1.66, 5, 1.55, 3.5, 1, 0.35);
  place("clay", 1, 1.15, 4, -0.7, 4.2, 1, 0.8);
  place("clay", 1, 1.2, 4, 0.75, 4.2, 1, 0.65);
  place("cook", 0, 1.7, 4, 0.1, 5.4, 0, 0.5);
  {
    const [x, z] = bay(3, 0, 4.9);
    [0, 1, 2, 3, 5].forEach((k, j) => {
      const a = (k * Math.PI) / 3 + 0.5,
        X = x + Math.cos(a) * 0.98,
        Z = z + Math.sin(a) * 0.98;
      add("table", 1, 1.05 + (j % 3) * 0.06, X, -0.02, Z, X > x ? 1 : 0, 0.7 + j * 0.13);
    });
  }
  place("look", 0, 1.72, 2, -0.35, 4.1, 0, 0.3);
  place("look", 1, 1.1, 2, 0.15, 4.15, 0, 0.5);
  place("lead", 0, 1.68, 1, 0.1, 4.25, 1, 0);
  add("prone", 1, 1.18, 0.15, 0, 2.95, 0, 0.8, { to: [2, 2.6] });
  add("prone", 1, 1.1, 3.35, 0, 2.35, 1, 0.65, { to: [2, 2.6] });
  add("prone", 1, 1.15, 1.7, 0, 1.95, 0, 0.95, { to: [2.4, 2.6] });
  add("jump", 1, 1.08, 0.6, 0, 3.6, 0, 0.75);
  CLASS.forEach(
    ({ x, z, a, kid }, i) =>
      kid &&
      add(
        i % 4 === 1 ? "wave" : "table",
        1,
        1.08 + (i % 3) * 0.05,
        x + Math.cos(a) * 0.44,
        -0.01,
        z + Math.sin(a) * 0.44,
        0,
        0.5 + (i % 4) * 0.13,
        { to: BOARD },
      ),
  );
  add("paint", 0, 1.74, -2.72, 0, -2.42, 1, 0.6, { to: BOARD });
  benches.forEach(({ x, z, a: facing }, i) => {
    const sideways = [-Math.sin(facing), Math.cos(facing)],
      pose = ["wave", "phone", "bench", "clap", "bench", "phone", "wave", "bench"][i];
    add(
      pose,
      0,
      1.68,
      x + sideways[0] * 0.35,
      0.02,
      z + sideways[1] * 0.35,
      Math.cos(facing) > 0 ? 1 : 0,
      0.35 + (i % 3) * 0.12,
    );
    if (i % 2 === 0)
      add(
        ["bench", "phone", "clap", "bench"][i / 2],
        0,
        1.62,
        x - sideways[0] * 0.4,
        0.02,
        z - sideways[1] * 0.4,
        Math.cos(facing) > 0 ? 1 : 0,
        0.4,
      );
  });
  // children in the park: chase, kite, skipping
  add("run", 1, 1.1, 0, 0, 0, 0, 1.7, { round: [-9.6, 7.2, 1.5, 0.95, 0] });
  add("run", 1, 1.02, 0, 0, 0, 0, 1.8, { round: [-9.6, 7.2, 1.5, 0.95, 1.1] });
  add("kite", 1, 1.15, 8.8, 0, 6.4, 0, 0.5, { kite: 1 });
  add("jump", 1, 1.05, 5.6, 0, 9.6, 0, 0.9);
  add("jump", 1, 0.98, -4.4, 0, 9.9, 0, 1.05);
  // through the building on the park path: a parent and child, an artist, a child running ahead
  add("lead", 0, 1.7, 0, 0, 0, 0, 0.95, { path: 0 });
  add("led", 1, 1.02, 0, 0, 0, 0, 0.95, { path: 0.0135 });
  add("walk", 0, 1.74, 0, 0, 0, 0, 0.95, { path: 0.52, back: 1 });
  add("run", 1, 1.08, 0, 0, 0, 0, 1.5, { path: 0.3, quick: 2 });
  // artists upstairs: one in each pod, two at the tables, one cooking, one on the sofa
  for (const [x, z] of [
    [-3.4, -5.19],
    [-2.89, 5.47],
    [-6.13, 0.29],
    [6.13, -0.29],
    [3.4, 5.19],
  ])
    add("table", 0, 1.68, x * 0.985, 3.15, z * 0.985 - 0.05, x > 0 ? 1 : 0, 0.5 + Math.abs(x) * 0.05);
  {
    const up = (pose, deg, s, d, face, tempo, h = 1.7, y = 0) => {
      const [x, z] = spot(deg, s, d);
      add(pose, 0, h, x, 3.15 + y, z, 0, tempo, { to: spot(deg, ...face) });
    }; // the work floor
    up("paint", 150, -0.15, 5.0, [-0.1, 5.6], 0.55);
    up("paint", 90, 1.3, 5.02, [1.35, 5.6], 0.7, 1.64);
    up("cook", 30, -0.7, 4.3, [-0.7, 3.6], 0.5);
    up("look", 30, 0.55, 4.35, [0.5, 3.6], 0.35, 1.66);
    up("cook", 90, 0.1, 4.28, [0.1, 3.6], 0.45, 1.72);
    up("look", 150, 0.55, 4.3, [0.4, 3.6], 0.3);
    up("look", 60, 0, 4.3, [0, 1], 0.4, 1.68);
    up("look", 180, 0.2, 4.3, [0, 1], 0.3, 1.74);
    up("cook", 210, 0.4, 4.3, [0.4, 3.6], 0.4);
    for (const [s, d, p, k] of [
      [-0.15, 4.62, "table", 0.5],
      [0.5, 4.62, "wave", 0.35],
      [1.15, 4.62, "phone", 0.4],
      [0.5, 5.92, "table", 0.6],
      [1.15, 5.92, "table", 0.45],
    ])
      up(p, -30, s, d, [s, 5.3], k, 1.68);
    up("wave", -60, -0.55, 6.1, [0.1, 6.25], 0.42, 1.68);
    up("table", -60, 0.72, 6.1, [0.1, 6.25], 0.5, 1.7);
    for (const [o, g] of [
      [0, 1],
      [2.1, 1],
      [4.2, 1],
    ])
      add("walk", 0, 1.66 + o * 0.02, 0, 0, 0, 0, 0.9, { hall: g, start: o });
  }
  add("bench", 0, 1.7, -1.5, 6.38, -0.62, 0, 0.3);
  add("cook", 0, 1.7, 0.75, 6.3, -1.72, 1, 0.6, { to: [1.3, -2.3] });
  add("table", 0, 1.66, 0.62, 6.3, -0.42, 0, 0.4, { to: [1.6, -0.4] });
  return crowd;
}
