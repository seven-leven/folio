/**
 * Semester 6, Known Again: the artwork "The City that Forgets" covers the plot, cracks, opens, lifts and breaks free
 * into the building; then one walk from the ground to the roof, the shops, a section, the courtyard and the night.
 * Metres; x east, y up, z south; 0 is the middle of the courtyard. The pack is made with tools/scenes/pack-house.py.
 */
import { build } from "../kit/build.js";
import * as context from "./context.js";
import * as design from "./design.js";
import * as frame from "./frame.js";
import * as life from "./life.js";
import * as look from "./look.js";
import * as finish from "./finish.js";
import * as night from "./night.js";
import * as views from "./views.js";

// Made in this order; each part gets everything made before it
export const start = build([
  // look: how it is drawn, and the tools the rest draws with
  ["look", look.canvas], // the canvas, scene and camera; the model is read
  ["look", look.lowSun], // the board's low west sun

  // design: the design itself
  ["design", design.house], // the building, storey by storey
  ["design", design.artwork], // the artwork the building breaks out of

  // context: what is around it
  ["context", context.greenery], // plants, except where someone walks or looks, and the climbing walk's ribbon
  ["context", context.ground], // the soil a section cuts through

  // life: who and what moves in it
  ["life", life.people], // everyone on the walk, in the street, and the one who is followed

  // finish: over the whole picture
  ["finish", finish.passes], // the sun's shadows, the picture, then the ink

  // night: after dark
  ["night", night.glows], // where light falls when it is dark

  // views: where it is seen from
  ["views", views.shopTour], // the tour along the shops
  ["views", views.sectionTour], // the section that slides through
  ["views", views.camera], // where the camera stands, along the story and in each tour
  ["views", views.words], // how far each view has got, and what it says
  ["views", views.stages], // sets everything to how far the story has got
  ["views", views.controls], // the views' buttons, Play, the slider and Night
  ["views", views.turning], // turning and zooming by hand

  // frame: every frame, and the first
  ["frame", frame.draws], // moves people, camera and light, and draws
  ["frame", frame.ready], // everything is prepared and drawn once first, so nothing stops the story later
  ["frame", frame.sizes], // fits the picture to its figure
]);
