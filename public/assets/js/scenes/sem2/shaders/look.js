/** The drawing code (GLSL) of ../look.js. A shader that needs something from the scene is a function that asks for it. */

export const sheetVertex = /* glsl */ `out vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
