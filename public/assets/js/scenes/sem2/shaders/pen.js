/** The drawing code (GLSL) of ../look/pen.js. A shader that needs something from the scene is a function that asks for it. */

import { EARTH, PARK, SPLASHES } from "./ground.js";
import { STROKES } from "./strokes.js";
import { SURFACES } from "./surfaces.js";
export const NOISE = /* glsl */ `
float h1(float n){
  n=fract(n*.1031);
  n*=n+33.33;
  n*=n+n;
  return fract(n);
}
float h2(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec2 h22(vec2 p){
  return vec2(h2(p),h2(p+71.7));
}
float n1(float x){
  float i=floor(x),f=fract(x);
  f=f*f*(3.-2.*f);
  return mix(h1(i+300.),h1(i+301.),f);
}
float n2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);
}
float fb(vec2 p){
  return .55*n2(p)+.3*n2(p*2.3+7.)+.15*n2(p*5.1+3.);
}
`;

export const vert = /* glsl */ `
in vec2 q;
in float id;
in vec4 rng;
in vec2 rnx;
flat out vec4 vR;
flat out vec2 vX;
uniform mat4 uShadeM;
out vec3 vP,vN,vV;
out vec2 vQ;
flat out float vI;
out vec4 vS;
out vec2 vT;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  vP=w.xyz;
  vN=mat3(modelMatrix)*normal;
  vV=normalMatrix*normal;
  vQ=q;
  vI=id;
  vR=rng;
  vX=rnx;
  vT=uv;
  vS=uShadeM*vec4(w.xyz+normalize(vN)*.04,1.);
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;

export const frag = /* glsl */ `
precision highp float;
precision highp int;
layout(location=0) out vec4 oA;
layout(location=1) out vec4 oB;
layout(location=2) out vec4 oC;
in vec3 vP,vN,vV;
in vec2 vQ;
flat in float vI;
flat in vec4 vR;
flat in vec2 vX;
in vec4 vS;
in vec2 vT;
uniform float uSeed,uPrio,uEdge,uCut,uTop,uHatch,uOpen,uPx,uShow,uLo,uHi,uWarm,uDown,uFade;
uniform vec3 uSun,uNode,uEye,uCol;
uniform vec4 uCell;
uniform vec2 uPath[25];
uniform vec4 uHole[2];
uniform vec4 uWinA,uWinB,uDoor;
uniform float uWin;
uniform float uHoley,uBare,uBot,uStep,uDeep;
uniform highp sampler2D uShade;
uniform sampler2D uPic;
uniform mat4 projectionMatrix;
${NOISE}
float fw;
${STROKES}void main(){
  if(vP.z>uCut||vP.y>uTop||vP.y<uBot) discard;
  if(uHoley>.5){
    if(vP.y>2.99&&vP.y<4.5&&gone(vP.xz,uHole[0])) discard;
    if(vP.y>6.1&&vP.y<7.6&&gone(vP.xz,uHole[1])) discard;
  }
  if(uWin>.5&&window(vP)) discard;
  if(uMat==14&&uBare>0.&&vP.x*.86+vP.z*.5>8.-uBare*8.6) discard;
  float h=(vP.y-uLo)/max(uHi-uLo,.01);
  if(uDown>.5) h=1.-h;
  if(uShow<1. && uShow*1.12-.04 < h+.1*(n2(vec2(vP.x+vP.z,vP.y)*2.2)-.5)) discard;
  if(uMat==1 && uOpen>0.){
    vec3 a=vP-uNode;
    float d=length(a);
    if(d<uOpen*(a.y<-.2?.62:.78) && abs(a.z)<.3) discard;
  }
  vec4 pic=vec4(0);
  vec3 pc=vec3(0);
  float sat=0.;
  if(uMat==8||uMat==15){
    vec2 t=vT;
    if(uCell.w<0.) t.x=1.-t.x;
    pic=texture(uPic,(t+uCell.xy)*vec2(uCell.z,abs(uCell.w)));
    if(uMat==8&&pic.a<.5) discard;
    pc=pic.rgb;
    sat=max(pc.r,max(pc.g,pc.b))-min(pc.r,min(pc.g,pc.b));
  }
  // a cut face: the inside of a piece that the cut really passes through
  bool through=uTop<50.?vR.z<uTop&&vR.w>uTop:uCut<50.&&vR.x+uStep<uCut&&vR.y+uStep>uCut;
  bool back=!gl_FrontFacing, cap=back&&uPrio>=0.&&through&&uMat!=8&&uMat!=15;
  vec3 N=normalize(back?-vN:vN),V=normalize(back?-vV:vV);
  vec2 q=vQ;
  vec3 P=vP;
  float depth=1./gl_FragCoord.w;
  gl_FragDepth=gl_FragCoord.z;
  if(cap){
    vec3 r=vP-uEye;
    bool yy=uTop<50.;
    float t=yy?(uTop-uEye.y)/r.y:(uCut-uEye.z)/r.z;
    P=uEye+r*t;
    q=yy?P.xz:P.xy;
    N=yy?vec3(0,1,0):vec3(0,0,1);
    V=normalize(mat3(viewMatrix)*N);
    vec4 c=projectionMatrix*viewMatrix*vec4(P,1.);
    if(uPrio>0.){
      if(P.y>vR.w+.002||P.y<vR.z-.002||P.x<vX.x-.002||P.x>vX.y+.002) discard;
      if(vR.x+uStep<uCut&&vR.y+uStep>uCut) gl_FragDepth=clamp(c.z/c.w*.5+.5-(uPrio+.9*turnOf())*2e-6,0.,1.);
    }
    depth=c.w;
    if(uWin>.5&&window(P)) discard;
  }
  // Pieces that touch share a plane, and depth alone can't say which is in front: it flickers. So each piece comes up to
  // 3 mm nearer, by its number, and the same one always wins. A cut face gets only a hair more than its own piece's
  // whole faces: any more and it shows through at their edges. Some pieces have a second skin, inside out, right on the first:
  // the inside of anything goes back 6 mm
  if(!cap||uPrio<=0.){
    float nearer=.003*turnOf()-(back&&!cap?.006:0.);
    gl_FragDepth-=nearer*.5*abs(projectionMatrix[3][2])*gl_FragCoord.w*gl_FragCoord.w+(cap?4e-7:0.);
  }
  // how many metres one screen dot covers, across the strokes: from the surface, not the coordinate, so seams don't show
  vec3 dx=dFdx(P),dy=dFdy(P);
  fw=max(1e-5,.5*(length(dx)+length(dy)));
  fw=mix(fw,min(length(dx),length(dy)),.35);
  float lit=max(0.,dot(N,uSun));
  vec3 s=vS.xyz/vS.w*.5+.5;
  float sh=0.;
  if(!cap&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){
    vec2 tx=vec2(1./2048.);
    float j=(n2(P.xy*9.+P.z*5.)-.5)*2.;
    for(int i=0;i<4;i++){
      vec2 o=vec2(i&1,i>>1)-.5;
      sh+=step(texture(uShade,s.xy+(o*1.6+j*.6)*tx).r+.0012,s.z);
    }
    sh*=.25;
  }
  float dark=lit<.02?1.:max(sh,smoothstep(.45,.05,lit)*.75);
  if(uCut<50.||uTop<50.) dark*=.62;
  if(uWarm>.5) dark*=.3;
  float ink=0.,tone=0.,edge=1.,wash=fb(q*1.7+uSeed)-.5;
  float seed=uSeed+floor(vI)*.37;
  bool top=abs(N.y)>.7;
  if(cap){
    edge=2.;
    if(uMat==12){
${EARTH}    }
    else if(uMat==11){
      vec3 c=cells(q/.085);
      ink=(1.-smoothstep(uPx*.35,uPx*1.15,c.x*.085/fw))*.9;
      ink=max(ink,step(c.y,.12)*.8*step(.1,c.x));
      tone=.08*c.y;
      if(.085/fw<5.*uPx){
        ink=dots(q,.05,2.2,.8,2.);
      }
    }
    else if(uMat==13){
      ink=dots(q,.045,1.5,.55,1.)*.9;
      vec3 c=cells(q/.12);
      float r=abs(c.x-.2)*.12/fw;
      ink=max(ink,(1.-smoothstep(uPx*.3,uPx*1.1,r))*step(c.y,.34)*smoothstep(6.,12.,.12/fw/uPx));
      tone=.12;
    }
    else if(uMat==9){
      ink=hatch(turn(q,.6),.028,1.1,.05,.55,1.5,2.,5.);
      tone=.16;
    }
    else if(uMat==10){
      ink=1.;
    }
    else if(uMat==4){
      ink=chip(q,.05,1.1,.7);
      tone=.02;
    }
    else if(uMat==3){
      ink=.9;
    }
    else if(uMat==5||uMat==16||uMat==17){
      ink=1.;
    }
    else if(uMat==0){
      discard;
    }
    else {
      ink=hatch(turn(q,.86),.052,1.35,9.,1.,.35,7.,5.);
      tone=.1;
    }
  }
  else if(uMat==0){
${PARK}  }
${SURFACES}  // shade: one layer of slanted strokes, a second across it in the darkest places
  if(!cap&&uMat!=0&&uMat!=8&&uMat!=7){
    vec2 g=turn(q,uMat==1||uMat==2?.5:.8);
    float a=hatch(g,.075,1.15,.85,.95,.7,seed+3.,6.5);
    ink=max(ink,a*smoothstep(.25,.6,dark)*.72);
    if(dark>.8) ink=max(ink,hatch(turn(q,-.55),.1,1.,.7,.8,.8,seed+5.,8.)*smoothstep(.8,1.,dark)*.4);
    tone+=.13*dark;
  }
  if(back&&!cap&&uMat!=8){
    tone+=.16;
    ink=max(ink,.12);
  }
  tone*=1.+wash*.9;
  if(uMat!=8&&uMat!=15) ink*=uHatch;
  else ink*=1.;
  tone*=mix(.55,1.,uHatch);
  float low=smoothstep(-3.75,-3.05,P.y+.45*(fb(P.xz*1.3+P.xy)-.5));
  if(uMat==12){
    ink*=low;
    tone*=low;
    edge*=step(.9,low);
  }
  if(uMat==12||uMat==0){
    float w=smoothstep(13.6,10.5,abs(P.x)+1.2*(n2(vec2(P.y*2.,3.))-.5));
    if(uMat==12){
      ink*=w;
      tone*=w;
      edge*=step(.5,w);
    }
  }
  vec4 col=vec4(uCol,uWarm);
  if(uMat==12&&cap&&P.y<-1.5) col=vec4(.6,.79,.93,.5*low);
  if((uMat==15||uMat==8)&&sat>.06) col=vec4(pc,smoothstep(.06,.25,sat));
  if(uWarm>0.) {
    ink*=.7;
  }
${SPLASHES}  oC=col;
  oA=vec4(clamp(ink,0.,1.),clamp(tone,0.,1.),cap||uCut<50.&&uMat==12?0.:lamp(P,N,uMat==8)*(1.-.16*dark),1.);
  oB=vec4(V.xy,edge>.01?(h1(vI*3.7+uSeed*11.)*.8+.1)+floor(edge*uEdge*4.+.5):0.,depth-uDeep);
  if(uMat==3&&uPrio<0.){
    float v=.2+.12*(1.-abs(V.z));
    oA=vec4(clamp(ink,0.,1.)*.9,.018,.75*v*step(length(P.xz),7.5),max(v,ink*.9));
    oB=vec4(0);
    oC=vec4(vec3(.6,.79,.92)*v,v);
  }
  // a thin veil laid over what is behind the glass
}
`;
