/** The drawing code (GLSL) of ../context/pontoon.js. A shader that needs something from the scene is a function that asks for it. */

// the long part of the sea's waves; the short ripples are too small to lift a pontoon
export const SWELL = /* glsl */ `float swell(vec2 p){return 1.5*(.10*sin(p.x*.42+t*.9)+.07*sin(p.y*.55-t*.7+p.x*.2));}`;
