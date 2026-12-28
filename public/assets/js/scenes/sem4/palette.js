/**
 * The drawing's colours, the same from outside and in the section: those of the 1:40 section. Here are the colours used in
 * more than one place and those of the design's own materials: change them here. One-off colours stay where they are used.
 */

export const LINE = 0x4f6765; // the pen, and what is cut through
export const LINE_SOFT = 0x7f9391; // finer lines
export const LINE_PALE = 0x7f9f9d; // people, plants and what they use
export const PAPER = 0xfafafa;
export const TIMBER = 0xf0ddd5; // timber, and the frame
export const CONCRETE = 0xbdbcbe; // concrete that is cut through
export const TANK = 0xd3e3e4;

/** What each kind of surface is tinted */
export const SURFACE = {
  concrete: 0xc9c8ca,
  footing: 0xc4c3c5,
  wall: 0xf1f3f3,
  misc: 0xf0f2f2,
  rail: 0xf8eae6,
  stair: 0xeceeee,
  boundary: 0xf6efec,
  plastic: 0x7f8b8b,
  cloth: 0xf3e3dc,
  paver: 0xe9e4dc,
  metal: 0xb9cccd,
  exwall: 0xf4f5f5,
  exroof: 0xe4e7e7,
  exshower: 0xeceeee,
  extruss: 0xf6e6e0,
};
/** What shows where it is cut through, if not the pen's colour or concrete */
export const CUT_THROUGH = {
  footing: 0xb8b7b9,
  deck: 0xf0d9cf,
  plastic: 0x2f4042,
  cloth: 0x8f7f7a,
  paver: 0xa9aba6,
  timber: 0xcf9d88,
  extruss: 0xe2bda9,
};

// The pictures of the rooms and furniture
export const WHITE = "#fbfbfa";
export const PINK = "#f0dbd2";
export const ROSE = "#e6bcae";
export const AQUA = "#c4e4e7";
export const GREY = "#dde2e2";
export const WOOD = "#ecd3c3";
export const SAGE = "#bcd0c2";

/** The houses across the road */
export const STREET = {
  WHITE: "#fbfbfa",
  GREY: "#dde2e2",
  WOOD: "#e3c4ae",
  SEA: "#b5dad6",
  LEMON: "#f1e6c2",
  ROSE: "#efcfc3",
  MINT: "#cfe2cf",
  CORAL: "#ebe4d8",
  RUST: "#dcae9d",
  TEAL: "#8fbcb9",
  ZINC: "#ccd5d7",
  LEAF: "#a9c8ae",
};

// for the shaders
export const JOINT = "vec3(.36,.47,.47)"; // the lines between boards and blocks
export const SHADE = "vec3(.10,.085,.06)"; // taken off where a cloud passes
