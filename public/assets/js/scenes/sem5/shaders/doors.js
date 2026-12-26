/** The drawing code (GLSL) of ../design/doors.js. A shader that needs something from the scene is a function that asks for it. */

export const doorOpening = ({ HEAD, TOP, OUT, HALF }) => /* glsl */ `
if(mist<.01&&vL.y>${HEAD.toFixed(2)}&&vL.y<${TOP.toFixed(2)})for(int i=0;i<3;i++){
  float a=2.0944*float(i);
  vec2 e=vec2(sin(a),cos(a)),d=vL.xz-e*${OUT.toFixed(3)};
  if(length(d)>.93&&dot(d,e)>length(d)*${Math.cos(HALF).toFixed(4)})discard;
}
`;

export const glassVertex = /* glsl */ `
varying vec3 w;
varying vec2 q;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  w=p.xyz;
  q=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`;

export const glassFragment = /* glsl */ `
varying vec3 w;
varying vec2 q;
uniform vec3 un;
uniform float ud,night;
void main(){
  if(ud<dot(w,un))discard;
  float s=q.y*1.5-q.x*.75,e=.012;
  float k=smoothstep(.36-e,.36+e,s)*(1.-smoothstep(.56-e,.56+e,s))+smoothstep(.63-e,.63+e,s)*(1.-smoothstep(.68-e,.68+e,s));
  gl_FragColor=vec4(mix(vec3(.50,.70,.76),vec3(.93,.97,.96),k),mix(.34,.46,k)*(1.-.45*night));
}
`;

export const curtainVertex = /* glsl */ `
uniform float t,open,seed;
varying vec3 w;
varying vec2 q;
varying float fold;
void main(){
  q=uv;
  float drop=1.-uv.y,a=t+seed;
  float gust=.62+.24*sin(a*.9)+.14*sin(a*2.3+1.);
  float belly=sin(min(drop*1.25,1.)*2.2)*.42+drop*drop*.34; // full in the middle, hem trailing after
  float side=.35+.65*sin(uv.x*3.1416);
  float in_=open*gust*belly*side+open*.05*drop*sin(a*3.4-drop*5.+uv.x*4.)+.012*drop*sin(a*1.1+uv.x*5.);
  float lay=uv.x*44.+open*drop*.8*sin(a*1.7);
  fold=cos(lay);
  float r=length(position.xz);
  vec2 d=position.xz/r;
  r+=.022*fold*(.4+.6*drop)-in_;
  vec4 p=modelMatrix*vec4(d.x*r,position.y+open*gust*drop*drop*.16*side,d.y*r,1.);
  w=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`;

export const curtainFragment = /* glsl */ `varying vec3 w;varying vec2 q;varying float fold;uniform vec3 un;uniform float ud;void main(){
if(ud<dot(w,un))discard;float s=.86+.14*fold-.10*smoothstep(.0,.03,.035-q.y);
gl_FragColor=vec4(vec3(.90,.86,.77)*s,.90);}`;
