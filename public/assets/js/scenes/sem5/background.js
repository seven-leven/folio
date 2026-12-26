/** Behind everything: sky, stars, sea and breeze. */
import * as T from "three";
import { stars } from "./background/stars.js";
import { WL } from "./measures.js";
import {
  skyVertex,
  skyFragment,
  seaVertex,
  seaFragment,
  waterSheetVertex,
  waterSheetFragment,
} from "./shaders/background.js";

/** The island far off */
export function island({ scene, cut }) {
  const isle = cut("bed", scene, { file: "v31_island", x: -30, y: WL + 3.1, z: -95, w: 34, h: 7.8, order: 1 });
  return { isle };
}

/** The sky, the sea's surface, and the sheet of water the section cuts through */
export function skyAndSea({ tex, scene, U, sea, WAVE, near }) {
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(300, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { ...U, sky: { value: tex("sky") } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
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
      vertexShader: seaVertex({ WAVE, WL }),
      fragmentShader: seaFragment({ near }),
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
      vertexShader: waterSheetVertex({ WAVE, WL }),
      fragmentShader: waterSheetFragment({ WL }),
    }),
  );
  sheet.renderOrder = 4;
  sheet.frustumCulled = false;
  sea.add(sheet);
  return { charted, sheet };
}
