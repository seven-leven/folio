/** What Semester 4's parts make, and which part makes it: the types come from the code itself. See kit.ts. */
import type * as background from "scenes/sem4/background.js";
import type * as context from "scenes/sem4/context.js";
import type * as design from "scenes/sem4/design.js";
import type * as finish from "scenes/sem4/finish.js";
import type * as frame from "scenes/sem4/frame.js";
import type * as inside from "scenes/sem4/design/inside.js";
import type * as life from "scenes/sem4/life.js";
import type * as look from "scenes/sem4/look.js";
import type * as outside from "scenes/sem4/design/outside.js";
import type * as views from "scenes/sem4/views.js";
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

  // look.inks
  plane: From<typeof look.inks, "plane">;
  clip: From<typeof look.inks, "clip">;
  sliced: From<typeof look.inks, "sliced">;
  time: From<typeof look.inks, "time">;
  night: From<typeof look.inks, "night">;
  dusk: From<typeof look.inks, "dusk">;
  cutZ: From<typeof look.inks, "cutZ">;
  shape: From<typeof look.inks, "shape">;
  inks: From<typeof look.inks, "inks">;
  ink: From<typeof look.inks, "ink">;
  paper: From<typeof look.inks, "paper">;
  teal: From<typeof look.inks, "teal">;

  // look.materials
  sharp: From<typeof look.materials, "sharp">;
  KIND: From<typeof look.materials, "KIND">;
  NOISE: From<typeof look.materials, "NOISE">;
  skin: From<typeof look.materials, "skin">;

  // look.pens
  pens: From<typeof look.pens, "pens">;
  screen: From<typeof look.pens, "screen">;
  strip: From<typeof look.pens, "strip">;
  pen: From<typeof look.pens, "pen">;
  red: From<typeof look.pens, "red">;
  redSoft: From<typeof look.pens, "redSoft">;
  green: From<typeof look.pens, "green">;
  blue: From<typeof look.pens, "blue">;
  blueDark: From<typeof look.pens, "blueDark">;

  // look.washes
  over: From<typeof look.washes, "over">;
  flat: From<typeof look.washes, "flat">;

  // look.cutOuts
  plant: From<typeof look.cutOuts, "plant">;
  life: From<typeof look.cutOuts, "life">;
  stand: From<typeof look.cutOuts, "stand">;

  // design.house
  oldParts: From<typeof design.house, "oldParts">;
  deckPen: From<typeof design.house, "deckPen">;
  innerPen: From<typeof design.house, "innerPen">;
  truss: From<typeof design.house, "truss">;

  // design.glassAndTank
  tankWet: From<typeof design.glassAndTank, "tankWet">;
  TANK_AT: From<typeof design.glassAndTank, "TANK_AT">;
  tankSkin: From<typeof design.glassAndTank, "tankSkin">;
  tankLines: From<typeof design.glassAndTank, "tankLines">;
  outer_: From<typeof design.glassAndTank, "outer_">;

  // design.tilesAndCharger
  charging: From<typeof inside.tilesAndCharger, "charging">;

  // design.rainAndRails
  tankSides: From<typeof outside.rainAndRails, "tankSides">;

  // design.partingScreen
  parting: From<typeof design.partingScreen, "parting">;
  parted: From<typeof design.partingScreen, "parted">;

  // design.onTheRoof
  breezy: From<typeof outside.onTheRoof, "breezy">;

  // design.sectionRooms
  sheet: From<typeof inside.sectionRooms, "sheet">;
  shown: From<typeof inside.sectionRooms, "shown">;
  put: From<typeof inside.sectionRooms, "put">;
  onlyFlat: From<typeof inside.sectionRooms, "onlyFlat">;
  drawn: From<typeof inside.sectionRooms, "drawn">;
  hub: From<typeof inside.sectionRooms, "hub">;
  fan: From<typeof inside.sectionRooms, "fan">;
  exhaust: From<typeof inside.sectionRooms, "exhaust">;
  hands: From<typeof inside.sectionRooms, "hands">;

  // design.lamps
  string: From<typeof inside.lamps, "string">;
  cord: From<typeof inside.lamps, "cord">;
  bulbs: From<typeof inside.lamps, "bulbs">;
  planters: From<typeof inside.lamps, "planters">;
  supply: From<typeof inside.lamps, "supply">;

  // context.ground
  ground: From<typeof context.ground, "ground">;
  under: From<typeof context.ground, "under">;
  range: From<typeof context.ground, "range">;
  grow: From<typeof context.ground, "grow">;
  earth: From<typeof context.ground, "earth">;
  flanks: From<typeof context.ground, "flanks">;
  rim: From<typeof context.ground, "rim">;
  across: From<typeof context.ground, "across">;

  // context.nextDoor
  next: From<typeof context.nextDoor, "next">;

  // context.gardenBeds
  lively: From<typeof context.gardenBeds, "lively">;

  // context.acrossTheRoad
  outdoors: From<typeof context.acrossTheRoad, "outdoors">;

  // background.skies
  air: From<typeof background.skies, "air">;

  // background.wind
  TURN: From<typeof background.wind, "TURN">;
  winds: From<typeof background.wind, "winds">;

  // life.comingAndGoing
  cart: From<typeof life.comingAndGoing, "cart">;
  drive: From<typeof life.comingAndGoing, "drive">;
  flutter: From<typeof life.comingAndGoing, "flutter">;

  // life.figures
  figures: From<typeof life.figures, "figures">;
  dozing: From<typeof life.figures, "dozing">;

  // finish.print
  post: From<typeof finish.print, "post">;
  postScene: From<typeof finish.print, "postScene">;
  postCamera: From<typeof finish.print, "postCamera">;

  // views.twoViews
  HOME: From<typeof views.twoViews, "HOME">;
  FRONT: From<typeof views.twoViews, "FRONT">;
  lean: From<typeof views.twoViews, "lean">;
  push: From<typeof views.twoViews, "push">;
  sph: From<typeof views.twoViews, "sph">;
  place: From<typeof views.twoViews, "place">;

  // frame.sizes
  ease: From<typeof frame.sizes, "ease">;
  resize: From<typeof frame.sizes, "resize">;

  // frame.frames
  frame: From<typeof frame.frames, "frame">;

  // frame.ready
  lighter: From<typeof frame.ready, "lighter">;
}

/** What changes while the scene runs */
export interface State {
  /** 0 whole, 1 sliced */
  cutAt: number;
  /** Metres seen from top to bottom, whole and sliced */
  high: [whole: number, sliced: number];
  radius: number;
  /** The camera goes where the slider says, until a hand takes over */
  steer: boolean;
  /** Frames to one of the shadows */
  every: number;
  rt: WebGLRenderTarget;
  mask: WebGLRenderTarget;
  drops: any;
}
