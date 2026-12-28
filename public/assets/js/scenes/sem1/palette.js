/**
 * Colours used in more than one place, and those of the design's own materials: change them here. One-off colours stay
 * where they are used.
 */

export const INK = "#34322f";
const LIGHT_FLOOR = "#dcb25f";
const DARK_FLOOR = "#a9553a";

// What each surface is painted with, by the model's material names: [name, colour, opacity].
// The first match wins; anything else, or a null colour, keeps its own. A fourth value is a fixed material number, for the shader.
export const PALETTE = /** @type {[name: RegExp, colour: string, opacity?: number, order?: number][]} */ ([
  [/led strip/i, "#fff0cf", 1, 95], // lit at night
  [/^air$/i, "#ffffff", 0.62], // the fan's breeze, in white
  [/blade|petal|flower eye/i, null, 1, 92], // the garden: paint only, no pen
  [/leaf|bark/i, null, 1, 96], // the tree: brush dabs, no pen
  [/^book /i, null, 1, 97], // the books: colour alone
  [/glass/i, "#86cde3", 0.2],
  [/floor dark/i, DARK_FLOOR, 1, 94], // the outer bands: swirling grain,
  [/floor light/i, LIGHT_FLOOR, 1, 94],
  [/^\*2$/, LIGHT_FLOOR],
  [/^\*3$/, DARK_FLOOR],
  [/parquet|cherry/i, "#c08a45"],
  [/color i03/i, "#c3c6cc", 1, 93], // the bean bag: an outline, no creases,
  [/quartz/i, "#e9e6df"],
  [/aluminum/i, "#aab2b9"],
  [/material_10/i, "#4a4744"],
]);
