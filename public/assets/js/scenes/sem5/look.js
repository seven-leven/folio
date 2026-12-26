/** The look of Semester 5: canvas, light, textures, tools, the postcard and its white outline. */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { dress } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";
import { sway } from "./background/breeze.js";
import { OPENING } from "./design/doors.js";
import { FAR } from "./measures.js";
import { afterDark } from "./night/after-dark.js";
import {
  wave,
  skinUniforms,
  skinTexture,
  skinCut,
  pictureLight,
  ropeTwist,
  postcardVertex,
  postcardFragment,
} from "./shaders/look.js";

/** The canvas, scene and camera; the model is read */
export async function canvas({ say, label }) {
  const pack = await loadPack("sem5", say),
    { tex } = pack;
  const renderer = new T.WebGLRenderer({ antialias: false });
  dress(renderer.domElement, label);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 1, 400),
    controls = new OrbitControls(camera, renderer.domElement);
  camera.position.set(0, 3.6, 37);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.target.set(0, 2.5, 0);
  controls.minPolarAngle = 1.05;
  controls.maxPolarAngle = 1.55;
  return { pack, tex, renderer, scene, camera, controls };
}

/** What every material shares, the sun, and the groups things go in */
export function light({ nightButton, tex, scene }) {
  const U = {
    t: { value: 0 },
    n: { value: new T.Vector3(0, 0, 1) },
    d: { value: FAR },
    slope: { value: new T.Vector2() },
    heave: { value: 0 },
    water: { value: tex("water") },
    prof: { value: new Array(31).fill(0) },
    night: { value: nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0 }, // 0 by day, 1 after dark
  };
  const night = U.night;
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
  const WAVE = wave;
  return { U, night, sun, house, card, sea, far, WAVE };
}

/** Each part wears a texture from the drawing, and is sliced by one plane */
export function materials({ tex, U, night }) {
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
        night,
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
        .replace("#include <common>", skinUniforms)
        .replace("#include <map_fragment>", skinTexture({ k, OPENING, s }))
        .replace("#include <opaque_fragment>", skinCut({ k }));
    };
    if (k === "paper") Object.assign(m, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }); // over the deck boards it lies on
    m.customProgramCacheKey = () => `sem5-${k}`; // each kind is its own program
    return m;
  }
  return { look, solo, skin };
}

/** The tools for extras: solids, pictures, ropes, rings */
export function tools({ tex, U, house, skin }) {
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
        .replace("#include <map_fragment>", pictureLight)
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
        .replace("#include <map_fragment>", ropeTwist);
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
  return { solid, V, pic, rope, ring, deckGlow };
}

/** Printed on a postcard: the drawing's own paper, colour grade and grain */
export function postcard({ tex, house, near }) {
  const dusk = afterDark([[0, 0, 0], ...near.map((g) => [g.position.x, g.position.z, g.userData.turn])], house);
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
    vertexShader: postcardVertex,
    fragmentShader: postcardFragment({ dusk }),
  });
  const ps = new T.Scene(),
    pc = new T.Camera();
  ps.add(new T.Mesh(new T.PlaneGeometry(2, 2), post)).children[0].frustumCulled = false;
  return { dusk, post, ps, pc };
}

/** The drawing's thick white outline: the house alone, as one solid shape */
export function outline({ renderer, scene, camera, controls, house, skin, rad, post, state }) {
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
  const outline = () => {
    const a = camera.layers.mask,
      bg = renderer.getClearAlpha();
    camera.layers.set(1);
    renderer.setRenderTarget(state.mask);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setClearColor(0, bg);
    camera.layers.mask = a;
    const px = 1 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(controls.target));
    post.uniforms.lw.value = Math.max(0.0028, 0.085 * px);
  };
  return { TURN, outline };
}
