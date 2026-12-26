/** The look of Semester 3: canvas, cuts, materials, paper. */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";
import {
  cutFace,
  solidNoise,
  solidGrain,
  frostCracks,
  frostPanes,
  paperVertex,
  paperFragment,
} from "./shaders/look.js";

/** The canvas, scene and camera; the model is read */
export async function canvas({ say, label }) {
  const pack = await loadPack("sem3", say);
  const people = Object.fromEntries(["stand", "sofa", "yoga", "look"].map((n) => [n, pack.tex(n, false)]));
  await pack.ready();
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  dressCanvas(canvas, label);
  canvas.style.touchAction = "pan-y"; // a finger still scrolls the page
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x0b1020, 38, 85);
  const camera = new T.PerspectiveCamera(30, 1, 0.5, 400);
  return { pack, people, renderer, canvas, scene, camera };
}

/** The planes that slice the picture, and a steady chance */
export function cuts({ renderer }) {
  // one plane eats the scene from the right; one keeps the mirror picture above the street
  const cut = new T.Plane(new T.Vector3(1, 0, 0), 60),
    above = new T.Plane(new T.Vector3(0, 1, 0), 0.28);
  renderer.clippingPlanes = [cut];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return { cut, above, rnd };
}

/** What everything is made of; the inside of a cut shows flat */
export function materials() {
  const DAY = { value: 0 }; // 0 night, 1 day
  const solid = (color, o = {}) => {
    const { roughness, metalness, ...rest } = o,
      m = new T.MeshLambertMaterial({
        color,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        ...rest,
      });
    m.onBeforeCompile = (s) => {
      s.uniforms.uDay = DAY;
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\n uniform float uDay;")
        .replace("#include <dithering_fragment>", cutFace);
      if (!o.userData?.planks) {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\n varying vec3 vP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;");
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", solidNoise)
          .replace(
            "#include <color_fragment>",
            "#include <color_fragment>\n diffuseColor.rgb*=.88+.2*pN(vP*1.6)+.035*pN(vP*vec3(22.,4.,22.));",
          );
      }
      if (o.userData?.planks) {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\n varying vec3 vP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;");
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\n varying vec3 vP; float h1(float n){return fract(sin(n*91.7)*4371.3);}",
          )
          .replace("#include <color_fragment>", solidGrain);
      }
    };
    if (o.userData?.planks) m.customProgramCacheKey = () => "planks";
    return m;
  };
  const steel = solid(0x3a4052, { roughness: 0.55, metalness: 0.35 }),
    pale = solid(0xb9b7bb),
    wood = solid(0x7d6353, { userData: { planks: 1 } }),
    timber = solid(0x7a6251),
    furn = solid(0xd6cec6);
  const glass = new T.MeshLambertMaterial({
    color: 0x9fb6d8,
    transparent: true,
    opacity: 0.1,
    side: T.DoubleSide,
    depthWrite: false,
  });
  // cracked-stone glass, as in the board's 2nd floor view: greyed panes, dark seams of one width, pattern lying flat on each pane
  const frost = new T.MeshLambertMaterial({
    color: 0xc4c4d0,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const CUT = { value: 90 };
  frost.onBeforeCompile = (s) => {
    s.uniforms.uDay = DAY;
    s.uniforms.uCut = CUT;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n varying vec3 vP, vQ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position; vQ = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", frostCracks)
      .replace("#include <color_fragment>", frostPanes);
  };
  const cable = new T.MeshBasicMaterial({ color: 0x59607a, fog: false, toneMapped: false });
  const MATS = { steel, pale, wood, timber, furn, glass, frost };
  return { DAY, solid, steel, pale, timber, furn, glass, CUT, cable, MATS };
}

/** Paper grain and darkened corners over the whole picture */
export function paper({ DAY, state }) {
  Object.assign(state, { count: 0, mirrorEvery: 2, playing: false, baked: -1 });
  // paper grain and darkened corners over the whole picture
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sheet = new T.Scene();
  sheet.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: T.CustomBlending,
        blendSrc: T.ZeroFactor,
        blendDst: T.SrcColorFactor,
        uniforms: { uDay: DAY },
        vertexShader: paperVertex,
        fragmentShader: paperFragment,
      }),
    ),
  );
  return { flat, sheet };
}
