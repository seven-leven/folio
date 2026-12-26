/**
 * Semester 3's acupuncture point as a story, after the parti on its board: grey blocks jammed into a dark, flooded
 * street; a needle that falls through them and opens into the steel frame; the first floor hung from its cables;
 * the release; then section X-X and the french drain below. The slider moves through it. Metres; y up; +z the street.
 * The pack is made with tools/scenes/ (see its README).
 */
import { build } from "../kit/build.js";
import * as background from "./background.js";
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
  ["look", look.cuts], // the planes that slice the picture, and a steady chance
  ["look", look.materials], // what everything is made of; the inside of a cut shows flat

  // design: the design itself
  ["design", design.building], // the building: the frame and six storeys, sorted and merged by material
  ["design", design.extent], // how far the building reaches

  // context: what is around it
  ["context", context.neighbours], // the neighbours: dark, drawn in pale line, with lit windows
  ["context", context.street], // the street: broken paving that holds water
  ["context", context.entranceTree], // the tree at the entrance, up through the first floor
  ["context", context.bikes], // parked bikes
  ["context", context.underground], // the drain and tanks under the street

  // background: what is behind it
  ["background", background.skies], // the sky over the street

  // life: who and what moves in it
  ["life", life.people], // the white cut-out people from the board's own interior views

  // finish: over the whole picture
  ["finish", finish.paper], // paper grain and darkened corners over the whole picture

  // night: after dark
  ["night", night.lights], // blue dark outside, a lamp on every floor
  ["night", night.dayAndNight], // every colour that differs by day, and the button between them

  // views: where it is seen from
  ["views", views.turning], // turning it by hand
  ["views", views.parti], // the story, from grey blocks to the drain below the street
  ["views", views.camera], // where the camera stands along the story, and how far it is cut
  ["views", views.controls], // the steps in words, Play, and the section's own button

  // frame: every frame, and the first
  ["frame", frame.sizes], // fits the picture to its figure
  ["frame", frame.frames], // moves the story, the light and the mirror, and draws
  ["frame", frame.ready], // onto the page
]);
