// People, drawn fresh: flat colour like the board's, one body with joints, three ways to dress it.
import * as T from "three";
import { mat, col } from "../look/paint.js";
let seed = 23;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const HOUSE = ["#12a89d", "#e8553e", "#f5a623", "#5aa02c", "#1d5fae", "#f08aa6", "#29b6e3", "#c2185b"].map(col);
/** The measured walk: at(s, out) in metres, side(s) points to the homes. */
export function walkway(w) {
  const n = w.pts.length,
    total = (n - 1) * w.step,
    get = (A, s, out) => {
      const x = Math.min(n - 1.001, Math.max(0, s / w.step)),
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
    const i = Math.min(n - 1, Math.max(0, Math.round(s / w.step))),
      a = (ground ? w.glo : w.lo)[i],
      b = (ground ? w.ghi : w.hi)[i];
    return [a, Math.min(b, a + 1.5)];
  };
  return {
    room,
    total,
    near: w.near,
    ends: w.ends,
    bridge: (s) => w.bridge[Math.min(n - 1, Math.max(0, Math.round(s / w.step)))],
    at: (s, o = new T.Vector3()) => get(w.pts, s, o),
    side: (s, o = new T.Vector3()) => get(w.n, s, o),
    lap,
  };
}
// part: 0 body, 1-4 legs (thigh L/R, shin L/R), 5-8 arms (upper L/R, lower L/R), 9 head.  tone: 0 shirt, 1 skin, 2 hair or scarf, 3 trousers, 4 shoes
function body(kind) {
  const P = [],
    N = [],
    K = [],
    add = (g, part, tone, x, y, z) => {
      g = g.toNonIndexed();
      g.translate(x, y, z);
      P.push(...g.attributes.position.array);
      N.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) K.push(part, tone);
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
    const s = new T.SphereGeometry(0.142, 14, 10);
    s.scale(0.96, 1.14, 1.02);
    add(s, 9, 2, 0, 1.635, -0.035);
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
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute("normal", new T.BufferAttribute(new Float32Array(N), 3));
  g.setAttribute("kind", new T.BufferAttribute(new Float32Array(K), 2));
  return g;
}
export function troop(kind, list, shared) {
  // list: { tint, size, skin, hair }
  const src = body(kind),
    g = new T.InstancedBufferGeometry();
  for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const n = list.length,
    mk = (name, size) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(n * size), size);
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
  const at = mk("at", 4),
    mv = mk("mv", 4),
    look = mk("look", 4),
    tint = mk("tint", 3),
    skin = mk("skin", 3),
    hair = mk("hair", 3);
  g.instanceCount = n;
  list.forEach((p, i) => {
    tint.setXYZ(i, ...p.tint.toArray());
    skin.setXYZ(i, ...p.skin.toArray());
    hair.setXYZ(i, ...p.hair.toArray());
    look.setXYZW(i, 1, p.size, 0, 0);
  });
  // mv: stride phase, stride size, wave 0-1, sitting 0-1.   look: colour 0-1, size, head turn
  const m = new T.Mesh(
    g,
    mat({
      uniforms: shared,
      vert: `in vec2 kind;in vec4 at,mv,look;in vec3 tint,skin,hair;uniform float uTime,uGrow;uniform vec4 uCut;out vec3 wp,vn,vc;out float vy;flat out float hide;
void bend(inout vec3 p,inout vec3 n,vec3 c,float a){float s=sin(a),k=cos(a);p-=c;p=vec3(p.x,k*p.y-s*p.z,s*p.y+k*p.z);n=vec3(n.x,k*n.y-s*n.z,s*n.y+k*n.z);p+=c;}
void tilt(inout vec3 p,inout vec3 n,vec3 c,float a){float s=sin(a),k=cos(a);p-=c;p=vec3(k*p.x-s*p.y,s*p.x+k*p.y,p.z);n=vec3(k*n.x-s*n.y,s*n.x+k*n.y,n.z);p+=c;}
void main(){vec3 p=position,n=normal;float part=kind.x,t=kind.y,L=mod(part,2.)<.5?-1.:1.,ph=mv.x+(L>0.?3.1416:0.),sw=sin(ph)*mv.y,sit=mv.w;
if(part>.5&&part<4.5){if(part>2.5)bend(p,n,vec3(0,.45,0),max(0.,cos(ph))*mv.y*.95+sit*(look.w>.5?2.75:1.5));bend(p,n,vec3(0,.84,0),-sw*.52-sit*1.5);}
if(part>4.5&&part<8.5){float wave=(L>0.?mv.z:0.);if(part>6.5){bend(p,n,vec3(0,1.1,0),-.22-abs(sw)*.3-sit*.7);if(wave>0.)tilt(p,n,vec3(-.24,1.1,0),-wave*(.1+.4*sin(uTime*7.)));}bend(p,n,vec3(0,1.36,0),sw*.42-wave*2.75-sit*.35);if(wave>0.)tilt(p,n,vec3(-.21,1.36,0),-wave*.28);}
if(part>8.5){float a=look.z,s=sin(a),k=cos(a);p.xz=mat2(k,-s,s,k)*p.xz;n.xz=mat2(k,-s,s,k)*n.xz;}
if(${kind === 1 ? "part<.5&&p.y<.8" : "false"}){p.z+=sin(mv.x)*mv.y*.07*(1.-p.y);}
${kind === 1 ? "if(part<.5&&sit>.5&&p.y<.84){if(p.y<.5)bend(p,n,vec3(0,.45,0),look.w>.5?2.75:1.5);bend(p,n,vec3(0,.84,0),-1.5);}" : ""}p.y+=abs(cos(mv.x))*mv.y*.035-sit*.4;p*=look.y*uGrow;float c=cos(at.w),s=sin(at.w);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+at.xyz;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
vec3 full=t<.5?tint:t<1.5?skin:t<2.5?hair:t<3.5?mix(tint*.32,vec3(.27,.26,.31),.6):vec3(.2,.18,.17);float y=(position.y+.15)/1.95;vc=mix(vec3(.60,.585,.555)*(t<.5?1.:t<1.5?1.12:.82),full,smoothstep(y-.12,y+.02,look.x*1.14));hide=uGrow<.02||(uCut.w<90.&&dot(uCut.xyz,at.xyz)>uCut.w-.3)?1.:0.;vn=n;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      decl: "in vec3 vn,vc;flat in float hide;",
      frag: "if(hide>.5)discard;vec3 n=normalize(vn);put(toon(vc,n,wp),n,.2+.02*floor(vc.r*9.)+.1*vc.g,.75);",
    }),
  );
  m.frustumCulled = false;
  return {
    mesh: m,
    at,
    mv,
    look,
    n,
    done() {
      at.needsUpdate = mv.needsUpdate = look.needsUpdate = true;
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
export function crowd(W) {
  const u = { uGrow: { value: 0 } },
    g = new T.Group(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Vector3(),
    sets = [0, 1, 2].map((k) =>
      troop(
        k,
        [...Array(k === 2 ? 22 : 46)].map((_, i) => dress(k, i * 3 + k)),
        u,
      ),
    ),
    lapLen = W.ends[1];
  sets.forEach((t) => g.add(t.mesh));
  const own = sets.map((t, _k) =>
    [...Array(t.n)].map((_, i) => ({
      s: rnd() * W.total,
      v: i % 3 ? (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.5) : 0,
      lane: rnd(),
      ground: i % 4 === 0,
      turn: rnd() * 6,
    })),
  );
  return {
    mesh: g,
    u,
    step(time, onlyGround, share) {
      sets.forEach((t, k) => {
        own[k].forEach((o, i) => {
          let s = o.s + o.v * time;
          const L = o.ground ? lapLen : W.total;
          s = ((s % L) + L) % L;
          W.at(s, a);
          W.at(s + (o.v < 0 ? -0.5 : 0.5), b);
          W.side(s, q);
          const y = o.ground ? 0.17 : a.y,
            r = W.room(s, o.ground),
            off = r[0] + (r[1] - r[0]) * o.lane;
          t.at.setXYZW(
            i,
            a.x + q.x * off,
            !o.ground && onlyGround ? -50 : y,
            a.z + q.z * off,
            o.v ? Math.atan2(b.x - a.x, b.z - a.z) : Math.atan2(-q.x, -q.z) + Math.sin(o.turn) * 0.7,
          );
          t.mv.setXYZW(i, (time * o.v * (o.v < 0 ? -1 : 1) * 4.3) / t.look.getY(i) + o.turn, o.v ? 1 : 0, 0, 0);
          t.look.setX(i, share === undefined ? 1 : Math.min(1, Math.max(0, (share - (o.turn / 6) * 0.8) * 9)));
        });
        t.done();
      });
    },
  };
}

/** The people of the ground floor and Level 1: each at their own place (served, serving, learning, resting), and walkers on the streets, lanes and garden walk. */
export function locals(head) {
  const u = { uGrow: { value: 0 } },
    g = new T.Group(),
    named = { K_white: col("#f4f0e8") },
    sets = [0, 1, 2].map((k) => {
      const still = head.folk.filter((p) => p[4] === k),
        go = head.routes.filter((_, i) => [0, 1, 0, 1, 2][i % 5] === k),
        t = troop(
          k,
          [...still, ...go].map((p, i) => {
            const d = dress(k, i * 3 + k);
            return p[6] && named[p[6]] ? { ...d, tint: named[p[6]] } : d;
          }),
          u,
        );
      g.add(t.mesh);
      still.forEach((p, i) => {
        const size = t.look.getY(i);
        t.at.setXYZW(i, p[0], p[1] + (p[5] ? 0.44 * (1 - size) : 0), p[2], p[3]);
        t.look.setW(i, p[5] > 1 ? 1 : 0);
      });
      return {
        t,
        still,
        go: go.map(([a, b]) => ({
          a,
          b,
          l: Math.hypot(b[0] - a[0], b[2] - a[2]),
          v: 0.9 + rnd() * 0.5,
          o: rnd() * 90,
        })),
      };
    });
  return {
    mesh: g,
    u,
    step(time, grey) {
      for (const { t, still, go } of sets) {
        still.forEach((p, i) => {
          t.at.setW(i, p[3] + Math.sin(time * 0.5 + i * 1.7) * 0.07);
          t.mv.setXYZW(i, i, 0.03, 0, p[5] ? 1 : 0);
          t.look.setX(i, grey ? 0 : 1);
          t.look.setZ(i, Math.sin(time * 0.37 + i * 2.3) * 0.45);
        });
        go.forEach((r, j) => {
          const i = still.length + j,
            d = (time * r.v + r.o) % (2 * r.l),
            back = d > r.l,
            k = (back ? 2 * r.l - d : d) / r.l,
            s = back ? -1 : 1;
          t.at.setXYZW(
            i,
            r.a[0] + (r.b[0] - r.a[0]) * k,
            r.a[1],
            r.a[2] + (r.b[2] - r.a[2]) * k,
            Math.atan2((r.b[0] - r.a[0]) * s, (r.b[2] - r.a[2]) * s),
          );
          t.mv.setXYZW(i, (d * 4.3) / t.look.getY(i), 1, 0, 0);
          t.look.setX(i, grey ? 0 : 1);
        });
        t.done();
      }
    },
  };
}
