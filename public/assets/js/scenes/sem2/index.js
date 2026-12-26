/**
 * Semester 2, Blue Canvas: a pen drawing that draws itself, then lives. The hatches are drawn here, by
 * look/pen.js: one kind of stroke for each material. Metres; y up; the cut faces +z.
 * The pack is made with tools/scenes/pack-pen.py (see the README there).
 */
import { build } from "../kit/build.js";
import * as background from "./background.js";
import * as context from "./context.js";
import * as design from "./design.js";
import * as frame from "./frame.js";
import * as life from "./life.js";
import * as look from "./look.js";
import * as finish from "./finish.js";
import * as views from "./views.js";
import * as places from "./views/places.js";

// Made in this order; each part gets everything made before it
export const start = build([
  // look: how it is drawn, and the tools the rest draws with
  ["look", look.canvas], // the drawing's canvas, scene and camera; the model is read
  ["look", look.tools], // the tools every part draws with: groups, marks and joined meshes

  // design: the design itself
  ["design", design.massing], // the three blocks the form grows from
  ["design", design.building], // the building: floors, walls, timber frame, stair, roof
  ["design", design.floorSample], // a piece of floor, lifted out in front and pulled apart
  ["design", design.insides], // furniture, pots and pictures
  ["design", design.loads], // arrows that carry the weight down to the ground

  // context: what is around it
  ["context", context.ground], // the ground, and what is under it
  ["context", context.park], // trees and bushes

  // background: what is behind it
  ["background", background.clouds], // the clouds

  // life: who and what moves in it
  ["life", life.visitors], // the people: flat drawings that turn to face you
  ["life", life.kite], // the kite, and its string

  // finish: over the whole picture
  ["finish", finish.sheet], // the sheet of paper everything is printed on, and the shadows

  // views: where it is seen from
  ["views", places.places], // where to look: every view, with its tags
  ["views", views.controls], // the views' buttons, the story, night, and turning by hand

  // frame: every frame, and the first
  ["frame", frame.sizes], // fits the drawing to its figure
  ["frame", frame.frames], // grows the form, moves the camera and draws
  ["frame", frame.ready], // the first view; everything is prepared and drawn once, so nothing stops later
]);
