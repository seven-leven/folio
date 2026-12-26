// The City that Forgets: one grey slab, cut into flakes that hold together until they are let go.
import * as T from "three";
import { mat, NOISE } from "../look/paint.js";
const PI2 = Math.PI * 2,
  mix = (a, b, t) => a + (b - a) * t;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** How far each point is from the nearest crack: cells in a cube that repeats every nine cells. */
function cracks() {
  const C = 9,
    N = 90,
    pts = [...Array(C * C * C * 3)].map(rnd),
    out = new Uint8Array(N * N * N);
  for (let z = 0, o = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++, o++) {
        const px = (x + 0.5) / 10,
          py = (y + 0.5) / 10,
          pz = (z + 0.5) / 10,
          ix = Math.floor(px),
          iy = Math.floor(py),
          iz = Math.floor(pz);
        let a = 9,
          b = 9;
        for (let k = -1; k < 2; k++)
          for (let j = -1; j < 2; j++)
            for (let i = -1; i < 2; i++) {
              const q = (((iz + k + C) % C) * C + ((iy + j + C) % C)) * C + ((ix + i + C) % C),
                dx = ix + i + pts[q * 3] - px,
                dy = iy + j + pts[q * 3 + 1] - py,
                dz = iz + k + pts[q * 3 + 2] - pz,
                d = dx * dx + dy * dy + dz * dz;
              if (d < a) [a, b] = [d, a];
              else if (d < b) b = d;
            }
        out[o] = Math.min(255, (Math.sqrt(b) - Math.sqrt(a)) * 255);
      }
  const t = new T.Data3DTexture(out, N, N, N);
  t.format = T.RedFormat;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
/** The clay's roughness: two noises in a cube that repeats every eight units. */
function rough() {
  const N = 64,
    L = [8, 16, 32, 64].map((p) => ({ p, v: Float32Array.from({ length: p ** 3 }, rnd) })),
    out = new Uint8Array(N ** 3 * 2),
    f = (t) => t * t * (3 - 2 * t);
  const at = ({ p, v }, x, y, z) => {
    x *= p / N;
    y *= p / N;
    z *= p / N;
    const i = x | 0,
      j = y | 0,
      k = z | 0,
      a = f(x - i),
      b = f(y - j),
      c = f(z - k),
      g = (I, J, K) => v[((K % p) * p + (J % p)) * p + (I % p)];
    return mix(
      mix(mix(g(i, j, k), g(i + 1, j, k), a), mix(g(i, j + 1, k), g(i + 1, j + 1, k), a), b),
      mix(mix(g(i, j, k + 1), g(i + 1, j, k + 1), a), mix(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), a), b),
      c,
    );
  };
  for (let z = 0, o = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const a = at(L[0], x, y, z);
        out[o++] = 255 * (a * 0.5 + at(L[1], x, y, z) * 0.28 + at(L[2], x, y, z) * 0.15 + at(L[3], x, y, z) * 0.07);
        out[o++] = 255 * a;
      }
  const t = new T.Data3DTexture(out, N, N, N);
  t.format = T.RGFormat;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
export function clay(head) {
  const N = head.outline.length;
  const fix = (src, lo) => {
    // holes in the outline (the two gaps) are bridged from both sides, then softened
    const v = src.map((x) => (x > lo ? x : 0)),
      out = v.map((x, i) => {
        if (x) return x;
        let a = 1,
          b = 1;
        while (!v[(i - a + N) % N]) a++;
        while (!v[(i + b) % N]) b++;
        return mix(v[(i - a + N) % N], v[(i + b) % N], a / (a + b));
      });
    return out.map((_, i) => (out[(i + N - 1) % N] + 2 * out[i] + out[(i + 1) % N]) / 4);
  };
  const Ro = fix(
      head.outline.map((r, i) => Math.max(r, head.outline[(i + 1) % N], head.outline[(i + N - 1) % N])),
      21,
    ),
    Ri = fix(head.inline, 6);
  const at = (A, th) => {
    const x = (((((th + Math.PI) / PI2) % 1) + 1) % 1) * N - 0.5,
      i = Math.floor(x);
    return mix(A[(i + N) % N], A[(i + 1) % N], x - i);
  };
  const rect = (th) => {
    const a = th + 0.09,
      c = Math.abs(Math.cos(a)) / 28,
      s = Math.abs(Math.sin(a)) / 19;
    return 1 / (c ** 9 + s ** 9) ** (1 / 9);
  };
  // each half: where it starts and ends, at the courtyard and at the street
  const halves = [
      { a: [0.65, 0.98], b: [3.9, 3.56] },
      { a: [-2.14, -1.72], b: [0.6, 0.31] },
    ],
    NE = 0.64,
    SW = -2.29;
  const wob = (r, h) => 0.12 * Math.sin(r * 9 + h * 1.5) + 0.05 * Math.sin(r * 23 + h * 3 + 1);
  const verts = [],
    tris = [];
  halves.forEach((H, side) => {
    const c0 = side ? SW : NE,
      c1 = side ? NE : SW + PI2;
    const put = (t, r, h, n) => {
      const cut =
        mix(c0, c1, t) +
        mix(wob(r, h), wob(r + 3, h), side ? t : 1 - t) *
          (side ? (t < 0.5 ? 1 - 2 * t : 2 * t - 1) : Math.abs(1 - 2 * t)) *
          0;
      const jag = t < 0.5 ? wob(r + 0, h) : wob(r + 3, h),
        near = Math.abs(1 - 2 * t) ** 3,
        swap = side ? 1 - t : t;
      const th0 = cut + (swap < 0.5 ? wob(r, h) : wob(r + 3, h)) * near + jag * 0;
      const th1 = mix(mix(H.a[0], H.a[1], r) - 0.02, mix(H.b[0], H.b[1], r) + 0.02, t);
      const pt = (th, R) => [Math.cos(th) * R, -Math.sin(th) * R];
      const nn =
        n === "t0" || n === "t1"
          ? (() => {
              const s = n === "t0" ? 1 : -1;
              return [Math.sin(th1) * s, 0, Math.cos(th1) * s];
            })()
          : n === "in"
            ? [-Math.cos(th1), 0, Math.sin(th1)]
            : n === "out"
              ? [Math.cos(th1), 0, -Math.sin(th1)]
              : [0, n === "top" ? 1 : -1, 0];
      verts.push({
        a0: pt(th0, rect(th0) * r),
        a1: pt(th0, (at(Ro, th0) + 0.9) * r),
        a2: pt(th1, mix(at(Ri, th1) - 1.1, at(Ro, th1) + 0.9, r)),
        h,
        n: nn,
        side,
      });
      return verts.length - 1;
    };
    const sheet = (nu, nv, f) => {
      const id = [];
      for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) id.push(f(u / nu, v / nv));
      for (let u = 0; u < nu; u++)
        for (let v = 0; v < nv; v++) {
          const p = u * (nv + 1) + v,
            q = p + nv + 1;
          tris.push([id[p], id[q], id[p + 1]], [id[p + 1], id[q], id[q + 1]]);
        }
    };
    sheet(84, 26, (t, v) => put(t, 0, v, "in"));
    sheet(84, 20, (t, v) => put(t, v, 1, "top"));
    sheet(84, 26, (t, v) => put(t, 1, v, "out"));
    sheet(84, 4, (t, v) => put(t, v, 0, "bot"));
    for (const e of [0, 1]) sheet(14, 26, (r, v) => put(e, r, v, "t" + e));
  });
  const HT = 33.4,
    P = verts.map((v) => [v.a2[0], v.h * HT, v.a2[1]]);
  const meet = new Map(),
    key = (i) => verts[i].side + "|" + P[i].map((x) => Math.round(x * 50)).join(); // where two faces meet, inner layers step in from both
  verts.forEach((v, i) => {
    const k = key(i),
      m = meet.get(k) ?? meet.set(k, new Map()).get(k);
    m.set(v.n.map((x) => x.toFixed(1)).join(), v.n);
  });
  const off = verts.map((_, i) =>
    [...meet.get(key(i)).values()].reduce((a, n) => [a[0] + n[0], a[1] + n[1], a[2] + n[2]], [0, 0, 0]),
  );
  const seeds = [];
  for (let k = 0; k < 520; k++) {
    const t = tris[Math.floor(rnd() * tris.length)];
    seeds.push({ p: P[t[0]], side: verts[t[0]].side, n: verts[t[0]].n, r: rnd(), c: rnd() });
  }
  const hash = (p) =>
    Math.sin(p[0] * 0.9 + p[1] * 0.7) * 0.7 +
    Math.sin(p[2] * 1.1 - p[1] * 0.8 + 2) * 0.7 +
    Math.sin(p[0] * 2.3 + p[2] * 1.9) * 0.3;
  const D = verts.map((v, i) =>
    seeds.map((s, k) =>
      s.side !== v.side
        ? 1e3
        : Math.hypot(P[i][0] - s.p[0], P[i][1] - s.p[1], P[i][2] - s.p[2]) +
          hash([P[i][0] + k, P[i][1], P[i][2] - k]) * 0.35,
    ),
  );
  const best = D.map((d) => {
    let a = 0,
      b = 1;
    if (d[b] < d[a]) [a, b] = [b, a];
    for (let k = 2; k < d.length; k++)
      if (d[k] < d[a]) [a, b] = [k, a];
      else if (d[k] < d[b]) b = k;
    return [a, b];
  });
  const o = { a0: [], a1: [], a2: [], hh: [], nn: [], ff: [], w: [], cc: [], rr: [] };
  for (const t of tris)
    for (const k of new Set(t.map((i) => best[i][0]))) {
      const s = seeds[k],
        ang = Math.atan2(-s.p[2], s.p[0]),
        nearCrack = Math.min(Math.abs(Math.sin((ang - NE) / 2)), Math.abs(Math.sin((ang - SW) / 2)));
      const go = ((0.62 * nearCrack) / 0.72) * 0.75 + 0.22 * s.r + 0.12 * (1 - s.p[1] / HT);
      for (const i of t) {
        const v = verts[i];
        o.a0.push(...v.a0);
        o.a1.push(...v.a1);
        o.a2.push(...v.a2);
        o.hh.push(v.h, v.side);
        o.nn.push(...v.n);
        o.ff.push(...off[i]);
        const other = best[i][0] === k ? best[i][1] : best[i][0];
        o.w.push((D[i][other] - D[i][k]) * 0.5);
        o.cc.push(...s.p);
        o.rr.push(Math.min(0.78, go), s.r, s.c);
      }
    }
  const g = new T.InstancedBufferGeometry();
  g.instanceCount = 8;
  const add = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
  add("position", o.nn, 3);
  add("ff", o.ff, 3);
  add("a0", o.a0, 2);
  add("a1", o.a1, 2);
  add("a2", o.a2, 2);
  add("hh", o.hh, 2);
  add("w", o.w, 1);
  add("cc", o.cc, 3);
  add("rr", o.rr, 3);
  const u = {
    uForm: { value: 0 },
    uOpen: { value: 0 },
    uLift: { value: 0 },
    uGap: { value: 0 },
    uBreak: { value: 0 },
    uCrack: { value: cracks() },
    uRough: { value: rough() },
  };
  const m = mat({
    uniforms: u,
    side: T.DoubleSide,
    vert: `in vec2 a0,a1,a2,hh;in float w;in vec3 cc,rr,ff;uniform float uForm,uOpen,uLift,uBreak,uTime;out vec3 wp,q,vn;out float vw,vt;flat out float lay,inner;flat out vec3 vr;${NOISE}
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t);return mat3(c)+(1.-c)*outerProduct(a,a)+s*mat3(0,a.z,-a.y,-a.z,0,a.x,a.y,-a.x,0);}
void main(){lay=float(gl_InstanceID)*.5;vw=w;vr=rr;vec2 f=mix(mix(a0,a1,uForm),a2,uOpen);float H=mix(5.2,${HT.toFixed(1)},uForm);vec3 p=vec3(f.x,hh.x*H,f.y);vn=position;
vec3 rest=vec3(a2.x,hh.x*${HT.toFixed(1)},a2.y);inner=dot(a0,a0)<.01||(abs(position.y)<.5&&abs(dot(position.xz,normalize(a2)))<.8)?1.:0.;q=inner>.5?rest*.8+40.:vec3(a0.x,hh.x*16.,a0.y);
vec3 ds=vec3(a1.x,hh.x*30.,a1.y)*.3;p+=(vec3(fb(ds),fb(ds+9.),fb(ds+21.))-.5)*mix(2.4,1.6,uForm)*vec3(1.,step(.01,hh.x),1.)-ff*lay*mix(.24,.3,uForm);p.y=max(p.y,.02);
float t=clamp((uBreak-rr.x)/.22,0.,1.);vt=t;if(t>0.){vec3 c=cc;vec3 out_=normalize(vec3(c.x,0.,c.z)+position*vec3(6.,0,6.)+.01);if(abs(position.y)>.5)out_=normalize(vec3(c.x,14.,c.z));mat3 R=rot(normalize(rr.zxy-.45),t*(2.+rr.y*4.));p=c+R*(p-c)*(1.-smoothstep(.45,1.,t))+out_*(t*(7.+rr.y*7.))+vec3(0,2.*t-t*t*(6.+c.y*.8),0);vn=R*position;p.y=max(p.y,.1);}
p.y+=hh.y*1.55*uLift;wp=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    decl: `in vec3 q,vn;in float vw,vt;flat in float lay,inner;flat in vec3 vr;uniform float uGap,uForm,uOpen;const vec4 SPOT[15]=vec4[15](vec4(-16.9,-6.2,1.5,0.),vec4(-20.1,5.4,1.0,0.),vec4(-13.0,11.1,0.8,0.),vec4(-4.8,7.5,1.2,0.),vec4(-2.4,-10.8,2.4,0.),vec4(10.4,-9.7,0.8,0.),vec4(15.1,-7.2,0.7,0.),vec4(13.0,3.8,0.9,0.),vec4(6.8,12.6,0.7,0.),vec4(-8.0,-0.1,1.0,1.),vec4(8.2,-3.5,2.0,1.),vec4(3.4,1.3,1.7,2.),vec4(19.4,-11.6,0.9,2.),vec4(16.6,9.7,0.9,2.),vec4(19.3,8.6,0.7,2.));
uniform lowp sampler3D uCrack,uRough;float fbt(vec3 p){return texture(uRough,p*.125).r;}float nst(vec3 p){return texture(uRough,p*.125).g;}float crack(vec3 p){return texture(uCrack,p/9.).r;}`,
    frag: `if(vt>=1.||(inner>.5&&uOpen<.012))discard;float f=fbt(q*.9),spot=smoothstep(.76,.80,nst(q*.25+vec3(9.7,1.2,3.1))),ht=nst(q*.05+4.);if(q.y>15.9&&inner<.5){spot=0.;vec2 w=q.xz+(vec2(fbt(q*.7),fbt(q*.7+7.))-.5)*4.;for(int i=0;i<15;i++){float d=length((w-SPOT[i].xy)*vec2(1.,.72))/SPOT[i].z;if(d<1.05){spot=max(spot,smoothstep(1.05,.8,d));ht=SPOT[i].w*.1+.5;}}}float e=vw+(fbt(q*2.2)-.5)*.7;vec3 qq=q+(vec3(fbt(q*.8),fbt(q*.8+5.),fbt(q*.8+11.))-.5)*2.6;float ck=vt>0.?1.:crack(qq*.17)*5.9;float keep=mix(1.,.0,smoothstep(.2,.9,uOpen));float wide=(.09+.42*nst(q*.13+2.))*keep*(1.-lay*.12);
if(vw<-.02)discard;if(lay<3.2&&vt==0.&&(e<uGap*(.4+f)*smoothstep(.05,.9,uOpen)*2.-lay*.05||ck+(f-.5)*.5<wide||spot>.5))discard;
vec3 n=normalize(vn);float b=.12;vec3 g=vec3(fbt(q*1.6+vec3(b,0,0)),fbt(q*1.6+vec3(0,b,0)),fbt(q*1.6+vec3(0,0,b)))-fbt(q*1.6);n=normalize(n-g*1.15*(lay<.3?1.:.4));
float fine=abs(nst(q*1.1+f*2.)-.5);float hair=1.-smoothstep(.0,.035,fine)*1.;vec3 grey=mix(vec3(.62,.60,.56),vec3(.80,.775,.73),f)*(1.-.22*hair*step(lay,.3));
vec3 hot=ht<.55?vec3(.90,.93,.10):ht<.65?vec3(.93,.33,.30):vec3(.28,.62,.93);
vec3 atoll=vr.z<.17?vec3(.91,.33,.24):vr.z<.34?vec3(.07,.66,.62):vr.z<.5?vec3(.96,.65,.14):vr.z<.67?vec3(.35,.63,.17):vr.z<.84?vec3(.11,.37,.68):vec3(.94,.54,.65);
vec3 c=grey*(1.-.15*lay);if(lay>3.2)c=mix(vec3(.13,.125,.12),hot,smoothstep(.02,.5,spot));if(vt>0.&&(lay>.3||dot(normalize(vn),cameraPosition-wp)<0.))c=atoll;
vec3 L=normalize(vec3(-.45,.75,.35));float d=max(dot(n,L),0.);vec3 s=c*(.34+.86*d*mix(.45,1.,lit(wp,n)));if(lay>3.2)s=mix(s,c*.95,spot);
put(mix(s,toon(c,n,wp),uDay*.75+.0),n,.9,0.);`,
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, u };
}
