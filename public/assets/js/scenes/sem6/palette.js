/**
 * The colours of the final board.
 * Colours used in more than one place, and those of the design's own materials: change them here. One-off colours stay
 * where they are used.
 */

/** The six colours of the artwork, which the building breaks out of */
export const ATOLL = {
  turquoise: "#12a89d",
  coral: "#e8553e",
  saffron: "#f5a623",
  leaf: "#5aa02c",
  ocean: "#1d5fae",
  frangipani: "#f08aa6",
};
export const RED = "#a63d40"; // the rail along the one walk
export const WHITE = "#f4f0e8";
export const DARK = "#4a4642";

/** The building, its ground and its furniture, by the names of the model's materials */
export const MATERIALS = {
  M01_concrete: "#e9dfcf",
  M02_render: "#efe8dc",
  M02_stone: "#e2d8c8",
  M03_ola: "#dcd5ca",
  M04_joali: "#c4955f",
  M04_jaali: "#c08a55",
  M04_screen: "#c4955f",
  RAFT: "#e9dfcf",
  M06_aluminium: "#f6f2ea",
  M07_glass_soft: "#bcd3d3",
  M08_steel: "#f6f2ea",
  M08_stair: "#efe6d6",
  M09_red_rail: RED,
  M11_setts: "#dcc6a3",
  M15_grille: "#c3bcb0",
  POOL: "#86c9c6",
  SOIL: "#8d7358",
  CTX_green: "#9ab56a",
  CTX_rock: "#cbc3b4",
  ATOLL_turquoise: ATOLL.turquoise,
  ATOLL_coral: ATOLL.coral,
  ATOLL_saffron: ATOLL.saffron,
  ATOLL_leaf: ATOLL.leaf,
  ATOLL_ocean: ATOLL.ocean,
  ATOLL_frangipani: ATOLL.frangipani,
  K_coral: "#d9604a",
  K_saffron: "#e3a63f",
  K_leaf: "#6f9a48",
  K_ocean: "#2f629f",
  K_teal: "#2f9a92",
  K_pink: "#dd92a4",
  K_white: WHITE,
  K_dark: DARK,
  K_grey: "#b9b3a8",
  K_steelblue: "#8fa9b8",
  K_mirror: "#cfdfe0",
  K_lamp: "#f6e3bd",
  K_crust: "#c98f52",
  K_water: "#cfe9ea",
  K_beach: "#7fb3c9",
  K_study: "#e2c27f",
  K_work: "#8fb8b8",
  K_res: "#dda697",
  sand: "#ecdfc3",
  path: "#efeae1",
  road: "#d9d4cb",
  green: "#a9bf78",
};

/** What each kind of room is written in */
export const WRITING = { beach: "#2f7f9d", study: "#a8791f", work: "#2f7a7a", res: "#b0563f", service: "#6b655c" };

export const LEAVES = ["#7f9e52", "#5f7d3c", "#9ab56a", "#6d8f48"];
export const BARK = "#8a6a4f";
/** The clothes: the artwork's colours and two more */
export const CLOTHES = [...Object.values(ATOLL), "#29b6e3", "#c2185b"];
export const SKIN = ["#8a5a3c", "#a06a47", "#75492f", "#b27a55"];
export const HAIR = ["#231c1a", "#2e2420", "#1b1718"];
export const SCARVES = ["#efe3cf", "#33415f", RED, "#d8a7a0", "#5f7d3c"];
