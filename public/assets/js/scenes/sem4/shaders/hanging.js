/** The drawing code (GLSL) of ../design/hanging.js. A shader that needs something from the scene is a function that asks for it. */

export const leavesVertex = /* glsl */ `
attribute vec2 spot;
attribute vec3 leaf;
uniform float t;
varying vec2 p;
varying float tone;
void main(){
  p=vec2(position.x+.5,position.y);
  tone=fract(leaf.z*3.7);
  float gust=.55+.45*sin(t*.62-spot.x*.5);
  float a=leaf.x+gust*(.20*sin(t*2.1+leaf.z*6.3+spot.y*1.4)+.08*sin(t*4.7+leaf.z*11.));
  float turn=1.-.35*gust*(.5+.5*sin(t*1.7+leaf.z*9.));
  vec2 v=vec2(p.x,p.y*turn)*leaf.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(spot+vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a)),0.,1.);
}
`;

export const leavesFragment = /* glsl */ `
varying vec2 p;
varying float tone;
uniform float opacity;
void main(){
  float wide=.36*pow(max(sin(3.1416*pow(clamp(p.x,0.,1.),.62)),0.),.85);
  float d=abs(p.y)-wide,w=max(fwidth(p.y),fwidth(p.x));
  if(d>w)discard;
  vec3 c=mix(vec3(.74,.82,.765),vec3(.86,.905,.86),tone);
  c=mix(c,c*.93,step(0.,p.y));
  vec3 ink=vec3(.31,.42,.40);
  c=mix(c,ink,.7*(1.-smoothstep(w*.2,w*1.,abs(p.y)))*step(p.x,.88));
  c=mix(c,ink,.9*smoothstep(-w*1.3,-w*.4,d));
  gl_FragColor=vec4(c,(1.-smoothstep(0.,w,d))*opacity);
}
`;
