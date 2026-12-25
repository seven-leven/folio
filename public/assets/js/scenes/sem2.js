/**
 * Semester 2, Blue Canvas: a pen drawing that draws itself, then lives. The hatches are drawn here, by
 * sem2-pen.js: one kind of stroke for each material. Metres; y up; the cut faces +z.
 * The pack is made with tools/scenes/pack-pen.py (see the README there).
 */
import * as T from "three";
import { M, SHEET, U, mark, sheetFrag } from "./sem2-pen.js";
import { COLS, LAYERS, bar, box, dress, footings, hexa, joint, skylight, strip } from "./sem2-parts.js";
import { CRAYON, FR, KIDS, ROW, art, park, people, scroll } from "./sem2-draw.js";
import { FLIGHTS, DOOR, LOUVRE, WIN, rails, solar, stairs, windows } from "./sem2-envelope.js";
import { nodes } from "./sem2-nodes.js";
import { first } from "./sem2-first.js";
import { ROUTES, floors } from "./sem2-structure.js";
import { PATH, ZONES, at, folk, furnish, upstairs } from "./sem2-life.js";
import { loadModel } from "./sem2-model.js";
import { reduceMotion, run } from "./stage.js";

export async function start({ stage, slider, say: tell, label, note, night, play: go, bar: bar_ }) {
  const calm = reduceMotion,
    asked = new URLSearchParams(location.search).get("3d");
  const rhino = await loadModel(new URL("../../projects/sem2/scene.pack", import.meta.url), tell);
  const R = new T.WebGLRenderer({ antialias: false }),
    S = new T.Scene(),
    cam = new T.PerspectiveCamera(28, 1, 0.5, 500);
  const el = R.domElement;
  el.className = "model-viewer__canvas";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  el.style.touchAction = "pan-y"; // a finger still scrolls the page
  const ease = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
  U.uHole.value = FLIGHTS.map((f) => new T.Vector4(...f.c, f.r, f.from));
  U.uWinA.value = new T.Vector4(WIN.s0, WIN.s1, WIN.y0, WIN.y1);
  U.uDoor.value = new T.Vector4(...DOOR);
  U.uWinB.value = new T.Vector4(LOUVRE.s0, LOUVRE.s1, LOUVRE.y0, LOUVRE.y1);
  U.uPath.value = PATH.getSpacedPoints(24).map((p) => new T.Vector2(p.x, p.z));
  const G = {},
    group = (k, o = S) => {
      G[k] = new T.Group();
      G[k].userData.m = [];
      o.add(G[k]);
      return G[k];
    };
  const add = (g, mat, geos, o = {}) => {
    const m = mark(mat, o);
    G[g].userData.m.push(m);
    for (const x of [geos].flat()) {
      const k = new T.Mesh(x, m);
      k.frustumCulled = false;
      k.userData.shade = o.shade !== false;
      G[g].add(k);
    }
    return m;
  };
  const show = (g, v) => {
    G[g].visible = v > 0;
    G[g].userData.m.forEach((m) => (m.uniforms.uShow.value = v));
  };
  // one mesh out of many small ones
  const join = (list) => {
    const g = new T.BufferGeometry();
    for (const [k, n] of [
      ["position", 3],
      ["normal", 3],
      ["q", 2],
      ["uv", 2],
      ["id", 1],
      ["rng", 4],
      ["rnx", 2],
    ]) {
      const a = new Float32Array(list.reduce((s, x) => s + x.attributes[k].array.length, 0));
      let i = 0;
      for (const x of list) {
        a.set(x.attributes[k].array, i);
        i += x.attributes[k].array.length;
      }
      g.setAttribute(k, new T.BufferAttribute(a, n));
    }
    return g;
  };
  const tex = (c) => {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.NoColorSpace;
    t.anisotropy = 4;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  };

  // the Rhino model, turned so the stair is at the back of the cut
  group("ground");
  add("ground", M.grass, dress(new T.CircleGeometry(330, 96).rotateX(-Math.PI / 2)), { shade: false });
  group("under");
  group("soil");
  add("soil", M.soil, box(28, 3.9, 28, 0, -1.955, 0), { prio: 1, shade: false });
  {
    let y = -0.004;
    const th = [0.055, 0.075, 0.014, 0.25],
      ms = [M.terrazzo, M.screed, M.membrane, M.gravel];
    th.forEach((t, i) => {
      add("soil", ms[i], hexa(6.46, y - t, y - 0.0005, Math.PI / 6), { prio: 2 + i, shade: false });
      y -= t;
    });
  }
  {
    const f = footings(),
      walls = [];
    for (let i = 0; i < 6; i++)
      for (const e of [-1, 1]) {
        const a = at(i, e * 0.05, 6.25),
          b = at(i, e * 1.78, 5.32),
          c = at(i, e * 1.78, 4.35);
        walls.push(
          strip(a[0], a[1], b[0], b[1]),
          strip(b[0], b[1], c[0], c[1]),
          bar([a[0], -0.24, a[1]], [b[0], -0.24, b[1]], 0.15, 0.48, [0, 1, 0]),
          bar([b[0], -0.24, b[1]], [c[0], -0.24, c[1]], 0.15, 0.48, [0, 1, 0]),
        );
      }
    add("under", M.gravel, join(f.bed), { prio: 11, shade: false });
    add("under", M.concrete, join([...f.conc, ...walls]), { prio: 12, shade: false });
    add("under", M.steel, join([...f.steel, ...COLS.map(([x, z]) => box(0.1, 0.2, 0.1, x, -0.06, z))]), {
      prio: 16,
      shade: false,
    });
  }
  // massing, as the form diagram grows it
  const mass = [
    [0, 3],
    [3, 6.2],
    [6.2, 9.4],
  ].map(([a, b], i) => {
    group("mass" + i);
    add("mass" + i, M.mass, hexa(6.5, 0, b - a, Math.PI / 6), { lo: a, hi: b });
    G["mass" + i].userData.y = a;
    return G["mass" + i];
  });
  group("floors");
  add(
    "floors",
    M.slab,
    rhino("slab", (y) => y < 9),
    { hole: 1, lo: 2, hi: 7 },
  );
  group("roof");
  add(
    "roof",
    M.slab,
    rhino("slab", (y) => y > 9),
    { lo: 9.2, hi: 9.5 },
  );
  group("pier");
  add("pier", M.plaster, rhino("pier"), { lo: 0, hi: 3 });
  group("upper");
  add("upper", M.plaster, rhino("upper"), { win: 1, lo: 6.3, hi: 9.3 });
  group("frame");
  add("frame", M.timber, rhino("frame"), { lo: 0, hi: 9.4 });
  group("stair");
  {
    const k = stairs(),
      o = { lo: 0, hi: 7.4 };
    add("stair", M.steel, join(k.steel), { ...o, edge: 0.8 });
    add("stair", M.timber, join(k.wood), o);
    add("stair", M.steel, join(k.rail), { ...o, edge: 0.5 });
    add("stair", M.steel, join(k.hand), { ...o, edge: 0.5 });
  }
  let starM, spokeM, ringM;
  {
    const f = floors();
    group("beams");
    add("beams", M.steel, join([...f.steel1, ...f.steel2, ...f.roof]), { lo: 2.7, hi: 9.3, edge: 0.8 });
    add("beams", M.timber, join([...f.wood1, ...f.wood2, ...f.woodR]), { lo: 2.7, hi: 9.3, edge: 0.6 });
    add("beams", M.slab, join(f.rims), { lo: 2.7, hi: 9.3 });
    ringM = add("beams", M.steel, join(f.ring), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    starM = add("beams", M.steel, join(f.star), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    spokeM = add("beams", M.steel, join(f.spokes), { lo: 2.7, hi: 9.3, col: 0x9cc9ea });
    group("ties");
    add("ties", M.flash, join(f.ties), { lo: 5.9, hi: 9.3 });
  }
  group("rail");
  {
    const k = rails(),
      o = { lo: 3.1, hi: 7.5 };
    add("rail", M.steel, join(k.steel), { ...o, edge: 0.7 });
    add("rail", M.flash, join(k.fix), { ...o, edge: 0.4 });
    add("rail", M.glass, k.glass, { ...o, prio: -1, shade: false });
  }
  {
    const k = windows(),
      o = { lo: 6.3, hi: 9.3 };
    add("upper", M.steel, join(k.steel), { ...o, edge: 0.7 });
    add("upper", M.plaster, join(k.wall), o);
    add("upper", M.art, join([...k.white, ...k.bath]), { ...o, edge: 0.8 });
    add("upper", M.timber, join(k.wood), o);
    add("upper", M.glass, k.glass, { ...o, prio: -1, shade: false });
  }
  {
    const k = solar();
    group("solar");
    add("solar", M.solar, join(k.panel), { lo: 9.4, hi: 10.2, col: 0x7fa9cf, warm: 0.75 });
    add("solar", M.steel, join(k.steel), { lo: 9.4, hi: 10.2, edge: 0.5 });
  }
  group("pod");
  add("pod", M.slat, rhino("pod"), { lo: 3.1, hi: 5.5 });
  {
    const k = skylight();
    group("sky");
    add("sky", M.timber, join(k.timber), { lo: 9, hi: 10.5 });
    add("sky", M.steel, join([...k.steel, ...k.fix]), { lo: 9, hi: 10.5 });
    add("sky", M.flash, join(k.flash), { lo: 9, hi: 10.5 });
    group("pane");
    add("pane", M.glass, k.glass, { prio: -1, lo: 9.6, hi: 10.5, shade: false });
  }
  const NODE = U.uNode.value;
  {
    const k = joint([NODE.x, NODE.y, NODE.z]);
    group("joint");
    add("joint", M.steel, join(k.steel));
    add("joint", M.flash, join(k.plate));
    add("joint", M.membrane, join(k.duct));
  }
  {
    const k = nodes(),
      o = { lo: 0, hi: 9.6 };
    group("node");
    group("node0");
    add("node", M.steel, join(k.shoes), { ...o, edge: 0.7 });
    add("node", M.flash, join(k.plates), { ...o, edge: 0.8 });
    add("beams", M.flash, join(k.floor), { lo: 2.7, hi: 9.3, edge: 0.7 });
    add("node0", M.steel, join(k.front.shoes), { ...o, edge: 0.7 });
    add("node0", M.flash, join(k.front.plates), { ...o, edge: 0.8 });
  }
  // the floor, lifted out in front and pulled apart
  const SAMPLE = [0.7, 8.9];
  group("sample");
  const lifts = LAYERS.map(([k, t]) => {
    const g = new T.Group();
    G.sample.add(g);
    const m = mark(M[k]);
    G.sample.userData.m.push(m);
    const x = new T.Mesh(box(2.3, t, 1.6), m);
    x.frustumCulled = false;
    x.userData.shade = true;
    g.add(x);
    g.position.set(SAMPLE[0], 0, SAMPLE[1]);
    return g;
  });
  // furniture, pots and pictures
  const F = furnish(),
    Up = upstairs();
  group("things");
  add("things", M.art, join(F.white), { edge: 0.8 });
  add("things", M.timber, join(F.wood), { lo: 0, hi: 3, edge: 0.6 });
  add("things", M.art, join(Up.white), { edge: 0.8 });
  add("things", M.timber, join(Up.wood));
  add("things", M.steel, join(F.steel), { edge: 0.5 });
  add("things", M.glass, F.glass, { prio: -1, shade: false });
  F.pots.forEach(
    (p, i) => p.length && add("things", M.plaster, join(p), { col: new T.Color(CRAYON[i]).getHex(), warm: 0.92 }),
  );
  const artT = tex(art()),
    scrollT = tex(scroll()),
    plane = (w, h, m4, uvf) => {
      const g = new T.PlaneGeometry(w, h).toNonIndexed();
      if (uvf) {
        const u = g.attributes.uv;
        for (let i = 0; i < u.count; i++) u.setXY(i, ...uvf(u.getX(i), u.getY(i)));
      }
      return dress(g.applyMatrix4(m4));
    },
    nA = 8;
  const cellUV = (k, f) => (u, v) => [(f + u) / FR, 1 - (k + 1 - v) / nA],
    E4 = (x, y, z, rx, ry, rz) =>
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
        new T.Vector3(1, 1, 1),
      );
  add(
    "things",
    M.art,
    join(
      F.sheets.map((s) =>
        s.flat !== undefined
          ? plane(s.w, s.h, E4(...s.p, -Math.PI / 2, -s.flat - Math.PI / 2, 0), cellUV(s.k, FR - 1))
          : plane(s.w, s.h, E4(...s.p, 0, s.a, s.tilt), cellUV(s.k, FR - 1)),
      ),
    ),
    { pic: artT, shade: false },
  );
  const live = F.easels.map((e, i) => ({
    m: add("things", M.art, plane(e.w, e.h, E4(...e.p, -0.16, e.a, 0)), { pic: artT }),
    k: [2, 5, 0][i],
    off: i * 0.31,
    tempo: 0.075,
  }));
  const floorArt = add("things", M.art, plane(3.6, 0.79, E4(1.85, 0.012, 2.62, -Math.PI / 2, 0.16, 0)), {
    pic: scrollT,
    shade: false,
  });
  {
    const x = -3.3,
      z = -2.25,
      a = 0.97;
    add("things", M.art, [box(1.25, 1.5, 0.05, x, 1.25, z, a)], { col: 0xb9dbf1, warm: 0.85 });
    add(
      "things",
      M.timber,
      join([
        bar([x - 0.45, 0, z + 0.55], [x - 0.3, 1.7, z + 0.4], 0.05, 0.05),
        bar([x + 0.45, 0, z - 0.55], [x + 0.3, 1.7, z - 0.4], 0.05, 0.05),
        bar([x - 0.45, 0, z - 0.4], [x - 0.1, 1.6, z - 0.1], 0.05, 0.05),
      ]),
    );
  }
  // a mobile of folded paper birds, hung in the void where the light comes down
  const mobile = [],
    mob = new T.Group();
  G.things.add(mob);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = 0.55 + 1.75 * Math.sqrt(i / 15),
      y = 3.3 + ((i * 0.53) % 1.9),
      g = new T.Group();
    g.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.85 - 0.1);
    mob.add(g);
    const m = mark(M.plaster, { col: new T.Color(CRAYON[i % 6]).getHex(), warm: 0.92 }),
      th = mark(M.membrane, { edge: 0.3 });
    G.things.userData.m.push(m, th);
    const wing = (s) => {
        const w = new T.BufferGeometry().setFromPoints(
          [
            [0, 0, 0.16],
            [0, 0, -0.14],
            [s * 0.23, 0.06, -0.05],
          ].map((p) => new T.Vector3(...p)),
        );
        w.computeVertexNormals();
        return new T.Mesh(dress(w), m);
      },
      wl = wing(1),
      wr = wing(-1),
      t = new T.Mesh(box(0.008, 6.15 - y, 0.008, 0, (6.15 - y) / 2, 0), th);
    for (const o of [wl, wr, t]) {
      o.frustumCulled = false;
      g.add(o);
    }
    mobile.push({ g, wl, wr, i });
  }
  const W1 = first();
  add("things", M.art, join(W1.white), { edge: 0.8 });
  add("things", M.timber, join(W1.wood));
  add("things", M.steel, join(W1.steel), { edge: 0.6 });
  add("things", M.art, join(W1.canvas), { col: 0xb9dbf1, warm: 0.85 });
  // people, trees, clouds: flat drawings that turn to face you
  const manT = tex(people()),
    parkT = tex(park()),
    quad = dress(new T.PlaneGeometry(1, 1).translate(0, 0.465, 0)),
    CR = 1 / (KIDS * 2),
    men = folk(F.benches);
  group("men");
  group("park");
  group("clouds");
  for (const p of men) {
    p.mat = mark(M.sprite, { pic: manT });
    G.men.userData.m.push(p.mat);
    p.o = new T.Mesh(quad, p.mat);
    p.o.scale.setScalar(p.h * 1.22);
    p.o.frustumCulled = false;
    G.men.add(p.o);
    p.row = ROW[p.pose] + (p.kid ? KIDS : 0);
    p.at = new T.Vector3(p.x, p.y, p.z);
    p.face = new T.Vector3(p.x, 0, p.z).multiplyScalar(
      ["wave", "phone", "bench", "clap", "prone", "jump"].includes(p.pose) && p.y < 1 ? -1 : 1,
    );
    if (p.to) p.face.set(p.to[0] - p.x, 0, p.to[1] - p.z);
  }
  const trees = [],
    treeQ = dress(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0));
  [
    [-14, -9, 0, 8.5],
    [-19, -3, 1, 9.5],
    [-10, -16, 2, 9],
    [-3, -19, 0, 10],
    [6, -18, 3, 9.5],
    [12, -13, 1, 9],
    [18, -10, 2, 10],
    [20, 0, 0, 8.5],
    [21, 6, 3, 8],
    [-17, 7, 3, 9],
    [-23, -13, 1, 11],
    [25, -18, 0, 11],
    [0, -27, 1, 11],
    [-14, -25, 3, 11],
    [13, -26, 2, 12],
    [-24, 4, 2, 9],
  ].forEach(([x, z, k, h], i) => {
    const m = mark(M.sprite, { pic: parkT, cell: [k, 0, 1 / 6, 1] });
    G.park.userData.m.push(m);
    const o = new T.Mesh(treeQ, m);
    o.position.set(x, 0, z);
    o.scale.set(h * (i % 2 ? -1 : 1), h, h);
    o.frustumCulled = false;
    G.park.add(o);
    trees.push({ o, i });
  });
  const plants = W1.plants.map((p, i) => {
    const m = mark(M.sprite, { pic: parkT, cell: [i % 3, 0, 1 / 6, 1] });
    G.things.userData.m.push(m);
    const o = new T.Mesh(treeQ, m);
    o.position.set(...p);
    o.scale.set(1.25 * (i % 2 ? -1 : 1), 1.25, 1);
    o.frustumCulled = false;
    G.things.add(o);
    return o;
  });
  const clouds = [...Array(7)].map((_, i) => {
    const m = mark(M.sprite, { pic: parkT, cell: [4 + (i % 2), 0, 1 / 6, 1] });
    G.clouds.userData.m.push(m);
    const o = new T.Mesh(treeQ, m);
    o.scale.setScalar(20 + (i % 3) * 7);
    o.frustumCulled = false;
    G.clouds.add(o);
    return { o, a: i * 0.9, y: 17 + ((i * 7) % 5) * 5 };
  });
  // the kite, and its string
  const kite = new T.Group();
  G.men.add(kite);
  {
    const m = [mark(M.plaster, { col: 0xe5483a, warm: 0.92 }), mark(M.plaster, { col: 0xf6b524, warm: 0.92 })];
    [
      [
        [0, 0.7],
        [0.45, 0],
        [0, 0],
      ],
      [
        [0, 0.7],
        [-0.45, 0],
        [0, 0],
      ],
      [
        [0, 0],
        [0.45, 0],
        [0, -0.8],
      ],
      [
        [0, 0],
        [-0.45, 0],
        [0, -0.8],
      ],
    ].forEach((p, i) => {
      const g = new T.BufferGeometry().setFromPoints(p.map(([a, b]) => new T.Vector3(a, b, 0)));
      g.computeVertexNormals();
      const o = new T.Mesh(dress(g), m[i === 0 || i === 3 ? 0 : 1]);
      o.frustumCulled = false;
      kite.add(o);
    });
    G.men.userData.m.push(...m);
  }
  const lineM = mark(M.membrane, { edge: 0.3 });
  G.men.userData.m.push(lineM);
  const string = new T.Mesh(box(1, 1, 1), lineM);
  string.frustumCulled = false;
  G.men.add(string);

  // arrows that carry the weight down to the ground
  group("loads");
  const loadM = mark(M.plaster, { col: 0x2f5cc0, warm: 0.95, edge: 0.5 }),
    coneQ = dress(new T.ConeGeometry(0.13, 0.36, 7)),
    loads = [];
  ROUTES.forEach((r, k) => {
    const len = [0];
    for (let i = 1; i < r.length; i++) len.push(len[i - 1] + r[i].distanceTo(r[i - 1]));
    for (let i = 0; i < 11; i++) {
      const o = new T.Mesh(coneQ, loadM);
      o.frustumCulled = false;
      G.loads.add(o);
      loads.push({ o, r, len, off: i / 11, k });
    }
  });
  // targets: three pictures at once, then the sheet of paper
  const size = new T.Vector2(),
    tgt = new T.WebGLRenderTarget(4, 4, {
      count: 3,
      type: T.HalfFloatType,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
  tgt.depthTexture = new T.DepthTexture(4, 4, T.FloatType);
  tgt.textures[0].minFilter = tgt.textures[0].magFilter = T.LinearFilter;
  SHEET.uA.value = tgt.textures[0];
  SHEET.uB.value = tgt.textures[1];
  SHEET.uC.value = tgt.textures[2];
  SHEET.uPaint.value = new T.DataTexture(new Uint8Array(4), 1, 1);
  SHEET.uPaint.value.needsUpdate = true;
  const paper = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  {
    const m = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        glslVersion: T.GLSL3,
        uniforms: SHEET,
        vertexShader: "out vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: sheetFrag,
        depthTest: false,
      }),
    );
    m.frustumCulled = false;
    paper.add(m);
  }
  const shade = new T.WebGLRenderTarget(2048, 2048);
  shade.depthTexture = new T.DepthTexture(2048, 2048, T.FloatType);
  shade.depthTexture.minFilter = shade.depthTexture.magFilter = T.NearestFilter;
  const sun = new T.OrthographicCamera(-11, 11, 13, -9, 1, 60);
  sun.position
    .copy(U.uSun.value)
    .multiplyScalar(30)
    .add(new T.Vector3(0, 3, 0));
  sun.lookAt(0, 3, 0);
  sun.updateMatrixWorld();
  U.uShade.value = shade.depthTexture;
  U.uShadeM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
  const plain = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const cutZ = new T.Plane(new T.Vector3(0, 0, -1), 99),
    cutY = new T.Plane(new T.Vector3(0, -1, 0), 99);
  const castShade = () => {
    const hid = [];
    S.traverse((o) => {
      if (o.isMesh && !o.userData.shade && o.visible) {
        o.visible = false;
        hid.push(o);
      }
    });
    S.overrideMaterial = plain;
    R.clippingPlanes = [cutZ, cutY];
    R.setRenderTarget(shade);
    R.clear();
    R.render(S, sun);
    R.setRenderTarget(null);
    R.clippingPlanes = [];
    S.overrideMaterial = null;
    hid.forEach((o) => (o.visible = true));
  };

  // where to look: target, distance, turn, height of eye, cut, top, tags
  const pol3 = (d, r, y) => [Math.cos((d * Math.PI) / 180) * r, y, Math.sin((d * Math.PI) / 180) * r];
  const VIEWS = {
    whole: {
      name: "Blue Canvas",
      t: [0, 4.3, 0],
      d: 34,
      yaw: 0.42,
      el: 0.12,
      note: "Blue Canvas: a place where children make art",
    },
    workshop: {
      name: "Floor plans",
      sub: "Ground floor",
      t: [0, 0.2, 0.2],
      d: 27,
      yaw: 0.3,
      el: 0.86,
      top: 1.72,
      note: "Ground floor: a bay for each kind of art, with the park path running through",
      tags: ZONES.map(([n, i, s, d]) => [n, [...at(i, s, d + 1.6)].toSpliced(1, 0, 1.7)]).concat([
        ["Classroom", [-1.1, 0.6, -0.9]],
        ["Floor painting", [1.9, 0.05, 2.6]],
        ["Glass wall, card-access door", [2.0, 1.6, -2.15]],
        ["Lobby entrance", [3.1, 1.5, -5.3]],
        ["Park path", [-5.9, 0, 8.6]],
        ["Benches for parents", [8.9, 0.5, 3.2]],
      ]),
    },
    studio: {
      name: "Inside",
      sub: "Classroom",
      t: [-1.0, 1.15, -1.7],
      d: 11.5,
      yaw: 0.2,
      el: 0.24,
      cut: 2.2,
      note: "The classroom: the artist teaches at the blue canvas, with the stair kept behind a glass wall",
    },
    loft: {
      in: "studio",
      sub: "Work floor",
      t: [0, 4.0, 1.4],
      d: 12.5,
      yaw: 0.02,
      el: 0.3,
      cut: 5.1,
      note: "The work floor: artists make, meet over coffee and look down on the children",
      tags: [],
    },
    living: {
      in: "studio",
      sub: "Living room",
      t: [0.1, 7.3, -1],
      d: 8.6,
      yaw: 0.12,
      el: 0.24,
      cut: 1.0,
      note: "The artists' living room, with every bedroom door opening onto it",
      tags: [],
    },
    section: {
      name: "Section",
      t: [0, 3.35, 0],
      d: 34,
      yaw: 0,
      el: 0.035,
      cut: 0,
      step: 3.2,
      note: "Section: children below, artists' pods in the middle, artists' homes on top",
      tags: [
        ["Classroom", [-0.6, 0.9, 0]],
        ["Glass wall", [2.6, 1.9, -1.8]],
        ["Artists' pods", [-6.6, 5.6, 0]],
        ["Artists' homes", [-3.6, 8.9, 0]],
        ["Skylight", [0.6, 10.2, 0]],
        ["Solar panels", [3.4, 9.95, -1.5]],
        ["Footing, cut at the column line", [5.9, -0.95, 0]],
        ["Groundwater level", [-8, -1.5, 0]],
      ],
    },
    structure: {
      name: "Structure",
      sub: "Whole frame",
      t: [0, 4.4, 0],
      d: 32,
      yaw: 0.36,
      el: 0.3,
      bare: 1,
      note: "Structure: blue arrows follow the weight from the second floor to the ground",
      tags: [
        ["Skylight ring", [-1.2, 9.25, 1.2]],
        ["Roof beam", pol3(90, 4.4, 9.25)],
        ["Hanging tie", pol3(30, 3.25, 8.1)],
        ["Beams meeting at the centre", pol3(60, 5.2, 6)],
        ["Diagonal frame", pol3(75, 6.95, 4.7)],
        ["Star beams", pol3(52, 4.6, 2.85)],
        ["Column", pol3(30, 6.4, 1.5)],
        ["Pad footing", pol3(30, 6.7, -1)],
      ],
    },
    ring: {
      in: "structure",
      sub: "Roof",
      t: [0, 9.2, 0.2],
      d: 27,
      yaw: 0,
      el: 1.05,
      bare: 1,
      peel: 1,
      low: 8.9,
      raise: 1.5,
      note: "Roof: every beam stops at a steel ring, so nothing crosses under the skylight",
      tags: [
        ["Steel ring round the skylight", [1.4, 9.25, 1.15]],
        ["Roof beam", pol3(150, 4.6, 9.25)],
        ["Skylight, lifted off", [0.3, 11.3, 1.2]],
        ["Tie down to the second floor", pol3(30, 3.25, 9.1)],
        ["Timber joists", pol3(105, 4.2, 9.25)],
      ],
    },
    star: {
      in: "structure",
      sub: "First floor",
      t: [0, 2.6, 0.3],
      d: 30,
      yaw: 0,
      el: 1.12,
      bare: 1,
      peel: 1,
      top: 3.32,
      note: "First floor: a six-pointed star of beams from column to column. Its middle is the void",
      tags: [
        ["Star beam, column to column", pol3(105, 4.6, 3)],
        ["Void", [0, 3, 0]],
        ["Stair opening", [0.07, 3, -4.6]],
        ["Void corner held by the bay walls", pol3(0, 3.85, 3)],
        ["Column at each point", pol3(150, 6.45, 3)],
        ["Timber joists", pol3(42, 5.6, 3)],
      ],
    },
    centre: {
      in: "structure",
      sub: "Second floor",
      t: [0, 5.8, 0.3],
      d: 30,
      yaw: 0,
      el: 1.12,
      bare: 1,
      peel: 1,
      top: 6.55,
      low: 5.7,
      note: "Second floor: beams from every corner and column line meet at the centre",
      tags: [
        ["Beams meet here", [0, 6.1, 0]],
        ["Hanging tie from the roof", pol3(30, 3.25, 6.4)],
        ["Stair opening", pol3(-60, 4.6, 6)],
        ["Frame corner", pol3(0, 7.45, 6.3)],
        ["Timber joists", pol3(105, 4.8, 6)],
      ],
    },
    skylight: {
      name: "Details",
      sub: "Skylight",
      t: [0, 9.75, 0],
      d: 9.5,
      yaw: 0.5,
      el: 0.5,
      note: "Skylight over the living room, in the roof's hexagon opening",
      tags: [
        ["Glazing", [0.2, 10.15, 1.1]],
        ["Steel glazing bar and capping", [1.45, 9.98, 0.62]],
        ["Bolted cleat", [1.52, 9.55, 0.95]],
        ["Timber curb", [-0.6, 9.62, 1.52]],
        ["Flashing", [-1.3, 9.47, 1.45]],
        ["Crown plate", [0, 10.42, 0.1]],
      ],
    },
    work: {
      in: "workshop",
      sub: "First floor",
      t: [0, 3.3, 1.1],
      d: 32,
      yaw: 0,
      el: 1.02,
      top: 4.86,
      note: "First floor: work pods at the corners, supplies and coffee round the void, a clear loop between",
      tags: [
        ["Work pod", pol3(118, 6.1, 4.2)],
        ["Coffee and pastries", pol3(27, 3.8, 4.1)],
        ["Supplies", pol3(90, 3.7, 4.1)],
        ["Models and books", pol3(152, 3.7, 4.1)],
        ["Plan chest and printer", pol3(-150, 3.7, 4.1)],
        ["Shared table", pol3(-25, 5.4, 3.9)],
        ["Walking loop", pol3(62, 4.7, 3.2)],
        ["Void to the classroom", [0, 3.2, 0]],
        ["Stairs", pol3(-62, 4.4, 3.9)],
      ],
    },
    homes: {
      in: "workshop",
      sub: "Second floor",
      t: [0, 6.4, 1.1],
      d: 32,
      yaw: 0,
      el: 1.02,
      top: 8.05,
      note: "Second floor: five artists' rooms and the stair lobby open off one living room",
      tags: [
        ["Living and dining", [0.2, 6.4, 1.1]],
        ["Kitchen counter", pol3(-66, 2.35, 7.25)],
        ...[0, 60, 120, 180, 240].map((a) => ["Bedroom", pol3(a - 14, 4.9, 6.5)]),
        ["Bathroom", pol3(27, 4.9, 6.5)],
        ["Lobby and stair", pol3(-58, 5.3, 7.2)],
        ["Glass balcony", pol3(120, 6.9, 7.2)],
      ],
    },
    solar: {
      in: "skylight",
      sub: "Solar panels",
      t: [0.4, 9.7, 1.2],
      d: 15,
      yaw: 0.42,
      el: 0.4,
      note: "Solar panels in tilted rows on posts, kept clear of the skylight",
      tags: [
        ["Solar panel", [-0.8, 9.95, 2.95]],
        ["Steel post and base plate", [1.35, 9.6, 4.8]],
        ["Rail under the panels", [2.1, 9.72, 3.4]],
        ["Skylight", [0.5, 10.1, 0.6]],
      ],
    },
    stairs: {
      in: "skylight",
      sub: "Stairs",
      t: [0.7, 3.1, -4],
      d: 12.5,
      yaw: 0.35,
      el: 0.16,
      cut: -2.75,
      note: "Stairs: timber treads on a steel frame, railed on both sides",
      tags: [
        ["Timber tread", [0.5, 0.95, -3.55]],
        ["Steel stringer", [-1.3, 1.8, -4.1]],
        ["Centre post", [0.075, 2.2, -4.365]],
        ["Railing, both sides", [-0.8, 3.3, -3.2]],
        ["Landing", [1.1, 3.17, -3.6]],
        ["Glass railing round the opening", [-1.5, 4.0, -4.7]],
      ],
    },
    railing: {
      in: "skylight",
      sub: "Railing",
      t: [5.2, 3.75, 3.3],
      d: 5.4,
      yaw: 1.2,
      el: 0.24,
      note: "Railing: glass panels standing in a steel channel, bolted to the floor",
      tags: [
        ["Steel handrail", [5.77, 4.25, 2.41]],
        ["Laminated glass", [5.12, 3.8, 3.53]],
        ["Steel channel", [4.77, 3.22, 4.14]],
        ["Bolts", [5.52, 3.22, 2.84]],
      ],
    },
    corner: {
      in: "skylight",
      sub: "Frame corner",
      t: [3.62, 6.25, 6.3],
      d: 5.2,
      yaw: 0.56,
      el: 0.06,
      note: "Frame corner: every timber ends in a steel shoe, clamped between folded plates",
      tags: [
        ["Folded steel plate", [3.35, 6.55, 6.62]],
        ["Steel shoe", [3.1, 5.8, 6.6]],
        ["Timber member", [2.6, 7.2, 6.55]],
        ["Bolts", [3.2, 6.32, 6.64]],
        ["Corner pin", [3.71, 6.6, 6.42]],
      ],
    },
    hub: {
      in: "skylight",
      sub: "Beam hub",
      t: [0, 5.95, 0],
      d: 5.4,
      yaw: 0.3,
      el: -0.42,
      note: "Beam hub: twelve floor beams bolted between two round plates at the centre",
      tags: [
        ["Round plate", [0.1, 5.82, 0.35]],
        ["Floor beam", [1.2, 5.88, 0.7]],
        ["Timber joists", [-1.3, 5.95, 0.9]],
      ],
    },
    trim: {
      in: "skylight",
      sub: "Skylight cut",
      t: [0, 9.55, 0],
      d: 7.2,
      yaw: 0.16,
      el: 0.02,
      cut: 0,
      note: "Cut through the skylight: trimmers round the opening, curb, flashing and glass",
      tags: [
        ["Trimmer beam", [-1.48, 9.18, 0]],
        ["Roof slab", [-2.4, 9.38, 0]],
        ["Timber curb", [1.45, 9.62, 0]],
        ["Glazing", [0.75, 10.18, 0]],
        ["Flashing", [1.72, 9.47, 0]],
      ],
    },
    joint: {
      in: "skylight",
      sub: "Frame joint",
      t: [0, 3.02, 6.5],
      d: 4.1,
      yaw: 0.3,
      el: 0.1,
      open: 1,
      note: "Frame joint: the timber casing slides back to show the steel",
      tags: [
        ["Custom connection plate", [0.02, 3.03, 6.61]],
        ["Steel section", [0.5, 3.47, 6.55]],
        ["Timber casing", [-0.85, 3.77, 6.55]],
        ["Services duct", [0.03, 2.5, 6.55]],
        ["Bolts", [-0.33, 3.02, 6.62]],
      ],
    },
    floor: {
      in: "skylight",
      sub: "Flooring",
      t: [0.7, 1.05, 8.9],
      d: 7.4,
      yaw: 0.45,
      el: 0.32,
      lift: 1,
      note: "Ground floor build-up, pulled apart",
    },
    footing: {
      in: "skylight",
      sub: "Footing",
      t: [3.9, -1.05, 3.2],
      d: 9.6,
      yaw: -0.16,
      el: 0.07,
      cut: 3.2,
      note: "Footings on compacted fill and coral sand, kept above the groundwater",
      tags: [
        ["Pad footing", [5.4, -1.0, 3.2]],
        ["Base plate and bolts", [5.68, -0.16, 3.2]],
        ["Timber-cased steel column", [5.6, 0.75, 3.2]],
        ["Strip footing", [4.2, -0.62, 3.2]],
        ["Floor layers", [2.4, -0.2, 3.2]],
        ["Stone bed and blinding", [4.9, -1.27, 3.2]],
        ["Topsoil", [7.4, -0.18, 3.2]],
        ["Compacted fill", [7.4, -0.65, 3.2]],
        ["Coral sand", [7.4, -1.2, 3.2]],
        ["Groundwater level", [2.2, -1.5, 3.2]],
        ["Coral rubble", [2.2, -2.25, 3.2]],
        ["Coral rock", [2.2, -2.85, 3.2]],
      ],
    },
  };
  let view = "whole",
    yaw = 0,
    pitch = 0,
    zoom = 1,
    spin = 0;
  const cur = {
    t: new T.Vector3(0, 4.3, 0),
    d: 31,
    yaw: 0.42,
    el: 0.13,
    cut: 16,
    top: 11.5,
    open: 0,
    lift: 0,
    bare: 0,
    peel: 0,
    low: -9,
    raise: 0,
    step: 0,
  };
  // the views' two rows of buttons go above the page's own bar
  const rowOf = (name) => {
    const row = document.createElement("div");
    row.className = "model-viewer__row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", name);
    bar_.before(row);
    return row;
  };
  const viewRow = rowOf("Views"),
    subRow = rowOf("Closer views"),
    over = document.createElement("div"),
    legend = document.createElement("ol");
  over.className = "model-viewer__tags";
  over.setAttribute("aria-hidden", "true");
  legend.className = "model-viewer__key";
  note.after(legend);
  const button = (text, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.dataset.k = k;
    b.addEventListener("click", () => pick(k));
    return b;
  };
  const pick = (k) => {
    view = k;
    yaw = pitch = 0;
    zoom = 1;
    const top = VIEWS[k].in ?? k;
    for (const b of viewRow.children) b.setAttribute("aria-pressed", String(b.dataset.k === top));
    const subs = VIEWS[top].sub ? Object.entries(VIEWS).filter(([q, v]) => q === top || v.in === top) : [];
    if (subRow.dataset.of !== top) {
      subRow.dataset.of = top;
      subRow.replaceChildren(...subs.map(([q, v]) => button(v.sub, q)));
    }
    subRow.hidden = !subs.length;
    for (const b of subRow.children) b.setAttribute("aria-pressed", String(b.dataset.k === k));
    if (k !== "whole" && +slider.value < 0.98) {
      play(false);
      slider.value = 1;
    }
    tag();
  };
  for (const [k, v] of Object.entries(VIEWS)) if (!v.in) viewRow.append(button(v.name, k));
  let tags = [];
  const tag = () => {
    const list =
      view === "floor"
        ? LAYERS.map(([, , n, sub], k) => ({ n, sub, k, p: new T.Vector3() }))
        : (VIEWS[view].tags ?? []).map(([n, p]) => ({ n, p: new T.Vector3(...p) }));
    over.replaceChildren();
    legend.replaceChildren();
    tags = list.map((g, at) => {
      const b = document.createElement("b"),
        i = document.createElement("i"),
        num = document.createElement("span"),
        words = document.createElement("em"),
        li = document.createElement("li");
      num.textContent = at + 1;
      words.textContent = g.n;
      b.append(num, words);
      if (g.sub) {
        const s = document.createElement("small");
        s.textContent = g.sub;
        words.append(s);
      }
      li.textContent = g.sub ? `${g.n}: ${g.sub}` : g.n;
      over.append(i, b);
      legend.append(li);
      return { ...g, b, i };
    });
  };
  const STEPS = [
    [0, "A hexagon on paper"],
    [0.06, "Extrude it"],
    [0.16, "Divide it into 3 parts"],
    [0.24, "Twist the parts"],
    [0.34, "Remove the middle mass"],
    [0.44, "Divide the bottom floor"],
    [0.54, "Add structural support"],
    [0.7, "Fill it in"],
    [0.84, "Let the children in"],
    [0.93, null],
  ];
  let playing = false,
    at0 = 0;
  const play = (on) => {
    playing = on;
    at0 = +slider.value;
    go.textContent = on ? "Pause" : "Draw it again";
  };
  go.hidden = false;
  go.addEventListener("click", () => {
    if (playing) return play(false);
    if (+slider.value > 0.99) slider.value = 0;
    pick("whole");
    play(true);
  });
  slider.addEventListener("input", () => {
    play(false);
    if (view !== "whole") pick("whole");
  });
  let dark = false,
    blue = false;
  const toggle = (b, set) =>
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      set(on);
    });
  const pen = document.createElement("button");
  pen.type = "button";
  pen.textContent = "Blue pen";
  pen.setAttribute("aria-pressed", "false");
  night.before(pen);
  night.hidden = false;
  toggle(pen, (on) => {
    blue = on;
  });
  toggle(night, (on) => {
    dark = on;
    over.classList.toggle("is-night", on);
  });
  let close = false; // the wheel scrolls the page until the drawing is pressed
  let drag = null;
  const fingers = new Map();
  el.onpointerdown = (e) => {
    close = true;
    fingers.set(e.pointerId, e);
    drag = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (!drag || !fingers.has(e.pointerId)) return;
    if (fingers.size === 2) {
      const o = [...fingers].find(([k]) => k !== e.pointerId)[1],
        p = fingers.get(e.pointerId);
      zoom = Math.min(
        1.6,
        Math.max(
          0.35,
          (zoom * Math.hypot(p.clientX - o.clientX, p.clientY - o.clientY)) /
            Math.hypot(e.clientX - o.clientX, e.clientY - o.clientY),
        ),
      );
    } else {
      yaw -= (e.clientX - drag[0]) * 0.005;
      pitch = Math.max(-0.6, Math.min(1.1, pitch + (e.clientY - drag[1]) * 0.004));
    }
    fingers.set(e.pointerId, e);
    drag = [e.clientX, e.clientY];
  };
  el.onpointerup = el.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
    if (!fingers.size) drag = null;
  };
  el.addEventListener(
    "wheel",
    (e) => {
      if (!close) return;
      e.preventDefault();
      zoom = Math.min(1.6, Math.max(0.3, zoom * Math.exp(e.deltaY * 0.001)));
    },
    { passive: false },
  );
  el.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") close = false;
  });
  let dots = 1,
    most = 2,
    W = 16,
    H = 10;
  const resize = (w, h, want) => {
    W = w;
    H = h;
    dots = Math.min(want, most, Math.max(1, Math.sqrt(3.3e6 / (w * h))));
    R.setPixelRatio(dots);
    R.setSize(w, h, false);
    cam.aspect = w / h;
    R.getDrawingBufferSize(size);
    tgt.setSize(size.x, size.y);
    SHEET.uR.value.copy(size);
    over.classList.toggle("is-small", w < 620);
    legend.classList.toggle("is-small", w < 620);
  };
  const pos = new T.Vector3(),
    tan = new T.Vector3(),
    right = new T.Vector3(),
    eye = new T.Vector3(),
    INKS = [new T.Color(0x1d1d1f), new T.Color(0x24489e)].map((c) =>
      new T.Color().setRGB(
        ...(c.getRGB({}, T.SRGBColorSpace) && [
          c.getRGB({}, T.SRGBColorSpace).r,
          c.getRGB({}, T.SRGBColorSpace).g,
          c.getRGB({}, T.SRGBColorSpace).b,
        ]),
        T.LinearSRGBColorSpace,
      ),
    );
  R.outputColorSpace = T.LinearSRGBColorSpace;
  let n = 0,
    sv = +slider.value,
    key = "";
  const frame = (ms, dt) => {
    const t = ms / 1000,
      V = VIEWS[view];
    if (playing) {
      at0 = Math.min(1, at0 + dt / 17);
      slider.value = at0;
      if (at0 >= 1) play(false);
    }
    const snap = n < 3,
      k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    sv += (+slider.value - sv) * (snap ? 1 : 1 - Math.exp(-dt * 7));
    const s = n === 1 ? 0.95 : sv;
    // the form grows
    const up = ease(0.06, 0.16, s),
      split = ease(0.17, 0.24, s) * (1 - ease(0.36, 0.44, s)),
      twist = ease(0.24, 0.34, s),
      gone = ease(0.35, 0.44, s);
    mass.forEach((g, i) => {
      const y0 = g.userData.y;
      g.position.y = y0 * Math.max(up, 0.002) + split * i * 0.42 * (1 - gone);
      g.scale.set(1, Math.max(0.004, up), 1);
      g.rotation.y = i === 1 ? twist * (Math.PI / 6) : 0;
      if (i === 1) {
        const r = 1 + twist * 0.153;
        g.scale.set(r, Math.max(0.004, up * (1 - gone * 0.95)), r);
      }
    });
    if (s < 0.165) mass[0].scale.y = Math.max(0.004, up) * (9.4 / 3); // one block until it is divided
    show("mass0", s < 0.45 ? 1 : 1 - ease(0.45, 0.53, s) * 1.1);
    show("mass1", s >= 0.165 && s < 0.43 ? 1 : 0);
    show("mass2", s < 0.165 ? 0 : s < 0.7 ? 1 : 1 - ease(0.7, 0.77, s) * 1.1);
    mass[0].userData.m[0].uniforms.uHi.value = 3;
    show("floors", s > 0.43 ? 1 : 0);
    show("pier", ease(0.44, 0.52, s));
    show("frame", ease(0.54, 0.7, s));
    show("upper", ease(0.69, 0.76, s));
    show("roof", s > 0.69 ? 1 : 0);
    show("sky", ease(0.74, 0.8, s));
    show("pane", ease(0.78, 0.82, s));
    show("solar", ease(0.8, 0.88, s));
    show("stair", ease(0.72, 0.8, s));
    show("rail", ease(0.73, 0.81, s));
    show("pod", ease(0.75, 0.83, s));
    show("things", ease(0.8, 0.88, s));
    show("park", ease(0.8, 0.92, s));
    show("clouds", s > 0.93 ? 1 : 0);
    show("men", s > 0.84 ? 1 : 0);
    show("beams", ease(0.6, 0.72, s));
    show("ties", s > 0.72 ? 1 : 0);
    show("node", ease(0.56, 0.72, s));
    show("node0", cur.open > 0.03 ? 0 : ease(0.56, 0.72, s));
    U.uHatch.value = ease(0.68, 0.84, s);
    SHEET.uSky.value = ease(0.84, 1, s);
    // the camera and the cuts
    for (const [q, d] of [
      ["d", 31],
      ["yaw", 0],
      ["el", 0],
      ["cut", 16],
      ["top", 11.5],
      ["open", 0],
      ["lift", 0],
      ["bare", 0],
      ["peel", 0],
      ["low", -9],
      ["raise", 0],
      ["step", 0],
    ])
      cur[q] += ((V[q] ?? d) - cur[q]) * (q === "cut" || q === "top" ? (snap ? 1 : 1 - Math.exp(-dt * 2.6)) : k);
    cur.t.lerp(pos.set(...V.t), k);
    if (!drag && view === "whole" && !calm) spin += dt * 0.05;
    const cut = cur.cut > 14 ? 99 : cur.cut,
      top = cur.top > 11 ? 99 : cur.top;
    U.uCut.value = cut;
    SHEET.uLow.value = cur.bare > 0.45 ? 0.02 : cut < 50 ? -0.035 : top < 50 ? 0 : -0.3;
    U.uTop.value = top;
    cutZ.constant = cut;
    cutY.constant = top;
    U.uOpen.value = cur.open;
    G.joint.visible = cur.open > 0.02;
    G.sample.visible = cur.lift > 0.02;
    const tall = Math.max(1, 1.08 / cam.aspect),
      yy = cur.yaw + yaw + (view === "whole" ? Math.sin(spin) * 0.42 : Math.sin(t * 0.25) * (calm ? 0 : 0.035)),
      e = Math.max(cur.el < 0 ? -0.7 : 0.012, Math.min(1.45, cur.el + pitch)),
      dist =
        cur.d *
        zoom *
        (["whole", "workshop", "section", "structure", "ring", "star", "centre", "solar"].includes(view)
          ? tall
          : Math.max(1, 1.05 / cam.aspect));
    cam.position
      .set(Math.sin(yy) * Math.cos(e), Math.sin(e), Math.cos(yy) * Math.cos(e))
      .multiplyScalar(dist)
      .add(cur.t);
    cam.lookAt(cur.t);
    const lift = H < 500 ? 0.03 : 0.06;
    cam.setViewOffset(W, H, 0, H * lift, W, H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    U.uEye.value.copy(cam.position);
    U.uPx.value = Math.max(0.85, dots * Math.min(1.15, Math.max(0.6, Math.sqrt(H / (0.4987 * dist) / 53))));
    SHEET.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    let y = 0.12;
    for (let i = LAYERS.length - 1; i >= 0; i--) {
      const h = LAYERS[i][1];
      lifts[i].position.y = T.MathUtils.lerp(
        -0.6 + i * -0.02,
        y + h / 2,
        ease((4 - i) * 0.04, 0.6 + (4 - i) * 0.1, cur.lift),
      );
      y += h + 0.3;
    }
    // the bare structure
    {
      const b = cur.bare,
        off = 1 - ease(0.05, 0.75, b);
      U.uBot.value = cur.low;
      U.uStep.value = G.under.position.z = cur.step;
      G.sky.position.y = G.pane.position.y = cur.raise;
      U.uBare.value = ease(0.2, 0.9, b) * (1 + cur.peel * 1.1);
      starM.uniforms.uWarm.value = ringM.uniforms.uWarm.value = b * 0.8;
      spokeM.uniforms.uWarm.value = b * 0.8;
      if (b > 0.02) for (const g of ["things", "men", "park", "pod", "rail", "upper", "stair", "solar"]) show(g, off);
      if (b > 0.98 && !cur.raise) G.pane.visible = false;
      G.ground.visible = G.soil.visible = b < 0.45;
      G.loads.visible = b > 0.8 && cur.peel < 0.1;
      if (G.loads.visible)
        for (const { o, r, len, off: f } of loads) {
          const d = ((t * (calm ? 0 : 0.045) + f) % 1) * len.at(-1);
          let i = 1;
          while (len[i] < d) i++;
          o.position.lerpVectors(r[i - 1], r[i], (d - len[i - 1]) / (len[i] - len[i - 1]));
          tan.subVectors(r[i], r[i - 1]).normalize();
          o.quaternion.setFromUnitVectors(pos.set(0, 1, 0), tan);
        }
    }
    // everyone's loop
    const T0 = calm ? 0 : t;
    for (const p of men) {
      const f = Math.floor((((T0 * p.tempo * 0.55 + p.off) % 1) + 1) * FR) % FR;
      pos.copy(p.at);
      let fx = p.face;
      if (p.path !== undefined) {
        let u = ((T0 / 42) * (p.quick ?? 1) + p.path) % 1;
        if (p.back) u = 1 - u;
        PATH.getPointAt(u, pos);
        PATH.getTangentAt(u, tan);
        if (p.back) {
          tan.negate();
          pos.z += 0.45;
        }
        fx = tan;
      }
      if (p.round) {
        const [cx, cz, r1, r2, o] = p.round,
          a = T0 * 1.05 - o;
        pos.set(cx + Math.cos(a) * r1, 0, cz + Math.sin(a) * r2 + Math.sin(a * 2) * 0.3);
        fx = tan.set(-Math.sin(a), 0, Math.cos(a) * 0.6);
      }
      if (p.hall) {
        const g = T0 * 0.11 + p.start,
          a = Math.sin(g) * 1.95 + 1.75,
          r = 4.72 + 0.16 * Math.cos(g);
        pos.set(Math.cos(a) * r, 3.15, Math.sin(a) * r);
        fx = tan.set(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(Math.cos(g));
      }
      p.o.position.copy(pos);
      p.o.rotation.set(
        -Math.max(0, e - 0.35) * 0.75,
        Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z),
        0,
        "YXZ",
      );
      const c = p.mat.uniforms.uCell.value,
        side = fx.dot(right);
      if (Math.abs(side) > 0.12 * fx.length() || !p.sgn) p.sgn = side < 0 ? -1 : 1;
      c.set(f, KIDS * 2 - 1 - p.row, 1 / FR, CR * p.sgn);
      if (p.kite) {
        const hx = pos.x + right.x * 0.2 * p.sgn,
          hz = pos.z + right.z * 0.2 * p.sgn,
          hy = 1.0;
        kite.position.set(
          pos.x + 3.6 + Math.sin(T0 * 0.7) * 0.8,
          7.1 + Math.sin(T0 * 1.1) * 0.5,
          pos.z - 2.5 + Math.cos(T0 * 0.5) * 0.6,
        );
        kite.rotation.set(0, p.o.rotation.y, 0.35 + Math.sin(T0 * 1.6) * 0.22);
        const L = kite.position.distanceTo(pos.set(hx, hy, hz));
        string.position.copy(kite.position).add(pos).multiplyScalar(0.5);
        string.lookAt(kite.position);
        string.scale.set(0.012, 0.012, L);
      }
    }
    for (const o of plants) o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z);
    for (const { o, i } of trees) {
      o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z);
      o.rotation.z = Math.sin(T0 * 0.7 + i) * 0.012;
      o.visible = o.position.distanceTo(cam.position) > 15;
    }
    clouds.forEach(({ o, a, y }, i) => {
      const b = a + T0 * 0.006 * (1 + (i % 3) * 0.3);
      o.position.set(Math.sin(b) * 120, y, -Math.cos(b) * 120);
      o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z);
    });
    for (const { g, wl, wr, i } of mobile) {
      g.rotation.y = T0 * 0.35 + i;
      const f = Math.sin(T0 * 3.2 + i * 1.3) * 0.45 + 0.25;
      wl.rotation.z = f;
      wr.rotation.z = -f;
      g.position.y += 3.3 + ((i * 0.53) % 1.9) + Math.sin(T0 + i) * 0.03 - g.position.y;
    }
    mob.rotation.y = Math.sin(T0 * 0.12) * 0.5;
    for (const l of live)
      l.m.uniforms.uCell.value.set(
        Math.min(FR - 1, Math.floor(((T0 * l.tempo + l.off) % 1) * FR * 1.15)),
        nA - 1 - l.k,
        1 / FR,
        1 / nA,
      );
    {
      const f = Math.min(FR - 1, Math.floor(((T0 * 0.045 + 0.3) % 1) * FR * 1.2));
      floorArt.uniforms.uCell.value.set(0, FR - 1 - f, 1, 1 / FR);
    }
    SHEET.uT.value = playing ? t : 0;
    SHEET.uInk.value.lerp(INKS[blue ? 1 : 0], n < 2 ? 1 : 0.15);
    SHEET.uNight.value += ((dark ? 1 : 0) - SHEET.uNight.value) * (snap ? 1 : 0.08);
    const kk = [
      s.toFixed(3),
      cut.toFixed(2),
      top.toFixed(2),
      G.joint.visible,
      cur.lift.toFixed(2),
      cur.bare.toFixed(2),
      cur.peel.toFixed(2),
      cur.raise.toFixed(2),
    ].join();
    if (kk !== key || n < 4) {
      key = kk;
      castShade();
    }
    R.setRenderTarget(tgt);
    R.setClearColor(0, 0);
    R.clear();
    R.render(S, cam);
    R.setRenderTarget(null);
    R.render(paper, flat);
    const words = V.note && s > 0.93 ? V.note : (STEPS.findLast(([a]) => s >= a)[1] ?? VIEWS.whole.note);
    if (n > 2 && note.textContent !== words) note.textContent = words;
    // tags sit beside what they name, with a short leader
    const taken = [];
    tags.forEach((g) => {
      if (g.k !== undefined) g.p.set(SAMPLE[0] + 1.15, lifts[g.k].position.y, SAMPLE[1] - 0.8);
      eye.copy(g.p).project(cam);
      const x = (eye.x * 0.5 + 0.5) * W,
        y0 = (0.5 - eye.y * 0.5) * H,
        w = g.b.offsetWidth,
        h = g.b.offsetHeight,
        side = view === "floor" ? 1 : x < W / 2 ? -1 : 1,
        gap = Math.min(56, W * 0.05);
      let bx = side > 0 ? x + gap : x - gap - w,
        by = y0 - h - 12;
      bx = Math.max(6, Math.min(W - w - 6, bx));
      for (
        let q = 0;
        q < 12 && taken.some((r) => bx < r[2] + 6 && bx + w > r[0] - 6 && by < r[3] + 5 && by + h > r[1] - 5);
        q++
      )
        by += h * 0.6;
      by = Math.max(6, Math.min(H - h - 6, by));
      taken.push([bx, by, bx + w, by + h]);
      g.b.style.transform = `translate(${bx}px,${by}px)`;
      const ex = side > 0 ? bx : bx + w,
        ey = by + h,
        L = Math.hypot(ex - x, ey - y0);
      g.i.style.width = L + "px";
      g.i.style.transform = `translate(${x}px,${y0}px) rotate(${Math.atan2(ey - y0, ex - x)}rad)`;
    });
    n++;
  };
  if (Object.hasOwn(VIEWS, asked ?? "")) {
    slider.value = 1;
    pick(asked);
  } else {
    pick("whole");
    if (calm) slider.value = 1;
  }
  play(+slider.value < 0.99);
  R.setRenderTarget(tgt);
  await R.compileAsync(S, cam); // Windows prepares each material a second time when it is first drawn: do that one at a time, and say so
  {
    const seen = new Set(),
      list = [];
    S.traverse((o) => {
      const k = o.material?.defines?.uMat;
      if (k !== undefined && !seen.has(k)) {
        seen.add(k);
        list.push(o);
      }
    });
    const one = new T.Scene(),
      gl = R.getContext();
    tgt.setSize(4, 4);
    for (const [i, o] of list.entries()) {
      tell(`Sharpening the pencils: ${i + 1} of ${list.length}`);
      const c = new T.Mesh(o.geometry, o.material);
      c.frustumCulled = false;
      one.add(c);
      R.setRenderTarget(tgt);
      R.render(one, cam);
      one.remove(c);
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      do await new Promise((r) => setTimeout(r, 8));
      while (gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED);
      gl.deleteSync(f);
    }
  }
  R.setRenderTarget(null);
  stage.append(el, over);
  note.textContent = "";
  run({
    stage,
    renderer: R,
    resize,
    frame,
    lighter: (step) => {
      most = step === 1 ? 1.35 : 1;
      resize(W, H, dots);
    },
  });
}
