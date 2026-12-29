/**
 * Colours used in more than one place, and those of the design's own materials: change them here. One-off colours stay
 * where they are used.
 */

const CUT_WOOD = 0xd9b98f;

/**
 * What each material's texture is tinted with, and what shows where it is cut through
 * @satisfies {Record<string, [tint: number, cut: number]>}
 */
export const TINT = /** @type {const} */ ({
  wood: [0xffffff, CUT_WOOD],
  walk: [0xffffff, CUT_WOOD],
  concrete: [0xe9e2d6, 0xd9b6a8],
  steel: [0xe6eaec, 0xb9c2c8],
  frame: [0xa9b4bb, 0x7d8890],
  iron: [0x4c4d52, 0x333338],
  rubber: [0x4a474a, 0x2c2a2c],
  paper: [0xfffaf0, 0xd8cdbd],
  roof: [0xe3dcc0, 0xcbbfae],
  rope: [0xd8c6a0, 0xe6dcc4],
  tray: [0xd9ddd2, 0xe6e9df],
  solar: [0x2f4f8c, 0x22386a],
  // furniture
  linen: [0xfffdf6, 0xe6dfd0],
  cloth: [0xb9ab98, 0x9c8f7d],
  oak: [0xffe2b8, CUT_WOOD],
  walnut: [0xd6a27c, 0xa87a58],
  china: [0xffffff, 0xe8e8e4],
  moss: [0x7f8a63, 0x6b7553],
  navy: [0x55648c, 0x465276],
  // the machines
  drum: [0xdfe6df, 0xb9c4ba],
  case: [0xf6f3ea, 0xd8d3c6],
  // round the houses
  bark: [0x9a8a78, 0x9a8a78],
  bench: [0xf0d6b4, CUT_WOOD],
});

/** What runs in the pipes */
export const RAIN = 0x5fb4d8,
  GREY = 0x8fb8a6,
  LIVE = 0x8dbb4e,
  POWER = 0xf2a53c,
  SEA = 0x3f7fae;
/** What is kept in the hull */
export const KEPT = { ballast: 0x2f5f86, grey: 0x6f9586, rain: 0x4a9cc4, black: 0x5a4256 };

// for the shaders
export const DEEP = "vec3(.045,.27,.36)"; // and what is far off under water
/** The lagoon from above: over grass or a deeper place, and over pale sand. */
export const LAGOON = ["vec3(.03,.33,.43)", "vec3(.25,.68,.66)"];
export const GLOW = "vec3(.42,3.4,4.6)"; // the algae that light up at night where the water is stirred
export const HAZE = "vec3(.55,.66,.72)"; // what is far away goes this colour
export const HORIZON = "vec3(.66,.78,.83)"; // where the sea meets the sky
export const DARK = "vec3(.27,.34,.50)"; // what night leaves of a colour
