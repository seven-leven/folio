/** The drawing code (GLSL) of ../views/section.js. A shader that needs something from the scene is a function that asks for it. */

export const soilVertex = /* glsl */ `
uniform vec4 uCut;
out vec3 wp;
out vec2 q;
void main(){
  q=position.xy;
  vec3 t=vec3(-uCut.z,0.,uCut.x);
  wp=uCut.xyz*(uCut.w-.01)+t*position.x+vec3(0,position.y-.02,0);
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}
`;

export const soilFragment = /* glsl */ `
float y=wp.y,w=(fb(vec3(q.x*.09,3.,0.))-.5)*.5;
vec3 c=vec3(.925,.86,.72);
float sp=step(.86,h1(floor(vec3(q*9.,1.))));
c-=sp*.07;
if(y<-.8){
  c=mix(c,vec3(.56,.74,.75),.42);
}
if(y<-2.6+w){
  c=vec3(.80,.74,.64)-.09*step(.5,ns(vec3(q*vec2(1.1,2.2),2.)));
}
if(y<-5.+w*2.){
  c=vec3(.70,.65,.58)-.08*step(.55,ns(vec3(q*vec2(.6,1.3),5.)));
}
float ln=1.-smoothstep(.02,.05,abs(y+.8));
c=mix(c,vec3(.25,.50,.56),ln*step(.35,fract(q.x*.4)));
c=mix(c,vec3(.45,.38,.30),.8*(1.-smoothstep(.02,.06,abs(y+2.6-w))));
float fade=smoothstep(-8.4,-6.2,y+(fb(vec3(q*.5,7.))-.5)*2.);
if(fade<.5)discard;
c*=mix(vec3(1),vec3(.34,.38,.52),uNight);
oC=vec4(c,0.);
oN=vec4(.5,.5,1.,.999);
gl_FragDepth=.9951;
`;
