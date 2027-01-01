/**
 * Semester 5's floating house as its own section render: a cut-paper collage on a postcard, with a slider
 * that slices the whole house down to the section. Everything in it comes from the drawings: the Rhino
 * model, textures and cut-outs from the section, the details and the views, furniture from the plans.
 * Metres; y up; the deck is y = 0 and the water WL. The pack is made with tools/scenes/ (see its README).
 */
import { build } from "../kit/build.js";
import * as background from "./background.js";
import * as context from "./context.js";
import * as design from "./design.js";
import * as furniture from "./design/furniture.js";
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
  ["look", look.light], // what every material shares, the sun, and the groups things go in
  ["look", look.materials], // each part wears a texture from the drawing, and is sliced by one plane
  ["look", look.scissors], // cuts figures out of a drawing and stands them where the drawing has them
  ["look", look.tools], // the tools for extras: solids, pictures, ropes, rings

  // design: the design itself
  ["design", design.house], // the house, from the Rhino model
  ["design", design.solarStrips], // solar strips that fan out over the green roof
  ["design", design.plants], // ivy up the core, and pots
  ["design", furniture.rooms], // the rooms, furnished from the measured plans
  ["design", design.details], // floors, steel joints, roof frame, deck, hull and sliding doors
  ["design", design.services], // water, air and power through the house

  // context: what is around it
  ["context", context.moorings], // bollards, ropes to the lagoon bed, the fender, and coral on its cage
  ["context", context.neighbours], // the timber walkway and the neighbours

  // background: what is behind it
  ["background", background.island], // the island far off
  ["background", background.skyAndSea], // the sky, the sea's surface, and the sheet of water the section cuts through

  // life: who and what moves in it
  ["life", life.cutOuts], // cut-outs, where the drawing has them
  ["life", life.people], // people, always turned to you, and the child flying the kite
  ["life", life.seaAndAir], // the kite, the cranes, the fish, the shark and the painted strokes

  // finish: over the whole picture
  ["finish", finish.postcard], // printed on a postcard: the drawing's own paper, colour grade and grain
  ["finish", finish.outline], // the drawing's thick white outline: the house alone, as one solid shape
  ["finish", finish.joined], // what stands still and is made alike, drawn in one go

  // night: after dark
  ["night", night.button], // the Night button

  // views: where it is seen from
  ["views", views.floating], // a slow spring that gives way when pressed or tilted

  // frame: every frame, and the first
  ["frame", frame.sizes], // fits the picture to its figure
  ["frame", frame.frames], // slices, floats and draws
  ["frame", frame.ready], // once every picture is in
]);
