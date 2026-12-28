/** The look of Semester 4: canvas, inks, light, surfaces, pens, the print (sheets to draw on: look/sheet.js). */
/** @import { Made } from "types/sem4.ts" */
import * as T from "three";
import { CONCRETE, CUT_THROUGH, LINE, LINE_PALE, LINE_SOFT, PAPER, SURFACE, TIMBER } from "./palette.js";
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
} from "./shaders/look.js";

/**
 * The canvas, scene and camera; the model is read
 * @param {Made} made
 */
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

/**
 * The cut, the hour, and the pen's inks
 * @param {Made} made
 */
export function inks({ nightButton }) {
  const plane = new T.Plane(new T.Vector3(0, 0, -1), WHOLE);
  const clip = [plane];
  const sliced = { value: 0 }; // 0 the axonometric, 1 the section
  const time = { value: 0 };
  const night = { value: nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0 }; // 0 by day, 1 at night
  const dusk = afterDark();
  const cutZ = { value: 400 };
  const shape = { value: 0 }; // 1 while the outline's shape is drawn
  const inkDark = new T.Color(LINE);
  const inkSoft = new T.Color(LINE_SOFT);
  const inkPale = new T.Color(LINE_PALE);
  const paper = new T.Color(PAPER);
  return { plane, clip, sliced, time, night, dusk, cutZ, shape, inkDark, inkSoft, inkPale, paper };
}

/**
 * One soft sun
 * @param {Made} made
 */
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

/**
 * Each kind of surface: tint, cut face, pattern
 * @param {Made} made
 */
export function materials({ stage, clip, sliced, cutZ, shape }) {
  // ---- surfaces: each wears its own tint, and shows a cut face in the section
  // kind: [tint, cut colour, cut pattern (0 plain, 1 speckled, 2 hatched), bricks]
  const KIND = {
    concrete: [SURFACE.concrete, CONCRETE, 1, 0],
    footing: [SURFACE.footing, CUT_THROUGH.footing, 1, 0],
    wall: [SURFACE.wall, LINE, 2, 1],
    frame: [TIMBER, LINE, 0, 0],
    deck: [TIMBER, CUT_THROUGH.deck, 0, 0],
    misc: [SURFACE.misc, LINE, 0, 0],
    rail: [SURFACE.rail, LINE, 0, 0],
    stair: [SURFACE.stair, CONCRETE, 1, 0],
    boundary: [SURFACE.boundary, LINE, 2, 2],
    plastic: [SURFACE.plastic, CUT_THROUGH.plastic, 0, 0],
    cloth: [SURFACE.cloth, CUT_THROUGH.cloth, 0, 0],
    paver: [SURFACE.paver, CUT_THROUGH.paver, 0, 0],
    timber: [TIMBER, CUT_THROUGH.timber, 0, 0],
    metal: [SURFACE.metal, LINE, 0, 0],
    exwall: [SURFACE.exwall, LINE, 2, 1],
    exroof: [SURFACE.exroof, LINE, 0, 3],
    exshower: [SURFACE.exshower, LINE, 0, 0],
    extruss: [SURFACE.extruss, CUT_THROUGH.extruss, 0, 0],
    ceiling: [PAPER, LINE, 0, 0],
  };
  const NOISE = surfaceNoise;
  // corrugated sheets: ribs down the slope, a shadow under each lap, a little rust at the ends
  const CORRUGATED = corrugated;
  function skin(kind, old) {
    const [tint, cut, pattern, bricks] = KIND[kind];
    const material = new T.MeshLambertMaterial({
      color: 0xffffff,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      clippingPlanes: clip,
      polygonOffset: true,
      polygonOffsetFactor: 1.2,
      polygonOffsetUnits: 2,
      transparent: Boolean(old),
    });
    material.customProgramCacheKey = () => `sem4-${kind}`; // each kind is its own program
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        e: sliced,
        shape,
        cutZ,
        tint: { value: new T.Color(tint) },
        cc: { value: new T.Color(cut) },
      });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW,vN;centroid varying float vZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;vN=normal;vZ=position.z;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", skinUniforms({ NOISE }))
        .replace("#include <opaque_fragment>", skinSurface({ kind, pattern, bricks, CORRUGATED, old }));
    };
    return material;
  }
  const sharp = stage.clientWidth < 700 ? 230 : 300; // dots to a metre in what is painted
  return { sharp, KIND, NOISE, skin };
}

/**
 * Edges as pen lines, of one width on screen
 * @param {Made} made
 */
export function pens({ scene, cutZ }) {
  // ---- the model, and its edges as pen lines
  const pens = [];
  const screen = { value: new T.Vector2(1, 1) };
  const strip = new T.PlaneGeometry(1, 2); // x from one end to the other, y across the line
  /**
   * Segments (x y z x y z …) as lines of one width on screen, dashed in metres.
   * @param {number[] | T.TypedArray} points
   * @param {T.Color} colour
   * @param {number} width
   * @param {{ dash?: number, clipped?: boolean, parent?: T.Object3D }} [how]
   */
  function pen(points, colour, width, { dash = 0, clipped = true, parent = scene } = {}) {
    const geometry = new T.InstancedBufferGeometry();
    geometry.setIndex(strip.index);
    geometry.setAttribute("position", strip.attributes.position);
    const both = new T.InstancedInterleavedBuffer(new Float32Array(points), 6);
    geometry.setAttribute("from", new T.InterleavedBufferAttribute(both, 3, 0));
    geometry.setAttribute("to", new T.InterleavedBufferAttribute(both, 3, 3));
    geometry.instanceCount = points.length / 6;
    const material = new T.ShaderMaterial({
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
    const line = new T.Mesh(geometry, material);
    line.frustumCulled = false;
    line.renderOrder = 3;
    parent.add(line);
    pens.push({ m: material, width, dash });
    return line;
  }
  return { pens, screen, strip, pen };
}

/**
 * Flat washes, and what is drawn over the model
 * @param {Made} made
 */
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

/**
 * Stands one of the drawing's cut-outs in the scene, inked pale, with its shadow
 * @param {Made} made
 */
export function cutOuts({ tex, scene, sliced, time, inkPale, over, flat }) {
  // ---- people, trees and the buggy: the drawing's cut-outs, inked pale, standing where the plan has them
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
    const geometry = new T.PlaneGeometry(1, 1);
    geometry.translate(0, 0.5, 0);
    const mesh = new T.Mesh(
      geometry,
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
          line: { value: inkPale },
          fill: { value: new T.Color(fill) },
          k: { value: new T.Vector3(lo, hi, sway) },
          ph: { value: x * 2.1 + z },
        },
        vertexShader: cutOutVertex({ low }),
        fragmentShader: cutOutFragment,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.renderOrder = 4;
    mesh.userData = { h, flip, op, map, keep };
    scene.add(mesh);
    life.push(mesh);
    if (y < 1) {
      const s = new T.Mesh(
        new T.CircleGeometry(h * (keep > 0.1 ? 0.12 : 0.27), 24).rotateX(-Math.PI / 2),
        flat(0x7d847c, 0.13, { polygonOffset: true, polygonOffsetFactor: -1 }),
      );
      s.position.set(x - h * 0.12, y + 0.012, z - h * 0.1);
      s.renderOrder = 1;
      scene.add(s);
      mesh.userData.shade = s;
    }
    return mesh;
  }
  return { plant, life, stand };
}
