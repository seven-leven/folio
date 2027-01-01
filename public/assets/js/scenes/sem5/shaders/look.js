/** The drawing code (GLSL) of ../look.js. A shader that needs something from the scene is a function that asks for it. */

import { HAZE } from "../palette.js";
import { waveCode } from "../waves.js";
import { SUNK } from "./water.js";
import { weather, weatherNoise } from "./weather.js";

const SUBMERGED = ["cast", "chain", "shell", "rock"]; // what stands or hangs in the lagoon, and fades with distance

export const wave = waveCode("wave", true);

export const skinUniforms = /* glsl */ `#include <common>
varying vec3 vL,vW,vN;uniform vec3 un,cutc;uniform float ud,mist,gone,t,night;uniform sampler2D tx;${weatherNoise}${SUNK}`;

export const skinTexture = ({ kind, OPENING, scale }) => /* glsl */ `
float cd=ud-dot(vW,un);
if(cd<0.)discard;
${kind === "paper" ? OPENING : ""}if(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)<gone)discard;
vec3 b=pow(abs(vN),vec3(4.));
b/=b.x+b.y+b.z;
float s=${scale.toFixed(2)};
vec3 c=texture2D(tx,vL.zy*s).rgb*b.x+texture2D(tx,vL.xz*s).rgb*b.y+texture2D(tx,vL.xy*s).rgb*b.z;
${kind === "wood" || kind === "walk" ? `if(vN.y>.9){float q=vL.${kind === "wood" ? "x" : "z"}/.17,f=abs(fract(q)-.5),w=fwidth(q);c*=(.93+.12*fract(sin(floor(q)*12.99)*43758.5))*(1.-.55*smoothstep(.5-max(.035,w*.6),.5-w*.1,f)*(1.-smoothstep(.35,.8,w)));}` : kind === "roof" ? "if(vN.y<0.)c=vec3(.76,.81,.80)*(.86+.5*texture2D(tx,vL.xz*.2).g);" : kind === "bark" ? "c*=mix(vec3(.55,.60,.50),vec3(1.),smoothstep(-1.02,-.72,vL.y));" : kind === "concrete" ? "if(ud<7.&&vL.y<-.1)c*=1.28;" : ""}
${weather(kind)}
diffuseColor.rgb*=c;
`;

export const skinCut = ({ kind }) => /* glsl */ `
#include <opaque_fragment>\nif(ud<7.&&!gl_FrontFacing)gl_FragColor.rgb=cutc;${kind === "solar" ? "{float R=length(vL.xz),p=fract(t*.24+R/5.2+.05*sin(floor(atan(vL.z,vL.x)*3.5)*2.));gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.70,.28),.5*(1.-night)*smoothstep(0.,.12,p)*(1.-smoothstep(.14,.6,p)));}" : ""}gl_FragColor.rgb=mix(gl_FragColor.rgb,${HAZE},mist);
${SUBMERGED.includes(kind) ? "gl_FragColor.rgb=sunk(gl_FragColor.rgb,vW,cd,night);" : ""}
`;

export const pictureLight = /* glsl */ `if(dot(vW,un)>ud||fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)<gone)discard;
#include <map_fragment>`;

export const ropeTwist = /* glsl */ `
if(dot(vW,un)>ud)discard;
float k=.5+.5*sin(vR.x*26.+vR.y*12.566);
vec3 c=mix(vec3(.30,.19,.09),vec3(.80,.62,.38),k);
diffuseColor.rgb*=mix(c,c*vec3(.55,.85,.50),smoothstep(-.9,-1.5,vW.y));
`;

export const postcardVertex = /* glsl */ `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export const postcardFragment = ({ dusk, turns }) => /* glsl */ `
varying vec2 u;
uniform sampler2D c,z,card,mk;
uniform float lw;
uniform vec2 px;
uniform float asp;
${dusk.glsl}float D(vec2 o){
  float v=texture2D(z,u+o*px).r;
  return 400./(400.-v*399.);
}
void main(){
  vec3 k=pow(max(texture2D(c,u).rgb,0.),vec3(1./2.2));
  float m=D(vec2(0)),e=max(max(D(vec2(1.3,0)),D(vec2(-1.3,0))),max(D(vec2(0,1.3)),D(vec2(0,-1.3))))-m;
  // the pen goes light in the water outside the hull, as the colours do
  vec4 at=back*vec4(vec3(u,texture2D(z,u).r)*2.-1.,1.);
  at/=at.w;
  float line=1.-.93*smoothstep(-1.2,-1.5,at.y)*max(smoothstep(6.6,7.6,length(at.xz)),smoothstep(-3.1,-3.5,at.y));
  k=mix(k,vec3(.20,.19,.20),.5*smoothstep(.02,.09,e/m)*step(m,90.)*line);
  float o=0.;
  for(int i=0;i<${turns};i++){
    float a=float(i)*${((2 * Math.PI) / turns).toFixed(4)};
    vec2 q=vec2(cos(a)/asp,sin(a))*lw;
    o=max(o,max(texture2D(mk,u+q).a,texture2D(mk,u+q*.5).a));
  }
  k=mix(k,vec3(1.,.985,.95),smoothstep(.35,.65,o)*(1.-smoothstep(.35,.65,texture2D(mk,u).a)));
  if(night>.001)k=min(paint(k,texture2D(z,u).r,u),vec3(1.));
  float g=dot(k,vec3(.3,.59,.11));
  k=mix(k,mix(vec3(.13,.17,.28),vec3(1.,.96,.88),g),.30);
  vec3 p=pow(texture2D(card,u*vec2(asp,1.)*.8).rgb,vec3(1./2.2));
  k*=mix(vec3(1.),p,.55);
  float n=fract(sin(dot(floor(gl_FragCoord.xy/1.5),vec2(12.9898,78.233)))*43758.5453);
  k+=(n-.5)*.055;
  gl_FragColor=vec4(k,1.);
}
`;
