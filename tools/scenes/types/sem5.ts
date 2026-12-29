/** What Semester 5's parts make, and which part makes it: the types come from the code itself. See kit.ts. */
import type * as background from "scenes/sem5/background.js";
import type * as context from "scenes/sem5/context.js";
import type * as design from "scenes/sem5/design.js";
import type * as finish from "scenes/sem5/finish.js";
import type * as frame from "scenes/sem5/frame.js";
import type * as furniture from "scenes/sem5/design/furniture.js";
import type * as life from "scenes/sem5/life.js";
import type * as look from "scenes/sem5/look.js";
import type * as views from "scenes/sem5/views.js";
import type { WebGLRenderTarget } from "three";
import type { From, Page } from "types/kit.ts";

export interface Made extends Page {
  state: State;

  // look.canvas
  pack: From<typeof look.canvas, "pack">;
  tex: From<typeof look.canvas, "tex">;
  renderer: From<typeof look.canvas, "renderer">;
  scene: From<typeof look.canvas, "scene">;
  camera: From<typeof look.canvas, "camera">;
  controls: From<typeof look.canvas, "controls">;

  // look.light
  SHARED: From<typeof look.light, "SHARED">;
  night: From<typeof look.light, "night">;
  sun: From<typeof look.light, "sun">;
  house: From<typeof look.light, "house">;
  card: From<typeof look.light, "card">;
  sea: From<typeof look.light, "sea">;
  far: From<typeof look.light, "far">;
  WAVE: From<typeof look.light, "WAVE">;

  // look.materials
  look: From<typeof look.materials, "look">;
  solo: From<typeof look.materials, "solo">;
  skin: From<typeof look.materials, "skin">;

  // look.scissors
  cut: From<typeof look.scissors, "cut">;
  inside: From<typeof look.scissors, "inside">;

  // look.tools
  solid: From<typeof look.tools, "solid">;
  vec: From<typeof look.tools, "vec">;
  pic: From<typeof look.tools, "pic">;
  rope: From<typeof look.tools, "rope">;
  strand: From<typeof look.tools, "strand">;
  ring: From<typeof look.tools, "ring">;
  deckGlow: From<typeof look.tools, "deckGlow">;

  // design.house
  main: From<typeof design.house, "main">;

  // design.plants
  faces: From<typeof design.plants, "faces">;

  // design.rooms
  room: From<typeof furniture.rooms, "room">;
  rad: From<typeof furniture.rooms, "rad">;

  // design.details
  gangway: From<typeof design.details, "gangway">;
  slide: From<typeof design.details, "slide">;

  // design.services
  flow: From<typeof design.services, "flow">;

  // context.moorings
  hullR: From<typeof context.moorings, "hullR">;
  tether: From<typeof context.moorings, "tether">;
  bottom: From<typeof context.moorings, "bottom">;

  // context.neighbours
  walks: From<typeof context.neighbours, "walks">;
  ride: From<typeof context.neighbours, "ride">;
  near: From<typeof context.neighbours, "near">;
  between: From<typeof context.neighbours, "between">;

  // background.island
  isle: From<typeof background.island, "isle">;

  // background.skyAndSea
  charted: From<typeof background.skyAndSea, "charted">;
  sheet: From<typeof background.skyAndSea, "sheet">;

  // life.cutOuts
  fixed: From<typeof life.cutOuts, "fixed">;
  plane: From<typeof life.cutOuts, "plane">;
  boat: From<typeof life.cutOuts, "boat">;

  // life.people
  flyers: From<typeof life.people, "flyers">;
  grip: From<typeof life.people, "grip">;

  // life.seaAndAir
  kite: From<typeof life.seaAndAir, "kite">;
  beat: From<typeof life.seaAndAir, "beat">;
  line: From<typeof life.seaAndAir, "line">;
  reefFish: From<typeof life.seaAndAir, "reefFish">;
  hunt: From<typeof life.seaAndAir, "hunt">;
  alive: From<typeof life.seaAndAir, "alive">;
  blow: From<typeof life.seaAndAir, "blow">;

  // finish.postcard
  dusk: From<typeof finish.postcard, "dusk">;
  post: From<typeof finish.postcard, "post">;
  postScene: From<typeof finish.postcard, "postScene">;
  postCamera: From<typeof finish.postcard, "postCamera">;

  // finish.outline
  TURN: From<typeof finish.outline, "TURN">;
  outline: From<typeof finish.outline, "outline">;

  // views.floating
  float: From<typeof views.floating, "float">;
  push: From<typeof views.floating, "push">;
  still: From<typeof views.floating, "still">;

  // frame.sizes
  resize: From<typeof frame.sizes, "resize">;

  // frame.frames
  frame: From<typeof frame.frames, "frame">;

  // frame.ready
  lighter: From<typeof frame.ready, "lighter">;
}

/** What changes while the scene runs */
export interface State {
  held: number;
  /** Frames to one of the shadows */
  shadowEvery: number;
  rt: WebGLRenderTarget;
  mask: WebGLRenderTarget;
}
