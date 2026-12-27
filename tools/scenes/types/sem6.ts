/** What Semester 6's parts make, and which part makes it: the types come from the code itself. See kit.ts. */
import type * as context from "scenes/sem6/context.js";
import type * as design from "scenes/sem6/design.js";
import type * as finish from "scenes/sem6/finish.js";
import type * as frame from "scenes/sem6/frame.js";
import type * as life from "scenes/sem6/life.js";
import type * as look from "scenes/sem6/look.js";
import type * as views from "scenes/sem6/views.js";
import type { From, Page } from "types/kit.ts";

export interface Made extends Page {
  state: State;

  // look.canvas
  head: From<typeof look.canvas, "head">;
  way: From<typeof look.canvas, "way">;
  part: From<typeof look.canvas, "part">;
  renderer: From<typeof look.canvas, "renderer">;
  canvas: From<typeof look.canvas, "canvas">;
  over: From<typeof look.canvas, "over">;
  scene: From<typeof look.canvas, "scene">;
  camera: From<typeof look.canvas, "camera">;

  // look.lowSun
  toSun: From<typeof look.lowSun, "toSun">;

  // design.house
  groups: From<typeof design.house, "groups">;
  SHAPING: From<typeof design.house, "SHAPING">;
  floor: From<typeof design.house, "floor">;

  // design.artwork
  stone: From<typeof design.artwork, "stone">;

  // context.greenery
  green: From<typeof context.greenery, "green">;
  line: From<typeof context.greenery, "line">;

  // context.ground
  earth: From<typeof context.ground, "earth">;

  // life.people
  folk: From<typeof life.people, "folk">;
  climber: From<typeof life.people, "climber">;
  town: From<typeof life.people, "town">;

  // finish.passes
  sunT: From<typeof finish.passes, "sunT">;
  blank: From<typeof finish.passes, "blank">;
  sun: From<typeof finish.passes, "sun">;
  aim: From<typeof finish.passes, "aim">;
  renderTarget: From<typeof finish.passes, "renderTarget">;
  post: From<typeof finish.passes, "post">;
  screenScene: From<typeof finish.passes, "screenScene">;
  screenCamera: From<typeof finish.passes, "screenCamera">;

  // views.shopTour
  street: From<typeof views.shopTour, "street">;

  // views.sectionTour
  sec: From<typeof views.sectionTour, "sec">;

  // views.camera
  asked: From<typeof views.camera, "asked">;
  tour: From<typeof views.camera, "tour">;
  pose: From<typeof views.camera, "pose">;

  // views.words
  where: From<typeof views.words, "where">;
  words: From<typeof views.words, "words">;

  // views.stages
  set: From<typeof views.stages, "set">;

  // views.controls
  pick: From<typeof views.controls, "pick">;
  dark: From<typeof views.controls, "dark">;

  // frame.draws
  draw: From<typeof frame.draws, "draw">;

  // frame.sizes
  resize: From<typeof frame.sizes, "resize">;
  frame: From<typeof frame.sizes, "frame">;
  lighter: From<typeof frame.sizes, "lighter">;
}

/** What changes while the scene runs */
export interface State {
  /** The view asked for: a key of the row of buttons */
  view: string;
  /** Where the story is, 0 to 1, and where it stops */
  told: number;
  stopAt: number;
  playing: boolean;
  turn: number;
  tip: number;
  zoom: number;
  court: number;
  night: number;
  nightTo: number;
  cutOn: boolean;
  held: number;
  /** Something moved: draw again */
  dirty: boolean;
}
