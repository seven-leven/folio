/** The drawing code (GLSL) of ../context/cluster.js. A shader that needs something from the scene is a function that asks for it. */
import { SWELL } from "./pontoon.js";

export const lampLightVertex = ({ vertex }) => /* glsl */ `
attribute vec2 foot,over;
varying vec2 v;
varying vec3 vW;
varying float own;
uniform float t;
${SWELL}
void main(){
  own=foot.x+foot.y;
  ${vertex}gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}
`;

export const lampLightFragment = ({ fragment }) => /* glsl */ `
varying vec2 v;
varying vec3 vW;
varying float own;
uniform vec3 un;
uniform float ud,night,t;
void main(){
  if(night<.01||dot(vW,un)>ud)discard;
  ${fragment}
}
`;

export const lampOnWater = ({ LEVEL }) => /* glsl */ `
vec2 along=normalize(vec2(-over.y,over.x));
v=vec2(position.x*4.4,position.y+.5);
vec2 g=foot+along*v.x+over*v.y;
v.y*=2.;
vW=vec3(g.x,${LEVEL}+.03+swell(g),g.y);
`;

export const lampOnWaterShade = /* glsl */ `
float d=length(v);
gl_FragColor=vec4(vec3(19.,8.6,2.9)*exp(-d*d*.55)*(1.-smoothstep(1.7,2.2,abs(v.x)))*night,1.);
`;

export const lampOnWalk = /* glsl */ `
vec2 to=normalize(cameraPosition.xz-foot);
v=vec2(position.x,position.y+.5);
vec2 g=foot-normalize(over)*.25+to*(v.y*4.6)+vec2(-to.y,to.x)*v.x*(.5+.9*v.y);
vW=vec3(g.x,-1.02,g.y);
`;

export const lampOnWalkShade = /* glsl */ `
if(length(vW.xz)<6.4)discard;
float r=sin(v.y*34.-t*2.2+own+sin(v.x*7.+t*1.3+own)*1.6)*.5+.5;
float k=smoothstep(.25+.5*v.y,.75+.25*v.y,r)*(1.-smoothstep(.12,.5,abs(v.x)))*exp(-v.y*2.1)*smoothstep(0.,.06,v.y);
gl_FragColor=vec4(vec3(6.,2.3,.45)*k*night,1.);
`;
