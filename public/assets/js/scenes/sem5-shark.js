/**
 * A grey reef shark that keeps circling the hull, and the bigger fish that make way for it. Modelled here: a lofted
 * body with flat fins, bent by its own swimming. Everything is in the sea's frame, which turns with the viewer:
 * x across the picture, z out of it, 0 where the water is cut.
 */
import * as T from "three";

const LONG = 3.5;
// from the nose: how far along, half height above, half height below, half width
const BODY = [
  [0, 0.003, 0.003, 0.004],
  [0.012, 0.013, 0.008, 0.016],
  [0.05, 0.027, 0.02, 0.034],
  [0.12, 0.045, 0.038, 0.05],
  [0.22, 0.066, 0.058, 0.062],
  [0.34, 0.078, 0.076, 0.066],
  [0.46, 0.07, 0.072, 0.056],
  [0.58, 0.05, 0.053, 0.04],
  [0.68, 0.033, 0.033, 0.026],
  [0.76, 0.021, 0.02, 0.016],
  [0.82, 0.017, 0.015, 0.009],
  [0.86, 0.01, 0.009, 0.003],
];
// flat fins: along, up, out; the last number is how dark the edge is there
const FINS = [
  [
    [0.345, 0.07, 0, 0],
    [0.385, 0.125, 0, 0.1],
    [0.42, 0.172, 0, 0.35],
    [0.436, 0.168, 0, 0.5],
    [0.44, 0.115, 0, 0.35],
    [0.485, 0.066, 0, 0.3],
  ],
  [
    [0.66, 0.034, 0, 0.2],
    [0.69, 0.056, 0, 0.8],
    [0.7, 0.042, 0, 0.8],
    [0.725, 0.024, 0, 0.6],
  ],
  [
    [0.66, -0.032, 0, 0.2],
    [0.695, -0.066, 0, 0.9],
    [0.7, -0.046, 0, 0.9],
    [0.722, -0.024, 0, 0.6],
  ],
  [
    [0.8, 0.012, 0, 0],
    [0.9, 0.052, 0, 0.1],
    [1, 0.1, 0, 0.9],
    [0.985, 0.068, 0, 1],
    [0.955, 0.052, 0, 1],
    [0.905, 0.004, 0, 0.9],
    [0.868, -0.022, 0, 0.9],
    [0.888, -0.125, 0, 1],
    [0.862, -0.1, 0, 0.5],
    [0.8, -0.012, 0, 0],
  ],
  ...[1, -1].flatMap((s) => [
    [
      [0.27, -0.04, 0.05 * s, 0],
      [0.34, -0.066, 0.13 * s, 0.05],
      [0.43, -0.09, 0.2 * s, 0.7],
      [0.435, -0.085, 0.185 * s, 0.9],
      [0.385, -0.062, 0.1 * s, 0.5],
      [0.355, -0.05, 0.045 * s, 0.1],
    ],
    [
      [0.535, -0.052, 0.03 * s, 0],
      [0.575, -0.076, 0.062 * s, 0.6],
      [0.595, -0.07, 0.055 * s, 0.8],
      [0.595, -0.046, 0.022 * s, 0.2],
    ],
  ]),
];

function shape() {
  const [P, C, A, I] = [[], [], [], []];
  const line = [1, 2, 3].map(
    (k) =>
      new T.CatmullRomCurve3(
        BODY.map((b) => new T.Vector3(b[0], b[k], 0)),
        false,
        "centripetal",
      ),
  );
  const [rows, round] = [56, 28];
  for (let i = 0; i <= rows; i++) {
    const [up, down, wide] = line.map((c) => c.getPoint((i / rows) ** 1.15));
    for (let j = 0; j <= round; j++) {
      const a = (j / round) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      P.push((0.5 - up.x) * LONG, s * (s > 0 ? up.y : down.y) * LONG, c * wide.y * LONG);
      A.push(up.x, s);
      C.push(0);
      if (i < rows && j < round) {
        const q = i * (round + 1) + j;
        I.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1);
      }
    }
  }
  for (const fin of FINS) {
    const flat = Math.abs(fin[1][2]) > 0; // the paired ones lie flat
    const first = P.length / 3;
    for (const [s, y, z, dark] of fin) {
      P.push((0.5 - s) * LONG, y * LONG, z * LONG);
      A.push(s, flat ? 0.4 : y > 0 ? 1 : 0.2);
      C.push(dark);
    }
    const on = fin.map(([s, y, z]) => new T.Vector2(s, flat ? Math.abs(z) : y));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(on, [])) I.push(first + a, first + b, first + c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("dark", new T.Float32BufferAttribute(C, 1));
  g.setAttribute("place", new T.Float32BufferAttribute(A, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

export function shark({ sea, U, wake, fish }) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide });
  m.customProgramCacheKey = () => "sem5-shark";
  m.onBeforeCompile = (o) => {
    o.uniforms.t = U.t;
    o.vertexShader =
      `attribute float dark;attribute vec2 place;varying float vD;varying vec2 vS;varying vec3 vP;uniform float t;\n${o.vertexShader}`.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vD=dark;vS=place;vP=position;transformed.z+=${LONG.toFixed(1)}*(.010+.085*place.x*place.x)*sin(t*3.4-place.x*5.2);`,
      );
    o.fragmentShader = `varying float vD;varying vec2 vS;varying vec3 vP;uniform float t;\n${o.fragmentShader}`.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
float s=vS.x,v=vS.y,w=fwidth(s)*.7+.0008;
vec3 c=mix(vec3(.60,.62,.60),vec3(.12,.14,.155),smoothstep(-.42+.25*smoothstep(.0,.25,s)*(1.-smoothstep(.45,.8,s)),.38,v+.05*sin(s*31.)));
float sun=smoothstep(.62,.98,sin(vP.x*4.2+sin(vP.x*2.3+t*.5)*1.3+t*.8)*.5+.5)*smoothstep(.0,.9,v); // light through the waves
c+=sun*vec3(.15,.16,.15);
for(int i=0;i<5;i++)c*=1.-.5*(1.-smoothstep(w,w*2.2,abs(s-.222-.0125*float(i)+.012*v*v)))*smoothstep(-.42,-.1,v)*(1.-smoothstep(.0,.3,v));
c*=1.-.6*(1.-smoothstep(.03,.09,abs(v+.42+(s-.05)*4.)))*smoothstep(.02,.03,s)*(1.-smoothstep(.085,.095,s));
c=mix(c,vec3(.025,.03,.035),smoothstep(.35,.95,vD)*.85);
diffuseColor.rgb=c;`,
    );
  };
  const me = new T.Mesh(shape(), m);
  me.frustumCulled = false;
  me.rotation.order = "YZX";
  const black = new T.MeshBasicMaterial({ color: 0x15181a });
  const pale = new T.MeshBasicMaterial({ color: 0xb9beb4 });
  for (const s of [1, -1]) {
    for (const [r, out, paint] of [
      [0.03, 0, pale],
      [0.02, 0.013, black],
    ]) {
      const eye = new T.Mesh(new T.SphereGeometry(r, 14, 10), paint);
      eye.position.set((0.5 - 0.085) * LONG, 0.012 * LONG, s * (0.0415 * LONG + out));
      me.add(eye);
    }
  }
  sea.add(me);

  const dart = fish.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  const at = (a, back, deep, to) => {
    const s = Math.sin(a);
    return to.set(10.4 * Math.cos(a), -2.75 - (1.5 - 0.14 * deep) * s * s, s > 0 ? 0.75 * s ** 0.5 : back * -s);
  };
  const [here, next] = [wake.value, new T.Vector3()];

  /** Once a frame, after the fish have moved. `deep` is how far the cut is in front of the house's middle. */
  return (t, dt, deep) => {
    const a = 1.35 + t * 0.2;
    const back = -8.5 - deep;
    at(a, back, deep, here);
    at(a + 0.03, back, deep, next).sub(here);
    me.position.copy(here);
    me.rotation.set(
      0.12 * Math.sin(a * 2),
      Math.atan2(-next.z, next.x),
      Math.atan2(next.y, Math.hypot(next.x, next.z)),
    );
    fish.forEach((q, i) => {
      const d = dart[i];
      const [x, y] = [q.position.x + d.x - here.x, q.position.y + d.y - here.y];
      const near = Math.exp(-(x * x * 0.16 + y * y * 0.35 + here.z * here.z * 0.12));
      const l = Math.hypot(x, y) + 0.01;
      d.vx += ((x / l) * near * 26 - d.x * 1.5 - d.vx * 2.1) * dt;
      d.vy += ((y / l) * near * 13 - d.y * 1.8 - d.vy * 2.3) * dt;
      d.x += d.vx * dt;
      d.y = Math.max(-0.9, Math.min(1.1, d.y + d.vy * dt));
      q.position.x += d.x;
      q.position.y += d.y;
      const fast = Math.min(1, Math.hypot(d.vx, d.vy) / 1.4);
      if (Math.abs(d.vx) > 0.7) q.scale.x = Math.sign(d.vx) * q.userData.faces; // turn and go
      q.rotation.z = fast * 0.22 * Math.sin(t * 24 + i);
    });
  };
}
