/** The drawing code (GLSL) of ../context/mooring.js. */
import { SUNK } from "./water.js";

export const groundVertex = /* glsl */ `
varying vec3 vW;
varying vec2 vP;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vW=w.xyz;
  vP=position.xz;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;

// sand with ripples, in the shade under the house and round each frame's foot, going into the water's blue with distance
export const groundFragment = ({ lines, far }) => /* glsl */ `
varying vec3 vW;
varying vec2 vP;
uniform vec3 un;
uniform float ud,t,night;
uniform sampler2D water;
${SUNK}
void main(){
  float cut=ud-dot(vW,un);
  if(cut<0.)discard;
  float R=length(vP),a=atan(vP.y,vP.x);
  vec3 g=texture2D(water,vP*.05).rgb;
  float ripple=sin(vP.x*5.2+vP.y*2.1+4.*g.r+1.3*sin(vP.y*.9));
  vec3 c=vec3(.58,.51,.37)*(.94+.06*ripple*exp(-cut*.12)+.12*(g.g-.4));
  c+=.15*smoothstep(.45,.8,texture2D(water,vP*.09+vec2(t*.006,-t*.004)).g);
  float turn=6.28318/${lines.toFixed(1)},b=mod(a,turn)-turn*.5;
  vec2 q=abs(vec2(R*cos(b)-${far.toFixed(2)},R*sin(b)));
  c*=1.-.62*smoothstep(1.1,0.,length(max(q-1.15,0.)));
  c*=1.-.5*smoothstep(9.5,4.5,R);
  gl_FragColor=vec4(sunk(c*mix(1.,.4,night),vW,cut,night),1.);
}
`;
