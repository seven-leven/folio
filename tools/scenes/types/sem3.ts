/** What Semester 3's parts make, and which part makes it: the types come from the code itself. See kit.ts. */
import type * as background from "scenes/sem3/background.js";
import type * as context from "scenes/sem3/context.js";
import type * as design from "scenes/sem3/design.js";
import type * as finish from "scenes/sem3/finish.js";
import type * as frame from "scenes/sem3/frame.js";
import type * as life from "scenes/sem3/life.js";
import type * as look from "scenes/sem3/look.js";
import type * as night from "scenes/sem3/night.js";
import type * as views from "scenes/sem3/views.js";
import type { From, Page } from "types/kit.ts";

export interface Made extends Page {
  state: State;

  // look.canvas
  pack: From<typeof look.canvas, "pack">;
  people: From<typeof look.canvas, "people">;
  renderer: From<typeof look.canvas, "renderer">;
  canvas: From<typeof look.canvas, "canvas">;
  scene: From<typeof look.canvas, "scene">;
  camera: From<typeof look.canvas, "camera">;

  // look.cuts
  cut: From<typeof look.cuts, "cut">;
  above: From<typeof look.cuts, "above">;
  rnd: From<typeof look.cuts, "rnd">;

  // look.materials
  DAY: From<typeof look.materials, "DAY">;
  solid: From<typeof look.materials, "solid">;
  steel: From<typeof look.materials, "steel">;
  pale: From<typeof look.materials, "pale">;
  timber: From<typeof look.materials, "timber">;
  furn: From<typeof look.materials, "furn">;
  glass: From<typeof look.materials, "glass">;
  CUT: From<typeof look.materials, "CUT">;
  cable: From<typeof look.materials, "cable">;
  MATS: From<typeof look.materials, "MATS">;

  // design.building
  skeleton: From<typeof design.building, "skeleton">;
  storeys: From<typeof design.building, "storeys">;
  needles: From<typeof design.building, "needles">;
  pen: From<typeof design.building, "pen">;

  // design.extent
  box: From<typeof design.extent, "box">;

  // context.neighbours
  dark: From<typeof context.neighbours, "dark">;
  ink: From<typeof context.neighbours, "ink">;
  faint: From<typeof context.neighbours, "faint">;
  siteLeft: From<typeof context.neighbours, "siteLeft">;
  glowM: From<typeof context.neighbours, "glowM">;

  // context.street
  mirror: From<typeof context.street, "mirror">;
  wet: From<typeof context.street, "wet">;
  road: From<typeof context.street, "road">;
  street: From<typeof context.street, "street">;
  paveM: From<typeof context.street, "paveM">;
  kerbM: From<typeof context.street, "kerbM">;
  slabs: From<typeof context.street, "slabs">;
  land: From<typeof context.street, "land">;

  // context.entranceTree
  tree: From<typeof context.entranceTree, "tree">;

  // context.bikes
  bikeM: From<typeof context.bikes, "bikeM">;

  // context.underground
  below: From<typeof context.underground, "below">;

  // background.skies
  heaven: From<typeof background.skies, "heaven">;

  // life.people
  folk: From<typeof life.people, "folk">;

  // finish.paper
  flat: From<typeof finish.paper, "flat">;
  sheet: From<typeof finish.paper, "sheet">;

  // night.lights
  sky: From<typeof night.lights, "sky">;
  lamps: From<typeof night.lights, "lamps">;
  sun: From<typeof night.lights, "sun">;
  fill: From<typeof night.lights, "fill">;
  moon: From<typeof night.lights, "moon">;
  wash: From<typeof night.lights, "wash">;

  // night.dayAndNight
  wantDay: From<typeof night.dayAndNight, "wantDay">;
  dawn: From<typeof night.dayAndNight, "dawn">;

  // views.parti
  act: From<typeof views.parti, "act">;

  // views.camera
  eye: From<typeof views.camera, "eye">;
  target: From<typeof views.camera, "target">;
  size: From<typeof views.camera, "size">;
  place: From<typeof views.camera, "place">;

  // views.controls
  caption: From<typeof views.controls, "caption">;
  isWhole: From<typeof views.controls, "isWhole">;
  play: From<typeof views.controls, "play">;

  // frame.sizes
  resize: From<typeof frame.sizes, "resize">;

  // frame.frames
  frame: From<typeof frame.frames, "frame">;

  // frame.ready
  lighter: From<typeof frame.ready, "lighter">;
}

/** What changes while the scene runs */
export interface State {
  /** Where the story is, 0 to 1, and where the picture has got to */
  spot: number;
  view: number;
  playing: boolean;
  /** 0 night, 1 day */
  day: number;
  /** How brightly the lamp on a floor is lit */
  lampOn: (floor: number) => number;
  yaw: number;
  pitch: number;
  /** The section closed again at the end, and how far */
  whole: boolean;
  out: number;
  settle: boolean;
  shown: boolean | null;
  /** Frames drawn, and how many to one of the mirror */
  count: number;
  mirrorEvery: number;
  /** The view the shadows were last drawn for */
  baked: number;
}
