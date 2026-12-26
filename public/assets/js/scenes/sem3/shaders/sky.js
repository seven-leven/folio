/** The drawing code (GLSL) of ../background/sky.js. A shader that needs something from the scene is a function that asks for it. */

export const domeVertex = /* glsl */ `
varying vec3 vD;
void main(){
  vD=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.);
}
`;

export const domeFragment = /* glsl */ `
varying vec3 vD;
uniform float uDay,uClear,uT;
uniform vec3 uHor;
uniform vec2 uMoon;
float h(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);
}
float n(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
float fb(vec2 p){
  float a=.5,s=0.;
  for(int i=0;i<4;i++){
    s+=a*n(p);
    p=mat2(1.6,1.2,-1.2,1.6)*p+7.;
    a*=.5;
  }
  return s;
}
vec3 L(float r,float g,float b){
  return pow(vec3(r,g,b),vec3(2.2));
}
void main(){
  vec3 d=normalize(vD-cameraPosition);
  float az=atan(d.x,-d.z), el=asin(d.y), up=clamp(el/.24,0.,1.);
  vec2 q=vec2(az,el);
  // open sky: lagoon blue thinning to the paper's pink by day, deep blue over the city's haze by night
  vec3 day=mix(uHor,mix(L(.80,.87,.91),L(.45,.66,.82),smoothstep(.25,1.,up)),smoothstep(.0,.3,up));
  vec3 night=mix(uHor,mix(L(.115,.16,.31),L(.035,.05,.13),smoothstep(.3,1.,up)),smoothstep(0.,.3,up));
  vec2 cell=q*vec2(150.,150.), id=floor(cell), o=vec2(h(id+3.),h(id+9.))*.7+.15;
  float m=h(id);
  float star=step(.86,m)*smoothstep(.13,.0,length(fract(cell)-o))*(.25+.75*h(id+5.))*(.75+.25*sin(uT*1.7+m*400.));
  night+=vec3(.75,.82,1.)*star*.55*uClear*smoothstep(.04,.35,up);
  // the moon, a few days off full
  vec2 k=(q-uMoon)/.0125;
  float r=length(k), disc=smoothstep(1.04,.96,r), shade=smoothstep(-.15,.5,.72+k.x*.9-k.y*.25-.55*r*r);
  vec3 moon=vec3(.86,.87,.84)*(.72+.35*fb(k*1.7+3.))*mix(.05,1.,shade);
  night=mix(night,moon,disc*uClear);
  night+=vec3(.10,.13,.22)*exp(-r*.32)*.5*uClear;
  // clouds: piled and drifting; a lid before, a few banks after
  vec2 c=vec2(az*6.+uT*.006,el*24.);
  float warp=fb(c*.7+3.), f=fb(c+warp*1.3), g=fb(c+warp*1.3+vec2(-.12,.42));
  float cover=mix(.02,.53,uClear);
  float a=smoothstep(cover,cover+mix(.3,.17,uClear),f), body=clamp((f-g)*2.6+.55,0.,1.);
  a*=smoothstep(-.01,.05,el)*mix(1.,.92,uClear);
  vec3 cd=mix(mix(L(.70,.71,.74),L(.80,.80,.82),body),mix(L(.80,.80,.87),L(.985,.965,.96),body),uClear);
  vec3 cn=mix(mix(L(.12,.13,.18),L(.21,.225,.29),body),mix(L(.085,.11,.21),L(.23,.27,.41),body),uClear);
  cn+=vec3(.16,.19,.27)*exp(-r*.2)*uClear*(.3+body);
  gl_FragColor=vec4(mix(mix(night,cn,a*mix(1.,.8,uClear)),mix(day,cd,a),uDay),1.);
  #include <colorspace_fragment>
}
`;

export const starVertex = /* glsl */ `
attribute float size;
uniform float uPx;
void main(){
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=size*uPx*1.5;
}
`;

export const starFragment = /* glsl */ `
uniform float uDay,uClear;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(.86,.91,1.,(smoothstep(.6,.2,r)+.3*smoothstep(1.,.2,r))*uClear*(1.-uDay));
}
`;

export const constellationVertex = /* glsl */ `void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const constellationFragment = /* glsl */ `uniform float uDay,uClear; void main(){gl_FragColor=vec4(.62,.7,.95,.3*uClear*(1.-uDay));}`;
