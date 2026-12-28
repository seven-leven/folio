/** The drawing code (GLSL) of the paper: draws the outlines, the paper, the sky and the night over what pen.js drew. */
import { NOISE } from "./pen.js";

export const sheetFrag = /* glsl */ `
precision highp float;
in vec2 v;
out vec4 o;
uniform sampler2D uA,uB,uC,uPaint;
uniform vec2 uR;
uniform float uPx,uLow,uSky,uT,uDraw,uHorizon,uNight;
uniform vec2 uTele;
uniform vec3 uInk,uEye;
uniform mat4 uInv;
${NOISE}
vec4 B(vec2 p){
  return texture(uB,p/uR);
}
float far(vec4 b){
  return b.a<=0.?400.:b.a;
}
float line(vec2 p,float w){
  vec4 c=B(p);
  float dc=far(c),e=0.;
  float ec=floor(c.b)*.25;
  vec2 k[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.71,.71),vec2(.71,-.71));
  for(int i=0;i<4;i++){
    vec4 a=B(p+k[i]*w),b=B(p-k[i]*w);
    float da=far(a),db=far(b);
    float ed=max(ec,max(da<dc+.5?floor(a.b)*.25:0.,db<dc+.5?floor(b.b)*.25:0.));
    if(ed<.05) continue;
    float lap=max(da,db)-dc;
    float bend=abs(da+db-2.*dc)/(dc*.012+.03);
    float sil=smoothstep(.35,1.2,(max(da,db)-min(da,db))/(.05*dc+.12))*step(.6,bend);
    float nn=0.;
    if(c.a>0.&&a.a>0.&&b.a>0.) nn=smoothstep(.22,.55,length(a.rg-b.rg));
    float id=(a.a>0.&&b.a>0.&&abs(fract(a.b)-fract(b.b))>.004&&a.b>.01&&b.b>.01)?.75:0.;
    e=max(e,max(sil*1.15,max(nn*.9,id))*min(1.35,ed));
  }
  return e;
}
void main(){
  vec2 p=v*uR;
  float t=floor(uT*5.);
  vec2 wob=(vec2(n2(p/(46.*uPx)+t*3.1),n2(p/(46.*uPx)+t*3.1+50.))-.5)*2.6*uPx+(vec2(n2(p/(9.*uPx)),n2(p/(9.*uPx)+30.))-.5)*.9*uPx;
  float press=mix(.55,1.15,n2(p/(30.*uPx)+9.));
  float w=.95*uPx*press;
  float l=line(p+wob,w);
  float l2=line(p+wob*-1.1+vec2(1.6,-1.2)*uPx,.6*uPx)*smoothstep(.52,.7,n2(p/(70.*uPx)+20.))*.55;
  float e=clamp(max(l,l2),0.,1.);
  vec4 a=texture(uA,v);
  bool hit=texture(uB,v).a>0.;
  vec2 ndc=v*2.-1.;
  vec4 f=uInv*vec4(ndc,1.,1.);
  vec3 ray=normalize(f.xyz/f.w-uEye);
  float az=atan(ray.x,-ray.z),el=ray.y;
  if(uTele.x>0.){
    el=(ndc.y*uTele.x+uTele.y)/24.;
    az=ndc.x*.5;
  }
  // the sky: broad brush sweeps, rising from the horizon, with dry ragged ends
  float row=max(0.,floor(el*11.+.35*sin(az*3.))),fr=fract(el*11.+.35*sin(az*3.));
  float dir=mod(row,2.)<.5?1.:-1.;
  float along=(az*dir+1.6)/3.2;
  float start=row*.085;
  float br=n2(vec2(el*260.,az*3.));
  float reach=(uSky*2.1-start)*1.25+(br-.5)*.16;
  float sky=smoothstep(0.,.012,reach-along)*step(uLow,el);
  sky*=smoothstep(.0,.1,fr+(br-.35)*.35+step(1.6,uSky*2.1-start));
  vec2 m=min(p,uR-p)/uPx;
  float rim=min(m.x,m.y)-14.-9.*n2(p/(38.*uPx)+3.)-5.*n2(p/(6.*uPx));
  sky*=smoothstep(0.,2.,rim);
  float hand=texture(uPaint,vec2(az/6.2832+.5,clamp(el*.5+.5,0.,1.))).r;
  sky=max(sky,smoothstep(.35,.6,hand+(br-.5)*.35)*step(uLow,el));
  float grain=h2(floor(p/uPx))*.035+n2(p/(3.*uPx))*.03;
  vec3 paper=vec3(.992,.99,.982);
  vec3 blue=vec3(.725,.853,.945);
  float skyWash=1.-.05*fb(vec2(az*4.,el*60.))-.03*br;
  vec3 deep=vec3(.075,.17,.36);
  vec3 c=paper;
  if(!hit) c=mix(paper,blue*skyWash,sky);
  vec4 k=hit?texture(uC,v):vec4(0);
  c=mix(c,k.rgb,k.a*(.9+.1*n2(p/(2.*uPx))));
  float tone=hit?a.g:0.;
  c*=1.-tone*vec3(.98,.95,.9)*(1.-.0);
  float ink=max(hit?a.r*.9:0.,e*uDraw);
  ink*=mix(.86,1.,n2(p/(1.6*uPx)));
  c=mix(c,uInk,ink*.95);
  c-=grain*.6;
  if(uNight>0.){
    vec3 nb=mix(deep,vec3(.035,.085,.2),!hit?sky*.75:0.);
    nb=mix(nb,vec3(.42,.58,.8),tone*.45);
    nb=mix(nb,k.rgb*.95,k.a);
    float lamp=hit?smoothstep(.04,.74,a.b*(.94+.12*n2(p/(40.*uPx)))):0.;
    vec3 lit=mix(vec3(1.,.875,.56),k.rgb*vec3(1.,.97,.92),k.a)*(1.-tone*vec3(.5,.62,.85));
    nb=mix(nb,lit,lamp*.94);
    nb=mix(nb,mix(vec3(.93,.96,1.),vec3(.16,.1,.1),smoothstep(.3,.5,lamp)),ink*.92)-grain*.35;
    float st=step(.988,h2(floor(vec2(az*90.,el*90.))))*step(.03,el)*(hit?0.:1.);
    vec2 sp=fract(vec2(az*90.,el*90.))-.5;
    nb=mix(nb,vec3(.95),st*smoothstep(.16,.05,length(sp)));
    c=mix(c,nb,uNight);
  }
  o=vec4(c,1.);
}
`;
