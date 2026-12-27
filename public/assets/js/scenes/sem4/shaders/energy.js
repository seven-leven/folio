/** The drawing code (GLSL) of ../design/energy.js. A shader that needs something from the scene is a function that asks for it. */

export const panelSunlight = /* glsl */ `
#include <color_fragment>
{
  vec2 c=floor(vC*vec2(4.,7.)),f=fract(vC*vec2(4.,7.));
  float p=fract(t*.22-(c.x+c.y)/13.-which*.17);
  float on=smoothstep(0.,.10,p)*(1.-smoothstep(.12,.75,p)),day=1.-night,top=step(.5,vTop);
  float shine=1.-smoothstep(.0,.9,length(f-vec2(.35,.65)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.77,.895,.905),vec3(1.,.76,.33),on*(.72+.28*shine)),day*(top*.95+(1.-top)*.6*(.5+.5*sin(t*1.6-which))));
}
`;

export const wireVertex = /* glsl */ `
attribute vec3 from,to;
attribute vec2 run;
uniform vec2 screen;
uniform float wide;
varying float z,s,side;
void main(){
  float k=position.x+.5;
  vec3 w=mix(from,to,k);
  z=(modelMatrix*vec4(w,1.)).z;
  s=mix(run.x,run.y,k);
  side=position.y*2.;
  mat4 M=projectionMatrix*modelViewMatrix;
  vec4 a=M*vec4(from,1.),b=M*vec4(to,1.),c=mix(a,b,k);
  vec2 d=(b.xy/b.w-a.xy/a.w)*screen;
  d=length(d)>1e-4?normalize(d):vec2(1.,0.);
  c.xy+=(vec2(-d.y,d.x)*position.y+d*(k*2.-1.)*.3)*wide/screen*c.w;
  c.z-=.00006*c.w;
  gl_Position=c;
}
`;

export const wireFragment = /* glsl */ `
uniform float opacity,cutZ,t,way;
varying float z,s,side;
void main(){
  if(z>cutZ+.002)discard;
  float on=smoothstep(.05,.35,abs(way)),p=fract(s/.42-sign(way)*t*1.5);
  float dash=smoothstep(0.,.08,p)*(1.-smoothstep(.50,.58,p))*on,x=abs(side);
  vec4 c=vec4(.31,.40,.40,(1.-smoothstep(.22,.40,x))*.9);
  c=mix(c,vec4(.97,.64,.13,1.),dash*(1.-smoothstep(.78,1.,x)));
  gl_FragColor=vec4(c.rgb,c.a*opacity);
}
`;

export const batteryVertex = /* glsl */ `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const batteryFragment = /* glsl */ `
varying vec2 q;
uniform float t,level,store,opacity;
float box(vec2 p,vec2 h,float r){
  vec2 d=abs(p)-h+r;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
void main(){
  float w=fwidth(q.x);
  vec3 ink=vec3(.31,.40,.40);
  vec4 c=vec4(0.);
  for(int i=0;i<4;i++){
    float d=i==0?box(q-vec2(0.,.30),vec2(.15,.11),.02):i==1?box(q-vec2(0.,-.17),vec2(.2,.28),.025):box(q-vec2(i==2?-.1:.1,.122),vec2(.035,.02),.005);
    c=mix(c,vec4(.98,.985,.98,1.),1.-smoothstep(0.,w,d));
    c=mix(c,vec4(ink,1.),1.-smoothstep(w*.6,w*1.6,abs(d)));
  }
  vec2 v=q-vec2(0.,.30);
  if(abs(v.x)<.09)c=mix(c,vec4(ink,1.),1.-smoothstep(w*.5,w*1.5,abs(v.y-.035*sin(v.x*35.))));
  float s=(q.y+.40)/.092,n=floor(s);
  if(n>=0.&&n<5.){
    float d=box(vec2(q.x,(fract(s)-.5)*.092),vec2(.155,.035),.01);
    float full=clamp(level*5.-n,0.,1.);
    if(full>0.&&full<1.)full*=.55+.45*sin(t*4.);
    c=mix(c,vec4(mix(vec3(.90,.92,.92),vec3(.97,.66,.16),full),1.),1.-smoothstep(0.,w,d));
  }
  gl_FragColor=vec4(c.rgb,c.a*opacity);
}
`;
