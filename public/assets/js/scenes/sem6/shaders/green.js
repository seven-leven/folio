/** The drawing code (GLSL) of ../context/green.js. A shader that needs something from the scene is a function that asks for it. */
import { FACE } from "./paint.js";

export const plantPlace = ({ extra, body }) => /* glsl */ `
in vec3 tint;
in vec4 at;
in vec3 sz;
in float kind;
uniform float uTime,uGrow;
out vec3 wp,vc;
out float leaf;
${extra}void main(){
  float g=clamp(uGrow*1.6-fract(at.x*.37+at.z*.21)*.6,0.,1.);
  g=g*g*(3.-2.*g);
  vec3 p=position;
  vc=tint;
  leaf=kind;
  if(distance(at.xyz,cameraPosition)<2.6&&projectionMatrix[3][3]<.5)leaf=10.;
  ${body}float c=cos(at.w),s=sin(at.w);
  p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+at.xyz;
  wp=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`;

export const plantFragment = /* glsl */ `
if(leaf>9.)discard;
${FACE}
n=normalize(n+vec3(0,.9,0));
put(toon(vc*mix(1.05,1.4,fract(leaf*7.3)),n,wp),n,.35+.2*fract(leaf*3.1),.3);
`;

export const ribbonVertex = /* glsl */ `
out vec3 wp;
out float k;
void main(){
  k=uv.x;
  wp=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`;

export const ribbonFragment = /* glsl */ `if(k>uDraw||k<uGone)discard;put(vec3(.78,.22,.24),vec3(0,1,0),.7,0.);`;
