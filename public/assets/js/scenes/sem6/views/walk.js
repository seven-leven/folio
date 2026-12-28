// Follow one person up the one walk. Everyone starts grey; a hello brings each neighbour's colour back.
import * as T from "three";
import { troop, dress, HOUSE, rnd } from "../life/people.js";
import { col } from "../look/paint.js";
import { ease } from "../../kit/ease.js";
import { ATOLL } from "../palette.js";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
export function walk(route) {
  const uniforms = { uGrow: { value: 1 } },
    group = new T.Group(),
    hero = troop(0, [{ ...dress(0, 0), tint: col(ATOLL.coral), size: 1 }], uniforms),
    kinds = [[], [], []];
  route.near.forEach((p, i) => {
    const [s, x, y, z] = p,
      first = i < 2,
      k = first ? i : [0, 1, 1, 0, 2, 1, 0][i % 7];
    kinds[k].push({ s, x, y, z, i });
    if (k === 1 && i % 4 === 2) kinds[2].push({ s: s + 0.75, x, y, z, i: i + 3, by: 0.75 });
  });
  const sets = kinds.map((l, k) =>
    troop(
      k,
      l.map((p) => {
        const d = dress(k, p.i * 3 + 2);
        return d.tint === HOUSE[1] ? { ...d, tint: HOUSE[2 + (p.i % 6)] } : d;
      }),
      uniforms,
    ),
  );
  group.add(hero.mesh, ...sets.map((t) => t.mesh));
  group.visible = false;
  const here = new T.Vector3(),
    beside = new T.Vector3(),
    side = new T.Vector3(),
    ahead = new T.Vector3(),
    toward = new T.Vector3();
  kinds.forEach((l) =>
    l.forEach((p) => {
      if (p.by) {
        route.at(p.s, here);
        route.side(p.s, side);
        route.at(p.s - p.by, beside);
        p.x += here.x - beside.x;
        p.z += here.z - beside.z;
      }
      route.at(p.s, here);
      p.away = Math.atan2(here.x - p.x, here.z - p.z) + (rnd() - 0.5) * 1.6;
      p.sit = 0;
    }),
  );
  // the film's clock: a real walk for the first lap, days going by in the middle, a real walk again at the end
  const lapEnd = route.ends[1] + 7,
    slowFrom = route.ends[11] + 26,
    times = [0],
    step = 1 / 30,
    places = [4];
  let along = 4;
  while (along < route.total - 0.6) {
    const near = Math.min(...route.near.slice(0, 3).map((n) => Math.abs(n[0] - along))),
      v0 = 2.15 - 0.75 * ease(3, 0.5, near),
      v =
        along < lapEnd
          ? v0
          : along < slowFrom
            ? mix(2.15, 24, Math.min(ease(0, 45, along - lapEnd), ease(0, 45, slowFrom - along)) * 0.98 + 0.02)
            : 2.3 - 1.6 * ease(3, 0, route.total - along);
    along += v * step;
    places.push(along);
    times.push(times.at(-1) + step);
  }
  const length = times.at(-1) + 5,
    first = route.near[0][0],
    NOTE = [
      [0, "Goods are counted. Down here, everyone is still one grey"],
      [first - 0.8, "One hello, and the colour comes back"],
      [first + 16, "Each neighbour met keeps their own atoll colour"],
      [route.ends[0] - 9, "The stair-bridge: half a storey up, into the other half"],
      [route.ends[0] + 6, "Half a storey higher, new neighbours"],
      [route.ends[1] - 6, "The second bridge: one walk round, one storey up"],
      [lapEnd + 12, "Every day the same walk, a storey a lap"],
      [slowFrom, "Nearly at the top, and only the last few are still strangers"],
      [route.total - 1.2, "People are known."],
    ];
  const where = (t) => {
    const x = clamp((t * length) / step, 0, places.length - 1.001),
      i = Math.floor(x);
    return mix(places[i], places[i + 1], x - i);
  };
  return {
    group,
    length,
    note: (t) => {
      const s = where(t);
      let n = 0;
      NOTE.forEach(([v], i) => {
        if (s >= v) n = i;
      });
      return NOTE[n][1];
    },
    share: (t) => clamp(where(t) / route.total),
    /** Places everyone for film time t (0-1). Gives back the walker's place in laps, for the doors. */
    pose(told, time) {
      const along = where(told),
        speed = (where(Math.min(1, told + 0.002)) - along) / (0.002 * length),
        walking = clamp(speed / 0.9),
        h = route.at(along),
        angle = Math.atan2(route.at(along + 0.7, beside).x - route.at(along - 0.3, here).x, beside.z - here.z),
        end = ease(route.total - 1.6, route.total - 0.7, along);
      const hi = ease(-3.2, -1.2, along - first) * ease(2.2, 0.8, along - first),
        outward = route.side(along, side),
        home = Math.atan2(-outward.x, -outward.z),
        turned = angle + Math.atan2(Math.sin(home - angle), Math.cos(home - angle)) * end;
      hero.at.setXYZW(0, h.x, h.y, h.z, turned);
      let gaze = 0;
      const bow = route.near.reduce((m, n) => (Math.abs(n[0] - along - 0.7) < Math.abs(m[0] - along - 0.7) ? n : m)),
        dist = Math.abs(bow[0] - along - 0.7);
      if (dist < 3) {
        gaze = Math.atan2(bow[1] - h.x, bow[3] - h.z) - angle;
        gaze = clamp(Math.atan2(Math.sin(gaze), Math.cos(gaze)), -1.1, 1.1) * ease(3, 1.4, dist);
      }
      hero.mv.setXYZW(
        0,
        along * 4.1,
        walking * (speed > 5 ? 1.15 : 1),
        Math.max(hi, ease(route.total - 0.8, route.total - 0.6, along)),
        0,
      );
      hero.look.setXYZW(0, ease(first - 1.4, first + 0.2, along), 1, gaze * (1 - end), 0);
      hero.done();
      sets.forEach((set, index) => {
        kinds[index].forEach((person, i) => {
          const gap = person.s - along,
            met = clamp((1.6 - gap) / 1.3),
            nearby = ease(6, 3, Math.abs(gap));
          let facing = Math.atan2(h.x - person.x, h.z - person.z);
          facing =
            person.away +
            Math.atan2(Math.sin(facing - person.away), Math.cos(facing - person.away)) * nearby * (speed > 6 ? 0 : 1);
          set.at.setXYZW(i, person.x, person.y, person.z, facing + Math.sin(time * 0.6 + person.i) * 0.06);
          set.mv.setXYZW(
            i,
            person.i,
            0.04,
            Math.max(
              ease(4.2, 2.6, gap) * ease(-1.6, -0.2, gap) * (person.i % 5 === 3 ? 0 : 1),
              end * ease(40, 20, Math.abs(gap)) * (person.i % 2),
            ),
            0,
          );
          set.look.setX(i, met);
        });
        set.done();
      });
      return route.lap(h);
    },
    /** The camera: behind the walker, then out in the courtyard while the days go by, then behind again. */
    view(told, turn, tip, zoom, tall, at, look) {
      const along = where(told),
        back = 3.5 * zoom * (tall ? 1.15 : 1),
        out = Math.min(ease(lapEnd + 3, lapEnd + 26, along), ease(slowFrom + 2, slowFrom - 26, along)),
        end = ease(route.total - 5, route.total - 0.6, along);
      route.at(Math.max(0, along - back), here);
      route.at(along, beside);
      if (along < back) {
        route.at(0, ahead);
        route.at(1, toward);
        here.addScaledVector(toward.sub(ahead).normalize(), along - back);
      }
      route.side(along, side);
      route.at(along + 3.2, ahead);
      const eye = Math.min(Math.max(here.y, beside.y - 0.35) + 2.02, here.y + 2.4),
        yaw = (-turn * Math.PI) / 180;
      at.set(here.x - side.x * 0.42, eye, here.z - side.z * 0.42);
      look.set(mix(beside.x, ahead.x, 0.62), beside.y * 0.6 + ahead.y * 0.4 + 1.32, mix(beside.z, ahead.z, 0.62));
      if (turn || tip) {
        const dx = at.x - beside.x,
          dz = at.z - beside.z,
          cos = Math.cos(yaw),
          sin = Math.sin(yaw),
          k = 1 - 0.45 * Math.abs(Math.sin(yaw));
        at.set(beside.x + (dx * cos - dz * sin) * k, eye, beside.z + (dx * sin + dz * cos) * k);
        const lx = look.x - beside.x,
          lz = look.z - beside.z;
        look.set(beside.x + lx * cos - lz * sin, look.y - tip * 0.04, beside.z + lx * sin + lz * cos);
      }
      if (end > 0) {
        at.lerp(toward.set(beside.x + side.x * 3.6, beside.y + 2.7, beside.z + side.z * 3.6), end);
        look.lerp(toward.set(beside.x - side.x * 5, beside.y - 1.1, beside.z - side.z * 5), end);
      }
      if (out > 0) {
        const angle = Math.atan2(beside.z, beside.x) + 2.1,
          r = 8.6;
        toward.set(Math.cos(angle) * r, Math.max(beside.y + 3.2, 16.5), Math.sin(angle) * r);
        at.lerp(toward, out);
        look.lerp(toward.set(beside.x, beside.y + 0.4, beside.z), out);
      }
      return mix(tall ? 74 : 60, tall ? 72 : 52, out);
    },
  };
}
