/**
 * Semester 5's floating house as its own section render: a cut-paper collage on a postcard, with a slider
 * that slices the whole house down to the section. Everything in it comes from the drawings: the Rhino
 * model, textures and cut-outs from the section, the details and the views, furniture from the plans.
 * Metres; y up; the deck is y = 0 and the water WL. The pack is made with tools/scenes/ (see its README).
 */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { breeze, GUST, sway } from "./sem5-breeze.js";
import { brushes } from "./sem5-brushes.js";
import { cranes } from "./sem5-crane.js";
import { cluster } from "./sem5-cluster.js";
import { afterDark } from "./sem5-night.js";
import { shark } from "./sem5-shark.js";
import { doors, OPENING } from "./sem5-doors.js";
import { clearDeck, floors } from "./sem5-floors.js";
import { stars } from "./sem5-stars.js";
import { deck } from "./sem5-deck.js";
import { hull, RIM, trimWall, turned } from "./sem5-hull.js";
import { LEVEL, pontoons, swell } from "./sem5-pontoon.js";
import { roofFrame } from "./sem5-roof.js";
import { joints, plantStems, trueUp } from "./sem5-steel.js";
import { systems } from "./sem5-systems.js";
import { leaning, loadPack, reduceMotion, run } from "./stage.js";

const WL = -1.13; // the waterline
const FAR = 8; // the cut plane's distance when nothing is cut

export async function start({ stage, slider, say, label, tilt, note, night }) {
  const pack = await loadPack(new URL("../../projects/sem5/scene.pack", import.meta.url), say),
    { tex } = pack;
  const r = new T.WebGLRenderer({ antialias: false });
  r.domElement.className = "model-viewer__canvas";
  r.domElement.setAttribute("role", "img");
  r.domElement.setAttribute("aria-label", label);
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 1, 400),
    ctl = new OrbitControls(cam, r.domElement);
  cam.position.set(0, 3.6, 37);
  ctl.enableDamping = true;
  ctl.enablePan = false;
  ctl.target.set(0, 2.5, 0);
  ctl.minPolarAngle = 1.05;
  ctl.maxPolarAngle = 1.55;
  const U = {
    t: { value: 0 },
    n: { value: new T.Vector3(0, 0, 1) },
    d: { value: FAR },
    slope: { value: new T.Vector2() },
    heave: { value: 0 },
    water: { value: tex("water") },
    prof: { value: new Array(31).fill(0) },
    night: { value: night?.getAttribute("aria-pressed") === "true" ? 1 : 0 }, // 0 by day, 1 after dark
  };
  const N = U.night;
  scene.add(new T.HemisphereLight(0xf4f3f0, 0xe0cfb4, 3.0));
  const sun = new T.DirectionalLight(0xfff0d8, 1.9);
  sun.position.set(-14, 20, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 13, bottom: -9, near: 1, far: 60 });
  const house = new T.Group(),
    card = new T.Group(),
    sea = new T.Group(),
    far = new T.Group();
  house.add(sun, sun.target); // rides with the house, so its shadows hold still on the walls as it bobs
  scene.add(house, card, sea, far);
  const WAVE = `float wave(vec2 p){return .10*sin(p.x*.42+t*.9)+.07*sin(p.y*.55-t*.7+p.x*.2)+.035*sin(p.x*1.3+p.y*.9+t*1.6);}`;
  // ---- the house: each part wears a texture from the drawing
  const look = {
    wood: ["wood", 0.42, 0xffffff, 0xd9b98f],
    walk: ["wood", 0.42, 0xffffff, 0xd9b98f],
    concrete: ["concrete", 0.22, 0xe9e2d6, 0xd9b6a8],
    steel: ["steel", 0.5, 0xe6eaec, 0xb9c2c8],
    frame: ["steel", 0.35, 0xa9b4bb, 0x7d8890],
    iron: ["steel", 0.8, 0x4c4d52, 0x333338],
    rubber: ["concrete", 0.9, 0x4a474a, 0x2c2a2c],
    paper: ["paper", 0.3, 0xfffaf0, 0xd8cdbd],
    roof: ["grass", 0.42, 0xe3dcc0, 0xcbbfae],
    rope: ["concrete", 0.9, 0xd8c6a0, 0xe6dcc4],
    tray: ["concrete", 0.6, 0xd9ddd2, 0xe6e9df],
  };
  const solo = { value: 9 };
  function skin(k, mist = null, dist = U.d) {
    const [f, s, tint, cut] = look[k],
      map = tex(f), // asked for now, so the scene waits for it
      m = new T.MeshLambertMaterial({ color: tint, side: T.DoubleSide, shadowSide: T.DoubleSide });
    m.onBeforeCompile = (o) => {
      Object.assign(o.uniforms, {
        un: U.n,
        ud: dist,
        tx: { value: map },
        t: U.t,
        night: N,
        cutc: { value: new T.Color(cut) },
        mist: mist ?? { value: 0 },
        gone: mist?.gone ?? { value: 0 },
      });
      o.vertexShader = o.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vL,vW,vN;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvL=position;vN=normal;vW=(modelMatrix*vec4(position,1.)).xyz;",
        );
      o.fragmentShader = o.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vL,vW,vN;uniform vec3 un,cutc;uniform float ud,mist,gone,t,night;uniform sampler2D tx;",
        )
        .replace(
          "#include <map_fragment>",
          `float cd=ud-dot(vW,un);if(cd<0.)discard;${k === "paper" ? OPENING : ""}if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)<gone)discard;vec3 b=pow(abs(vN),vec3(4.));b/=b.x+b.y+b.z;float s=${s.toFixed(2)};
 vec3 c=texture2D(tx,vL.zy*s).rgb*b.x+texture2D(tx,vL.xz*s).rgb*b.y+texture2D(tx,vL.xy*s).rgb*b.z;${k === "wood" || k === "walk" ? `if(vN.y>.9){float q=vL.${k === "wood" ? "x" : "z"}/.17,f=abs(fract(q)-.5),w=fwidth(q);c*=(.93+.12*fract(sin(floor(q)*12.99)*43758.5))*(1.-.55*smoothstep(.5-max(.035,w*.6),.5-w*.1,f)*(1.-smoothstep(.35,.8,w)));}` : k === "roof" ? "if(vN.y<0.)c=vec3(.76,.81,.80)*(.86+.5*texture2D(tx,vL.xz*.2).g);" : k === "bark" ? "c*=mix(vec3(.55,.60,.50),vec3(1.),smoothstep(-1.02,-.72,vL.y));" : k === "concrete" ? "if(ud<7.&&vL.y<-.1)c*=1.28;" : ""}diffuseColor.rgb*=c;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>\nif(ud<7.&&!gl_FrontFacing)gl_FragColor.rgb=cutc;${k === "solar" ? "{float R=length(vL.xz),p=fract(t*.24+R/5.2+.05*sin(floor(atan(vL.z,vL.x)*3.5)*2.));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.70,.28),.5*(1.-night)*smoothstep(0.,.12,p)*(1.-smoothstep(.14,.6,p)));}" : ""}gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.55,.66,.72),mist);`,
        );
    };
    if (k === "paper") Object.assign(m, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }); // over the deck boards it lies on
    m.customProgramCacheKey = () => `sem5-${k}`; // each kind is its own program
    return m;
  }
  U.prof.value = pack.head.hull.map((v) => v || 6.49);
  const main = [];
  clearDeck(pack.parts.wood);
  trimWall(pack.parts.concrete);
  trueUp(pack.parts.frame);
  plantStems(pack.parts.steel);
  for (const [k, g] of Object.entries(pack.parts)) {
    const m = new T.Mesh(g, skin(k));
    m.name = k;
    m.castShadow = k !== "roof";
    m.receiveShadow = true;
    house.add(m);
    main.push(m);
  }
  // ---- cut-outs, where the drawing has them
  const sp = pack.head.sprites,
    inside = [];
  function cut(n, g, { z = 0, op = 1, file = n, w, h, x, y, flip = 1, order = 5, fade = false } = {}) {
    const s = sp[n] || {};
    const m = new T.Mesh(
      new T.PlaneGeometry(w ?? s.w, h ?? s.h),
      new T.MeshBasicMaterial({
        map: tex(file, false),
        transparent: true,
        opacity: op,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    m.position.set(x ?? s.x, y ?? s.y, z);
    m.scale.x = flip;
    m.renderOrder = order;
    m.userData.op = op;
    g.add(m);
    if (fade) inside.push(m);
    return m;
  }
  ["shirt", "clothes", "box1", "box2", "bollards", "heron"].forEach((n, i) =>
    cut(n, card, { z: -0.12 + i * 0.004, fade: true }),
  );
  ["plants"].forEach((n) => cut(n, card, { z: -0.05, fade: true, order: 6 }));
  const ppl = ["p-living", "p-deck", "p-hull"].map((n) => cut(n, card, { z: -0.03, fade: true, order: 7, op: 0.95 }));
  ppl[2].position.y -= 0.55; // on the hull's floor, clear of the names on the wall
  ppl[2].position.x = -2.95;
  // the drawing's bollards and heron, out with them to the ring beam
  inside[4].scale.x = RIM / 5.75;
  inside[5].position.x -= RIM - 5.75;
  for (const m of inside.slice(2, 4)) {
    m.position.x += 1.9;
    m.position.y -= 0.5;
  }
  const fixed = new Set([...inside.slice(0, 2), ...inside.slice(4, 6)]); // these belong to the drawing's own angle
  cut("oysters", card, { z: 0.03, op: 0.8, fade: true, order: 9 });
  const plane = cut("plane", far, { file: "plane2", z: -30, x: -3, y: 15.6, w: 4.2, h: 2, op: 0.75 });
  const boat = cut("boat", far, { file: "v33_person-2", z: -9, x: -10, y: WL + 0.4, w: 4.6, h: 1.12, op: 1, order: 3 });
  const isle = cut("bed", scene, { file: "v31_island", x: -30, y: WL + 3.1, z: -95, w: 34, h: 7.8, order: 1 });
  // ---- extras, from the details and the cluster plan
  const solid = (g, k, at = house) => {
      const m = new T.Mesh(g, typeof k === "string" ? skin(k) : k);
      m.castShadow = m.receiveShadow = true;
      at.add(m);
      return m;
    },
    V = (x, y, z) => new T.Vector3(x, y, z);
  function pic(file, w, h, at, { lit = 1, dist = U.d, gone = { value: 0 }, mist = 0, give = 0, from = 0 } = {}) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: tex(file, false),
        alphaTest: 0.45,
        side: T.DoubleSide,
        color: new T.Color(lit, lit, lit),
      }),
    );
    m.material.onBeforeCompile = (o) => {
      Object.assign(o.uniforms, { un: U.n, ud: dist, gone, haze: { value: mist } });
      sway(o, U.t, give, from);
      o.vertexShader = o.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
      o.fragmentShader = o.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform vec3 un;uniform float ud,gone,haze;")
        .replace(
          "#include <map_fragment>",
          "if(dot(vW,un)>ud||fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)<gone)discard;\n#include <map_fragment>",
        )
        .replace(
          "#include <opaque_fragment>",
          "#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.55,.66,.72),haze);",
        );
    };
    at.add(m);
    return m;
  }
  const ropeSkin = () => {
    const m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
    m.onBeforeCompile = (o) => {
      Object.assign(o.uniforms, { un: U.n, ud: U.d });
      o.vertexShader = o.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;varying vec2 vR;attribute vec2 rope;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vR=rope;");
      o.fragmentShader = o.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vW;varying vec2 vR;uniform vec3 un;uniform float ud;",
        )
        .replace(
          "#include <map_fragment>",
          "if(dot(vW,un)>ud)discard;float k=.5+.5*sin(vR.x*26.+vR.y*12.566);vec3 c=mix(vec3(.30,.19,.09),vec3(.80,.62,.38),k);diffuseColor.rgb*=mix(c,c*vec3(.55,.85,.50),smoothstep(-.9,-1.5,vW.y));",
        );
    };
    return m;
  };
  const RS = ropeSkin();
  function rope(pts, rad = 0.05, closed = false) {
    const c = new T.CatmullRomCurve3(pts, closed),
      len = c.getLength(),
      g = new T.TubeGeometry(c, Math.ceil(len * 8), rad, 8, closed),
      uv = g.attributes.uv,
      a = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      a[i * 2] = uv.getX(i) * len;
      a[i * 2 + 1] = uv.getY(i);
    }
    g.setAttribute("rope", new T.BufferAttribute(a, 2));
    solid(g, RS);
    return c;
  }
  const ring = (R, y, z = 0, x = 0, n = 24) =>
    Array.from({ length: n }, (_, i) =>
      V(x + Math.cos((i / n) * 2 * Math.PI) * R, y, z + Math.sin((i / n) * 2 * Math.PI) * R),
    );
  const deckGlow = new T.MeshBasicMaterial({ color: 0x8d8a80, side: T.DoubleSide });
  deckGlow.onBeforeCompile = (o) => {
    // goes with the part of the deck that is sliced off
    Object.assign(o.uniforms, { un: U.n, ud: U.d });
    o.vertexShader = `varying vec3 vCut;\n${o.vertexShader}`.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\nvCut=(modelMatrix*vec4(transformed,1.)).xyz;",
    );
    o.fragmentShader = `varying vec3 vCut;uniform vec3 un;uniform float ud;\n${o.fragmentShader}`.replace(
      "void main() {",
      "void main() {if(dot(vCut,un)>ud)discard;",
    );
  };
  // iron bollards with a rope round each; every line runs over the edge to the lagoon bed and grows oysters
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      x = c * RIM,
      z = s * RIM,
      b = new T.CapsuleGeometry(0.15, 0.5, 6, 20);
    b.translate(x, 0.3, z);
    solid(b, "iron");
    const lamp = new T.Mesh(new T.CylinderGeometry(0.155, 0.155, 0.05, 20, 1, true), deckGlow); // a lit band under its head
    lamp.position.set(x, 0.49, z);
    house.add(lamp);
    // and between them, an uplight at the foot of the wall
    const up = new T.CylinderGeometry(0.075, 0.09, 0.07, 14);
    up.translate(Math.cos(a) * 3.82, 0.05, Math.sin(a) * 3.82);
    solid(up, "iron");
    const lens = new T.Mesh(new T.CircleGeometry(0.058, 14).rotateX(-Math.PI / 2), deckGlow);
    lens.position.set(Math.cos(a) * 3.82, 0.089, Math.sin(a) * 3.82);
    house.add(lens);
    for (const y of [0.3, 0.4]) rope(ring(0.165, y, z, x, 10), 0.045, true);
    const line = rope(
      [
        V(x + c * 0.16, 0.36, z + s * 0.16),
        V(c * 6.7, 0.14, s * 6.7),
        V(c * 6.95, -0.5, s * 6.95),
        V(c * 8.1, -2.6, s * 8.1),
        V(c * 10.6, -5.4, s * 10.6),
        V(c * 13.5, -7.6, s * 13.5),
      ],
      0.055,
    );
    for (let j = 0; j < 9; j++) {
      const p = line.getPointAt(0.3 + j * 0.065);
      if (p.y > WL - 0.15) continue;
      for (const q of [0, 1]) {
        const m = pic("shell", 0.17, 0.27, house, { lit: 0.9 });
        m.position.copy(p).add(V(-s * (j % 2 ? 0.11 : -0.11), 0, c * (j % 2 ? 0.11 : -0.11)));
        m.rotation.set(0, (q * Math.PI) / 2 - a, j % 2 ? 0.5 : -0.5);
      }
    }
  }
  {
    // the fender, flat against the ring beam and round on its outside
    const round = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12 - 0.5) * Math.PI;
      return [6.6 + 0.18 * Math.cos(a), -0.38 + 0.21 * Math.sin(a)];
    });
    solid(turned([[6.51, -0.59], ...round, [6.51, -0.17]]), "rubber");
  }
  // coral cage under the hull: two hoops and ribs that follow it, with coral growing out
  const hullR = (y) => {
    const f = Math.min(29.999, Math.max(0, (y + 3) * 10)),
      i = f | 0;
    return T.MathUtils.lerp(U.prof.value[i], U.prof.value[i + 1], f - i);
  };
  for (const [y, o] of [
    [-1.75, 0.42],
    [-2.75, 0.45],
  ]) {
    const g = new T.TorusGeometry(hullR(y) + o, 0.035, 8, 120);
    g.rotateX(Math.PI / 2);
    g.translate(0, y - 0.15, 0);
    solid(g, "frame");
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a),
      P = [-1.45, -1.9, -2.4, -2.9].map((y, j) => {
        const R = hullR(y) + [0.02, 0.44, 0.47, 0.42][j];
        return V(c * R, y - (j ? 0.15 : 0), s * R);
      });
    solid(new T.TubeGeometry(new T.CatmullRomCurve3(P), 14, 0.022, 6), "frame");
  }
  const rnd = (() => {
    let n = 7;
    return () => (n = (n * 16807) % 2147483647) / 2147483647;
  })();
  const kinds = [
    ["d112_coral-3", 1],
    ["d113_coral-2", 1.02],
    ["d114_coral-1", 0.95],
  ];
  for (let i = 0; i < 66; i++) {
    const a = i * 2.39996,
      y = -1.65 - 1.3 * Math.sqrt(rnd()),
      R = hullR(y) - 0.06,
      [f, asp] = kinds[i % 3],
      w = 0.62 + 0.6 * rnd(),
      out = V(Math.cos(a) * 0.78, -0.5 - 0.25 * rnd(), Math.sin(a) * 0.78).normalize(),
      side = V(-Math.sin(a), 0, Math.cos(a)),
      up = V().crossVectors(side, out);
    for (const q of [0, 1]) {
      const m = pic(f, w, w / asp, house, { lit: 1.05 }),
        Y = (q ? side : up).clone(),
        Z = V().crossVectors(out, Y);
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(out, Y, Z));
      m.position.set(Math.cos(a) * R, y, Math.sin(a) * R).addScaledVector(out, w * 0.46);
    }
  }
  // solar strips fan out over the green roof
  {
    house.updateMatrixWorld(true);
    const roof = house.getObjectByName("roof"),
      ray = new T.Raycaster(),
      P = [],
      N = [],
      _uv = [],
      h = (x, z) => {
        ray.set(V(x, 20, z), V(0, -1, 0));
        return ray.intersectObject(roof)[0]?.point.y;
      };
    const stands = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let j = 0; j < 8; j++) {
        const r0 = 2 + j * 0.44,
          r1 = r0 + 0.41,
          wd = (r) => Math.min(0.34, r * 0.12),
          q = [
            [r0, -wd(r0)],
            [r1, -wd(r1)],
            [r1, wd(r1)],
            [r0, wd(r0)],
          ].map(([r, w]) => {
            const x = c * r - s * w,
              z = s * r + c * w,
              y = h(x, z);
            return y === undefined ? null : V(x, y + 0.16, z);
          });
        if (q.includes(null)) continue;
        for (const k of [0, 2, 1, 0, 3, 2]) {
          P.push(...q[k].toArray());
          N.push(0, 1, 0);
        }
        // on brackets, clear of the green
        for (const k of [0, 1, 2, 3]) {
          const { x, y, z } = q[k].clone().lerp(q[(k + 2) % 4], 0.16);
          stands.push(new T.BoxGeometry(0.03, 0.15, 0.03).translate(x, y - 0.085, z).toNonIndexed());
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
    look.solar = ["steel", 1.2, 0x2f4f8c, 0x22386a];
    solid(g, "solar");
    const legs = new T.BufferGeometry();
    for (const name of ["position", "normal"])
      legs.setAttribute(
        name,
        new T.Float32BufferAttribute(
          stands.flatMap((b) => [...b.attributes[name].array]),
          3,
        ),
      );
    solid(legs, "frame");
    // the net's ivy: one mesh of many leaves-on-a-stem cut-outs, lying on it and trailing over the rim
    const LP = [],
      LU = [],
      put = (o, ax, ay) => {
        const q = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([u, v]) => o.clone().addScaledVector(ax, u).addScaledVector(ay, v)),
          U4 = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          LP.push(...q[k].toArray());
          LU.push(...U4[k]);
        }
      };
    for (let i = 0; i < 420; i++) {
      const a = i * 2.39996,
        r = 6.35 * Math.sqrt((i + 0.5) / 420),
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        y = h(x, z);
      if (y === undefined) continue;
      const hx = h(x + 0.2, z) ?? y,
        hz = h(x, z + 0.2) ?? y,
        nn = V(y - hx, 0.2, y - hz).normalize(),
        b = rnd() * 6.28,
        ax = V(Math.cos(b), 0, Math.sin(b)).cross(nn).normalize(),
        ay = V().crossVectors(nn, ax),
        w = 0.38 + 0.3 * rnd();
      put(
        V(x, y + 0.03 + 0.05 * rnd(), z),
        ax.multiplyScalar(w),
        ay.applyAxisAngle(ax.clone().normalize(), (rnd() - 0.5) * 0.9).multiplyScalar(w * 0.8),
      );
    }
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 6.283;
      let r = 6.4;
      while (r > 5 && h(Math.cos(a) * r, Math.sin(a) * r) === undefined) r -= 0.1;
      const c = Math.cos(a),
        s = Math.sin(a),
        y = h(c * r, s * r);
      if (y === undefined) continue;
      const w = 0.3 + 0.28 * rnd(),
        L2 = 0.25 + 0.4 * rnd() * rnd();
      put(
        V(c * r, y - L2 * 0.75, s * r),
        V(-s, 0, c).multiplyScalar(w),
        V(c * 0.15, 1, s * 0.15).multiplyScalar(L2 + 0.1),
      );
    }
    const lg = new T.BufferGeometry();
    lg.setAttribute("position", new T.Float32BufferAttribute(LP, 3));
    lg.setAttribute("uv", new T.Float32BufferAttribute(LU, 2));
    const lm = pic("vine", 1, 1, house, { lit: 0.92, give: 0.07 });
    lm.geometry = lg;
    lm.castShadow = true;
    lm.material.alphaTest = 0.4;
    lm.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: lm.material.map,
      alphaTest: 0.4,
      side: T.DoubleSide,
    });
    const tern = pic("d32_bird", 0.95, 0.49, house);
    tern.position.set(3.9, (h(3.9, 2.2) ?? 8.6) + 0.24, 2.2);
    tern.userData.face = 1;
  }
  // ivy climbs the core; pots stand about
  for (let i = 0; i < 22; i++)
    for (const q of [0, 1]) {
      const w = 0.95 + 0.45 * rnd(),
        m = pic("vine", w, w * 0.82, house, { lit: 0.95, give: 0.06, from: -0.4 });
      m.position.set((rnd() - 0.5) * 0.25, 0.7 + i * 0.375, (rnd() - 0.5) * 0.25);
      m.rotation.set(0, i * 1.3 + (q * Math.PI) / 2, (rnd() - 0.5) * 1.6 + (i % 2 ? 1.2 : -1.2));
    }
  const faces = [];
  house.traverse((o) => o.userData.face && faces.push(o));
  for (const [x, y, z, w] of [
    [4.7, 0, 2.6, 1],
    [-4.9, 0, -2.2, 1.1],
    [1.2, 0, -5.3, 1],
    [-3.42, 2.9, 0.4, 0.75],
    [-3.0, 2.9, -1.75, 0.7],
    [-1.9, 2.9, 2.85, 0.75],
    [-0.6, 2.9, 3.4, 0.65],
    [2.35, 2.9, 2.7, 0.75],
  ]) {
    const g = new T.CylinderGeometry(0.2 * w, 0.15 * w, 0.32 * w, 18);
    g.translate(x, y + 0.16 * w, z);
    solid(g, "concrete");
    for (const q of [0, 1]) {
      const m = pic("d22_pottend-plant", 0.95 * w, 0.74 * w, house);
      m.position.set(x, y + 0.6 * w, z);
      m.rotation.y = (q * Math.PI) / 2;
    }
  }
  // ---- the rooms, furnished from the measured plans: positions are plan metres (x right, z down), each floor turned to match the model
  Object.assign(look, {
    linen: ["paper", 0.9, 0xfffdf6, 0xe6dfd0],
    cloth: ["paper", 1.4, 0xb9ab98, 0x9c8f7d],
    oak: ["wood", 0.9, 0xffe2b8, 0xd9b98f],
    walnut: ["wood", 0.9, 0xd6a27c, 0xa87a58],
    china: ["paper", 0.5, 0xffffff, 0xe8e8e4],
    moss: ["paper", 1.1, 0x7f8a63, 0x6b7553],
    navy: ["paper", 1.1, 0x55648c, 0x465276],
  });
  function room(y, turn) {
    const at = new T.Group();
    at.position.y = y;
    at.rotation.y = turn;
    house.add(at);
    const bag = {};
    const put = (g, k, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
      g = g.index ? g.toNonIndexed() : g;
      g.applyMatrix4(
        new T.Matrix4().compose(
          V(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
          V(1, 1, 1),
        ),
      );
      (bag[k] ??= []).push(g);
    };
    const R = {
      at,
      put,
      box: (k, x, y, z, w, h, d, ry = 0) => put(new T.BoxGeometry(w, h, d), k, x, y + h / 2, z, ry),
      cyl: (k, x, y, z, r, h, r2 = r) => put(new T.CylinderGeometry(r2, r, h, 20), k, x, y + h / 2, z),
      // a soft block: rounded edges
      soft: (k, x, y, z, w, h, d, ry = 0, rx = 0) => {
        const b = Math.min(w, h, d) * 0.28,
          s = new T.Shape(),
          a = w / 2 - b,
          c = d / 2 - b;
        s.moveTo(-a, -c);
        s.lineTo(a, -c);
        s.lineTo(a, c);
        s.lineTo(-a, c);
        const g = new T.ExtrudeGeometry(s, { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 3 });
        g.rotateX(-Math.PI / 2);
        g.translate(0, b - h / 2, 0);
        put(g, k, x, y + h / 2, z, ry, rx);
      },
      // part of a ring, for what is built against the round wall
      arc: (k, r0, r1, a0, a1, y, h) => {
        const s = new T.Shape();
        s.absarc(0, 0, r1, -a1, -a0, false);
        s.absarc(0, 0, r0, -a0, -a1, true);
        const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 28 });
        g.rotateX(-Math.PI / 2);
        put(g, k, 0, y, 0);
      },
      // a piece cut from the plan, laid flat; corners as in prep-tops.py
      top: (f, y, q) => {
        const m = pic("top_" + f, 1, 1, at, { lit: 0.95 }),
          g = new T.BufferGeometry(),
          n = 8,
          P = [],
          W = [],
          L = (a, b, t) => a + (b - a) * t;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++)
            for (const [u, v] of [
              [i, j],
              [i, j + 1],
              [i + 1, j + 1],
              [i, j],
              [i + 1, j + 1],
              [i + 1, j],
            ].map((p) => p.map((t) => t / n))) {
              P.push(
                L(L(q[0][0], q[1][0], u), L(q[3][0], q[2][0], u), v),
                y,
                L(L(q[0][1], q[1][1], u), L(q[3][1], q[2][1], u), v),
              );
              W.push(u, 1 - v);
            }
        g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(W, 2));
        m.geometry = g;
        m.castShadow = false;
        return m;
      },
      legs: (k, x, z, w, d, h, ry = 0, t = 0.05) => {
        for (const [i, j] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const a = i * (w / 2 - t),
            b = j * (d / 2 - t),
            c = Math.cos(ry),
            s = Math.sin(ry);
          R.box(k, x + a * c + b * s, 0, z - a * s + b * c, t, h, t, ry);
        }
      },
      table: (k, x, z, w, d, h, ry = 0) => {
        R.box(k, x, h - 0.05, z, w, 0.05, d, ry);
        R.legs(k, x, z, w, d, h - 0.05, ry);
      },
      chair: (x, z, ry, k = "walnut", seat = "cloth") => {
        const c = Math.cos(ry),
          s = Math.sin(ry),
          p = (a, b) => [x + a * c + b * s, z - a * s + b * c];
        R.legs(k, x, z, 0.44, 0.44, 0.42, ry, 0.04);
        R.soft(seat, x, 0.41, z, 0.46, 0.08, 0.46, ry);
        for (const a of [-0.2, 0.2]) {
          const [u, v] = p(a, -0.21);
          R.box(k, u, 0.45, v, 0.035, 0.42, 0.035, ry);
        }
        for (const h of [0.62, 0.74]) {
          const [u, v] = p(0, -0.21);
          R.box(k, u, h, v, 0.4, 0.06, 0.03, ry);
        }
      },
      wc: (x, z, ry) => {
        const c = Math.cos(ry),
          s = Math.sin(ry);
        R.box("china", x - 0.24 * s, 0.0, z - 0.24 * c, 0.38, 0.8, 0.17, ry);
        const g = new T.CylinderGeometry(0.19, 0.13, 0.4, 24);
        g.scale(1, 1, 1.3);
        R.put(g, "china", x + 0.05 * s, 0.2, z + 0.05 * c, ry);
        const l = new T.CylinderGeometry(0.2, 0.2, 0.03, 24);
        l.scale(1, 1, 1.3);
        R.put(l, "linen", x + 0.05 * s, 0.42, z + 0.05 * c, ry);
      },
      basin: (x, z) => {
        R.cyl("oak", x, 0, z, 0.2, 0.72, 0.2);
        R.cyl("china", x, 0.72, z, 0.16, 0.14, 0.23);
        R.cyl("steel", x, 0.86, z - 0.17, 0.015, 0.2);
      },
      shower: (x, z) => {
        R.cyl("steel", x, 0, z, 0.018, 2.15);
        R.cyl("steel", x + 0.1, 2.1, z, 0.12, 0.03);
        R.cyl("steel", x + 0.3, 0.005, z + 0.1, 0.08, 0.01);
      },
      lamp: (x, z, y = 0.45) => {
        R.cyl("steel", x, y, z, 0.05, 0.16, 0.02);
        R.cyl("linen", x, y + 0.15, z, 0.12, 0.17, 0.08);
      },
      done: () => {
        for (const [k, l] of Object.entries(bag)) {
          const g = new T.BufferGeometry();
          for (const n of ["position", "normal"]) {
            const a = new Float32Array(l.reduce((s, q) => s + q.attributes[n].array.length, 0));
            let o = 0;
            for (const q of l) {
              a.set(q.attributes[n].array, o);
              o += q.attributes[n].array.length;
            }
            g.setAttribute(n, new T.BufferAttribute(a, 3));
          }
          solid(g, k, at);
        }
      },
    };
    return R;
  }
  const rad = (d) => (d * Math.PI) / 180;
  {
    const r = room(0, Math.PI / 2); // workshop: oysters, sink, desk, crates, ropes, paddle board
    r.arc("oak", 2.3, 3.25, rad(163), rad(199), 0.8, 0.06);
    for (const a of [165, 181, 197])
      for (const q of [2.38, 3.12])
        r.box("oak", Math.cos(rad(a)) * q, 0, Math.sin(rad(a)) * q, 0.07, 0.8, 0.07, rad(-a));
    r.top("oyster_table", 0.866, [
      [-3.12, -1.02],
      [-2.3, -0.85],
      [-2.3, 0.8],
      [-3.12, 0.95],
    ]);
    r.box("china", -1.93, 0, 2.04, 1.8, 0.86, 0.9, rad(-39));
    r.top("sink", 0.866, [
      [-2.35, 1.13],
      [-0.95, 2.26],
      [-1.5, 2.93],
      [-2.9, 1.8],
    ]);
    r.table("oak", 0.665, 2.25, 0.8, 1.68, 0.74, rad(21));
    r.top("desk", 0.746, [
      [0.01, 1.61],
      [0.75, 1.32],
      [1.32, 2.89],
      [0.58, 3.17],
    ]);
    r.box("iron", 0.95, 0.75, 2.35, 0.035, 0.36, 0.6, rad(21));
    r.chair(0.12, 2.55, rad(111), "iron", "iron");
    for (const [x, z, s, a] of [
      [2.57, 1.05, 0.58, 0],
      [2.1, 1.7, 0.6, -17],
    ]) {
      for (const [i, j, w, d] of [
        [0, -1, s, 0.03],
        [0, 1, s, 0.03],
        [-1, 0, 0.03, s],
        [1, 0, 0.03, s],
      ]) {
        const c = Math.cos(rad(a)),
          n = Math.sin(rad(a)),
          u = (i * s) / 2,
          v = (j * s) / 2;
        for (const h of [0.02, 0.16, 0.3]) r.box("walnut", x + u * c + v * n, h, z - u * n + v * c, w, 0.11, d, rad(a));
      }
      r.box("walnut", x, 0, z, s, 0.03, s, rad(a));
    }
    for (let i = 0; i < 9; i++) {
      const a = rad(-122 + i * 7.2);
      r.box("oak", Math.cos(a) * 2.72, 0.1, Math.sin(a) * 2.72, 0.8, 0.04, 0.2, -a);
    }
    r.arc("oak", 2.45, 2.52, rad(-124), rad(-62), 0, 0.1);
    r.arc("oak", 2.95, 3.02, rad(-124), rad(-62), 0, 0.1);
    r.box("walnut", -0.65, 0.14, -2.7, 0.86, 0.42, 0.68, rad(9));
    r.box("walnut", 0.55, 0.14, -2.68, 0.8, 0.42, 0.6, rad(35));
    r.box("walnut", -0.6, 0.56, -2.7, 0.6, 0.3, 0.5, rad(-6));
    r.soft("linen", -0.93, 0, -1.43, 1.5, 0.13, 0.84);
    r.top("board", 0.136, [
      [-1.68, -1.85],
      [-0.18, -1.85],
      [-0.18, -1.01],
      [-1.68, -1.01],
    ]);
    for (let j = 0; j < 4; j++)
      rope(
        Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * 6.283 * 1,
            q = 0.4 - 0.05 * (j % 2) + 0.05 * Math.sin(i * 2.4 + j);
          return V(-1.85 + Math.sin(a) * q, 0.07 + j * 0.085 + 0.02 * Math.sin(i * 1.7 + j), 2.15 + Math.cos(a) * q);
        }),
        0.05,
        true,
      );
    r.done();
  }
  {
    const r = room(2.9, Math.PI / 2); // living: curved sofa, table for six, kitchen along the wall, planter round the core
    r.arc("cloth", 2.35, 3.08, rad(172), rad(208), 0.06, 0.24);
    r.arc("linen", 2.33, 2.95, rad(173.5), rad(189.6), 0.3, 0.14);
    r.arc("linen", 2.33, 2.95, rad(190.2), rad(206.5), 0.3, 0.14);
    r.arc("cloth", 2.9, 3.12, rad(172), rad(208), 0.06, 0.72);
    r.arc("cloth", 2.35, 3.1, rad(169.5), rad(172.5), 0.06, 0.52);
    r.arc("cloth", 2.35, 3.1, rad(207.5), rad(210.5), 0.06, 0.52);
    for (const [a, k] of [
      [178, "moss"],
      [185, "walnut"],
      [202, "linen"],
    ])
      r.soft(k, Math.cos(rad(a)) * 2.78, 0.45, Math.sin(rad(a)) * 2.78, 0.14, 0.36, 0.4, rad(-a), 0);
    r.table("walnut", -0.115, -1.88, 1.95, 0.92, 0.75);
    r.top("table", 0.757, [
      [-1.08, -2.32],
      [0.85, -2.32],
      [0.85, -1.44],
      [-1.08, -1.44],
    ]);
    for (const [x, z, a] of [
      [-0.55, -2.5, 0],
      [0.3, -2.5, 0],
      [-1.3, -1.85, 90],
      [1.07, -1.85, -90],
      [-0.55, -1.27, 180],
      [0.27, -1.27, 180],
    ])
      r.chair(x, z, rad(a), "oak", "walnut");
    r.arc("walnut", 2.52, 3.08, rad(-45), rad(47), 0.08, 0.76);
    r.arc("iron", 2.58, 3.08, rad(-45), rad(47), 0, 0.08);
    r.arc("china", 2.46, 3.1, rad(-46), rad(48), 0.84, 0.05);
    for (let a = -34; a < 47; a += 11.5) r.arc("oak", 2.505, 2.52, rad(a), rad(a + 0.35), 0.1, 0.72);
    r.box("iron", 2.75, 0.88, -0.12, 0.5, 0.02, 0.72);
    r.top("hob", 0.903, [
      [2.51, -0.47],
      [2.99, -0.47],
      [2.99, 0.23],
      [2.51, 0.23],
    ]);
    r.cyl("steel", 2.65, 0.91, -0.28, 0.13, 0.17);
    r.cyl("steel", 2.65, 1.08, -0.28, 0.135, 0.015, 0.12);
    r.cyl("iron", 2.86, 0.91, 0.08, 0.11, 0.05);
    r.box("steel", 2.08, 0.885, 1.75, 0.42, 0.012, 0.5, rad(-40));
    r.cyl("steel", 2.28, 0.89, 1.92, 0.018, 0.28);
    r.box("oak", 2.35, 0.89, -1.35, 0.3, 0.025, 0.42, rad(30));
    for (const [x, z, q] of [
      [2.2, -1.85, 0.09],
      [2.35, -1.68, 0.07],
      [2.6, 1.0, 0.07],
    ])
      r.cyl("china", x, 0.89, z, q * 0.6, 0.1, q);
    r.done();
  }
  {
    const r = room(5.98, Math.PI / 2); // three rooms, each with its own bath
    // the double room
    r.box("walnut", -4.55, 0.08, 0.34, 1.22, 0.2, 1.24);
    r.soft("linen", -4.52, 0.27, 0.34, 1.16, 0.24, 1.16);
    r.top("bed1", 0.516, [
      [-5.05, -0.2],
      [-3.98, -0.2],
      [-3.98, 0.88],
      [-5.05, 0.88],
    ]);
    r.box("walnut", -5.15, 0, 0.34, 0.06, 0.8, 1.24);
    for (const z of [0.05, 0.63]) r.soft("linen", -4.12, 0.5, z, 0.26, 0.13, 0.46);
    r.box("oak", -3.73, 0, 0.25, 0.34, 2.05, 3.05);
    for (let i = 0; i < 6; i++) r.box("walnut", -3.91, 0.1, -1.02 + i * 0.51, 0.012, 1.85, 0.012);
    for (const z of [-0.5, 1.12]) {
      r.box("walnut", -4.12, 0, z, 0.36, 0.45, 0.34);
      r.lamp(-4.12, z);
    }
    r.table("walnut", -4.85, -1.08, 0.78, 0.42, 0.74, rad(33));
    r.box("iron", -4.87, 0.76, -1.13, 0.3, 0.02, 0.2, rad(33));
    r.chair(-4.6, -0.78, rad(213), "oak");
    r.box("oak", -2.45, 0, -1.5, 0.75, 0.1, 0.26, rad(-33));
    r.box("oak", -2.45, 0.28, -1.5, 0.75, 0.03, 0.26, rad(-33));
    r.basin(-2.3, 0.24);
    r.wc(-2.2, 0.76, rad(-90));
    r.shower(-3.2, 1.45);
    r.box("steel", -2.65, 0, 1.1, 1.05, 1.9, 0.02);
    // the blue room
    r.box("walnut", 1.45, 0.06, -4.52, 1.24, 0.2, 0.86, rad(30));
    r.soft("navy", 1.45, 0.25, -4.52, 1.2, 0.24, 0.82, rad(30));
    r.soft("linen", 1.86, 0.49, -4.76, 0.26, 0.12, 0.56, rad(30));
    r.box("walnut", 1.17, 0, -3.68, 0.38, 0.45, 0.36, rad(30));
    r.lamp(1.17, -3.68);
    r.soft("moss", 2.15, 0, -3.8, 0.9, 0.32, 0.5, rad(22));
    r.table("walnut", 3.18, -3.95, 0.42, 0.86, 0.74);
    r.box("iron", 3.22, 0.76, -3.95, 0.2, 0.02, 0.3);
    r.chair(2.82, -3.95, rad(90), "oak");
    r.box("oak", 3.25, 0, -2.8, 0.4, 2.05, 1.18);
    r.box("walnut", 3.045, 0.1, -2.8, 0.012, 1.85, 0.012);
    r.wc(0.42, -2.22, rad(150));
    r.basin(0.93, -2.1);
    r.shower(0.15, -3.45);
    // the guitar room
    r.box("walnut", 3.07, 0.06, 3.13, 0.76, 0.2, 1.42);
    r.soft("linen", 3.07, 0.25, 3.13, 0.72, 0.24, 1.38);
    r.top("bed3", 0.496, [
      [2.74, 2.47],
      [3.4, 2.47],
      [3.4, 3.78],
      [2.74, 3.78],
    ]);
    r.box("walnut", 3.07, 0, 2.4, 0.76, 0.8, 0.05);
    r.soft("linen", 3.07, 0.48, 2.62, 0.5, 0.12, 0.26);
    r.box("walnut", 2.52, 0, 2.72, 0.34, 0.45, 0.34);
    r.lamp(2.52, 2.72);
    r.box("oak", 0.55, 0, 4.05, 1.15, 2.05, 0.42, rad(-37));
    r.box("walnut", 0.68, 0.1, 3.87, 0.012, 1.85, 0.012);
    r.table("walnut", 1.48, 4.68, 0.8, 0.44, 0.74, rad(-20));
    r.box("iron", 1.46, 0.76, 4.7, 0.3, 0.02, 0.2, rad(-20));
    r.chair(1.62, 4.32, rad(-20), "oak");
    r.basin(1.24, 1.85);
    r.wc(1.7, 1.48, rad(25));
    r.shower(2.75, 1.65);
    // balconies: loungers, a ball, a drying rack, a chair
    for (const z of [-1.72, -1.24]) {
      r.box("oak", -5.66, 0.16, z, 0.84, 0.04, 0.32, rad(8));
      r.legs("oak", -5.66, z, 0.8, 0.3, 0.16, rad(8), 0.04);
      r.put(new T.BoxGeometry(0.4, 0.03, 0.32), "oak", -6.18, 0.31, z + 0.07, rad(8), 0, rad(-42));
    }
    r.put(new T.SphereGeometry(0.17, 20, 14), "linen", 4.05, 0.17, -2.85);
    r.chair(1.52, 5.62, rad(160), "oak");
    for (const x of [-5.72, -4.95]) r.box("steel", x, 0, 1.72, 0.02, 0.95, 0.5, rad(-20));
    for (let i = 0; i < 4; i++) r.box("steel", -5.33, 0.92, 1.54 + i * 0.12, 0.8, 0.012, 0.012, rad(-20));
    for (const [x, k] of [
      [-5.6, "navy"],
      [-5.35, "linen"],
      [-5.1, "moss"],
    ])
      r.box(k, x, 0.5, 1.72 + (x + 5.33) * 0.36, 0.2, 0.43, 0.02, rad(-20));
    r.done();
  }
  floors({ house, solid, timber: main.find((m) => m.name === "wood").material }).layers.enable(1);
  const made = (k) => main.find((m) => m.name === k).material;
  const parts = { house, solid, steel: made("frame"), dark: skin("iron") };
  joints(parts);
  roofFrame({ ...parts, panel: skin("tray") });
  const gangway = deck({ ...parts, scene, rope: skin("rope"), wood: made("wood"), sub: skin("tray"), landing: -150.5 });
  hull({ ...parts, concrete: made("concrete"), profile: U.prof.value });
  const slide = doors({ house, solid, timber: skin("walnut"), slats: made("wood"), steel: made("frame"), U });
  // people, always turned to you
  for (const [f, w, h, x, z] of [
    ["v32_person", 1.05, 1.05, 4.5, -3.1],
    ["v34_layer-1", 1.25, 1.34, 5.0, 0.5],
  ]) {
    const m = pic(f, w, h, house);
    m.position.set(x, h / 2, z);
    faces.push(m);
  }
  // the child flying the kite: on the front balcony, and on the one behind it when the slice takes the front away
  const flyers = [
    [4.9, -4.1],
    [-3, -4.35],
  ].map(([x, z]) => {
    const m = pic("p-balcony", 0.5, 0.96, house);
    m.position.set(x, 5.99 + 0.48, z);
    faces.push(m);
    return m;
  });
  const grip = new T.Vector3(); // the end of the string, in the hand
  let held = 0;
  // the timber walkway and the neighbours
  const { walk, walks, lights, ride } = pontoons({ scene, skin, dist: solo });
  walk([
    [24, 20],
    [14, 4],
    [10, -9],
    [4, -22],
    [-4, -36],
    [-8, -60],
    [-2, -95],
  ]);
  walk([
    [10, -9],
    [21, -17],
    [30, -30],
    [30, -50],
    [40, -90],
  ]);
  walk(
    [
      [7.2, -4.08],
      [10.05, -5.7],
    ],
    1.3,
  );
  walk(
    [
      [-17, -25],
      [0.5, -28],
    ],
    1.3,
  );
  walk(
    [
      [-6, -50],
      [-10, -52],
    ],
    1.3,
  );
  const plain = new T.CylinderGeometry(6.5, 6.5, 0.16, 72).translate(0, -0.08, 0);
  const beam = new T.CylinderGeometry(6.5, 6.48, 0.4, 72, 1, true).translate(0, -0.36, 0);
  const near = [
    [-24, -25, 0.42, 0.9],
    [21, -33, 0.46, 2.4],
    [-17, -54, 0.6, 4],
    [46, -56, 0.64, 0.4],
    [8, -74, 0.7, 1.8],
    [-58, -78, 0.76, 5.2],
  ].map(([x, z, mist, turn]) => {
    const g = new T.Group(),
      u = { value: mist, gone: { value: 0 } };
    for (const m of main) {
      const c = new T.Mesh(m.geometry, skin(m.name, u));
      g.add(c);
    }
    // from this far their decks are plain
    g.add(new T.Mesh(plain, skin("wood", u)), new T.Mesh(beam, skin("concrete", u)));
    g.position.set(x, 0, z);
    g.rotation.y = turn;
    g.userData = { u, turn };
    scene.add(g);
    return g;
  });
  const between = cluster({ scene, solid, skin, pic, look, U, night: N, rnd, dist: solo });
  between.light(lights);
  const flow = systems({ house, card, solid, room, pic, U, night: N, look });
  // the kite, held from the balcony; and a crane passing
  const kite = cut("plane", far, { file: "d31_kite", z: -1, x: 9.6, y: 9.3, w: 3.1, h: 3.34, op: 1 }),
    heron2 = cut("birds", far, { file: "v35_layer-2", z: -12, x: -9, y: 8.2, w: 2.1, h: 1.56, op: 0.95 });
  heron2.scale.x = -1;
  // the one on its post is there from the start, on a bollard; when the slice takes that away the section has its own
  const fisher = pic("heron", 0.526, 0.677, house);
  fisher.position.set(Math.cos(1.178) * RIM, 1.02, Math.sin(1.178) * RIM);
  faces.push(fisher);
  const beat = cranes(heron2, [inside[5], fisher]);
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints(Array.from({ length: 17 }, () => V())),
    new T.LineBasicMaterial({ color: 0xf2ead8, transparent: true, opacity: 0.7 }),
  );
  far.add(line);
  line.frustumCulled = false;
  const reefFish = [
    ["d111_fish-1", 0.95, 0.43, 3.6, -4.1],
    ["d19_fish-3", 0.95, 0.53, -4.6, -3.9],
    ["d110_fish-2", 1.05, 0.64, 6.6, -4.7],
  ].map(([f, w, h, x, y], _i) => cut("fish", sea, { file: f, x, y, z: 0.05, w, h, op: 0.95, order: 11 }));
  const wake = { value: V(0, 0, 99) }; // where the shark is
  const hunt = shark({ sea, U, wake, fish: reefFish });
  const plan = new T.Group();
  plan.rotation.y = Math.PI / 2; // the plans' own axes
  house.add(plan);
  const alive = brushes({ far, sea, card, plan, scene, U, tex, night: N, rnd, hullR, walks, wake });
  const blow = breeze({ far, card, U, rnd });
  reefFish.forEach((m, i) => {
    m.userData.faces = i === 0 ? -1 : 1; // which way its picture looks
  });
  // ---- sky, sea surface, and the sheet of water the section cuts through
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(300, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { ...U, sky: { value: tex("sky") } },
        vertexShader:
          "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 v;uniform float t,night;uniform sampler2D sky;void main(){float a=atan(v.x,-v.z),e=asin(v.y);vec3 c=texture2D(sky,vec2(a*.9+t*.004+.3,e*1.5+.12)).rgb;c=pow(c,vec3(1.25));c=mix(vec3(.80,.86,.86),c,smoothstep(-.02,.13,e));c=mix(vec3(.66,.78,.83),c,smoothstep(-.02,-.004,e));c=mix(vec3(.05,.12,.24),c,smoothstep(-.15,-.09,e));
if(night>.001){vec3 k=mix(vec3(.10,.17,.33),vec3(.045,.075,.19),smoothstep(0.,.35,e))+c*vec3(.10,.12,.17);vec2 g=vec2(a*cos(e),e)*62.,i=floor(g);float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);
vec2 o=vec2(fract(s*91.7),fract(s*47.3))*.7+.15;k+=step(.95,s)*smoothstep(.07,.02,length(fract(g)-o))*vec3(1.1,1.2,1.4)*smoothstep(.0,.06,e);
vec3 m=normalize(vec3(-.27,.205,-1.));float d=length(normalize(v)-m);vec3 paper=texture2D(sky,v.xy*3.).rgb;k=mix(k,vec3(7.6,7.2,6.2)*(.55+.55*paper.g),smoothstep(.0375,.0355,d*1.9));k+=vec3(.16,.20,.30)*exp(-d*9.);c=mix(c,k,night*smoothstep(-.02,.0,e));}gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  ).renderOrder = -5;
  const charted = stars(scene, U);
  const sg = new T.PlaneGeometry(260, 260, 220, 220);
  sg.rotateX(-Math.PI / 2);
  const surf = new T.Mesh(
    sg,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: {
        ...U,
        homes: { value: [new T.Vector2(), ...near.map((g) => new T.Vector2(g.position.x, g.position.z))] },
      },
      vertexShader: `varying vec3 w;uniform float t;${WAVE}void main(){vec3 p=position;p.xz*=mix(.12,1.,smoothstep(0.,130.,length(p.xz)));p.y=${WL.toFixed(2)}+wave(p.xz);w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 w;uniform float t,d,heave,night;uniform vec3 n;uniform sampler2D water;uniform vec2 homes[${near.length + 1}];${GUST}
void main(){if(dot(w,n)>d)discard;float R=length(w.xz);if(R<6.25)discard;vec2 u=w.xz*.07;vec3 a=texture2D(water,u+t*.006).rgb,b=texture2D(water,u.yx*1.7-t*.008).rgb;vec3 c=mix(vec3(.09,.25,.40),(a+b)*.5,.5);c+=.35*smoothstep(.55,.9,a.g*b.g*1.6);float puff=smoothstep(.62,.95,gust(w.xz+vec2(0.,3.*a.g),t)+.35*(a.r-.4));vec3 ruff=texture2D(water,w.xz*vec2(.34,.20)-vec2(t*.05,t*.012)).rgb;
c=mix(c,c*.70+.42*smoothstep(.40,.72,ruff.g)*vec3(.75,.95,1.),puff*.62*(1.-smoothstep(30.,80.,R)));c=mix(c,vec3(.93),.75*smoothstep(.55,0.,R-6.3+.18*sin(atan(w.x,w.z)*9.+t)));c=mix(c,vec3(.66,.78,.83),smoothstep(12.,110.,R));float e=smoothstep(.10,.0,d-dot(w,n));c=mix(c,vec3(.95),e*.7);
if(night>.001){vec2 g=w.xz*3.2,i=floor(g);float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);float spark=step(.72,s)*smoothstep(.34,.06,length(fract(g)-.5))*pow(.5+.5*sin(t*(1.2+s)+s*90.),3.);
float stir=exp(-max(R-6.3,0.)*.55)+.10*smoothstep(.5,.85,a.g*b.g*1.7)*(1.-smoothstep(10.,45.,R));c+=night*stir*(vec3(.05,.55,.72)*(.35+a.g)+vec3(.3,3.6,4.6)*spark);c*=mix(1.,.75,night);
float chop=smoothstep(.30,.62,ruff.g*.6+a.g*.6);vec3 warm=vec3(0.);for(int i=0;i<${near.length + 1};i++){float s=length(w.xz-homes[i])-6.2;warm+=exp(-max(s,0.)*.34);}
c+=night*warm*vec3(3.2,1.25,.30)*(.06+1.1*chop); // the houses' windows on the water
vec3 fine=texture2D(water,w.xz*vec2(.9,1.7)+vec2(-t*.03,t*.02)).rgb,v=normalize(w-cameraPosition),b2=normalize(vec3((a.r-.45)*.16+(fine.g-.45)*.42,1.,(fine.r-.45)*.5)),m=normalize(vec3(-.27,.205,-1.));
float gl=pow(max(dot(reflect(v,b2),m),0.),70.);c+=night*gl*smoothstep(.42,.6,fine.g)*vec3(1.7,2.,2.5);}
gl_FragColor=vec4(c,.9);}`,
    }),
  );
  surf.frustumCulled = false;
  surf.renderOrder = 2;
  scene.add(surf);
  const sheet = new T.Mesh(
    new T.PlaneGeometry(240, 46, 480, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: U,
      vertexShader: `varying vec3 w;varying vec2 l;uniform float t;${WAVE}void main(){vec4 p=modelMatrix*vec4(position,1.);if(position.y>0.)p.y=${WL.toFixed(2)}+wave(p.xz);else p.y=-46.;w=p.xyz;l=position.xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 w;varying vec2 l;uniform float t,d,heave;uniform vec2 slope;uniform sampler2D water;uniform float prof[31];
 void main(){float y=w.y-heave-l.x*slope.x;if(y>-3.&&y<0.){float f=(y+3.)*10.;int i=int(f);float R=mix(prof[i],prof[min(i+1,30)],fract(f));if(length(vec2(l.x,d))<R)discard;}
 float q=clamp((${WL.toFixed(2)}-w.y)/9.,0.,1.);vec3 a=texture2D(water,vec2(l.x,w.y)*.055+vec2(t*.006,t*.004)).rgb;vec3 c=mix(vec3(.30,.47,.62),vec3(.10,.16,.33),q);c+=(a-.35)*.22*(1.-q*.6);gl_FragColor=vec4(c,mix(.40,.92,smoothstep(.1,.85,q)));}`,
    }),
  );
  sheet.renderOrder = 4;
  sheet.frustumCulled = false;
  sea.add(sheet);
  // ---- printed on a postcard: the drawing's own paper, colour grade and grain
  const dusk = afterDark([[0, 0, 0], ...near.map((g) => [g.position.x, g.position.z, g.userData.turn])], house);
  let rt;
  const post = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      c: { value: null },
      z: { value: null },
      card: { value: tex("card") },
      px: { value: new T.Vector2() },
      asp: { value: 1 },
      mk: { value: null },
      lw: { value: 0.004 },
      ...dusk.uniforms,
    },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D c,z,card,mk;uniform float lw;uniform vec2 px;uniform float asp;${dusk.glsl}float D(vec2 o){float v=texture2D(z,u+o*px).r;return 400./(400.-v*399.);}
 void main(){vec3 k=pow(max(texture2D(c,u).rgb,0.),vec3(1./2.2));float m=D(vec2(0)),e=max(max(D(vec2(1.3,0)),D(vec2(-1.3,0))),max(D(vec2(0,1.3)),D(vec2(0,-1.3))))-m;
 k=mix(k,vec3(.20,.19,.20),.5*smoothstep(.02,.09,e/m)*step(m,90.));float o=0.;for(int i=0;i<16;i++){float a=float(i)*.3927;vec2 q=vec2(cos(a)/asp,sin(a))*lw;o=max(o,max(texture2D(mk,u+q).a,texture2D(mk,u+q*.5).a));}k=mix(k,vec3(1.,.985,.95),smoothstep(.35,.65,o)*(1.-smoothstep(.35,.65,texture2D(mk,u).a)));if(night>.001)k=min(paint(k,texture2D(z,u).r,u),vec3(1.));float g=dot(k,vec3(.3,.59,.11));k=mix(k,mix(vec3(.13,.17,.28),vec3(1.,.96,.88),g),.30);
 vec3 p=pow(texture2D(card,u*vec2(asp,1.)*.8).rgb,vec3(1./2.2));k*=mix(vec3(1.),p,.55);float n=fract(sin(dot(floor(gl_FragCoord.xy/1.5),vec2(12.9898,78.233)))*43758.5453);k+=(n-.5)*.055;gl_FragColor=vec4(k,1.);}`,
  });
  const ps = new T.Scene(),
    pc = new T.Camera();
  ps.add(new T.Mesh(new T.PlaneGeometry(2, 2), post)).children[0].frustumCulled = false;
  function size(w, h, dots) {
    r.setPixelRatio(dots);
    r.setSize(w, h, false);
    cam.aspect = w / h;
    const D = 37 * Math.max(1, 0.95 / cam.aspect);
    const dir = cam.position.clone().sub(ctl.target);
    if (dir.length() < 2) dir.set(0.0, 0.16, 1);
    cam.position.copy(ctl.target).add(dir.setLength(D));
    ctl.minDistance = D * 0.45;
    ctl.maxDistance = D * 1.15;
    cam.updateProjectionMatrix();
    const a = r.getDrawingBufferSize(new T.Vector2());
    rt?.dispose();
    rt = new T.WebGLRenderTarget(a.x, a.y, {
      samples: 4,
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(a.x, a.y),
    });
    post.uniforms.c.value = rt.texture;
    post.uniforms.z.value = rt.depthTexture;
    post.uniforms.px.value.set(1 / a.x, 1 / a.y);
    post.uniforms.asp.value = w / h;
    mask?.dispose();
    mask = new T.WebGLRenderTarget(a.x, a.y, { samples: 4 });
    post.uniforms.mk.value = mask.texture;
  }
  // ---- the drawing's thick white outline: the house alone, seen as one solid shape, then widened
  const TURN = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2); // opens on the plan's own section line
  for (const k of ["wood", "concrete", "paper", "roof", "frame"]) house.getObjectByName(k).layers.enable(1);
  scene.traverse((o) => o.isLight && o.layers.enable(1));
  {
    const fill = (R, y0, y1, x = 0, z = 0) => {
      const g = new T.CylinderGeometry(R, R, y1 - y0, 48);
      g.translate(x, (y0 + y1) / 2, z);
      const m = new T.Mesh(g, skin("paper"));
      m.layers.set(1);
      house.add(m);
    };
    fill(3.36, 2.9, 5.9);
    fill(2.6, 5.9, 8.3);
    for (const a of [90, 210, 330]) fill(2.66, 5.9, 7.16, Math.cos(rad(a)) * 4.25, Math.sin(rad(a)) * 4.25);
  }
  let mask;
  const outline = () => {
    const a = cam.layers.mask,
      bg = r.getClearAlpha();
    cam.layers.set(1);
    r.setRenderTarget(mask);
    r.setClearColor(0, 0);
    r.clear();
    r.render(scene, cam);
    r.setClearColor(0, bg);
    cam.layers.mask = a;
    const px = 1 / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(ctl.target));
    post.uniforms.lw.value = Math.max(0.0028, 0.085 * px);
  };
  // ---- floating: a slow spring that gives way, then settles
  const f = { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0 },
    push = leaning(stage, tilt, note);
  let down = 0;
  r.domElement.addEventListener("pointerdown", () => (down = performance.now()));
  r.domElement.addEventListener("pointerup", () => {
    if (performance.now() - down < 220) f.vy -= 1.1;
  });
  const still = reduceMotion;
  if (night) {
    night.hidden = false;
    night.addEventListener("click", () =>
      night.setAttribute("aria-pressed", night.getAttribute("aria-pressed") !== "true"),
    );
  }
  let cutAt = +slider.value;
  let shadowEvery = 1,
    count = 0;
  const frame = (_, dt) => {
    r.shadowMap.needsUpdate = count++ % shadowEvery === 0;
    if (!still) U.t.value += dt;
    const t = U.t.value;
    ctl.update();
    const dark = night?.getAttribute("aria-pressed") === "true" ? 1 : 0;
    N.value += (dark - N.value) * (still ? 1 : 1 - Math.exp(-dt * 2.2));
    if (Math.abs(dark - N.value) < 0.002) N.value = dark;
    cutAt += (slider.value - cutAt) * (1 - Math.exp(-dt * 5));
    const e = cutAt * cutAt * (3 - 2 * cutAt);
    U.d.value = FAR * (1 - e);
    solo.value = e < 0.02 ? 400 : U.d.value;
    const n = U.n.value.copy(cam.position).sub(ctl.target).setY(0).normalize(),
      yaw = Math.atan2(n.x, n.z);
    const tx = still ? 0 : -push.x * 0.05 + 0.018 * Math.sin(t * 0.8),
      tz = still ? 0 : push.z * 0.03 + 0.014 * Math.sin(t * 0.63 + 1),
      ty = still ? 0 : 0.09 * Math.sin(t * 0.9);
    f.vx += ((tx - f.x) * 5 - f.vx * 1.1) * dt;
    f.x += f.vx * dt;
    f.vz += ((tz - f.z) * 5 - f.vz * 1.1) * dt;
    f.z += f.vz * dt;
    f.vy += ((ty - f.y) * 7 - f.vy * 1.3) * dt;
    f.y += f.vy * dt;
    const Q = new T.Quaternion().setFromAxisAngle(n, f.x),
      X = new T.Vector3(n.z, 0, -n.x);
    Q.multiply(new T.Quaternion().setFromAxisAngle(X, f.z * (1 - e)));
    house.quaternion.copy(Q).multiply(TURN);
    house.position.y = f.y;
    U.heave.value = f.y;
    U.slope.value.x = Math.tan(f.x);
    card.quaternion
      .copy(new T.Quaternion().setFromAxisAngle(n, f.x))
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw));
    card.position.copy(n).multiplyScalar(U.d.value);
    card.position.y = f.y;
    const show = Math.max(0, (e - 0.93) / 0.07);
    card.visible = show > 0;
    const front = T.MathUtils.smoothstep(n.z, 0.93, 0.985);
    inside.forEach((m) => (m.material.opacity = m.userData.op * show * (fixed.has(m) ? front : 1)));
    flow({ shown: show, square: T.MathUtils.smoothstep(n.z, 0.8, 0.96), yaw, tilt: f.x, dt: still ? 0 : dt });
    // the tide: the houses, paths and sea ride it, so what stands on the bottom goes down as the water comes up
    const tide = still ? 0 : 0.3 * Math.sin(t * 0.11);
    ride(t);
    between.turn(n, yaw, tide, t);
    isle.position.y = WL + 3.1 - tide;
    dusk.set(N.value, cam, show);
    charted(N.value);
    deckGlow.color.setRGB(0.27 + 9 * N.value, 0.26 + 3.6 * N.value, 0.22 + 0.5 * N.value);
    sea.rotation.y = far.rotation.y = yaw;
    sea.position.copy(n).multiplyScalar(U.d.value);
    sheet.position.set(0, 0, 0);
    const Yaw = yaw + Math.PI / 2;
    for (const m of faces) m.rotation.y = Yaw;
    kite.position.set(
      8.4 + 0.5 * Math.sin(t * 0.7) + 0.12 * Math.sin(t * 2.9),
      8.8 + 0.45 * Math.sin(t * 1.1) + 0.1 * Math.sin(t * 3.7),
      -1,
    );
    kite.rotation.z = 0.09 * Math.sin(t * 1.3) + 0.04 * Math.sin(t * 5.1);
    beat(t);
    slide(t);
    reefFish.forEach((m, i) => {
      const s = Math.sin(t * (0.16 + 0.05 * i) + i * 2);
      m.position.x = [3.6, -4.6, 6.6][i] + s * 2.2;
      m.position.y = [-4.1, -3.9, -4.7][i] + 0.18 * Math.sin(t * 0.9 + i);
      const dir = Math.cos(t * (0.16 + 0.05 * i) + i * 2) > 0 ? 1 : -1;
      m.scale.x = dir * m.userData.faces;
    });
    hunt(t, still ? 0 : dt, U.d.value);
    alive(t, still ? 0 : dt, U.d.value, show, tide);
    blow(show * T.MathUtils.smoothstep(n.z, 0.8, 0.96));
    near.forEach((g, i) => {
      g.position.y = 0.09 * Math.sin(t * 0.8 + i * 1.7);
      g.rotation.z = 0.015 * Math.sin(t * 0.7 + i);
      g.userData.u.gone.value =
        T.MathUtils.smoothstep(g.position.x * n.x + g.position.z * n.z - U.d.value, -9, -5) * 1.01;
    });
    // the plane climbs out over the atoll, nose first, and comes round again
    const gone = (t * 1.9 + 43) % 92;
    plane.position.set(46 - gone, 13.9 + gone * 0.035, -30);
    boat.position.x = ((t * 0.25 + 12) % 34) - 22;
    boat.position.y = WL + 0.42 + 0.08 * Math.sin(t * 1.1);
    boat.rotation.z = 0.03 * Math.sin(t * 0.9);
    isle.lookAt(cam.position.x, isle.position.y, cam.position.z);
    // also on the frames that reuse the last shadow map
    house.updateMatrixWorld();
    gangway((x, z) => LEVEL + swell(x, z, t));
    far.updateMatrixWorld();
    const hand = flyers.map((m) => far.worldToLocal(m.localToWorld(V(-0.095, -0.08, 0.01))));
    const gone1 = flyers[0].getWorldPosition(V(0, 0, 0)).dot(n) > U.d.value ? 1 : 0;
    held = still ? gone1 : held + (gone1 - held) * (1 - Math.exp(-dt * 6));
    grip.lerpVectors(hand[0], hand[1], held);
    const top = V(kite.position.x - 1.5, kite.position.y - 0.5, -1); // where the drawing's own string ends
    const slack = top
      .clone()
      .lerp(grip, 0.45)
      .add(V(0, -0.35 - 0.1 * Math.sin(t * 1.3), 0));
    line.geometry.setFromPoints(new T.QuadraticBezierCurve3(top, slack, grip).getPoints(16));
    sun.shadow.camera.up.set(0, 1, 0).applyQuaternion(house.quaternion);
    sun.shadow.updateMatrices(sun);
    r.setRenderTarget(rt);
    r.render(scene, cam);
    outline();
    r.setRenderTarget(null);
    r.render(ps, pc);
  };
  await pack.ready();
  slider.addEventListener("input", () => stage.classList.toggle("is-sliced", slider.value > 0.5));
  run({
    stage,
    renderer: r,
    resize: size,
    frame,
    lighter: (step) => {
      shadowEvery = step === 1 ? 3 : 6;
      if (step === 2)
        near.slice(3).forEach((g) => {
          g.visible = false;
        });
    },
  });
  stage.append(r.domElement);
}
