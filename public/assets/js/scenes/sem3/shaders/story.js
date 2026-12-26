/** The drawing code (GLSL) of ../views/story.js. A shader that needs something from the scene is a function that asks for it. */

export const townPlace = /* glsl */ `#include <project_vertex>
 vec4 tw=vec4(transformed,1.);
#ifdef USE_INSTANCING
 tw=instanceMatrix*tw;
#endif
 vT=(modelMatrix*tw).xyz;`;

export const townWindows = ({ shader }) => /* glsl */ `
#include <common>
varying vec3 vT;
uniform float uRel, uHit;
${shader.fragmentShader.includes("uniform float uDay") ? "" : "uniform float uDay;"}
float tH(vec3 p){
  return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);
}
float tN(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 e=vec2(0,1);
  return mix(mix(mix(tH(i),tH(i+e.yxx),f.x),mix(tH(i+e.xyx),tH(i+e.yyx),f.x),f.y),mix(mix(tH(i+e.xxy),tH(i+e.yxy),f.x),mix(tH(i+e.xyy),tH(i+e.yyy),f.x),f.y),f.z);
}
`;

export const townColour = ({ amount }) => /* glsl */ `
#include <color_fragment>
float tn=tN(vT*.33), td=length(vT-vec3(0.,2.,3.))+(tn-.5)*9.+(tN(vT*2.1)-.5)*1.6;
float tk=1.-smoothstep(uRel*62.-3.,uRel*62.,td);
vec3 grey=vec3(dot(diffuseColor.rgb,vec3(.3,.45,.25)))*mix(1.75,.74,uDay);
float ta=tN(vT*vec3(.13,.2,.13)+4.)*.8+tN(vT*vec3(.5,3.,.5))*.2, tb=tN(vT*vec3(.17,.12,.17)+19.)*.8+tN(vT*vec3(.6,4.,.6)+7.)*.2, dry=.5+.8*tN(vT*vec3(.7,6.,.7)); // dragged brush
vec3 wash=mix(vec3(.20,.62,.72),vec3(.24,.38,.78),smoothstep(.3,.66,ta));
wash=mix(wash,vec3(.93,.52,.62),smoothstep(.44,.66,tb));
wash=mix(wash,vec3(.95,.84,.66),smoothstep(.54,.72,ta)*.8);
vec3 lit_=mix(dot(diffuseColor.rgb,vec3(.4))*mix(vec3(.62,.72,1.15),.35+wash*2.3,.6)*1.55, diffuseColor.rgb*mix(vec3(1.),wash,.62), uDay);
diffuseColor.rgb=mix(grey, mix(diffuseColor.rgb,lit_,clamp(dry,0.,1.)*${amount.toFixed(2)}), tk);
`;

export const townGlow = /* glsl */ `
#include <emissivemap_fragment>
float rd=length(vT-vec3(0.,0.,2.)), ring=exp(-pow((rd-uHit*60.)/.13,2.))+.6*exp(-pow((rd-uHit*60.+1.6)/.09,2.))+.35*exp(-pow((rd-uHit*60.+3.)/.07,2.));
ring*=step(0.,uHit)*(1.-clamp(uHit,0.,1.));
totalEmissiveRadiance+=vec3(.62,.66,.9)*ring*.7*(1.-uDay);
diffuseColor.rgb*=1.-ring*uDay*vec3(.42,.62,.5);
`;
