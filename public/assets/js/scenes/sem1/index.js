/**
 * Semester 1's reading nook as a watercolour: the SketchUp model itself, painted live, with a soft bean bag to press,
 * a fan that turns the book's pages, and a section cut in three directions. It draws only while something moves.
 * The figure (src/components/Model.astro) carries its settings: data-look, data-from, data-inside, data-soft.
 * Metres; y up; the floor is y = 0. The model is made with tools/models/ (see its README).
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
  ["look", look.canvas], // the canvas
  ["look", look.light], // the scene, its soft room light and the sun
  ["look", look.orbit], // the camera, and turning by hand
  ["look", look.onDemand], // draws only while something moves, and fits the picture to its figure

  // design: the design itself
  ["design", design.nook], // the SketchUp model, its glass made to read as glass
  ["design", design.extent], // how far the building reaches, without its garden

  // context: what is around it
  ["context", context.ground], // the ground its shadow falls on (the garden and tree come with the model)

  // life: who and what moves in it
  ["life", life.wind], // the open book's pages, and the fan that turns them
  ["life", life.beanBag], // the bean bag to press

  // finish: over the whole picture
  ["finish", finish.middle], // where the middle of the detail is, once everything is in
  ["finish", finish.sunlight], // the sun, placed by the building's size
  ["finish", finish.styles], // clay, a white card model, and the watercolour: one turns the other off
  ["finish", finish.paint], // the watercolour
  ["finish", finish.first], // the style it opens with

  // night: after dark
  ["night", night.falls], // night falls over a couple of seconds

  // views: where it is seen from
  ["views", views.places], // outside, Inside and Above, and moving between them
  ["views", views.buttons], // the views' buttons
  ["views", views.tilt], // paint and bean bag lean when the phone is tipped
  ["views", views.cutPlane], // one plane that cuts the model, and its outline
  ["views", views.cutControls], // the section cut's direction, slider and flip
  ["views", views.fullScreen], // full screen, and back

  // frame: every frame, and the first
  ["frame", frame.keepMoving], // redraws what drifts, about 30 times a second, while it is on screen
  ["frame", frame.ready], // onto the page, at the view the link asks for
]);
