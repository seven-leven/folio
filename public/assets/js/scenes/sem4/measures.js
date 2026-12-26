/** Levels and places the parts share, in metres. */

export const CUT = 1.6; // where the 1:40 section is cut
export const WHOLE = 9; // the cut plane when nothing is cut
// The section sheet (9260 x 6438 px) placed on the model by its roof edge and eaves
export const SHEET = { x: -8.13, y: 8.236, w: 13.43, h: 9.335 };
// A point on board 19's section, in metres
export const at19 = (x, y) => [(x - 296) / 134.8 - 5.53, 8.01 - (y - 220) / 134.8];
export const SHEET_UNIT = SHEET.w / 1400; // one step on the sheet the figures were cut from
export const PAIR = -1.7 - CUT; // how deep the two at the table sit
