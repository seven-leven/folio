// Below the street, from the board's systems diagram: a french drain at the kerb takes the flood water to a soak tank,
// which lets it into the ground; the rain water tank (5 cbm) sits beside it. Depths and pipe runs are assumed.
import * as T from "three";
import { ease } from "../../kit/ease.js";
export function under(S, DAY) {
  const G = new T.Group();
  S.add(G);
  const X0 = -1.6,
    X1 = 3.75,
    Z0 = -1.75,
    Z1 = 6.54,
    DEEP = -2.3;
  const U = { uDay: DAY, uT: { value: 0 }, uSoak: { value: 0 } };
  const earth = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: U,
    vertexShader:
      "varying vec3 v,w; void main(){v=position; w=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v,w; uniform float uDay,uT,uSoak; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec3 L(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}
void main(){ vec2 p=abs(w.x)>.5?v.zy:abs(w.y)>.5?v.zx:v.xy; float y=v.y+(n(vec2(p.x*.5,3.))-.5)*.28, wavy=(n(p*2.)-.5);
  float sand=smoothstep(-.72,-.78,y), coral=smoothstep(-1.9,-1.96,y), wet=smoothstep(-3.02,-3.1,v.y+sin(p.x*1.3+uT*.6)*.025);
  vec3 d=mix(L(.70,.63,.62),L(.90,.84,.78),sand); d=mix(d,L(.84,.75,.73),coral); vec3 k=mix(L(.16,.17,.24),L(.27,.28,.37),sand); k=mix(k,L(.21,.225,.32),coral);
  // stipple for sand, broken pieces for coral, dragged tone
  vec2 c=p*13.; float dot_=smoothstep(.17,.07,length(fract(c)-.2-.6*vec2(h(floor(c)),h(floor(c)+7.))))*step(.45,h(floor(c)+2.));
  vec2 e=p*vec2(3.4,5.); vec2 q=fract(e)-.25-.5*vec2(h(floor(e)),h(floor(e)+5.)); float rub=smoothstep(.05,.0,abs(length(q*vec2(1.,1.5))-.17-.05*wavy))*coral*step(.35,h(floor(e)+8.));
  float seam=smoothstep(.018,.0,abs(y+.75))+smoothstep(.018,.0,abs(y+1.93)); float ink=clamp(dot_*.45*sand+rub*.6+seam*.7,0.,1.);
  d*=.9+.2*n(p*vec2(.8,5.)); k*=.85+.3*n(p*vec2(.8,5.)); d=mix(d,L(.35,.30,.36),ink); k=mix(k,L(.56,.60,.78),ink*.6);
  // damp spreading under the soak tank, and the water already in the ground
  float damp=uSoak*smoothstep(2.1,.3,abs(p.x-3.75)+max(0.,-2.1-v.y)*.35+wavy*.5)*smoothstep(-.9,-2.1,v.y)*step(.5,abs(w.x)); d=mix(d,L(.46,.67,.74),damp*.75); k=mix(k,L(.16,.40,.52),damp*.8);
  d=mix(d,L(.42,.62,.74),wet*.7); k=mix(k,L(.11,.25,.40),wet*.8); float top=smoothstep(.02,.0,abs(v.y+3.06+sin(p.x*1.3+uT*.6)*.025)); d=mix(d,L(.2,.42,.56),top); k=mix(k,L(.45,.72,.82),top);
  float back=abs(w.x)>.5&&v.x>0.?.80:abs(w.x)>.5?1.:.68; gl_FragColor=vec4(mix(k,d,uDay)*back,1.);
  #include <colorspace_fragment>
}`,
  });
  const wall = (g, x, y, z) => {
    g.translate(x, y, z);
    const m = new T.Mesh(g, earth);
    G.add(m);
  };
  const face = (z0, z1, y0, y1, x = X0) =>
    wall(new T.PlaneGeometry(z1 - z0, y1 - y0).rotateY(-Math.PI / 2), x, (y0 + y1) / 2, (z0 + z1) / 2);
  face(-70, Z0, DEEP, -0.33);
  face(Z1, 9.92, DEEP, -0.5);
  face(9.92, 70, DEEP, -0.33);
  face(-70, 70, -16, DEEP);
  face(Z0, Z1, DEEP, -0.33, X1);
  for (const z of [Z0, Z1]) wall(new T.PlaneGeometry(X1 - X0, -0.33 - DEEP), (X0 + X1) / 2, (DEEP - 0.33) / 2, z);
  wall(new T.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), (X0 + X1) / 2, DEEP, (Z0 + Z1) / 2);
  const flat = (n, d) => {
      const m = new T.MeshLambertMaterial({ side: T.DoubleSide });
      m.userData = { n: new T.Color(n), d: new T.Color(d) };
      flats.push(m);
      return m;
    },
    flats = [];
  const conc = flat(0x7d8096, 0xb9b0b6),
    pipe = flat(0xc2c4d2, 0xf3eeee),
    hole = flat(0x10131f, 0x3a3440),
    stone = flat(0x8e92aa, 0xbdb3b6);
  const box = (m, x, y, z, w, h, d) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    G.add(o);
    return o;
  };
  box(conc, (X0 + X1) / 2, -0.42, (Z1 + 9.92) / 2, X1 - X0, 0.22, 9.92 - Z1);
  box(conc, (X0 + X1) / 2, -0.39, 5.6, X1 - X0, 0.16, 0.62);
  for (const z of [0.1, 5.05]) {
    box(conc, 3.3, -1.5, z, 0.85, 0.3, 0.85);
    box(conc, 3.38, -0.85, z, 0.32, 1.1, 0.32);
  } // pad footings
  // gravel: the drain's trench and the bed round the soak tank
  let sd = 5;
  const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647,
    O = new T.Object3D();
  const heap = (n, x0, x1, y0, y1, z0, z1, skip) => {
    const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), stone, n);
    for (let i = 0; i < n; i++) {
      let x, y, z;
      do {
        x = x0 + r() ** 1.6 * (x1 - x0);
        y = y0 + r() * (y1 - y0);
        z = z0 + r() * (z1 - z0);
      } while (skip?.(x, y, z));
      O.position.set(x, y, z);
      O.scale.set(0.05 + r() * 0.04, 0.04 + r() * 0.03, 0.05 + r() * 0.04);
      O.rotation.set(r() * 6, r() * 6, r() * 6);
      O.updateMatrix();
      m.setMatrixAt(i, O.matrix);
      m.setColorAt(i, new T.Color().setScalar(0.72 + r() * 0.5));
    }
    m.frustumCulled = false;
    G.add(m);
  };
  heap(1500, X0 + 0.06, X1, -1.4, -0.36, 6.03, 6.5, (x, y, z) => x < X0 + 0.4 && Math.hypot(y + 1.1, z - 6.26) < 0.17);
  heap(900, 0.55, 2.0, DEEP + 0.05, -2.0, 2.35, 5.2);
  heap(260, 0.6, 1.6, -2.0, -1.0, 2.32, 2.55);
  heap(260, 0.6, 1.6, -2.0, -1.35, 4.97, 5.2);
  const tube = (a, b, rad) => {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      o = new T.Mesh(new T.CylinderGeometry(rad, rad, A.distanceTo(B), 20, 1, true), pipe);
    o.position.copy(A).lerp(B, 0.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    G.add(o);
  };
  tube([X0 - 0.01, -1.1, 6.26], [X1, -1.1, 6.26], 0.13);
  const mouth = new T.Mesh(new T.CircleGeometry(0.115, 24).rotateY(-Math.PI / 2), hole);
  mouth.position.set(X0, -1.1, 6.26);
  G.add(mouth);
  tube([0.9, -1.12, 6.2], [0.9, -1.2, 4.9], 0.1);
  tube([0.9, -0.92, 2.55], [0.9, -0.92, 1.1], 0.07);
  tube([1.2, -0.3, -0.9], [1.2, -0.8, -0.9], 0.07); // to the soak tank; the rain tank's overflow; down from the roof
  // the two tanks, dashed as on the board
  const dash = new T.LineDashedMaterial({ dashSize: 0.13, gapSize: 0.08 }),
    glassy = new T.MeshLambertMaterial({
      color: 0xcfd6ea,
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
    });
  const tank = (z, y, col, slots) => {
    const g = new T.BoxGeometry(1.9, 1.2, 2.2),
      e = new T.LineSegments(new T.EdgesGeometry(g), dash);
    e.computeLineDistances();
    const b = new T.Mesh(g, glassy);
    b.renderOrder = 3;
    for (const o of [e, b]) {
      o.position.set(1.6, y, z);
      G.add(o);
    }
    const wg = new T.BoxGeometry(1.84, 1, 2.14).translate(0, 0.5, 0),
      wm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.74 }),
      water = new T.Mesh(wg, wm);
    water.position.set(1.6, y - 0.59, z);
    G.add(water);
    if (slots)
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 4; j++) box(hole, 0.645, y - 0.42 + j * 0.28, z - 0.9 + i * 0.3, 0.01, 0.035, 0.13);
    return water;
  };
  const soak = tank(3.75, -1.38, 0x4f9fb4, true),
    rain = tank(0.0, -1.38, 0x4a6fae, false);
  rain.scale.y = 0.86;
  // the water itself, as drops: through the gravel, along the pipe, into the tank, and out into the sand
  const dropM = new T.MeshBasicMaterial({ color: 0x8fd0de }),
    N = 150,
    D = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), dropM, N * 2);
  D.frustumCulled = false;
  G.add(D);
  const f = Array.from({ length: N * 2 }, () => [r(), r(), r(), r()]);
  const words = [
    ["French drain", 7.62, -1.1],
    ["Soak tank", 3.75, -2.52],
    ["Rain water tank, 5 cbm", 0.25, -2.52],
  ].map(([t, z, y]) => {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 80;
    const k = c.getContext("2d");
    k.font = "500 46px system-ui";
    k.fillStyle = "#fff";
    k.textAlign = "center";
    k.fillText(t, 320, 56);
    const x = new T.CanvasTexture(c);
    x.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: x, transparent: true, depthTest: false, fog: false, toneMapped: false }),
    );
    s.position.set(-1.0, y, z);
    s.scale.set(3.5, 0.4375, 1);
    s.renderOrder = 20;
    G.add(s);
    return s;
  });
  const inkN = new T.Color(0xcdd6f5),
    inkD = new T.Color(0x3a3440);
  return (all, day, t) => {
    G.visible = all > 0.69;
    if (!G.visible) return;
    const u = Math.max(0, (all - 0.87) / 0.13),
      flow = ease(0.1, 0.3, u) * (1 - 0.65 * ease(0.85, 1, u)),
      out = ease(0.45, 0.7, u);
    U.uT.value = t;
    U.uSoak.value = ease(0.45, 1, u);
    for (const m of flats) m.color.lerpColors(m.userData.n, m.userData.d, day);
    dash.color.lerpColors(inkN, inkD, day);
    soak.scale.y = 0.08 + 0.86 * ease(0.25, 0.75, u) - 0.2 * ease(0.82, 1, u) + Math.sin(t * 1.3) * 0.006;
    dropM.color.set(0x8fd0de).lerp(new T.Color(0x2f8aa6), day);
    for (let i = 0; i < N * 2; i++) {
      const [a, b, c, d] = f[i];
      let k;
      if (i < N) {
        const p = (t * (0.1 + 0.05 * d) + a) % 1;
        if (p < 0.4) {
          const q = p / 0.4;
          O.position.set(X0 + 0.02 - 0.05 * b, -0.3 - 0.78 * q, 6.1 + 0.33 * c + Math.sin(q * 17 + b * 9) * 0.03);
        } else if (p < 0.8) {
          const q = (p - 0.4) / 0.4;
          O.position.set(0.78, -1.06 - 0.08 * q - 0.05 * b, 5.98 - 1.08 * q);
        } else {
          const q = (p - 0.8) / 0.2,
            fl = -1.96 + soak.scale.y;
          O.position.set(0.63, -1.16 + (fl + 1.16) * q * q, 4.8 - 0.25 * q * (0.5 + b));
        }
        k = flow * (p > 0.4 && p < 0.44 ? 0 : 1);
        O.scale.set(1, p < 0.4 || p > 0.8 ? 1.5 : 0.8, p < 0.4 || p > 0.8 ? 0.8 : 1.7);
      } else {
        const p = (t * (0.05 + 0.04 * d) + a) % 1;
        O.position.set(X0 - 0.012, -2.28 - 0.78 * p, 3.75 + (b - 0.5) * (2.2 + 1.3 * p));
        k = out * Math.sin(p * 3.14);
        O.scale.set(1, 1.7, 0.8);
      }
      O.rotation.set(0, 0, 0);
      O.scale.multiplyScalar((0.02 + 0.014 * c) * k + 1e-5);
      O.updateMatrix();
      D.setMatrixAt(i, O.matrix);
    }
    D.instanceMatrix.needsUpdate = true;
    for (const s of words) {
      s.material.opacity = ease(0.05, 0.3, u);
      s.material.color.lerpColors(inkN, inkD, day);
      s.visible = s.material.opacity > 0.01;
    }
  };
}
