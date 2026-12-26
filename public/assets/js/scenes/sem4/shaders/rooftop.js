/** The drawing code (GLSL) of ../design/rooftop.js. A shader that needs something from the scene is a function that asks for it. */

export const buntingVertex = /* glsl */ `
attribute vec3 f;
varying vec3 v;
uniform float t;
void main(){
  v=f;
  vec3 p=position;
  float w=sin(t*3.1-f.z*.9)+.5*sin(t*5.3+f.z*2.1);
  p.x-=f.y*(.07+.05*w);
  p.z+=f.y*.10*w;
  p.y+=f.y*.03*abs(w);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;

export const buntingFragment = /* glsl */ `
varying vec3 v;
uniform float e;
uniform vec3 line;
void main(){
  float i=mod(floor(v.z+.5),3.);
  vec3 c=i<.5?mix(vec3(.87,.42,.36),vec3(.90,.74,.68),e):i<1.5?vec3(.98):mix(vec3(.42,.54,.86),vec3(.77,.895,.905),e);
  float d=min(v.y,min(v.x-v.y*.5,1.-v.y*.5-v.x)),w=fwidth(v.x)+fwidth(v.y)*.5;
  c=mix(c,line,1.-smoothstep(w*.6,w*1.5,d));
  gl_FragColor=vec4(c,1.);
}
`;
