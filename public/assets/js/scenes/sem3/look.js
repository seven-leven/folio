/** The look of Semester 3: canvas, cuts, materials, paper. */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";
import { cutFace, solidNoise, solidGrain, frostCracks, frostPanes } from "./shaders/look.js";
import { steady } from "../kit/chance.js";
import { CABLE, FURNITURE, GLASS, PALE, STEEL, TIMBER, WOOD } from "./palette.js";

/**
 * The canvas, scene and camera; the model is read
 * @param {Made} made
 */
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

/**
 * The planes that slice the picture, and a steady chance
 * @param {Made} made
 */
export function cuts({ renderer }) {
  // one plane eats the scene from the right; one keeps the mirror picture above the street
  const cut = new T.Plane(new T.Vector3(1, 0, 0), 60),
    above = new T.Plane(new T.Vector3(0, 1, 0), 0.28);
  renderer.clippingPlanes = [cut];
  const rnd = steady(7);
  return { cut, above, rnd };
}

/** What everything is made of; the inside of a cut shows flat */
export function materials() {
  const DAY = { value: 0 }; // 0 night, 1 day
  const solid = (color, options = {}) => {
    const { roughness, metalness, ...rest } = options,
      material = new T.MeshLambertMaterial({
        color,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        ...rest,
      });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uDay = DAY;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\n uniform float uDay;")
        .replace("#include <dithering_fragment>", cutFace);
      if (!options.userData?.planks) {
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\n varying vec3 vP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;");
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", solidNoise)
          .replace(
            "#include <color_fragment>",
            "#include <color_fragment>\n diffuseColor.rgb*=.88+.2*pN(vP*1.6)+.035*pN(vP*vec3(22.,4.,22.));",
          );
      }
      if (options.userData?.planks) {
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\n varying vec3 vP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;");
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\n varying vec3 vP; float h1(float n){return fract(sin(n*91.7)*4371.3);}",
          )
          .replace("#include <color_fragment>", solidGrain);
      }
    };
    if (options.userData?.planks) material.customProgramCacheKey = () => "planks";
    return material;
  };
  const steel = solid(STEEL.night, { roughness: 0.55, metalness: 0.35 }),
    pale = solid(PALE),
    wood = solid(WOOD, { userData: { planks: 1 } }),
    timber = solid(TIMBER),
    furn = solid(FURNITURE);
  const glass = new T.MeshLambertMaterial({
    color: GLASS.night,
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
  frost.onBeforeCompile = (shader) => {
    shader.uniforms.uDay = DAY;
    shader.uniforms.uCut = CUT;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n varying vec3 vP, vQ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position; vQ = normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", frostCracks)
      .replace("#include <color_fragment>", frostPanes);
  };
  const cable = new T.MeshBasicMaterial({ color: CABLE, fog: false, toneMapped: false });
  const MATS = { steel, pale, wood, timber, furn, glass, frost };
  return { DAY, solid, steel, pale, timber, furn, glass, CUT, cable, MATS };
}
