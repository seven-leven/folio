/** The drawing code (GLSL) of ../design/clay.js. A shader that needs something from the scene is a function that asks for it. */
import { NOISE } from "./paint.js";
import { glsl } from "../../kit/colour.js";
import { ATOLL } from "../palette.js";

export const clayVertex = ({ HEIGHT }) => /* glsl */ `
in vec2 a0,a1,a2,hh;
in float w;
in vec3 cc,rr,ff;
uniform float uForm,uOpen,uLift,uBreak,uTime;
out vec3 wp,q,vn;
out float vw,vt;
flat out float lay,inner;
flat out vec3 vr;
${NOISE}
mat3 rot(vec3 a,float t){
  float c=cos(t),s=sin(t);
  return mat3(c)+(1.-c)*outerProduct(a,a)+s*mat3(0,a.z,-a.y,-a.z,0,a.x,a.y,-a.x,0);
}
void main(){
  lay=float(gl_InstanceID)*.5;
  vw=w;
  vr=rr;
  vec2 f=mix(mix(a0,a1,uForm),a2,uOpen);
  float H=mix(5.2,${HEIGHT.toFixed(1)},uForm);
  vec3 p=vec3(f.x,hh.x*H,f.y);
  vn=position;
  vec3 rest=vec3(a2.x,hh.x*${HEIGHT.toFixed(1)},a2.y);
  inner=dot(a0,a0)<.01||(abs(position.y)<.5&&abs(dot(position.xz,normalize(a2)))<.8)?1.:0.;
  q=inner>.5?rest*.8+40.:vec3(a0.x,hh.x*16.,a0.y);
  vec3 ds=vec3(a1.x,hh.x*30.,a1.y)*.3;
  p+=(vec3(fb(ds),fb(ds+9.),fb(ds+21.))-.5)*mix(2.4,1.6,uForm)*vec3(1.,step(.01,hh.x),1.)-ff*lay*mix(.24,.3,uForm);
  p.y=max(p.y,.02);
  float t=clamp((uBreak-rr.x)/.22,0.,1.);
  vt=t;
  if(t>0.){
    vec3 c=cc;
    vec3 out_=normalize(vec3(c.x,0.,c.z)+position*vec3(6.,0,6.)+.01);
    if(abs(position.y)>.5)out_=normalize(vec3(c.x,14.,c.z));
    mat3 R=rot(normalize(rr.zxy-.45),t*(2.+rr.y*4.));
    p=c+R*(p-c)*(1.-smoothstep(.45,1.,t))+out_*(t*(7.+rr.y*7.))+vec3(0,2.*t-t*t*(6.+c.y*.8),0);
    vn=R*position;
    p.y=max(p.y,.1);
  }
  p.y+=hh.y*1.55*uLift;
  wp=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`;

export const clayDeclare = /* glsl */ `
in vec3 q,vn;
in float vw,vt;
flat in float lay,inner;
flat in vec3 vr;
uniform float uGap,uForm,uOpen;
const vec4 SPOT[15]=vec4[15](vec4(-16.9,-6.2,1.5,0.),vec4(-20.1,5.4,1.0,0.),vec4(-13.0,11.1,0.8,0.),vec4(-4.8,7.5,1.2,0.),vec4(-2.4,-10.8,2.4,0.),vec4(10.4,-9.7,0.8,0.),vec4(15.1,-7.2,0.7,0.),vec4(13.0,3.8,0.9,0.),vec4(6.8,12.6,0.7,0.),vec4(-8.0,-0.1,1.0,1.),vec4(8.2,-3.5,2.0,1.),vec4(3.4,1.3,1.7,2.),vec4(19.4,-11.6,0.9,2.),vec4(16.6,9.7,0.9,2.),vec4(19.3,8.6,0.7,2.));
uniform lowp sampler3D uCrack,uRough;
float fbt(vec3 p){
  return texture(uRough,p*.125).r;
}
float nst(vec3 p){
  return texture(uRough,p*.125).g;
}
float crack(vec3 p){
  return texture(uCrack,p/9.).r;
}
`;

export const clayFragment = /* glsl */ `
if(vt>=1.||(inner>.5&&uOpen<.012))discard;
float f=fbt(q*.9),spot=smoothstep(.76,.80,nst(q*.25+vec3(9.7,1.2,3.1))),ht=nst(q*.05+4.);
if(q.y>15.9&&inner<.5){
  spot=0.;
  vec2 w=q.xz+(vec2(fbt(q*.7),fbt(q*.7+7.))-.5)*4.;
  for(int i=0;i<15;i++){
    float d=length((w-SPOT[i].xy)*vec2(1.,.72))/SPOT[i].z;
    if(d<1.05){
      spot=max(spot,smoothstep(1.05,.8,d));
      ht=SPOT[i].w*.1+.5;
    }
  }
}
float e=vw+(fbt(q*2.2)-.5)*.7;
vec3 qq=q+(vec3(fbt(q*.8),fbt(q*.8+5.),fbt(q*.8+11.))-.5)*2.6;
float ck=vt>0.?1.:crack(qq*.17)*5.9;
float keep=mix(1.,.0,smoothstep(.2,.9,uOpen));
float wide=(.09+.42*nst(q*.13+2.))*keep*(1.-lay*.12);
if(vw<-.02)discard;
if(lay<3.2&&vt==0.&&(e<uGap*(.4+f)*smoothstep(.05,.9,uOpen)*2.-lay*.05||ck+(f-.5)*.5<wide||spot>.5))discard;
vec3 n=normalize(vn);
float b=.12;
vec3 g=vec3(fbt(q*1.6+vec3(b,0,0)),fbt(q*1.6+vec3(0,b,0)),fbt(q*1.6+vec3(0,0,b)))-fbt(q*1.6);
n=normalize(n-g*1.15*(lay<.3?1.:.4));
float fine=abs(nst(q*1.1+f*2.)-.5);
float hair=1.-smoothstep(.0,.035,fine)*1.;
vec3 grey=mix(vec3(.62,.60,.56),vec3(.80,.775,.73),f)*(1.-.22*hair*step(lay,.3));
vec3 hot=ht<.55?vec3(.90,.93,.10):ht<.65?vec3(.93,.33,.30):vec3(.28,.62,.93);
vec3 atoll=vr.z<.17?${glsl(ATOLL.coral)}:vr.z<.34?${glsl(ATOLL.turquoise)}:vr.z<.5?${glsl(ATOLL.saffron)}:vr.z<.67?${glsl(ATOLL.leaf)}:vr.z<.84?${glsl(ATOLL.ocean)}:${glsl(ATOLL.frangipani)};
vec3 c=grey*(1.-.15*lay);
if(lay>3.2)c=mix(vec3(.13,.125,.12),hot,smoothstep(.02,.5,spot));
if(vt>0.&&(lay>.3||dot(normalize(vn),cameraPosition-wp)<0.))c=atoll;
vec3 L=normalize(vec3(-.45,.75,.35));
float d=max(dot(n,L),0.);
vec3 s=c*(.34+.86*d*mix(.45,1.,lit(wp,n)));
if(lay>3.2)s=mix(s,c*.95,spot);
put(mix(s,toon(c,n,wp),uDay*.75+.0),n,.9,0.);
`;
