// Follow one person up the one walk. Everyone starts grey; a hello brings each neighbour's colour back.
import * as T from "three";
import { troop, dress, HOUSE, rnd } from "../life/people.js";
import { col } from "../look/paint.js";
import { ease } from "../../kit/ease.js";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
export function walk(W) {
  const u = { uGrow: { value: 1 } },
    group = new T.Group(),
    hero = troop(0, [{ ...dress(0, 0), tint: col("#e8553e"), size: 1 }], u),
    kinds = [[], [], []];
  W.near.forEach((p, i) => {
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
      u,
    ),
  );
  group.add(hero.mesh, ...sets.map((t) => t.mesh));
  group.visible = false;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3();
  kinds.forEach((l) =>
    l.forEach((p) => {
      if (p.by) {
        W.at(p.s, a);
        W.side(p.s, q);
        W.at(p.s - p.by, b);
        p.x += a.x - b.x;
        p.z += a.z - b.z;
      }
      W.at(p.s, a);
      p.away = Math.atan2(a.x - p.x, a.z - p.z) + (rnd() - 0.5) * 1.6;
      p.sit = 0;
    }),
  );
  // the film's clock: a real walk for the first lap, days going by in the middle, a real walk again at the end
  const lapEnd = W.ends[1] + 7,
    slowFrom = W.ends[11] + 26,
    T1 = [0],
    step = 1 / 30,
    S = [4];
  let s = 4;
  while (s < W.total - 0.6) {
    const near = Math.min(...W.near.slice(0, 3).map((n) => Math.abs(n[0] - s))),
      v0 = 2.15 - 0.75 * ease(3, 0.5, near),
      v =
        s < lapEnd
          ? v0
          : s < slowFrom
            ? mix(2.15, 24, Math.min(ease(0, 45, s - lapEnd), ease(0, 45, slowFrom - s)) * 0.98 + 0.02)
            : 2.3 - 1.6 * ease(3, 0, W.total - s);
    s += v * step;
    S.push(s);
    T1.push(T1.at(-1) + step);
  }
  const length = T1.at(-1) + 5,
    first = W.near[0][0],
    NOTE = [
      [0, "Goods are counted. Down here, everyone is still one grey"],
      [first - 0.8, "One hello, and the colour comes back"],
      [first + 16, "Each neighbour met keeps their own atoll colour"],
      [W.ends[0] - 9, "The stair-bridge: half a storey up, into the other half"],
      [W.ends[0] + 6, "Half a storey higher, new neighbours"],
      [W.ends[1] - 6, "The second bridge: one walk round, one storey up"],
      [lapEnd + 12, "Every day the same walk, a storey a lap"],
      [slowFrom, "Nearly at the top, and only the last few are still strangers"],
      [W.total - 1.2, "People are known."],
    ];
  const where = (t) => {
    const x = clamp((t * length) / step, 0, S.length - 1.001),
      i = Math.floor(x);
    return mix(S[i], S[i + 1], x - i);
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
    share: (t) => clamp(where(t) / W.total),
    /** Places everyone for film time t (0-1). Gives back the walker's place in laps, for the doors. */
    pose(t, time) {
      const s = where(t),
        v = (where(Math.min(1, t + 0.002)) - s) / (0.002 * length),
        go = clamp(v / 0.9),
        h = W.at(s),
        y = Math.atan2(W.at(s + 0.7, b).x - W.at(s - 0.3, a).x, b.z - a.z),
        end = ease(W.total - 1.6, W.total - 0.7, s);
      const hi = ease(-3.2, -1.2, s - first) * ease(2.2, 0.8, s - first),
        W_ = W.side(s, q),
        home = Math.atan2(-W_.x, -W_.z),
        turned = y + Math.atan2(Math.sin(home - y), Math.cos(home - y)) * end;
      hero.at.setXYZW(0, h.x, h.y, h.z, turned);
      let gaze = 0;
      const bow = W.near.reduce((m, n) => (Math.abs(n[0] - s - 0.7) < Math.abs(m[0] - s - 0.7) ? n : m)),
        dist = Math.abs(bow[0] - s - 0.7);
      if (dist < 3) {
        gaze = Math.atan2(bow[1] - h.x, bow[3] - h.z) - y;
        gaze = clamp(Math.atan2(Math.sin(gaze), Math.cos(gaze)), -1.1, 1.1) * ease(3, 1.4, dist);
      }
      hero.mv.setXYZW(0, s * 4.1, go * (v > 5 ? 1.15 : 1), Math.max(hi, ease(W.total - 0.8, W.total - 0.6, s)), 0);
      hero.look.setXYZW(0, ease(first - 1.4, first + 0.2, s), 1, gaze * (1 - end), 0);
      hero.done();
      sets.forEach((set, k) => {
        kinds[k].forEach((p, i) => {
          const r = p.s - s,
            met = clamp((1.6 - r) / 1.3),
            nearby = ease(6, 3, Math.abs(r));
          let f = Math.atan2(h.x - p.x, h.z - p.z);
          f = p.away + Math.atan2(Math.sin(f - p.away), Math.cos(f - p.away)) * nearby * (v > 6 ? 0 : 1);
          set.at.setXYZW(i, p.x, p.y, p.z, f + Math.sin(time * 0.6 + p.i) * 0.06);
          set.mv.setXYZW(
            i,
            p.i,
            0.04,
            Math.max(
              ease(4.2, 2.6, r) * ease(-1.6, -0.2, r) * (p.i % 5 === 3 ? 0 : 1),
              end * ease(40, 20, Math.abs(r)) * (p.i % 2),
            ),
            0,
          );
          set.look.setX(i, met);
        });
        set.done();
      });
      return W.lap(h);
    },
    /** The camera: behind the walker, then out in the courtyard while the days go by, then behind again. */
    view(t, turn, tip, zoom, tall, at, look) {
      const s = where(t),
        back = 3.5 * zoom * (tall ? 1.15 : 1),
        out = Math.min(ease(lapEnd + 3, lapEnd + 26, s), ease(slowFrom + 2, slowFrom - 26, s)),
        end = ease(W.total - 5, W.total - 0.6, s);
      W.at(Math.max(0, s - back), a);
      W.at(s, b);
      if (s < back) {
        W.at(0, c);
        W.at(1, d);
        a.addScaledVector(d.sub(c).normalize(), s - back);
      }
      W.side(s, q);
      W.at(s + 3.2, c);
      const eye = Math.min(Math.max(a.y, b.y - 0.35) + 2.02, a.y + 2.4),
        g = (-turn * Math.PI) / 180;
      at.set(a.x - q.x * 0.42, eye, a.z - q.z * 0.42);
      look.set(mix(b.x, c.x, 0.62), b.y * 0.6 + c.y * 0.4 + 1.32, mix(b.z, c.z, 0.62));
      if (turn || tip) {
        const dx = at.x - b.x,
          dz = at.z - b.z,
          cc = Math.cos(g),
          ss = Math.sin(g),
          k = 1 - 0.45 * Math.abs(Math.sin(g));
        at.set(b.x + (dx * cc - dz * ss) * k, eye, b.z + (dx * ss + dz * cc) * k);
        const lx = look.x - b.x,
          lz = look.z - b.z;
        look.set(b.x + lx * cc - lz * ss, look.y - tip * 0.04, b.z + lx * ss + lz * cc);
      }
      if (end > 0) {
        at.lerp(d.set(b.x + q.x * 3.6, b.y + 2.7, b.z + q.z * 3.6), end);
        look.lerp(d.set(b.x - q.x * 5, b.y - 1.1, b.z - q.z * 5), end);
      }
      if (out > 0) {
        const f = Math.atan2(b.z, b.x) + 2.1,
          r = 8.6;
        d.set(Math.cos(f) * r, Math.max(b.y + 3.2, 16.5), Math.sin(f) * r);
        at.lerp(d, out);
        look.lerp(d.set(b.x, b.y + 0.4, b.z), out);
      }
      return mix(tall ? 74 : 60, tall ? 72 : 52, out);
    },
  };
}
