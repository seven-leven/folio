/** The drawing code (GLSL) of ../context.js. A shader that needs something from the scene is a function that asks for it. */

export const roadNoise = /* glsl */ `
#include <common>
varying vec3 vW;
uniform sampler2D tM;
uniform vec2 uR;
uniform float uT, uW;
uniform float uDay;
float h2(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);
}
float n2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);
}
float puddle(vec2 p){
  return smoothstep(.55-.29*uW,.66-.26*uW,n2(p*.42+3.)*.62+n2(p*1.3)*.28+n2(p*4.)*.1);
}
`;

export const roadStones = /* glsl */ `
#include <color_fragment>
vec2 pb=vec2(vW.x/.42,vW.z/.21);
pb.x+=.5*mod(floor(pb.y),2.);
vec2 f=fract(pb);
float gap=smoothstep(0.,.05,f.x)*smoothstep(0.,.1,f.y);
diffuseColor.rgb*=(.75+.4*h2(floor(pb)))*mix(.5,1.,gap);
float dr=step(vW.z,6.42)*step(6.08,vW.z)*smoothstep(1.,.7,uW);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.28,.34)*mix(.35,1.,mix(smoothstep(.3,.5,abs(fract(vW.x*9.)-.5)*2.),.6,smoothstep(.15,.5,fwidth(vW.x*9.)))),dr);
`;

export const roadMirror = /* glsl */ `
#include <dithering_fragment>
float w=puddle(vW.xz+vec2(0.,(1.-uW)*.8))*(1.-.8*step(vW.z,6.42)*step(6.08,vW.z)*smoothstep(1.,.7,uW));
vec2 uv=gl_FragCoord.xy/uR;
uv.y=1.-uv.y;
vec2 rip=(vec2(n2(vW.xz*5.+uT*.35),n2(vW.zx*5.-uT*.3))-.5);
vec3 r=texture2D(tM,uv+rip*mix(.02,.006,w)).rgb;
gl_FragColor.rgb=mix(gl_FragColor.rgb+r*.10, r*.72+vec3(.008,.012,.03), w*mix(.85,.45,uDay));
`;
