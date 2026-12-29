/** The drawing code (GLSL) of ../life/seabed.js. */
import { GLOW } from "../palette.js";
import { pushCode } from "../waves.js";
import { SUNK } from "./water.js";

const CUT = `float cut=ud-dot(vW,un);if(cut<-slack)discard;`;
const UNIFORMS = `uniform vec3 un;uniform float ud,t,night,slack;`;

// grass leans the way the swell pushes the water, the more the higher up the blade, and never quite in step
export const bladeVertex = /* glsl */ `
attribute vec4 at,kind;
attribute vec3 paint;
varying vec3 vW,vC;
varying vec2 vB;
uniform float t;
${pushCode}
void main(){
  float up=position.y,eel=step(kind.w,-.5),tall=kind.x;
  vec2 side=vec2(cos(at.w),sin(at.w));
  float wide=kind.y*mix(1.-.75*up*up,1.,eel);
  if(eel>.5)tall*=.55+.45*smoothstep(-.5,.4,sin(t*.23+kind.z*2.)); // they draw back into the sand now and then
  vec3 p=vec3(side.x*position.x*wide,up*tall,side.y*position.x*wide);
  p.xz+=vec2(-side.y,side.x)*kind.w*up*up*tall*mix(1.,.35,eel);
  vec4 w=modelMatrix*vec4(at.xyz+p,1.);
  vec2 lean=push(w.xz)*3.2+vec2(.07*sin(t*.9+kind.z*6.3+w.x*.7),.05*sin(t*.7+kind.z*9.));
  w.xz+=lean*up*up*tall;
  w.y-=dot(lean,lean)*.4*up*tall;
  vW=w.xyz;
  vC=paint*mix(mix(.45,1.15,up),1.,eel);
  vB=vec2(up,eel);
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;
export const bladeFragment = /* glsl */ `
varying vec3 vW,vC;
varying vec2 vB;
${UNIFORMS}
${SUNK}
void main(){
  ${CUT}
  vec3 c=vC*(1.-vB.y*.45*step(.55,fract(vB.x*7.)));
  c=sunk(c*mix(1.,.4,night),vW,cut,night);
  // at night algae glow on the tips, in slow waves over the meadow
  float lit=pow(max(vB.x,0.),3.)*pow(.5+.5*sin(t*.8+vW.x*.55-vW.z*.4),3.)*(1.-vB.y);
  c+=night*lit*1.5*exp(-max(cut,0.)/9.)*${GLOW};
  gl_FragColor=vec4(c,1.);
}
`;

// bubbles climb with a wobble, growing as the water over them thins; specks hang and drift
export const bubbleVertex = /* glsl */ `
attribute vec4 at,kind;
varying vec3 vW;
varying vec2 vU;
varying float vK,vA;
uniform float t;
${pushCode}
void main(){
  float climb=mod(t*kind.y+kind.z*at.w,at.w),k=climb/at.w;
  vec4 w=modelMatrix*vec4(at.xyz,1.);
  float size=kind.x;
  if(kind.w<.5){
    w.y+=climb;
    w.x+=.07*sin(climb*5.+kind.z*20.)+.12*k*sin(t*.4+at.x);
    w.z+=.07*cos(climb*4.3+kind.z*31.);
    size*=.65+.6*k;
    vA=smoothstep(0.,.04,k)*(1.-smoothstep(.95,1.,k));
  }else{
    w.xyz+=vec3(.5*sin(t*.11+kind.z*40.),.35*sin(t*.08+kind.z*23.),.5*cos(t*.09+kind.z*17.));
    vA=.5+.5*sin(t*.3+kind.z*50.);
  }
  w.xz+=push(w.xz)*1.5;
  vW=w.xyz;
  vU=position.xy*2.;
  vK=kind.w;
  vec4 v=viewMatrix*w;
  v.xy+=position.xy*size*vec2(1.12,.92);
  gl_Position=projectionMatrix*v;
}
`;
export const bubbleFragment = /* glsl */ `
varying vec3 vW;
varying vec2 vU;
varying float vK,vA;
${UNIFORMS}
void main(){
  ${CUT}
  float r=length(vU);
  if(r>1.)discard;
  float ring=smoothstep(.58,.80,r)*(1.-smoothstep(.88,1.,r)),glint=1.-smoothstep(.12,.26,length(vU-vec2(-.34,.36)));
  float a=mix(max(.75*ring,glint)+.10,.5*(1.-smoothstep(.2,1.,r)),step(.5,vK));
  gl_FragColor=vec4(vec3(.90,.93,.89)*mix(1.,.5,night),a*vA*exp(-max(cut,0.)/11.)*mix(1.,.6,night));
}
`;

// algae: points of blue light, a few of their own accord, most where something moves: the hull, the shark, the swell
export const algaeVertex = /* glsl */ `
attribute vec4 at,kind;
varying vec3 vW;
varying vec2 vU;
varying float vA;
uniform float t,night,stirred;
uniform vec3 wake;
${pushCode}
void main(){
  vec3 p=at.xyz+vec3(.4*sin(t*.13+kind.z*40.),.25*sin(t*.17+kind.z*23.),0.);
  vec2 o=p.xy-wake.xy;
  float shark=stirred*exp(-dot(o*vec2(.55,1.1),o*vec2(.55,1.1)));
  p.xy+=normalize(o+1e-4)*shark*.35;
  vec4 w=modelMatrix*vec4(p,1.);
  vec2 go=push(w.xz);
  w.xz+=go*3.;
  float hull=exp(-max(length(w.xz)-6.4,0.)*.55),swell=smoothstep(.02,.10,length(go));
  float wink=pow(.5+.5*sin(t*(.7+kind.z*1.3)+kind.z*90.),2.5);
  vA=night*(wink*(.32+.55*hull*at.w+.30*swell)+shark*(.5+.5*wink));
  vA*=step(1.,length(vec2(length(w.xz)/6.95,(w.y+.9)/2.45))); // none in the hull, which is dry
  vW=w.xyz;
  vU=position.xy*2.;
  vec4 v=viewMatrix*w;
  v.xy+=position.xy*kind.x*(1.+.8*shark);
  gl_Position=projectionMatrix*v;
  if(night<.01)gl_Position=vec4(2.,2.,2.,1.);
}
`;
export const algaeFragment = /* glsl */ `
varying vec3 vW;
varying vec2 vU;
varying float vA;
${UNIFORMS}
void main(){
  ${CUT}
  float r=length(vU);
  if(r>1.)discard;
  float a=(.35*exp(-r*r*4.)+1.6*(1.-smoothstep(.10,.24,r)))*(1.-r)*vA*exp(-max(cut,0.)/12.);
  gl_FragColor=vec4(${GLOW}*2.6,a);
}
`;

// sunlight let through between the waves, leaning, gone before the bottom and at night
export const shaftVertex = /* glsl */ `
attribute vec4 at;
varying vec2 vU;
varying float vO;
uniform float t;
void main(){
  vU=uv;
  vO=at.w;
  vec3 p=vec3(at.x+position.x*at.z*(1.+.7*(1.-uv.y))-(1.-uv.y)*1.5+.25*sin(t*.13+at.w*7.),at.y-(1.-uv.y)*4.3,-.4);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;
export const shaftFragment = /* glsl */ `
varying vec2 vU;
varying float vO;
uniform float t,night;
void main(){
  float across=sin(vU.x*3.1416);
  float on=.5+.5*sin(t*(.35+.2*fract(vO*3.7))+vO*11.);
  gl_FragColor=vec4(vec3(.80,.90,.86),across*across*pow(max(vU.y,0.),1.3)*smoothstep(1.,.93,vU.y)*on*.17*(1.-night));
}
`;

// a stingray going round over the sand, its wings rippling from front to back
export const rayVertex = /* glsl */ `
varying vec3 vW;
varying vec2 vR;
uniform float t;
void main(){
  float a=t*.055+2.2,s=abs(position.x);
  vec3 p=position;
  p.y+=.42*s*s*sin(t*2.1-position.z*2.6)+.05*sin(t*2.1);
  vec2 ahead=normalize(vec2(-9.6*sin(a),2.6*cos(a)));
  // over the painted corals on either side, and down to pass under the hull
  vec3 o=vec3(9.6*cos(a),1.45+1.6*smoothstep(.25,.8,abs(cos(a)))+.2*sin(t*.21),-3.8+2.6*sin(a));
  p=vec3(ahead.y*p.x+ahead.x*p.z,p.y,-ahead.x*p.x+ahead.y*p.z);
  p=o+vec3(p.x,.80*p.y-.60*p.z,.60*p.y+.80*p.z); // banked, so that its back is seen from the side
  vec4 w=modelMatrix*vec4(p,1.);
  vW=w.xyz;
  vR=position.xz;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;
export const rayFragment = /* glsl */ `
varying vec3 vW;
varying vec2 vR;
${UNIFORMS}
${SUNK}
void main(){
  ${CUT}
  vec2 g=vR*8.,i=floor(g);
  float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);
  vec2 o=vec2(fract(s*91.7),fract(s*47.3))*.5+.25;
  vec3 c=mix(vec3(.34,.28,.21),vec3(.24,.20,.17),smoothstep(.1,.7,abs(vR.x)));
  c=mix(c,vec3(.42,.56,.62),step(.45,s)*(1.-smoothstep(.14,.24,length(fract(g)-o)))*step(-.7,vR.y));
  if(!gl_FrontFacing)c=vec3(.70,.67,.60);
  gl_FragColor=vec4(sunk(c*mix(1.,.4,night),vW,cut,night),1.);
}
`;
