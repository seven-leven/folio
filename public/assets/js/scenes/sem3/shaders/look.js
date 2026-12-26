/** The drawing code (GLSL) of ../look.js. A shader that needs something from the scene is a function that asks for it. */

export const cutFace = /* glsl */ `
#include <dithering_fragment>
if(!gl_FrontFacing) gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.30,.33,.46), vec3(.80,.58,.68), uDay), mix(.55, .7, uDay));
`;

export const solidNoise = /* glsl */ `
#include <common>
varying vec3 vP;
float pH(vec3 p){
  return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);
}
float pN(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 e=vec2(0,1);
  return mix(mix(mix(pH(i),pH(i+e.yxx),f.x),mix(pH(i+e.xyx),pH(i+e.yyx),f.x),f.y),mix(mix(pH(i+e.xxy),pH(i+e.yxy),f.x),mix(pH(i+e.xyy),pH(i+e.yyy),f.x),f.y),f.z);
}
`;

export const solidGrain = /* glsl */ `
#include <color_fragment>
float b=floor(vP.x/.26);
float g=smoothstep(.0,.045,abs(fract(vP.x/.26)-.0))*smoothstep(.0,.012,abs(fract(vP.z/2.4+h1(b))-.0));
float gr=sin(vP.z*1.7+h1(b)*40.+sin(vP.x*38.+vP.z*.8)*1.6)*.5+.5;
diffuseColor.rgb*=(.82+.3*gr)*(.68+.55*h1(b+floor(vP.z/2.4+h1(b))*7.))*mix(.45,1.,g);
`;

export const frostCracks = /* glsl */ `
#include <common>
uniform float uDay, uCut;
varying vec3 vP, vQ;
vec2 hh(vec2 p){
  return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);
}
float seamAt(vec2 u){
  vec2 i=floor(u),f=fract(u),mg,mr;
  float m=9.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    vec2 g=vec2(x,y),r=g+hh(i+g)-f;
    float d=dot(r,r);
    if(d<m){
      m=d;
      mr=r;
      mg=g;
    }
  }
  m=9.;
  for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){
    vec2 g=mg+vec2(x,y),r=g+hh(i+g)-f;
    if(dot(mr-r,mr-r)>1e-5)m=min(m,dot(.5*(mr+r),normalize(r-mr)));
  }
  return m;
}
`;

export const frostPanes = /* glsl */ `
#include <color_fragment>
vec3 q=normalize(vQ);
float side=1.-smoothstep(.3,.6,abs(q.y));
vec2 t=abs(q.x)>abs(q.z)?vec2(0.,1.):vec2(1.,0.);
vec2 u=vec2(dot(vP.xz,t),vP.y)*vec2(2.5,2.9)+floor(dot(vP.xz,t.yx)*3.+.5)*7.3;
float e=seamAt(u),w=max(fwidth(e),.004), seam=side*(1.-smoothstep(.03-w,.03+w,e));
seam*=1.-.72*smoothstep(.1,.8,vP.x+uCut)*(1.-smoothstep(1.7,3.4,uCut)); // panes behind the cut are drawn lighter
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.07,.11),seam);
diffuseColor.a=mix(mix(.6,mix(.2,.3,uDay),side),.62,seam);
`;

export const paperVertex = /* glsl */ `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export const paperFragment = /* glsl */ `
varying vec2 v;
uniform float uDay;
float h(vec2 p){
  return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);
}
float n(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
void main(){
  vec2 p=gl_FragCoord.xy;
  float g=.6*h(p)+.4*n(p*.35);
  vec2 c=v-.5;
  float d=smoothstep(.35,.85,length(c));
  gl_FragColor=vec4(vec3((1.-mix(.2,.09,uDay)*g)*(1.-mix(.5,.1,uDay)*d)),1.);
}
`;
