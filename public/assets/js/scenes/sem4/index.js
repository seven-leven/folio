/**
 * Semester 4's homestay as its own drawings: the axonometric from outside (new house in red, the family's
 * house in green dashes, daily life in blue), and the 1:40 section when it is sliced. The model, its edges,
 * the people, trees and hand-drawn details all come from the project's files.
 * Metres; x runs from the family's house to the garden, y up, z towards the reader of the section.
 */
import { build } from "../kit/build.js";
import * as background from "./background.js";
import * as context from "./context.js";
import * as design from "./design.js";
import * as inside from "./design/inside.js";
import * as outside from "./design/outside.js";
import * as frame from "./frame.js";
import * as life from "./life.js";
import * as look from "./look.js";
import * as night from "./night.js";
import * as views from "./views.js";

// Made in this order; each part gets everything made before it
export const start = build([
  ["look", look.canvas], // the canvas, scene and camera; the model is read
  ["look", look.inks], // the cut, the hour, and inks that change from the axonometric to the section
  ["look", look.light], // one soft sun
  ["look", look.materials], // each kind of surface: tint, cut face, pattern
  ["look", look.pens], // edges as pen lines, of one width on screen
  ["design", design.house], // the house: walls, floors, ceilings and roof timbers
  ["look", look.washes], // flat washes, and what is drawn over the model
  ["design", design.glassAndTank], // glass, and the rain water tank
  ["background", background.skies], // the sky: the drawing's sun by day, the moon at night
  ["context", context.ground], // the ground: the garden's stipple, the earth below, and where the block ends
  ["design", outside.solarPanels], // solar panels, two rows of five along the roof
  ["design", inside.tilesAndCharger], // the living room's tiles, and the buggy's charger by the stair
  ["design", outside.decks], // the two ground decks: plastic blocks, bearers, joists, boards
  ["design", outside.rainAndRails], // keeping the rain out of the old house, the tank's outline, and the stair's railing
  ["design", design.partingScreen], // the perforated screen that can part the guests from the family
  ["context", context.nextDoor], // the neighbour, dashed
  ["look", look.cutOuts], // stands one of the drawing's cut-outs in the scene, inked blue, with its shadow
  ["context", context.trees], // the trees, where the plan has them, and the hedge
  ["life", life.people], // the people the drawing shows
  ["context", context.palms], // palms behind the wall
  ["life", life.things], // washing out, a bicycle by the gate, scooters, butterflies
  ["context", context.gardenBeds], // the hedge, the beds and the courtyard
  ["life", life.comingAndGoing], // the buggy, and the butterflies
  ["context", context.acrossTheRoad], // the houses across the road, the street and its lamp posts
  ["design", outside.onTheRoof], // on the roof: spinning vents, a weathervane, flags and a kite
  ["design", inside.sectionRooms], // what only the section shows: rooms, fans, clock, footings, curtains
  ["life", life.figures], // the hand-drawn figures, cut out one by one, and how each moves
  ["design", inside.lamps], // string lights, planters, the lamps, and the power behind them
  ["background", background.wind], // the wind through it: cool from the garden, warm as it leaves
  ["look", look.print], // the print: pen lines at every edge, and the heavy red outline
  ["views", views.twoViews], // two views: the axonometric's, and square on to the section
  ["frame", frame.sizes], // fits the picture to its figure
  ["night", night.button], // the Night button
  ["frame", frame.frames], // slices, moves and draws
  ["frame", frame.ready], // the first view, once every picture is in
]);
