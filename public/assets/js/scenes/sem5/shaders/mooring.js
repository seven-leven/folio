/** The drawing code (GLSL) of ../context/mooring.js. */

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

// pale sand with ripples, a shadow round each frame's foot, gone into the water's blue further out
export const groundFragment = ({ lines, far }) => /* glsl */ `
varying vec3 vW;
varying vec2 vP;
uniform vec3 un;
uniform float ud,t,night;
uniform sampler2D water;
void main(){
  if(dot(vW,un)>ud)discard;
  float R=length(vP),a=atan(vP.y,vP.x);
  vec3 g=texture2D(water,vP*.05).rgb;
  float ripple=sin(vP.x*5.2+vP.y*2.1+4.*g.r+1.3*sin(vP.y*.9));
  vec3 c=vec3(.56,.53,.45)*(.94+.05*ripple+.10*(g.g-.4));
  float turn=6.28318/${lines.toFixed(1)},b=mod(a,turn)-turn*.5;
  vec2 q=vec2(R*cos(b)-${far.toFixed(2)},R*sin(b));
  c*=1.-.38*smoothstep(2.3,1.0,length(q));
  c+=.16*smoothstep(.45,.8,texture2D(water,vP*.09+vec2(t*.006,-t*.004)).g);
  c=mix(c,vec3(.27,.41,.54),smoothstep(6.,17.,R));
  gl_FragColor=vec4(c*mix(1.,.45,night),.9*(1.-smoothstep(12.,21.,R)));
}
`;
