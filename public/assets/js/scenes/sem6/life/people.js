// People, drawn fresh: flat colour like the board's, one body with joints, three ways to dress it.
import * as T from "three";
import { mat, col } from "../look/paint.js";
import { personVertex, personFragment } from "../shaders/people.js";
let seed = 23;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const HOUSE = ["#12a89d", "#e8553e", "#f5a623", "#5aa02c", "#1d5fae", "#f08aa6", "#29b6e3", "#c2185b"].map(col);
/** The measured walk: at(s, out) in metres, side(s) points to the homes. */
export function walkway(w) {
  const count = w.pts.length,
    total = (count - 1) * w.step,
    get = (A, s, out) => {
      const x = Math.min(count - 1.001, Math.max(0, s / w.step)),
        i = Math.floor(x),
        k = x - i,
        a = A[i],
        b = A[i + 1];
      return a.length === 3
        ? out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)
        : out.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k);
    };
  const lap = (p) => {
    const a = ((((Math.atan2(-p.z, p.x) - 0.64) / (Math.PI * 2)) % 1) + 1) % 1;
    return Math.floor((p.y - (a < 0.533 ? 5.95 : 7.5)) / 3.1) + a;
  };
  const room = (s, ground) => {
    const i = Math.min(count - 1, Math.max(0, Math.round(s / w.step))),
      a = (ground ? w.glo : w.lo)[i],
      b = (ground ? w.ghi : w.hi)[i];
    return [a, Math.min(b, a + 1.5)];
  };
  return {
    room,
    total,
    near: w.near,
    ends: w.ends,
    bridge: (s) => w.bridge[Math.min(count - 1, Math.max(0, Math.round(s / w.step)))],
    at: (s, o = new T.Vector3()) => get(w.pts, s, o),
    side: (s, o = new T.Vector3()) => get(w.n, s, o),
    lap,
  };
}
// part: 0 body, 1-4 legs (thigh L/R, shin L/R), 5-8 arms (upper L/R, lower L/R), 9 head.  tone: 0 shirt, 1 skin, 2 hair or scarf, 3 trousers, 4 shoes
function body(kind) {
  const points = [],
    normals = [],
    kinds = [],
    add = (g, part, tone, x, y, z) => {
      g = g.toNonIndexed();
      g.translate(x, y, z);
      points.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) kinds.push(part, tone);
    };
  const tube = (pts, sq = 0.62) => {
      const g = new T.LatheGeometry(
        pts.map((p) => new T.Vector2(...p)),
        12,
      );
      g.scale(1, 1, sq);
      return g;
    },
    limb = (a, b, l) => new T.CapsuleGeometry((a + b) / 2, l, 3, 8);
  const lady = kind === 1,
    kid = kind === 2;
  if (lady)
    add(
      tube(
        [
          [0.001, 0.2],
          [0.25, 0.2],
          [0.21, 0.6],
          [0.175, 0.95],
          [0.165, 1.12],
          [0.2, 1.3],
          [0.185, 1.4],
          [0.07, 1.46],
          [0.001, 1.46],
        ],
        0.72,
      ),
      0,
      0,
      0,
      0,
      0,
    );
  else
    add(
      tube([
        [0.001, 0.8],
        [0.185, 0.8],
        [0.18, 1.0],
        [0.2, 1.2],
        [0.215, 1.34],
        [0.18, 1.42],
        [0.07, 1.47],
        [0.001, 1.47],
      ]),
      0,
      0,
      0,
      0,
      0,
    );
  add(new T.CylinderGeometry(0.055, 0.06, 0.12, 8), 0, lady ? 2 : 1, 0, 1.49, 0);
  const h = new T.SphereGeometry(0.115, 14, 10);
  h.scale(0.9, 1.14, 1);
  add(h, 9, 1, 0, 1.63, 0.005);
  if (lady) {
    const headBall = new T.SphereGeometry(0.142, 14, 10);
    headBall.scale(0.96, 1.14, 1.02);
    add(headBall, 9, 2, 0, 1.635, -0.035);
    add(
      tube(
        [
          [0.001, 1.3],
          [0.21, 1.31],
          [0.17, 1.42],
          [0.1, 1.55],
        ],
        0.85,
      ),
      0,
      2,
      0,
      0,
      -0.01,
    );
  } else {
    const s = new T.SphereGeometry(0.128, 14, 8, 0, Math.PI * 2, 0, 1.75);
    s.scale(0.95, 1.08, 1.04);
    s.rotateX(-0.42);
    add(s, 9, 2, 0, 1.655, -0.012);
  }
  for (const [i, x] of [
    [0, -1],
    [1, 1],
  ]) {
    add(limb(0.082, 0.07, 0.3), 1 + i, 3, x * 0.095, 0.63, 0);
    add(limb(0.055, 0.045, 0.3), 3 + i, kid ? 1 : 3, x * 0.095, 0.25, 0);
    const f = new T.CapsuleGeometry(0.045, 0.13, 3, 8);
    f.rotateX(Math.PI / 2);
    add(f, 3 + i, 4, x * 0.095, 0.045, 0.05);
    add(limb(0.052, 0.045, 0.2), 5 + i, 0, x * 0.235, 1.23, 0);
    add(limb(0.036, 0.032, 0.2), 7 + i, lady ? 0 : 1, x * 0.245, 0.97, 0.01);
    add(new T.SphereGeometry(0.045, 8, 6), 7 + i, 1, x * 0.247, 0.82, 0.015);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute("normal", new T.BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("kind", new T.BufferAttribute(new Float32Array(kinds), 2));
  return geometry;
}
export function troop(kind, list, shared) {
  // list: { tint, size, skin, hair }
  const src = body(kind),
    geometry = new T.InstancedBufferGeometry();
  for (const k in src.attributes) geometry.setAttribute(k, src.attributes[k]);
  const count = list.length,
    perPerson = (name, size) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(count * size), size);
      a.setUsage(T.DynamicDrawUsage);
      geometry.setAttribute(name, a);
      return a;
    };
  const at = perPerson("at", 4),
    movement = perPerson("mv", 4),
    look = perPerson("look", 4),
    tint = perPerson("tint", 3),
    skin = perPerson("skin", 3),
    hair = perPerson("hair", 3);
  geometry.instanceCount = count;
  list.forEach((p, i) => {
    tint.setXYZ(i, p.tint.r, p.tint.g, p.tint.b);
    skin.setXYZ(i, p.skin.r, p.skin.g, p.skin.b);
    hair.setXYZ(i, p.hair.r, p.hair.g, p.hair.b);
    look.setXYZW(i, 1, p.size, 0, 0);
  });
  // mv: stride phase, stride size, wave 0-1, sitting 0-1.   look: colour 0-1, size, head turn
  const mesh = new T.Mesh(
    geometry,
    mat({
      uniforms: shared,
      vert: personVertex({ kind }),
      decl: "in vec3 vn,vc;flat in float hide;",
      frag: personFragment,
    }),
  );
  mesh.frustumCulled = false;
  return {
    mesh: mesh,
    at,
    mv: movement,
    look,
    n: count,
    done() {
      at.needsUpdate = movement.needsUpdate = look.needsUpdate = true;
    },
  };
}
const SKIN = ["#8a5a3c", "#a06a47", "#75492f", "#b27a55"].map(col),
  HAIR = ["#231c1a", "#2e2420", "#1b1718"].map(col),
  SCARF = ["#efe3cf", "#33415f", "#a63d40", "#d8a7a0", "#5f7d3c"].map(col);
export const dress = (kind, i) => ({
  tint: HOUSE[i % 8],
  size: kind === 2 ? 0.62 + rnd() * 0.12 : 0.95 + rnd() * 0.08,
  skin: SKIN[Math.floor(rnd() * 4)],
  hair: kind === 1 ? SCARF[Math.floor(rnd() * 5)] : HAIR[Math.floor(rnd() * 3)],
});
/** Everyone going about their day: in the corridors and round the pool. */
export function crowd(route) {
  const uniforms = { uGrow: { value: 0 } },
    group = new T.Group(),
    here = new T.Vector3(),
    ahead = new T.Vector3(),
    side = new T.Vector3(),
    sets = [0, 1, 2].map((k) =>
      troop(
        k,
        [...Array(k === 2 ? 22 : 46)].map((_, i) => dress(k, i * 3 + k)),
        uniforms,
      ),
    ),
    lapLen = route.ends[1];
  sets.forEach((t) => group.add(t.mesh));
  const own = sets.map((t, _k) =>
    [...Array(t.n)].map((_, i) => ({
      s: rnd() * route.total,
      v: i % 3 ? (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.5) : 0,
      lane: rnd(),
      ground: i % 4 === 0,
      turn: rnd() * 6,
    })),
  );
  return {
    mesh: group,
    u: uniforms,
    step(time, onlyGround, share) {
      sets.forEach((troop, index) => {
        own[index].forEach((person, i) => {
          let along = person.s + person.v * time;
          const lap = person.ground ? lapLen : route.total;
          along = ((along % lap) + lap) % lap;
          route.at(along, here);
          route.at(along + (person.v < 0 ? -0.5 : 0.5), ahead);
          route.side(along, side);
          const y = person.ground ? 0.17 : here.y,
            room = route.room(along, person.ground),
            off = room[0] + (room[1] - room[0]) * person.lane;
          troop.at.setXYZW(
            i,
            here.x + side.x * off,
            !person.ground && onlyGround ? -50 : y,
            here.z + side.z * off,
            person.v
              ? Math.atan2(ahead.x - here.x, ahead.z - here.z)
              : Math.atan2(-side.x, -side.z) + Math.sin(person.turn) * 0.7,
          );
          troop.mv.setXYZW(
            i,
            (time * person.v * (person.v < 0 ? -1 : 1) * 4.3) / troop.look.getY(i) + person.turn,
            person.v ? 1 : 0,
            0,
            0,
          );
          troop.look.setX(i, share === undefined ? 1 : Math.min(1, Math.max(0, (share - (person.turn / 6) * 0.8) * 9)));
        });
        troop.done();
      });
    },
  };
}

/** The people of the ground floor and Level 1: each at their own place (served, serving, learning, resting), and walkers on the streets, lanes and garden walk. */
export function locals(head) {
  const uniforms = { uGrow: { value: 0 } },
    group = new T.Group(),
    named = { K_white: col("#f4f0e8") },
    sets = [0, 1, 2].map((index) => {
      const still = head.folk.filter((p) => p[4] === index),
        walkers = head.routes.filter((_, i) => [0, 1, 0, 1, 2][i % 5] === index),
        walking = troop(
          index,
          [...still, ...walkers].map((p, i) => {
            const d = dress(index, i * 3 + index);
            return p[6] && named[p[6]] ? { ...d, tint: named[p[6]] } : d;
          }),
          uniforms,
        );
      group.add(walking.mesh);
      still.forEach((p, i) => {
        const size = walking.look.getY(i);
        walking.at.setXYZW(i, p[0], p[1] + (p[5] ? 0.44 * (1 - size) : 0), p[2], p[3]);
        walking.look.setW(i, p[5] > 1 ? 1 : 0);
      });
      return {
        walking,
        still,
        go: walkers.map(([a, b]) => ({
          a,
          b,
          l: Math.hypot(b[0] - a[0], b[2] - a[2]),
          v: 0.9 + rnd() * 0.5,
          o: rnd() * 90,
        })),
      };
    });
  return {
    mesh: group,
    u: uniforms,
    step(time, grey) {
      for (const { walking, still, go: walkers } of sets) {
        still.forEach((p, i) => {
          walking.at.setW(i, p[3] + Math.sin(time * 0.5 + i * 1.7) * 0.07);
          walking.mv.setXYZW(i, i, 0.03, 0, p[5] ? 1 : 0);
          walking.look.setX(i, grey ? 0 : 1);
          walking.look.setZ(i, Math.sin(time * 0.37 + i * 2.3) * 0.45);
        });
        walkers.forEach((walker, j) => {
          const i = still.length + j,
            gone = (time * walker.v + walker.o) % (2 * walker.l),
            back = gone > walker.l,
            share = (back ? 2 * walker.l - gone : gone) / walker.l,
            direction = back ? -1 : 1;
          walking.at.setXYZW(
            i,
            walker.a[0] + (walker.b[0] - walker.a[0]) * share,
            walker.a[1],
            walker.a[2] + (walker.b[2] - walker.a[2]) * share,
            Math.atan2((walker.b[0] - walker.a[0]) * direction, (walker.b[2] - walker.a[2]) * direction),
          );
          walking.mv.setXYZW(i, (gone * 4.3) / walking.look.getY(i), 1, 0, 0);
          walking.look.setX(i, grey ? 0 : 1);
        });
        walking.done();
      }
    },
  };
}
