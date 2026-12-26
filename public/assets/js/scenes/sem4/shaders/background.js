/** The drawing code (GLSL) of ../background.js. A shader that needs something from the scene is a function that asks for it. */

export const windVertex = ({ row, hub, TURN }) => /* glsl */ `
uniform float t;
varying vec2 u;
varying float x_;
float knock(float p){
  p=fract(p);
  return smoothstep(0.,.055,p)*exp(-5.*p)*cos(p*9.5);
}
// down at once, then up past where it was
void main(){
  u=uv;
  x_=position.x;
  vec3 p=position;
  ${
    row
      ? ""
      : `float x=p.x-(${hub.toFixed(3)}),turn=t*${(TURN / 6.2832).toFixed(5)};float under=exp(-x*x/.75);p.y-=.80*under*knock(turn);
p.y-=.30*(1.-under)*step(x,0.)*exp(x*.45)*knock(turn+x*.16);`
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;

export const windFragment = ({ row }) => /* glsl */ `
varying vec2 u;
varying float x_;
uniform float t,len,opacity,night;
void main(){
  float s=u.x-t*.55,y=abs(u.y)*.2,w=fwidth(y)+.004;
  float dash=step(fract(s/.27),.62)*smoothstep(.02+w,.02,y);
  float a=mod(s,3.4);
  float head=smoothstep(.022+w,.022,abs(a+y*1.1-3.2))*step(y,.17);
  if(abs(a-3.1)<.24)dash*=step(a,3.2);
  vec3 c=mix(vec3(.62,.85,.95),vec3(.96,.66,.67),smoothstep(.15,.65,u.x/min(len,12.)));
  float k=max(dash,head)*smoothstep(0.,.5,u.x)*smoothstep(len,len-.5,u.x);
  if(k<.06)discard;
  k*=1.-(1.-night)*max(${row ? "0." : ".4"},.75*exp(-pow((x_+3.3)/.55,2.))); // by day it gives way to the wires
  gl_FragColor=vec4(c,k*opacity);
}
`;
