/** The look of Semester 4: canvas, inks, light, surfaces, pens, the print (small things drawn in code: look/drawn.js). */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { dress } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";
import { WHOLE } from "./measures.js";
import { afterDark } from "./night/after-dark.js";
import {
  surfaceNoise,
  corrugated,
  skinUniforms,
  skinSurface,
  penVertex,
  penFragment,
  cutOutVertex,
  cutOutFragment,
  printVertex,
  printFragment,
} from "./shaders/look.js";

/** The canvas, scene and camera; the model is read */
export async function canvas({ say, label }) {
  T.ColorManagement.enabled = false; // flat printed colours, mixed as they are written
  const pack = await loadPack("sem4", say);
  const tex = (name) => {
    const t = pack.tex(name, false);
    t.colorSpace = T.NoColorSpace;
    return t;
  };
  const renderer = new T.WebGLRenderer({ antialias: false });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  dress(renderer.domElement, label);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(18, 1, 10, 220);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = 1.57;
  return { pack, tex, renderer, scene, camera, controls };
}

/** The cut, the hour, and inks that change from the axonometric to the section */
export function inks({ nightButton }) {
  const plane = new T.Plane(new T.Vector3(0, 0, -1), WHOLE);
  const clip = [plane];
  const sliced = { value: 0 }; // 0 the axonometric, 1 the section
  const time = { value: 0 };
  const night = { value: nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0 }; // 0 by day, 1 at night
  const dusk = afterDark();
  const cutZ = { value: 400 };
  const shape = { value: 0 }; // 1 while the outline's shape is drawn
  const inks = []; // [colour, outside, sliced]
  const ink = (a, b) => {
    const c = new T.Color(a);
    inks.push([c, new T.Color(a), new T.Color(b)]);
    return c;
  };
  const paper = ink(0xfbf6ec, 0xfafafa);
  const teal = 0x4f6765;
  return { plane, clip, sliced, time, night, dusk, cutZ, shape, inks, ink, paper, teal };
}

/** One soft sun */
export function light({ scene }) {
  scene.add(new T.HemisphereLight(0xffffff, 0xd8d8d8, 2.15));
  const sun = new T.DirectionalLight(0xffffff, 1.5);
  sun.position.set(16, 26, 13);
  sun.target.position.set(2, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 70 });
  scene.add(sun, sun.target);
}

/** Each kind of surface: tint, cut face, pattern */
export function materials({ clip, sliced, cutZ, shape }) {
  // ---- surfaces: paper outside; in the section each wears its own tint, and shows a cut face
  // kind: [tint outside, tint in section, cut colour, cut pattern (0 plain, 1 speckled, 2 hatched), bricks]
  const KIND = {
    concrete: [0xfbf6ec, 0xc9c8ca, 0xbdbcbe, 1, 0],
    footing: [0xfbf6ec, 0xc4c3c5, 0xb8b7b9, 1, 0],
    wall: [0xfbf6ec, 0xf1f3f3, 0x4f6765, 2, 1],
    frame: [0xfbf6ec, 0xf0ddd5, 0x4f6765, 0, 0],
    deck: [0xf7f1e4, 0xf0ddd5, 0xf0d9cf, 0, 0],
    misc: [0xfbf6ec, 0xf0f2f2, 0x4f6765, 0, 0],
    rail: [0xfdf4ea, 0xf8eae6, 0x4f6765, 0, 0],
    stair: [0xfbf6ec, 0xeceeee, 0xbdbcbe, 1, 0],
    boundary: [0xfbf6ec, 0xf6efec, 0x4f6765, 2, 2],
    plastic: [0xb9bfbd, 0x7f8b8b, 0x2f4042, 0, 0],
    cloth: [0xfbf6ec, 0xf3e3dc, 0x8f7f7a, 0, 0],
    paver: [0xf4f0e6, 0xe9e4dc, 0xa9aba6, 0, 0],
    timber: [0xf9efe0, 0xf0ddd5, 0xcf9d88, 0, 0],
    metal: [0xfdf6ea, 0xb9cccd, 0x4f6765, 0, 0],
    exwall: [0xf6f7ef, 0xf4f5f5, 0x4f6765, 2, 1],
    exroof: [0xf6f7ef, 0xe4e7e7, 0x4f6765, 0, 3],
    exshower: [0xf6f7ef, 0xeceeee, 0x4f6765, 0, 0],
    extruss: [0xf6f7ef, 0xf6e6e0, 0xe2bda9, 0, 0],
    ceiling: [0xf6f7ef, 0xfafafa, 0x4f6765, 0, 0],
  };
  const NOISE = surfaceNoise;
  // corrugated sheets: ribs down the slope, a shadow under each lap, a little rust at the ends
  const CORRUGATED = corrugated;
  function skin(kind, old) {
    const [a, b, cut, pattern, bricks] = KIND[kind];
    const m = new T.MeshLambertMaterial({
      color: 0xffffff,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      clippingPlanes: clip,
      polygonOffset: true,
      polygonOffsetFactor: 1.2,
      polygonOffsetUnits: 2,
      transparent: Boolean(old),
    });
    m.customProgramCacheKey = () => `sem4-${kind}`; // each kind is its own program
    m.onBeforeCompile = (o) => {
      Object.assign(o.uniforms, {
        e: sliced,
        shape,
        cutZ,
        ca: { value: new T.Color(a) },
        cb: { value: new T.Color(b) },
        cc: { value: new T.Color(cut) },
      });
      o.vertexShader = o.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW,vN;centroid varying float vZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;vN=normal;vZ=position.z;");
      o.fragmentShader = o.fragmentShader
        .replace("#include <common>", skinUniforms({ NOISE }))
        .replace("#include <opaque_fragment>", skinSurface({ kind, pattern, bricks, CORRUGATED, old }));
    };
    return m;
  }
  return { KIND, NOISE, skin };
}

/** Edges as pen lines, of one width on screen */
export function pens({ scene, cutZ, ink, teal }) {
  // ---- the model, and its edges as pen lines
  const pens = [];
  const screen = { value: new T.Vector2(1, 1) };
  const strip = new T.PlaneGeometry(1, 2); // x from one end to the other, y across the line
  /** Segments (x y z x y z …) as lines of one width on screen, dashed in metres. */
  function pen(points, colour, width, { dash = 0, clipped = true, parent = scene } = {}) {
    const g = new T.InstancedBufferGeometry();
    g.setIndex(strip.index);
    g.setAttribute("position", strip.attributes.position);
    const both = new T.InstancedInterleavedBuffer(new Float32Array(points), 6);
    g.setAttribute("from", new T.InterleavedBufferAttribute(both, 3, 0));
    g.setAttribute("to", new T.InterleavedBufferAttribute(both, 3, 3));
    g.instanceCount = points.length / 6;
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        colour: { value: colour },
        opacity: { value: 1 },
        wide: { value: width },
        dash: { value: new T.Vector2(dash, dash * 0.7) },
        screen,
        cutZ: clipped ? cutZ : { value: 400 },
      },
      vertexShader: penVertex,
      fragmentShader: penFragment,
    });
    const line = new T.Mesh(g, m);
    line.frustumCulled = false;
    line.renderOrder = 3;
    parent.add(line);
    pens.push({ m, width, dash });
    return line;
  }
  const red = ink(0xc2473a, teal);
  const redSoft = ink(0xd0695c, 0x7f9391);
  const green = ink(0x5f8a72, teal);
  const blue = ink(0x2f55cc, 0x7f9f9d);
  const blueDark = ink(0x1c3fb8, teal);
  return { pens, screen, strip, pen, red, redSoft, green, blue, blueDark };
}

/** Flat washes, and what is drawn over the model */
export function washes({ clip }) {
  // the print reads the picture's alpha as "may be outlined": what is drawn over the model clears it
  const over = { blending: T.CustomBlending, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
  const flat = (colour, opacity, more = {}) =>
    new T.MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
      clippingPlanes: clip,
      ...more,
    });
  return { over, flat };
}

/** Stands one of the drawing's cut-outs in the scene, inked blue, with its shadow */
export function cutOuts({ tex, scene, sliced, time, blue, over, flat }) {
  // ---- people, trees and the buggy: the drawing's cut-outs, inked blue, standing where the plan has them
  const plant = { lo: 0.42, hi: 0.88, fill: 0xe3eedf }; // drawn finer than the people, and a little green
  const life = [];
  function stand(
    name,
    x,
    z,
    h,
    { y = 0, lo = 0.5, hi = 0.93, op = 0.92, flip = 1, sway = 0, keep = 0.1, low = false, fill = 0xf7f8f6 } = {},
  ) {
    const map = typeof name === "string" ? tex(name) : name;
    const g = new T.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        ...over,
        uniforms: {
          map: { value: map },
          e: sliced,
          t: time,
          a: { value: op },
          line: { value: blue },
          fill: { value: new T.Color(fill) },
          k: { value: new T.Vector3(lo, hi, sway) },
          ph: { value: x * 2.1 + z },
        },
        vertexShader: cutOutVertex({ low }),
        fragmentShader: cutOutFragment,
      }),
    );
    m.position.set(x, y, z);
    m.renderOrder = 4;
    m.userData = { h, flip, op, map, keep };
    scene.add(m);
    life.push(m);
    if (y < 1) {
      const s = new T.Mesh(
        new T.CircleGeometry(h * (keep > 0.1 ? 0.12 : 0.27), 24).rotateX(-Math.PI / 2),
        flat(0x7d847c, 0.13, { polygonOffset: true, polygonOffsetFactor: -1 }),
      );
      s.position.set(x - h * 0.12, y + 0.012, z - h * 0.1);
      s.renderOrder = 1;
      scene.add(s);
      m.userData.shade = s;
    }
    return m;
  }
  return { plant, life, stand };
}

/** The print: pen lines at every edge, and the heavy red outline */
export function print({ scene, sliced, dusk, ink, teal, red }) {
  const outer = ink(0xb32a1f, teal);
  const post = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      c: { value: null },
      z: { value: null },
      mk: { value: null },
      px: { value: new T.Vector2() },
      lw: { value: 1 },
      nf: { value: new T.Vector2(10, 220) },
      e: sliced,
      thin: { value: red },
      thick: { value: outer },
      ...dusk.uniforms,
    },
    vertexShader: printVertex,
    fragmentShader: printFragment({ dusk }),
  });
  const ps = new T.Scene();
  const pc = new T.Camera();
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  page.frustumCulled = false;
  ps.add(page);
  scene.traverse((o) => o.isLight && o.layers.enable(1));
  return { post, ps, pc };
}
