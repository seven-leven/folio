/** The look of Semester 5: canvas, light, textures, tools, the postcard and its white outline. */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { dress } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";
import { sway } from "./background/breeze.js";
import { OPENING } from "./design/doors.js";
import { PHONE } from "./lighten.js";
import { FAR } from "./measures.js";
import { wave, skinUniforms, skinTexture, skinCut, pictureLight, ropeTwist } from "./shaders/look.js";
import { SUNK } from "./shaders/water.js";
import { HAZE, TINT } from "./palette.js";

/**
 * The canvas, scene and camera; the model is read
 * @param {Made} made
 */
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

/**
 * What every material shares, the sun, and the groups things go in
 * @param {Made} made
 */
export function light({ nightButton, tex, scene }) {
  const SHARED = {
    t: { value: 0 },
    n: { value: new T.Vector3(0, 0, 1) },
    d: { value: FAR },
    slope: { value: new T.Vector2() },
    heave: { value: 0 },
    drift: { value: new T.Vector2() }, // east and south, as far as the lines let it
    aside: { value: new T.Vector2() }, // the same, along the cut and towards the viewer
    water: { value: tex("water") },
    prof: { value: new Array(31).fill(0) },
    night: { value: nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0 }, // 0 by day, 1 after dark
  };
  const night = SHARED.night;
  scene.add(new T.HemisphereLight(0xf4f3f0, 0xe0cfb4, 3.0));
  const sun = new T.DirectionalLight(0xfff0d8, 1.9);
  sun.position.set(-14, 20, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(PHONE ? 1024 : 2048);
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
  return { SHARED, night, sun, house, card, sea, far, WAVE };
}

/**
 * Each part wears a texture from the drawing, and is sliced by one plane
 * @param {Made} made
 */
export function materials({ tex, SHARED, night }) {
  const look = {
    wood: ["wood", 0.42, ...TINT.wood],
    walk: ["wood", 0.42, ...TINT.walk],
    concrete: ["concrete", 0.22, ...TINT.concrete],
    steel: ["steel", 0.5, ...TINT.steel],
    frame: ["steel", 0.35, ...TINT.frame],
    iron: ["steel", 0.8, ...TINT.iron],
    rubber: ["concrete", 0.9, ...TINT.rubber],
    paper: ["paper", 0.3, ...TINT.paper],
    roof: ["grass", 0.42, ...TINT.roof],
    rope: ["concrete", 0.9, ...TINT.rope],
    tray: ["concrete", 0.6, ...TINT.tray],
  };
  const solo = { value: 9 };
  function skin(kind, mist = null, dist = SHARED.d) {
    const [file, scale, tint, cut] = look[kind],
      map = tex(file), // asked for now, so the scene waits for it
      material = new T.MeshLambertMaterial({ color: tint, side: T.DoubleSide, shadowSide: T.DoubleSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        un: SHARED.n,
        ud: dist,
        tx: { value: map },
        t: SHARED.t,
        night,
        cutc: { value: new T.Color(cut) },
        mist: mist ?? { value: 0 },
        gone: mist?.gone ?? { value: 0 },
      });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vL,vW,vN;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvL=position;vN=normal;vW=(modelMatrix*vec4(position,1.)).xyz;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", skinUniforms)
        .replace("#include <map_fragment>", skinTexture({ kind, OPENING, scale }))
        .replace("#include <opaque_fragment>", skinCut({ kind }));
    };
    if (kind === "paper")
      Object.assign(material, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }); // over the deck boards it lies on
    material.customProgramCacheKey = () => `sem5-${kind}`; // each kind is its own program
    if (!mist && dist === SHARED.d) material.userData.same = kind;
    return material;
  }
  return { look, solo, skin };
}

/**
 * The tools for extras: solids, pictures, ropes, rings
 * @param {Made} made
 */
export function tools({ tex, SHARED, night, house, skin }) {
  // ---- extras, from the details and the cluster plan
  const solid = (g, k, at = house) => {
      const mesh = new T.Mesh(g, typeof k === "string" ? skin(k) : k);
      mesh.castShadow = mesh.receiveShadow = true;
      at.add(mesh);
      return mesh;
    },
    vec = (x, y, z) => new T.Vector3(x, y, z);
  function pic(
    file,
    w,
    h,
    at,
    { lit = 1, dist = SHARED.d, gone = { value: 0 }, mist = 0, give = 0, from = 0, sunk = false } = {},
  ) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: tex(file, false),
        alphaTest: 0.45,
        side: T.DoubleSide,
        color: new T.Color(lit, lit, lit),
      }),
    );
    mesh.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { un: SHARED.n, ud: dist, gone, haze: { value: mist }, night });
      sway(shader, SHARED.t, give, from);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vW;uniform vec3 un;uniform float ud,gone,haze,night;" + SUNK,
        )
        .replace("#include <map_fragment>", pictureLight)
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,${HAZE},haze);${sunk ? "gl_FragColor.rgb=sunk(gl_FragColor.rgb,vW,ud-dot(vW,un),night);" : ""}`,
        );
    };
    mesh.material.customProgramCacheKey = () => `sem5-pic-${give > 0}-${sunk}`;
    if (dist === SHARED.d && !mist && !give) mesh.material.userData.same = `${file} ${lit} ${sunk}`;
    at.add(mesh);
    return mesh;
  }
  const ropeSkin = () => {
    const material = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { un: SHARED.n, ud: SHARED.d, night });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;varying vec2 vR;attribute vec2 rope;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vR=rope;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vW;varying vec2 vR;uniform vec3 un;uniform float ud,night;" + SUNK,
        )
        .replace("#include <map_fragment>", ropeTwist)
        .replace(
          "#include <opaque_fragment>",
          "#include <opaque_fragment>\ngl_FragColor.rgb=sunk(gl_FragColor.rgb,vW,ud-dot(vW,un),night);",
        );
    };
    return material;
  };
  const ropeMaterial = ropeSkin();
  ropeMaterial.userData.same = "twist";
  function rope(pts, rad = 0.05, closed = false) {
    const c = new T.CatmullRomCurve3(pts, closed),
      len = c.getLength(),
      geometry = new T.TubeGeometry(c, Math.ceil(len * 8), rad, 8, closed),
      uv = geometry.attributes.uv,
      a = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      a[i * 2] = uv.getX(i) * len;
      a[i * 2 + 1] = uv.getY(i);
    }
    geometry.setAttribute("rope", new T.BufferAttribute(a, 2));
    solid(geometry, ropeMaterial);
    return c;
  }
  const ring = (R, y, z = 0, x = 0, n = 24) =>
    Array.from({ length: n }, (_, i) =>
      vec(x + Math.cos((i / n) * 2 * Math.PI) * R, y, z + Math.sin((i / n) * 2 * Math.PI) * R),
    );
  const deckGlow = new T.MeshBasicMaterial({ color: 0x8d8a80, side: T.DoubleSide });
  deckGlow.userData.same = "glow";
  deckGlow.onBeforeCompile = (shader) => {
    // goes with the part of the deck that is sliced off
    Object.assign(shader.uniforms, { un: SHARED.n, ud: SHARED.d });
    shader.vertexShader = `varying vec3 vCut;\n${shader.vertexShader}`.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\nvCut=(modelMatrix*vec4(transformed,1.)).xyz;",
    );
    shader.fragmentShader = `varying vec3 vCut;uniform vec3 un;uniform float ud;\n${shader.fragmentShader}`.replace(
      "void main() {",
      "void main() {if(dot(vCut,un)>ud)discard;",
    );
  };
  return { solid, vec, pic, rope, strand: ropeMaterial, ring, deckGlow };
}

/**
 * Cuts a figure out of a drawing and stands it where the drawing has it
 * @param {Made} made
 */
export function scissors({ pack, tex }) {
  const sprites = pack.head.sprites,
    inside = [];
  /**
   * @param {string} name
   * @param {T.Object3D} parent
   * @param {{ x?: number, y?: number, z?: number, w?: number, h?: number, op?: number, file?: string, flip?: number, order?: number, fade?: boolean }} [how]
   */
  function cut(name, parent, { z = 0, op = 1, file = name, w, h, x, y, flip = 1, order = 5, fade = false } = {}) {
    const sprite = sprites[name] || {};
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w ?? sprite.w, h ?? sprite.h),
      new T.MeshBasicMaterial({
        map: tex(file, false),
        transparent: true,
        opacity: op,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    mesh.position.set(x ?? sprite.x, y ?? sprite.y, z);
    mesh.scale.x = flip;
    mesh.renderOrder = order;
    mesh.userData.op = op;
    parent.add(mesh);
    if (fade) inside.push(mesh);
    return mesh;
  }
  return { cut, inside };
}
