/** What Semester 1's parts make, and which part makes it: the types come from the code itself. See kit.ts. */
import type * as context from "scenes/sem1/context.js";
import type * as design from "scenes/sem1/design.js";
import type * as finish from "scenes/sem1/finish.js";
import type * as life from "scenes/sem1/life.js";
import type * as look from "scenes/sem1/look.js";
import type * as views from "scenes/sem1/views.js";
import type { From, Page } from "types/kit.ts";

export interface Made extends Page {
  state: State;

  // look.canvas
  renderer: From<typeof look.canvas, "renderer">;

  // look.light
  scene: From<typeof look.light, "scene">;
  sun: From<typeof look.light, "sun">;

  // look.orbit
  camera: From<typeof look.orbit, "camera">;
  controls: From<typeof look.orbit, "controls">;

  // look.onDemand
  request: From<typeof look.onDemand, "request">;
  resize: From<typeof look.onDemand, "resize">;

  // design.nook
  model: From<typeof design.nook, "model">;

  // design.extent
  scenery: From<typeof design.extent, "scenery">;
  box: From<typeof design.extent, "box">;
  size: From<typeof design.extent, "size">;
  centre: From<typeof design.extent, "centre">;
  span: From<typeof design.extent, "span">;

  // context.ground
  ground: From<typeof context.ground, "ground">;

  // life.wind
  pages: From<typeof life.wind, "pages">;
  fan: From<typeof life.wind, "fan">;

  // life.beanBag
  soft: From<typeof life.beanBag, "soft">;

  // finish.middle
  corners: From<typeof finish.middle, "corners">;
  core: From<typeof finish.middle, "core">;

  // finish.styles
  plane: From<typeof finish.styles, "plane">;
  planes: From<typeof finish.styles, "planes">;
  clay: From<typeof finish.styles, "clay">;
  clayGlass: From<typeof finish.styles, "clayGlass">;
  originals: From<typeof finish.styles, "originals">;
  setClay: From<typeof finish.styles, "setClay">;
  clayBtn: From<typeof finish.styles, "clayBtn">;
  lookBtn: From<typeof finish.styles, "lookBtn">;
  setLook: From<typeof finish.styles, "setLook">;

  // views.places
  fitView: From<typeof views.places, "fitView">;
  goTo: From<typeof views.places, "goTo">;

  // views.cutPlane
  cut: From<typeof views.cutPlane, "cut">;
  outline: From<typeof views.cutPlane, "outline">;
}

/** What changes while the scene runs */
export interface State {
  /** The project's own drawing style; null until the model is in */
  look: any;
  /** The move between two views, while it lasts */
  tween: { [name: string]: any } | null;
  stepTween: (now: number) => void;
}
