/**
 * Between the houses, from the site plan: mangroves standing in the lagoon, and the deck the neighbours share
 * where the paths part. Metres, in the settlement; y = 0 is the deck, the water is at -1.13.
 */
import * as T from "three";
import { LEVEL, SWELL, swell } from "./sem5-pontoon.js";

export function cluster({ scene, solid, skin, pic, look, U, night, rnd, dist }) {
  Object.assign(look, { bark: ["wood", 0.7, 0x9a8a78, 0x9a8a78], bench: ["wood", 0.6, 0xf0d6b4, 0xd9b98f] });
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // ---- a mangrove: arched roots, a few stems, and a crown cut from the drawings' own leaves
  const wood = [];
  const stem = (points, r) => wood.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 10, r, 6));
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996;
    const R = 0.75 + 0.95 * rnd();
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const h = 0.1 + 0.75 * rnd();
    stem(
      [
        V(c * 0.08, h, s * 0.08),
        V(c * R * 0.55, h - 0.12, s * R * 0.55),
        V(c * R * 0.92, -0.75, s * R * 0.92),
        V(c * R, -2.4, s * R),
      ],
      0.045,
    ); // prettier-ignore
  }
  for (const [x, z, h] of [
    [0.9, 0.3, 2.7],
    [-0.8, 0.5, 2.5],
    [-0.1, -0.9, 2.9],
    [0.1, 0.1, 3.3],
  ]) // prettier-ignore
    stem([V(0, -0.2, 0), V(x * 0.25, 0.9, z * 0.25), V(x, h, z)], 0.085);
  const [P, W, C] = [[], [], []];
  // lobes, low and wide, never clipped round
  const lobes = [
    [0, 3.3, 0, 1.25],
    [1.35, 2.85, 0.4, 1.05],
    [-1.25, 2.7, 0.6, 1.0],
    [-0.3, 2.95, -1.2, 1.0],
    [0.5, 2.6, 1.25, 0.8],
    [-1.9, 2.35, -0.5, 0.65],
    [2.05, 2.3, -0.5, 0.6],
  ];
  const each = 34;
  for (let i = 0; i < lobes.length * each; i++) {
    const [lx, ly, lz, size] = lobes[i % lobes.length];
    const a = i * 2.39996;
    const up = 1 - (2 * (Math.floor(i / lobes.length) + 0.5)) / each;
    const flat = Math.sqrt(1 - up * up);
    const q = size * (0.6 + 0.6 * rnd());
    const at = V(lx + Math.cos(a) * flat * q, ly + up * 0.62 * q, lz + Math.sin(a) * flat * q);
    const out = V(at.x, (at.y - 2.5) * 1.6, at.z)
      .normalize()
      .add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(2.4))
      .normalize();
    const side = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
      .cross(out)
      .normalize();
    const top = V().crossVectors(out, side);
    const w = 0.2 + 0.24 * rnd();
    const tone = 0.5 + 0.3 * (up * 0.5 + 0.5) + 0.22 * rnd();
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      // prettier-ignore
      P.push(
        ...at
          .clone()
          .addScaledVector(side, u * w)
          .addScaledVector(top, v * w * 0.72)
          .toArray(),
      );
      W.push(0.08 + (u * 0.5 + 0.5) * 0.84, 0.42 + (v * 0.5 + 0.5) * 0.56); // above the pot
      C.push(tone * 0.86, tone * 0.95, tone * 0.74);
    }
  }
  const crown = new T.BufferGeometry();
  crown.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  crown.setAttribute("uv", new T.Float32BufferAttribute(W, 2));
  crown.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  const stand = { value: 400 };
  const trees = [
    [16.5, -13.2, 1.0, 0.16],
    [1.5, -15.5, 0.85, 0.16],
    [-13, -13.5, 1.05, 0.14],
    [13.5, -29, 1.2, 0.36],
    [-7, -37, 1.25, 0.42],
    [-27, -9, 1.1, 0.22],
    [17, 13, 1, 0.1],
  ].map(([x, z, s, mist], i) => {
    const g = new T.Group();
    const u = { value: mist, gone: { value: 0 } };
    const bark = skin("bark", u, stand);
    for (const w of wood) solid(w, bark, g);
    const leaves = pic("d22_pottend-plant", 1, 1, g, { dist: stand, gone: u.gone, mist, give: 0.26, from: 1 });
    leaves.geometry = crown;
    leaves.material.vertexColors = true;
    g.position.set(x, 0, z);
    g.rotation.y = i * 1.9;
    g.scale.setScalar(s);
    g.userData.u = u;
    scene.add(g);
    return g;
  });

  // ---- the shared deck: boards on a frame, a bench, two neighbours and what grows beside them
  const RAISE = 0.42; // its boards were drawn for a lower path: now level with the houses
  const deck = new T.Group();
  deck.position.set(10.6, RAISE, -18.6);
  deck.rotation.y = -0.42;
  scene.add(deck);
  const u = { value: 0.12, gone: { value: 0 } };
  const wear = Object.fromEntries(["walk", "bench", "concrete"].map((k) => [k, skin(k, u, stand)]));
  const box = (k, x, y, z, w, h, d) => {
    const m = solid(new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z), wear[k], deck);
    m.castShadow = false;
  };
  box("walk", 0, -0.6, 0, 7.6, 0.18, 5.2);
  for (const z of [-2.2, 0, 2.2]) box("bench", 0, -0.82, z, 7.4, 0.22, 0.16);
  // on floats, like the paths
  for (const x of [-2.5, 0, 2.5]) box("concrete", x, -1.85, 0, 1.7, 1.03, 4.6);
  box("bench", -0.6, -0.02, -2.1, 3.4, 0.08, 0.5);
  box("bench", -0.6, 0.28, -2.36, 3.4, 0.28, 0.06);
  for (const x of [-2.1, 0.9]) box("bench", x, -0.42, -2.1, 0.1, 0.42, 0.44);
  for (const x of [3.1, -3.2]) box("concrete", x, -0.42, -2, 0.7, 0.5, 0.7);
  for (const x of [3.1, -3.2])
    for (const q of [0, 1]) {
      const m = pic("d22_pottend-plant", 1.5, 1.17, deck, { dist: stand, gone: u.gone, mist: 0.12 });
      m.position.set(x, 0.55, -2);
      m.rotation.y = (q * Math.PI) / 2;
    }
  const people = [
    ["p-living", 0.4, 0.6, 1.03, 1.54],
    ["p-deck", 1.9, 0.2, 0.75, 1.48],
  ].map(([f, x, z, w, h]) => {
    const m = pic(f, w * 1.08, h * 1.08, deck, { dist: stand, gone: u.gone, mist: 0.06 });
    m.position.set(x, -0.42 + h * 0.54, z);
    return m;
  });
  deck.userData.u = u;

  // ---- low lights along the paths, on after dark
  // they stop where the path is cut away
  const ending = (m) => {
    m.onBeforeCompile = (o) => {
      Object.assign(o.uniforms, { un: U.n, ud: dist });
      o.vertexShader = `varying vec3 vW;\n${o.vertexShader}`.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;",
      );
      o.fragmentShader = `varying vec3 vW;uniform vec3 un;uniform float ud;\n${o.fragmentShader}`.replace(
        "void main() {",
        "void main() {\nif(dot(vW,un)>ud)discard;",
      );
    };
    return m;
  };
  const glow = ending(new T.MeshBasicMaterial({ color: 0xffffff }));
  const post = new T.CylinderGeometry(0.05, 0.05, 0.6, 8).translate(0, 0.3, 0);
  const cap = new T.CylinderGeometry(0.085, 0.085, 0.12, 10).translate(0, 0.62, 0);
  let [stands, standing] = [[], []];
  const seat = new T.Matrix4();
  // what each lamp lights: the boards beside it, and a broken streak on the water towards you
  function lampLight(places) {
    const quad = new T.PlaneGeometry(1, 1);
    const make = (vertex, fragment, blend, order) => {
      const g = new T.InstancedBufferGeometry();
      g.setIndex(quad.index);
      g.setAttribute("position", quad.attributes.position);
      const list = (f) => new T.InstancedBufferAttribute(new Float32Array(places.flatMap(f)), 2);
      g.setAttribute(
        "foot",
        list(({ p }) => [p.x, p.z]),
      );
      g.setAttribute(
        "over",
        list(({ p, q }) => [q.x - p.x, q.z - p.z]),
      );
      g.instanceCount = places.length;
      const m = new T.Mesh(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -6,
          uniforms: { un: U.n, ud: dist, night, t: U.t },
          vertexShader: `attribute vec2 foot,over;varying vec2 v;varying vec3 vW;varying float own;uniform float t;${SWELL}void main(){own=foot.x+foot.y;${vertex}gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
          fragmentShader: `varying vec2 v;varying vec3 vW;varying float own;uniform vec3 un;uniform float ud,night,t;void main(){if(night<.01||dot(vW,un)>ud)discard;${fragment}}`,
          blending: T.CustomBlending,
          blendSrc: blend,
          blendDst: T.OneFactor,
        }),
      );
      m.frustumCulled = false;
      m.renderOrder = order;
      scene.add(m);
    };
    // times the boards' own colour, so the grain shows
    make(
      `vec2 along=normalize(vec2(-over.y,over.x));v=vec2(position.x*4.4,position.y+.5);vec2 g=foot+along*v.x+over*v.y;v.y*=2.;vW=vec3(g.x,${LEVEL}+.03+swell(g),g.y);`,
      "float d=length(v);gl_FragColor=vec4(vec3(19.,8.6,2.9)*exp(-d*d*.55)*(1.-smoothstep(1.7,2.2,abs(v.x)))*night,1.);",
      T.DstColorFactor,
      2.5,
    );
    make(
      "vec2 to=normalize(cameraPosition.xz-foot);v=vec2(position.x,position.y+.5);vec2 g=foot-normalize(over)*.25+to*(v.y*4.6)+vec2(-to.y,to.x)*v.x*(.5+.9*v.y);vW=vec3(g.x,-1.02,g.y);",
      "if(length(vW.xz)<6.4)discard;float r=sin(v.y*34.-t*2.2+own+sin(v.x*7.+t*1.3+own)*1.6)*.5+.5;float k=smoothstep(.25+.5*v.y,.75+.25*v.y,r)*(1.-smoothstep(.12,.5,abs(v.x)))*exp(-v.y*2.1)*smoothstep(0.,.06,v.y);gl_FragColor=vec4(vec3(6.,2.3,.45)*k*night,1.);",
      T.OneFactor,
      2.6,
    );
  }
  return {
    /** Stand a light at each of these places. */
    light(places) {
      lampLight(places);
      const feet = new T.InstancedMesh(post, ending(new T.MeshLambertMaterial({ color: 0x4b4a4a })), places.length);
      const lamps = new T.InstancedMesh(cap, glow, places.length);
      const m = new T.Matrix4();
      places.forEach(({ p }, i) => {
        m.makeTranslation(p.x, LEVEL, p.z);
        feet.setMatrixAt(i, m);
        lamps.setMatrixAt(i, m);
      });
      stands = places;
      standing = [feet, lamps];
      for (const q of standing) {
        q.frustumCulled = false;
        scene.add(q);
      }
    },
    /** Once a frame: the way to the viewer and where the cut is. */
    turn(n, yaw, tide, t) {
      stands.forEach(({ p, foot }, i) => {
        const m = seat.makeTranslation(p.x, foot(), p.z);
        for (const q of standing) q.setMatrixAt(i, m);
      });
      for (const q of standing) q.instanceMatrix.needsUpdate = true;
      const { x, z } = deck.position;
      const h = (dx, dz) => swell(x + dx, z + dz, t) * 0.6;
      deck.position.y = RAISE + h(0, 0);
      deck.rotation.x = (h(0, -2) - h(0, 2)) / 4;
      deck.rotation.z = (h(3, 0) - h(-3, 0)) / 6;
      for (const g of trees) g.position.y = -tide;
      const k = night.value;
      glow.color.setRGB(0.8 + 9 * k, 0.76 + 3.1 * k, 0.66 + 0.1 * k);
      for (const g of [...trees, deck])
        g.userData.u.gone.value =
          T.MathUtils.smoothstep(g.position.x * n.x + g.position.z * n.z - U.d.value, -7, -4) * 1.01;
      for (const m of people) m.rotation.y = yaw - deck.rotation.y;
    },
  };
}
