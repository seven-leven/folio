/** The drawing code (GLSL) of ../context/underground.js. A shader that needs something from the scene is a function that asks for it. */

export const earthVertex = /* glsl */ `
varying vec3 v,w;
void main(){
  v=position;
  w=normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

export const earthFragment = /* glsl */ `
varying vec3 v,w;
uniform float uDay,uT,uSoak;
float h(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);
}
float n(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
vec3 L(float r,float g,float b){
  return pow(vec3(r,g,b),vec3(2.2));
}
void main(){
  vec2 p=abs(w.x)>.5?v.zy:abs(w.y)>.5?v.zx:v.xy;
  float y=v.y+(n(vec2(p.x*.5,3.))-.5)*.28, wavy=(n(p*2.)-.5);
  float sand=smoothstep(-.72,-.78,y), coral=smoothstep(-1.9,-1.96,y), wet=smoothstep(-3.02,-3.1,v.y+sin(p.x*1.3+uT*.6)*.025);
  vec3 d=mix(L(.70,.63,.62),L(.90,.84,.78),sand);
  d=mix(d,L(.84,.75,.73),coral);
  vec3 k=mix(L(.16,.17,.24),L(.27,.28,.37),sand);
  k=mix(k,L(.21,.225,.32),coral);
  // stipple for sand, broken pieces for coral, dragged tone
  vec2 c=p*13.;
  float dot_=smoothstep(.17,.07,length(fract(c)-.2-.6*vec2(h(floor(c)),h(floor(c)+7.))))*step(.45,h(floor(c)+2.));
  vec2 e=p*vec2(3.4,5.);
  vec2 q=fract(e)-.25-.5*vec2(h(floor(e)),h(floor(e)+5.));
  float rub=smoothstep(.05,.0,abs(length(q*vec2(1.,1.5))-.17-.05*wavy))*coral*step(.35,h(floor(e)+8.));
  float seam=smoothstep(.018,.0,abs(y+.75))+smoothstep(.018,.0,abs(y+1.93));
  float ink=clamp(dot_*.45*sand+rub*.6+seam*.7,0.,1.);
  d*=.9+.2*n(p*vec2(.8,5.));
  k*=.85+.3*n(p*vec2(.8,5.));
  d=mix(d,L(.35,.30,.36),ink);
  k=mix(k,L(.56,.60,.78),ink*.6);
  // damp spreading under the soak tank, and the water already in the ground
  float damp=uSoak*smoothstep(2.1,.3,abs(p.x-3.75)+max(0.,-2.1-v.y)*.35+wavy*.5)*smoothstep(-.9,-2.1,v.y)*step(.5,abs(w.x));
  d=mix(d,L(.46,.67,.74),damp*.75);
  k=mix(k,L(.16,.40,.52),damp*.8);
  d=mix(d,L(.42,.62,.74),wet*.7);
  k=mix(k,L(.11,.25,.40),wet*.8);
  float top=smoothstep(.02,.0,abs(v.y+3.06+sin(p.x*1.3+uT*.6)*.025));
  d=mix(d,L(.2,.42,.56),top);
  k=mix(k,L(.45,.72,.82),top);
  float back=abs(w.x)>.5&&v.x>0.?.80:abs(w.x)>.5?1.:.68;
  gl_FragColor=vec4(mix(k,d,uDay)*back,1.);
  #include <colorspace_fragment>
}
`;
