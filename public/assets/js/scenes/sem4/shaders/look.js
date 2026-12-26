/** The drawing code (GLSL) of ../look.js. A shader that needs something from the scene is a function that asks for it. */

export const surfaceNoise = /* glsl */ `
float hash(vec2 p){
  return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);
}
float grit(vec2 p){
  vec2 c=floor(p),f=fract(p);
  float d=9.;
  for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
    vec2 o=vec2(i,j),h=vec2(hash(c+o),hash(c+o+7.3));
    float s=.10+.22*hash(c+o+3.1);
    d=min(d,length((f-o-h)*vec2(1.,1.5))/s);
  }
  return 1.-smoothstep(.85,1.15,d);
}
`;

export const corrugated = /* glsl */ `
if(abs(vN.y)>.3){
  bool side=abs(vN.x)>abs(vN.z);
  float a=side?vW.z:vW.x,b=side?vW.x:vW.z;
  float s=a/.15,w=fwidth(s),wave=sin(s*6.2832),k=mix(.55,1.,e);
  c*=1.+.075*k*wave*(1.-smoothstep(.35,.9,w));
  c=mix(c,vec3(.36,.47,.47),.5*k*(1.-smoothstep(.03,.03+w*1.4,abs(fract(s+.25)-.5)))*(1.-smoothstep(.3,.8,w)));
  float lap=b/1.18+.012*wave,f=fract(lap),v=fwidth(lap);
  c=mix(c,vec3(.36,.47,.47),.75*k*(1.-smoothstep(.006,.006+v*1.5,min(f,1.-f))));
  c*=1.-.10*k*(1.-smoothstep(0.,.10,f));
  float n=hash(floor(vec2(a/.75,lap)));
  c*=1.-.045*k*n;
  c=mix(c,vec3(.86,.72,.66),.30*k*step(.62,n)*smoothstep(.55,1.,f)*(.6+.4*wave));
}
`;

export const skinUniforms = ({ NOISE }) => /* glsl */ `
#include <common>\nvarying vec3 vW,vN;centroid varying float vZ;uniform float e,shape,cutZ;uniform vec3 ca,cb,cc;${NOISE}
`;

export const skinSurface = ({ kind, pattern, bricks, CORRUGATED, old }) => /* glsl */ `
#include <opaque_fragment>
if(vZ>cutZ)discard;
${kind === "deck" ? "if(e>.6&&vW.x<-2.1||vW.x>-2.17&&vW.y>.28&&vW.y<.48&&vW.z>-4.37)discard;" : ""}
float l=clamp(dot(gl_FragColor.rgb,vec3(.3333)),0.,1.);
vec3 c=mix(ca,cb,e);
vec2 q=abs(vN.z)>.6?vW.xy:abs(vN.x)>.6?vW.zy:vW.xz;
${pattern === 1 ? "c-=.16*e*grit(q*6.)+.10*e*grit(q*11.+4.);" : ""}
${bricks === 1 ? "if(abs(vN.y)<.5){vec2 k=q/vec2(.42,.2);k.x+=.5*mod(floor(k.y),2.);vec2 f=abs(fract(k)-.5),w=max(fwidth(k),vec2(.001));float j=max(smoothstep(.5-w.x*1.4,.5,f.x),smoothstep(.5-w.y*1.4,.5,f.y));c-=vec3(.10,.07,.07)*j*e;}" : bricks === 2 ? "if(abs(vN.y)<.5&&e>.01){vec2 a=(q+.035*sin(q.yx*6.))*vec2(4.6,6.2),i=floor(a);float f1=9.,f2=9.;vec2 id=i;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=i+vec2(x,y);float r=length(a-g-.14-.72*vec2(hash(g),hash(g+7.7)));if(r<f1){f2=f1;f1=r;id=g;}else f2=min(f2,r);}float w=fwidth(a.x);float patch_=sin(id.x*.55+1.7*sin(id.y*.6))+.6*sin(id.x*.23+id.y*.9)+.9*hash(id+3.);float on=smoothstep(-.25,.35,patch_);c=mix(c,vec3(.995,.98,.97)-.085*hash(id+5.),e*(.35+.65*on));c=mix(c,vec3(.47,.56,.55),e*(.10+.72*on)*(1.-smoothstep(.045,.045+w*1.7,f2-f1)));}" : bricks === 3 ? CORRUGATED : ""}
c=mix(c*mix(vec3(.80,.815,.80),vec3(.84,.86,.865),e),c,smoothstep(.45,1.,l));
if(e>.01&&vW.x<-3.5&&vW.x>-11.4&&vW.y<4.757-.364*max(abs(vW.x+6.85),-2.85-vW.z)&&(vW.y>3.03||vW.x>-5.12&&vW.y>2.36&&vW.z>1.)){
  // no daylight gets under the family house's roof
  float in_=cutZ-vW.z;
  c*=mix(vec3(1.),vec3(.65,.70,.735),e*(.28*smoothstep(.02,.12,in_)+.72*smoothstep(.1,1.6,in_)));
}
if(e>.02&&!gl_FrontFacing){
  c=cc;
  ${
    pattern === 1
      ? "c-=.13*grit(vW.xy*7.)+.07*grit(vW.xy*13.+4.);"
      : pattern === 2
        ? "float h=fract((vW.x+vW.y)*9.);c=mix(c,vec3(.93),smoothstep(.36,.42,h)*smoothstep(.64,.58,h)*.75);"
        : ""
  }
}
gl_FragColor=vec4(c,${old ? "mix(.42,1.,e)" : kind === "deck" ? "shape" : "1."});
`;

export const penVertex = /* glsl */ `
attribute vec3 from,to;
uniform vec2 screen;
uniform float wide;
varying float z,s;
void main(){
  float k=position.x+.5;
  vec3 w=mix(from,to,k);
  z=(modelMatrix*vec4(w,1.)).z;
  s=k*distance(from,to);
  mat4 M=projectionMatrix*modelViewMatrix;
  vec4 a=M*vec4(from,1.),b=M*vec4(to,1.),c=mix(a,b,k);
  vec2 d=(b.xy/b.w-a.xy/a.w)*screen;
  d=length(d)>1e-4?normalize(d):vec2(1.,0.);
  c.xy+=(vec2(-d.y,d.x)*position.y+d*(k*2.-1.)*.5)*wide/screen*c.w;
  c.z-=.00002*c.w;
  gl_Position=c;
}
`;

export const penFragment = /* glsl */ `
uniform vec3 colour;
uniform float opacity,cutZ;
uniform vec2 dash;
varying float z,s;
void main(){
  if(z>cutZ+.002)discard;
  if(dash.x>0.&&mod(s,dash.x+dash.y)>dash.x)discard;
  gl_FragColor=vec4(colour,opacity);
}
`;

export const cutOutVertex = ({ low }) => /* glsl */ `
varying vec2 u;
uniform float t,ph;
uniform vec3 k;
void main(){
  u=uv;
  vec3 p=position;
  p.x+=k.z*${low ? "(1.-uv.y)*(1.-uv.y)*(.2+uv.x*(1.-uv.x)*4.)" : "uv.y*uv.y"}*sin(t*1.1+ph${low ? "+uv.x*9." : ""});
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;

export const cutOutFragment = /* glsl */ `
varying vec2 u;
uniform sampler2D map;
uniform vec3 line,fill,k;
uniform float a;
void main(){
  vec4 c=texture2D(map,u,-1.2);
  if(c.a<.3)discard;
  float l=dot(c.rgb,vec3(.3,.59,.11));
  gl_FragColor=vec4(mix(line,fill,smoothstep(k.x,k.y,l)),c.a*a);
}
`;

export const printVertex = /* glsl */ `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;

export const printFragment = ({ dusk }) => /* glsl */ `
varying vec2 u;
uniform sampler2D c,z,mk;
uniform vec2 px;
uniform vec2 nf;
uniform float lw,e;
uniform vec3 thin,thick;
${dusk.glsl}
float D(vec2 o){
  return nf.x*nf.y/(nf.y-texture2D(z,u+o*px).r*(nf.y-nf.x));
}
void main(){
  vec4 pic=texture2D(c,u);
  vec3 k=pic.rgb;
  float s=max(1.,lw*.45),m=D(vec2(0)),a=D(vec2(s,0)),b=D(vec2(-s,0)),f=D(vec2(0,s)),g=D(vec2(0,-s));
  float j=max(max(a+b-2.*m,f+g-2.*m),0.);
  k=mix(k,thin,.8*smoothstep(.12,.4,j)*step(m,nf.y-20.)*pic.a);
  float o=0.;
  for(int i=0;i<16;i++){
    float t=float(i)*.3927;
    vec2 q=vec2(cos(t),sin(t))*px*lw;
    o=max(o,max(texture2D(mk,u+q).a,texture2D(mk,u+q*.5).a));
  }
  k=mix(k,thick,smoothstep(.3,.7,o)*(1.-smoothstep(.3,.7,texture2D(mk,u).a))*(1.-e)*pic.a);
  if(night>.001)k=paint(k,texture2D(z,u).r,step(.99,pic.a),u);
  gl_FragColor=vec4(k,1.);
}
`;
