// The pen. Every material is a mark made here from numbers, laid out in metres on the surface (u along the piece,
// v across it), so strokes stay put as you turn it. Two pictures come out of one pass: tone + ink, and what the
// outline pen needs (normal, piece, distance).
import * as T from "three";
import { NOISE, vert, frag } from "../shaders/pen.js";
export const M = {
  grass: 0,
  timber: 1,
  slat: 2,
  glass: 3,
  terrazzo: 4,
  steel: 5,
  plaster: 6,
  mass: 7,
  sprite: 8,
  screed: 9,
  membrane: 10,
  gravel: 11,
  soil: 12,
  concrete: 13,
  slab: 14,
  art: 15,
  flash: 16,
  solar: 17,
};
export const U = {
  uSun: { value: new T.Vector3(-0.5, 0.75, 0.62).normalize() },
  uShade: { value: null },
  uShadeM: { value: new T.Matrix4() },
  uCut: { value: 99 },
  uTop: { value: 99 },
  uPath: { value: [] },
  uHole: { value: [] },
  uWinA: { value: null },
  uWinB: { value: null },
  uDoor: { value: null },
  uBare: { value: 0 },
  uBot: { value: -9 },
  uStep: { value: 0 },
  uDeep: { value: 0 },
  uHatch: { value: 1 },
  uOpen: { value: 0 },
  uNode: { value: new T.Vector3(0, 3.02, 6.5) },
  uPx: { value: 1 },
  uEye: { value: new T.Vector3() },
  uFade: { value: 1 },
};
export const NOISE_GLSL = NOISE;
const all = [];
// No two strokes lean alike: each mark and each piece is numbered, and the number is its handwriting. Every part starts
// from numbers of its own, so adding a bench doesn't redraw the trees.
const hand = { mark: 0, piece: 5000 };
export const handFrom = (mark, piece) => Object.assign(hand, { mark, piece });
export const nextPiece = () => hand.piece++;
// each material keeps only its own part of the drawing code, so the first load is quicker
const kept = {},
  only = (mat) =>
    (kept[mat] ??= (() => {
      let s = frag,
        from = 0;
      const re = /if\((uMat==\d+(?:\|\|uMat==\d+)*)\)\{/g;
      for (;;) {
        re.lastIndex = from;
        const m = re.exec(s);
        if (!m) return s;
        const open = m.index + m[0].length;
        from = open;
        if (m[1].split("||").some((t) => +t.slice(6) === mat)) continue;
        let d = 1,
          i = open;
        for (; d; i++) {
          if (s[i] === "/" && s[i + 1] === "/") while (s[i] !== "\n") i++;
          if (s[i] === "{") d++;
          else if (s[i] === "}") d--;
        }
        s = s.slice(0, m.index) + "if(false){" + s.slice(i - 1);
      }
    })());
export const setAll = (k, v) => all.forEach((m) => (m.uniforms[k].value = v));
export function mark(
  mat,
  {
    col = 0xffffff,
    cell = [0, 0, 1, 1],
    prio = 0,
    pic = null,
    edge = 1,
    hole = 0,
    win = 0,
    lo = 0,
    hi = 10,
    down = 0,
    warm = 0,
    side = T.DoubleSide,
  } = {},
) {
  const m = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: vert,
    defines: { uMat: mat },
    fragmentShader: only(mat),
    side,
    uniforms: {
      ...U,
      uSeed: { value: mat * 1.37 + hand.mark++ * 0.61 },
      uPrio: { value: prio },
      uEdge: { value: edge },
      uHoley: { value: hole },
      uWin: { value: win },
      uShow: { value: 1 },
      uLo: { value: lo },
      uHi: { value: hi },
      uDown: { value: down },
      uPic: { value: pic },
      uWarm: { value: warm },
      uCol: { value: new T.Color().setHex(col, T.LinearSRGBColorSpace) },
      uCell: { value: new T.Vector4(...cell) },
    },
  });
  if (mat === M.glass && prio < 0)
    Object.assign(m, {
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    });
  all.push(m);
  return m;
}
// The outline pen and the paper: finds where one thing ends and another starts, and draws it with a loose hand
export const SHEET = {
  uA: { value: null },
  uB: { value: null },
  uC: { value: null },
  uR: { value: new T.Vector2() },
  uPx: U.uPx,
  uSky: { value: 0 },
  uLow: { value: -0.2 },
  uInk: { value: new T.Color(0x1d1d1f) },
  uT: { value: 0 },
  uInv: { value: new T.Matrix4() },
  uEye: U.uEye,
  uDraw: { value: 1 },
  uPaint: { value: null },
  uHorizon: { value: 0 },
  uTele: { value: new T.Vector2() },
  uNight: { value: 0 },
};
