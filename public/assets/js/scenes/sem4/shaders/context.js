/** The drawing code (GLSL) of ../context.js. A shader that needs something from the scene is a function that asks for it. */

export const gardenNoise = ({ NOISE }) => /* glsl */ `
#include <common>\nvarying vec3 vW;uniform float e,t;uniform vec3 bg;${NOISE}
float soft(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`;

export const gardenStipple = /* glsl */ `
#include <opaque_fragment>
float l=clamp(dot(gl_FragColor.rgb,vec3(.3333)),0.,1.);
vec3 c=bg;
vec2 p=vW.xz;
vec2 k=p-vec2(12.3,-3.9);
bool in_=p.x>-4.2&&p.x<15.8&&p.y>-7.4&&p.y<7.65&&!(k.x>0.&&k.y<0.&&length(k)>3.5);
if(in_){
  vec2 g=p*5.5,i=floor(g);
  float d=9.;
  for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){
    vec2 o=vec2(a,b);
    float t=hash(i+o)*6.283;
    vec2 h=i+o+.5+.35*(vec2(hash(i+o+2.),hash(i+o+5.))-.5)-g,u=vec2(cos(t),sin(t));
    float s=clamp(-dot(h,u),-.34,.34);
    d=min(d,length(h+u*s));
  }
  float w=fwidth(g.x)+fwidth(g.y);
  c=mix(c*vec3(.985,.975,.95),vec3(.64,.60,.52),smoothstep(.075+w*.5,.075-w*.2,d)*.62*(1.-.8*e));
}
float sh=smoothstep(.55,1.,l);
if(in_){
  float cl=.65*soft(p*.16+vec2(t*.035,t*.012))+.35*soft(p*.41+vec2(t*.05,7.));
  c*=1.-vec3(.10,.085,.06)*smoothstep(.52,.68,cl)*(1.-e);
  c=mix(c*vec3(.87,.88,.875),c,sh);
  gl_FragColor=vec4(c,1.);
}
else{
  vec2 b=vec2(p.x-12.35,-4.-p.y);
  float dp=length(max(b,0.))+min(max(b.x,b.y),0.)-3.5,w=fwidth(p.x)+fwidth(p.y);
  vec3 inkc=vec3(.52,.58,.60);
  bool far=p.y<-12.05,yard=dp<0.||p.y<-12.95,walk=!yard&&(dp<1.25||far);
  if(yard){
    if(p.y>7.75||p.y<-12.95){
      c=vec3(.905,.93,.875)-.03*soft(p*1.3);
      vec2 g=p*2.2,i=floor(g);
      vec2 h=g-i-.5-.5*(vec2(hash(i),hash(i+3.))-.5);
      float n=step(.55,hash(i+9.));
      float tk=min(abs(h.x-.25*h.y)+max(abs(h.y)-.16,0.)*3.,abs(h.x+.5*h.y+.06)+max(abs(h.y)-.12,0.)*3.);
      c=mix(c,vec3(.45,.60,.50),n*.7*(1.-smoothstep(.02,.02+w*2.,tk)));
    }
    else c*=.985;
  }
  else if(walk){
    c=vec3(.965,.935,.90)-.035*hash(floor(p*vec2(2.5,2.5)));
    vec2 g=p*2.5;
    g.x+=.5*mod(floor(g.y),2.);
    vec2 f=abs(fract(g)-.5);
    c=mix(c,inkc,.42*max(smoothstep(.5-w*2.,.5,f.x),smoothstep(.5-w*2.,.5,f.y)));
  }
  else{
    c=vec3(.795,.835,.865)+.045*(soft(p*.9)-.5)+.03*(soft(p*4.)-.5);
    float s=b.x<0.?p.x:p.y,mid=abs(dp-2.9+.03*sin(s*3.));
    float dash=(1.-smoothstep(.06,.06+w,mid))*smoothstep(.0,.03,fract(s*.42))*(1.-smoothstep(.52,.55,fract(s*.42)));
    float zebra=b.x<0.&&abs(p.x-10.4)<1.15&&dp>1.5&&dp<4.3?smoothstep(.06,.06+w,abs(fract(p.y*1.45)-.5)-.18):0.;
    if(abs(p.x-10.4)<1.6&&b.x<0.)dash=0.;
    c=mix(c,vec3(.985),max(dash,zebra)*.92);
    vec2 i=floor(p*3.);
    float r=length(fract(p*3.)-vec2(hash(i),hash(i+5.)));
    c=mix(c,inkc,.45*step(.72,hash(i+2.))*(1.-smoothstep(.05,.05+w*3.,r)));
  }
  float kerb=min(min(abs(dp-1.25),abs(dp-1.38)),min(abs(p.y+12.05),abs(p.y+11.92)));
  if(dp>0.&&!yard)c=mix(c,inkc*.85,.85*(1.-smoothstep(.012,.012+w,kerb)));
  float cl=.65*soft(p*.16+vec2(t*.035,t*.012))+.35*soft(p*.41+vec2(t*.05,7.));
  c*=1.-vec3(.10,.085,.06)*smoothstep(.52,.68,cl);
  c=mix(c,bg,e*.8);
  c=mix(c*vec3(.84,.855,.86),c,sh);
  gl_FragColor=vec4(c,1.);
}
`;

export const houseVertex = /* glsl */ `
varying vec2 u;
varying float x;
void main(){
  u=uv;
  x=position.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

export const houseFragment = /* glsl */ `
varying vec2 u;
varying float x;
uniform sampler2D map;
uniform float e,grow,above;
uniform vec3 line;
void main(){
  vec4 c=texture2D(map,u);
  if(c.a<.25||(above>.5&&grow<.02)||((x<-13.35||x>20.6)&&grow<.3))discard;
  float l=dot(c.rgb,vec3(.3,.59,.11));
  vec3 o=mix(line,mix(vec3(.995,.985,.96),c.rgb,.8),smoothstep(.46,.76,l));
  gl_FragColor=vec4(mix(o,c.rgb,e),c.a*mix(1.,.62,grow)*(above>.5?smoothstep(0.,.6,grow):1.));
}
`;
