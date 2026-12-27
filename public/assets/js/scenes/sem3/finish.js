/** The finish of Semester 3: paper grain and darkened corners over the whole picture. */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { paperVertex, paperFragment } from "./shaders/look.js";

/**
 * Paper grain and darkened corners over the whole picture
 * @param {Made} made
 */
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
