/** Behind everything: sky, stars, sea and breeze. */
/** @import { Made } from "types/sem5.ts" */
import * as T from "three";
import { stars } from "./background/stars.js";
import { PHONE } from "./lighten.js";
import { WATERLINE } from "./measures.js";
import {
  skyVertex,
  skyFragment,
  seaVertex,
  seaFragment,
  waterSheetVertex,
  waterSheetFragment,
} from "./shaders/background.js";

const FINE = PHONE ? 130 : 220; // squares along each side of the sea

/**
 * The island far off
 * @param {Made} made
 */
export function island({ scene, cut }) {
  const isle = cut("bed", scene, { file: "v31_island", x: -30, y: WATERLINE + 3.1, z: -95, w: 34, h: 7.8, order: 1 });
  return { isle };
}

/**
 * The sky, the sea's surface, and the sheet of water the section cuts through
 * @param {Made} made
 */
export function skyAndSea({ tex, scene, SHARED, sea, WAVE, near }) {
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(300, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { ...SHARED, sky: { value: tex("sky") } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
      }),
    ),
  ).renderOrder = -5;
  const charted = stars(scene, SHARED);
  const seaGeometry = new T.PlaneGeometry(260, 260, FINE, FINE);
  seaGeometry.rotateX(-Math.PI / 2);
  const surf = new T.Mesh(
    seaGeometry,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: {
        ...SHARED,
        homes: { value: [new T.Vector2(), ...near.map((g) => new T.Vector2(g.position.x, g.position.z))] },
      },
      vertexShader: seaVertex({ WAVE, WATERLINE }),
      fragmentShader: seaFragment({ near }),
    }),
  );
  surf.frustumCulled = false;
  surf.renderOrder = 2;
  scene.add(surf);
  const sheet = new T.Mesh(
    new T.PlaneGeometry(240, 46, PHONE ? 480 : 960, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: SHARED,
      vertexShader: waterSheetVertex({ WAVE, WATERLINE }),
      fragmentShader: waterSheetFragment({ WATERLINE }),
    }),
  );
  sheet.renderOrder = 4;
  sheet.frustumCulled = false;
  sea.add(sheet);
  return { charted, sheet };
}
