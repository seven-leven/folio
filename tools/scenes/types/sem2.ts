/** What Semester 2's parts make, and which part makes it: the types come from the code itself. See kit.ts. */
import type * as background from "scenes/sem2/background.js";
import type * as context from "scenes/sem2/context.js";
import type * as design from "scenes/sem2/design.js";
import type * as finish from "scenes/sem2/finish.js";
import type * as frame from "scenes/sem2/frame.js";
import type * as life from "scenes/sem2/life.js";
import type * as look from "scenes/sem2/look.js";
import type * as places from "scenes/sem2/views/places.js";
import type * as views from "scenes/sem2/views.js";
import type { From, Page } from "types/kit.ts";

export interface Made extends Page {
  state: State;

  // look.canvas
  calm: From<typeof look.canvas, "calm">;
  asked: From<typeof look.canvas, "asked">;
  rhino: From<typeof look.canvas, "rhino">;
  renderer: From<typeof look.canvas, "renderer">;
  scene: From<typeof look.canvas, "scene">;
  camera: From<typeof look.canvas, "camera">;
  canvas: From<typeof look.canvas, "canvas">;

  // look.tools
  groups: From<typeof look.tools, "groups">;
  group: From<typeof look.tools, "group">;
  add: From<typeof look.tools, "add">;
  show: From<typeof look.tools, "show">;
  join: From<typeof look.tools, "join">;
  tex: From<typeof look.tools, "tex">;

  // design.massing
  mass: From<typeof design.massing, "mass">;

  // design.building
  starM: From<typeof design.building, "starM">;
  spokeM: From<typeof design.building, "spokeM">;
  ringM: From<typeof design.building, "ringM">;

  // design.floorSample
  SAMPLE: From<typeof design.floorSample, "SAMPLE">;
  lifts: From<typeof design.floorSample, "lifts">;

  // design.insides
  furniture: From<typeof design.insides, "furniture">;
  artRows: From<typeof design.insides, "artRows">;
  live: From<typeof design.insides, "live">;
  floorArt: From<typeof design.insides, "floorArt">;
  mobile: From<typeof design.insides, "mobile">;
  mob: From<typeof design.insides, "mob">;
  firstFloor: From<typeof design.insides, "firstFloor">;

  // design.loads
  loads: From<typeof design.loads, "loads">;

  // context.park
  parkT: From<typeof context.park, "parkT">;
  trees: From<typeof context.park, "trees">;
  treeQ: From<typeof context.park, "treeQ">;
  plants: From<typeof context.park, "plants">;

  // background.clouds
  clouds: From<typeof background.clouds, "clouds">;

  // life.visitors
  ROW_SHARE: From<typeof life.visitors, "ROW_SHARE">;
  men: From<typeof life.visitors, "men">;

  // life.kite
  kite: From<typeof life.kite, "kite">;
  string: From<typeof life.kite, "string">;

  // finish.sheet
  size: From<typeof finish.sheet, "size">;
  tgt: From<typeof finish.sheet, "tgt">;
  paper: From<typeof finish.sheet, "paper">;
  flat: From<typeof finish.sheet, "flat">;
  cutZ: From<typeof finish.sheet, "cutZ">;
  cutY: From<typeof finish.sheet, "cutY">;
  castShade: From<typeof finish.sheet, "castShade">;

  // views.places
  VIEWS: From<typeof places.places, "VIEWS">;
  cur: From<typeof places.places, "cur">;

  // views.controls
  over: From<typeof views.controls, "over">;
  legend: From<typeof views.controls, "legend">;
  pick: From<typeof views.controls, "pick">;
  STEPS: From<typeof views.controls, "STEPS">;
  play: From<typeof views.controls, "play">;

  // frame.sizes
  resize: From<typeof frame.sizes, "resize">;
  pos: From<typeof frame.sizes, "pos">;
  tan: From<typeof frame.sizes, "tan">;
  right: From<typeof frame.sizes, "right">;
  eye: From<typeof frame.sizes, "eye">;
  INKS: From<typeof frame.sizes, "INKS">;

  // frame.frames
  frame: From<typeof frame.frames, "frame">;

  // frame.ready
  lighter: From<typeof frame.ready, "lighter">;
}

/** What changes while the scene runs */
export interface State {
  /** The view asked for: a key of VIEWS */
  view: string;
  yaw: number;
  pitch: number;
  zoom: number;
  spin: number;
  /** Where the hand was, while it drags */
  drag: [x: number, y: number] | null;
  playing: boolean;
  playedTo: number;
  dark: boolean;
  blue: boolean;
  /** Dots to a pixel, and the most allowed */
  dots: number;
  most: number;
  width: number;
  height: number;
  tags: any[];
}
