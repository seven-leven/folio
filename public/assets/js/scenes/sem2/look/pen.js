// The pen. Every material is a mark made here from numbers, laid out in metres on the surface (u along the piece,
// v across it), so strokes stay put as you turn it. Two pictures come out of one pass: tone + ink, and what the
// outline pen needs (normal, piece, distance).
import * as T from "three";
export const M = {
  grass: 0,
  timber: 1,
  slat: 2,
  glass: 3,
  terrazzo: 4,
  steel: 5,
  plaster: 6,
  mass: 7,
  sprite: 8,
  screed: 9,
  membrane: 10,
  gravel: 11,
  soil: 12,
  concrete: 13,
  slab: 14,
  art: 15,
  flash: 16,
  solar: 17,
};
export const U = {
  uSun: { value: new T.Vector3(-0.5, 0.75, 0.62).normalize() },
  uShade: { value: null },
  uShadeM: { value: new T.Matrix4() },
  uCut: { value: 99 },
  uTop: { value: 99 },
  uPath: { value: [] },
  uHole: { value: [] },
  uWinA: { value: null },
  uWinB: { value: null },
  uDoor: { value: null },
  uBare: { value: 0 },
  uBot: { value: -9 },
  uStep: { value: 0 },
  uDeep: { value: 0 },
  uHatch: { value: 1 },
  uOpen: { value: 0 },
  uNode: { value: new T.Vector3(0, 3.02, 6.5) },
  uPx: { value: 1 },
  uEye: { value: new T.Vector3() },
  uFade: { value: 1 },
};
const NOISE = `
float h1(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){return vec2(h2(p),h2(p+71.7));}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i+300.),h1(i+301.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){return .55*n2(p)+.3*n2(p*2.3+7.)+.15*n2(p*5.1+3.);}
`;
export const NOISE_GLSL = NOISE;
const vert = `
in vec2 q; in float id; in vec4 rng; in vec2 rnx; flat out vec4 vR; flat out vec2 vX; uniform mat4 uShadeM; out vec3 vP,vN,vV; out vec2 vQ; flat out float vI; out vec4 vS; out vec2 vT;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vV=normalMatrix*normal; vQ=q; vI=id; vR=rng; vX=rnx; vT=uv; vS=uShadeM*vec4(w.xyz+normalize(vN)*.04,1.); gl_Position=projectionMatrix*viewMatrix*w; }`;
const frag = `
precision highp float; precision highp int;
layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; layout(location=2) out vec4 oC;
in vec3 vP,vN,vV; in vec2 vQ; flat in float vI; flat in vec4 vR; flat in vec2 vX; in vec4 vS; in vec2 vT;
uniform float uSeed,uPrio,uEdge,uCut,uTop,uHatch,uOpen,uPx,uShow,uLo,uHi,uWarm,uDown,uFade; uniform vec3 uSun,uNode,uEye,uCol; uniform vec4 uCell; uniform vec2 uPath[25]; uniform vec4 uHole[2]; uniform vec4 uWinA,uWinB,uDoor; uniform float uWin; uniform float uHoley,uBare,uBot,uStep,uDeep; uniform highp sampler2D uShade; uniform sampler2D uPic; uniform mat4 projectionMatrix;
${NOISE}
float fw;
// one family of strokes: spacing in metres, width in pixels, stroke length in metres, how many are drawn
float strokes(vec2 q,float sp,float px,float len,float dens,float wob,float seed){
  float v=q.y/sp,i=floor(v),r=h1(i*1.7+seed); float u=q.x/len+r*7.,k=floor(u),f=u-k; float c=h2(vec2(i+seed*3.,k));
  float w=(n1(q.x/len*2.6+i*17.+seed)-.5)*.5*wob+(c-.5)*.34*wob;
  float d=abs(v-i-.5-w)*sp/fw; // in pixels
  float e=smoothstep(0.,.05,f)*(1.-smoothstep(.78+.2*c,.8+.2*c,f)); float p=px*uPx*mix(.55,1.1,n1(q.x/len*5.+i*3.+seed))*(.4+.6*e);
  return (1.-smoothstep(p*.5-.35,p*.5+.75,d))*e*step(c*.999,dens);
}
// the same, thinned out with distance so the page never clogs
float hatch(vec2 q,float sp,float px,float len,float dens,float wob,float seed,float gap){
  float L=max(0.,log2(gap*uPx*fw/sp)),a=floor(L),t=smoothstep(.35,.65,L-a);
  float x=0.; int n=t>0.?2:1; for(int k=0;k<n;k++){ float b=a+float(k); x+=strokes(q,sp*exp2(b),px,len*exp2(b*.6),dens,wob,seed+9.*float(k))*(k==0?1.-t:t); } return x;
}
vec2 turn(vec2 q,float a){float c=cos(a),s=sin(a);return vec2(c*q.x+s*q.y,-s*q.x+c*q.y);}
float dots(vec2 q,float sp,float px,float dens,float seed){
  float L=max(0.,log2(9.*uPx*fw/sp)); float s=sp*exp2(floor(L+.5)); vec2 g=q/s,i=floor(g); float r=h2(i+seed); vec2 c=.2+.6*h22(i+seed*2.); vec2 d=(g-i-c)*s/fw; d.x*=mix(.55,1.,h2(i+5.)); float p=px*uPx*mix(.5,1.2,h2(i+3.));
  return (1.-smoothstep(p*.5-.3,p*.5+.8,length(d)))*step(r,dens);
}
// stones: distance to the edge between neighbours; id of the stone
vec3 cells(vec2 q){ vec2 n=floor(q),f=q-n,mg,mr; float m=9.; vec2 mi=vec2(0);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=.12+.76*h22(n+g),r=g+o-f;float d=dot(r,r);if(d<m){m=d;mr=r;mg=g;mi=n+g;}}
  m=9.; for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),o=.12+.76*h22(n+g),r=g+o-f;if(dot(mr-r,mr-r)>1e-5)m=min(m,dot(.5*(mr+r),normalize(r-mr)));}
  return vec3(m,h2(mi+4.),length(mr)); }
float chip(vec2 q,float s,float px,float keep){ vec3 c=cells(q/s); float w=fw/s; float r=.13+.12*c.y; float d=abs((c.x-r))/w; float on=step(c.y,keep)*step(s/fw,9999.)*smoothstep(5.*uPx,9.*uPx,s/fw); return (1.-smoothstep(px*uPx*.5-.3,px*uPx*.5+.8,d))*on; }
float path(vec3 p){ float m=99.; for(int i=0;i<24;i++){ vec2 a=uPath[i],b=uPath[i+1]-a,c=p.xz-a; m=min(m,length(c-b*clamp(dot(c,b)/dot(b,b),0.,1.))); } return m-(.78+.13*sin(p.x*1.9+p.z)); }
// how much lamplight reaches a point after dark: rooms, open edges and doorways, no visible glow in the air
float lamp(vec3 p,vec3 n,bool flatOne){ vec3 q=vec3(abs(p.x),abs(p.x*.5+p.z*.866),abs(p.x*.5-p.z*.866)); float h=max(q.x,max(q.y,q.z)),r=length(p.xz),a=atan(p.z,p.x),six=cos(a*6.),L=0.; vec2 o=p.xz/max(r,.01); float wall=flatOne?1.:1.-step(5.3,h)*smoothstep(.1,.5,dot(n.xz,o));
  if(p.y<3.){ float in0=h<5.62?1.:0.; L=in0*(.5+.4*exp(-pow(length(vec2(r-4.3,1.4*(1.+six)))/1.7,2.))+.25*exp(-r*r/6.))*wall; L=max(L,(1.-in0)*.8*exp(-(h-5.5)/1.7)*smoothstep(.1,.95,six)*exp(-p.y*.5)); }
  else if(p.y<6.12){ L=r<7.6?.34+.56*exp(-pow((r-4.2)/1.7,2.))-.06*(p.y-3.1):0.; }
  else if(p.y<9.31){ float k=floor(degrees(a)/60.+.5)*1.0472; vec2 c=vec2(cos(k),sin(k))*4.2; L=h<5.6?(.55+.38*exp(-min(dot(p.xz-c,p.xz-c),r*r*.6)/2.4))*wall:.5*exp(-(h-5.6)*1.5)*smoothstep(-1.,.2,cos(a*6.))*(h<5.66&&!flatOne&&dot(n.xz,o)>.5?.3:1.); }
  else L=r<1.85?.8:.4*exp(-(r-1.8)*1.6);
  return clamp(L,0.,1.); }
// a stair opening: a circle, less the landing the stair arrives on
bool gone(vec2 p,vec4 h){ vec2 d=p-h.xy; return length(d)<h.z&&mod(degrees(atan(d.y,d.x))-h.w+720.,360.)>72.; }
bool window(vec3 p){ float k=floor(degrees(atan(p.z,p.x))/60.+.5),a=radians(k*60.); vec2 c=vec2(cos(a),sin(a)); float d=dot(p.xz,c),s=p.z*c.x-p.x*c.y; if(d>2.5&&d<3.1){ vec2 o=k==-1.?uDoor.zw:uDoor.xy; return s>o.x&&s<o.y&&p.y<8.4; } return d>5.3&&((s>uWinA.x&&s<uWinA.y&&p.y>uWinA.z&&p.y<uWinA.w)||(s>uWinB.x&&s<uWinB.y&&p.y>uWinB.z&&p.y<uWinB.w)); }
void main(){
  if(vP.z>uCut||vP.y>uTop||vP.y<uBot) discard;
  if(uHoley>.5){ if(vP.y>2.99&&vP.y<4.5&&gone(vP.xz,uHole[0])) discard; if(vP.y>6.1&&vP.y<7.6&&gone(vP.xz,uHole[1])) discard; }
  if(uWin>.5&&window(vP)) discard;
  if(uMat==14&&uBare>0.&&vP.x*.86+vP.z*.5>8.-uBare*8.6) discard;
  float h=(vP.y-uLo)/max(uHi-uLo,.01); if(uDown>.5) h=1.-h; if(uShow<1. && uShow*1.12-.04 < h+.1*(n2(vec2(vP.x+vP.z,vP.y)*2.2)-.5)) discard;
  if(uMat==1 && uOpen>0.){ vec3 a=vP-uNode; float d=length(a); if(d<uOpen*(a.y<-.2?.62:.78) && abs(a.z)<.3) discard; }
  vec4 pic=vec4(0); vec3 pc=vec3(0); float sat=0.; if(uMat==8||uMat==15){ vec2 t=vT; if(uCell.w<0.) t.x=1.-t.x; pic=texture(uPic,(t+uCell.xy)*vec2(uCell.z,abs(uCell.w))); if(uMat==8&&pic.a<.5) discard; pc=pic.rgb; sat=max(pc.r,max(pc.g,pc.b))-min(pc.r,min(pc.g,pc.b)); }
  bool back=!gl_FrontFacing, cap=back&&uPrio>=0.&&(uCut<50.||uTop<50.)&&uMat!=8&&uMat!=15; vec3 N=normalize(back?-vN:vN),V=normalize(back?-vV:vV); vec2 q=vQ; vec3 P=vP; float depth=1./gl_FragCoord.w; gl_FragDepth=gl_FragCoord.z;
  if(cap){ vec3 r=vP-uEye; bool yy=uTop<50.; float t=yy?(uTop-uEye.y)/r.y:(uCut-uEye.z)/r.z; P=uEye+r*t; q=yy?P.xz:P.xy; N=yy?vec3(0,1,0):vec3(0,0,1); V=normalize(mat3(viewMatrix)*N); vec4 c=projectionMatrix*viewMatrix*vec4(P,1.); if(uPrio>0.){ if(P.y>vR.w+.002||P.y<vR.z-.002||P.x<vX.x-.002||P.x>vX.y+.002) discard; if(vR.x+uStep<uCut&&vR.y+uStep>uCut) gl_FragDepth=clamp(c.z/c.w*.5+.5-uPrio*2e-6,0.,1.); } depth=c.w; if(uWin>.5&&window(P)) discard; }
  // how many metres one screen dot covers, across the strokes: from the surface, not the coordinate, so seams don't show
  vec3 dx=dFdx(P),dy=dFdy(P); fw=max(1e-5,.5*(length(dx)+length(dy))); fw=mix(fw,min(length(dx),length(dy)),.35);
  float lit=max(0.,dot(N,uSun)); vec3 s=vS.xyz/vS.w*.5+.5; float sh=0.; if(!cap&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){ vec2 tx=vec2(1./2048.); float j=(n2(P.xy*9.+P.z*5.)-.5)*2.; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1)-.5; sh+=step(texture(uShade,s.xy+(o*1.6+j*.6)*tx).r+.0012,s.z);} sh*=.25; }
  float dark=lit<.02?1.:max(sh,smoothstep(.45,.05,lit)*.75); if(uCut<50.||uTop<50.) dark*=.62; if(uWarm>.5) dark*=.3; float ink=0.,tone=0.,edge=1.,wash=fb(q*1.7+uSeed)-.5; float seed=uSeed+floor(vI)*.37;
  bool top=abs(N.y)>.7;
  if(cap){
    edge=2.;
    if(uMat==12){ float w=.16*(fb(vec2(q.x*.55,2.))-.5)+.05*(n1(q.x*2.3)-.5),y=P.y-w; vec2 g=turn(q,.95); // the ground, layer by layer
      if(y>-.32){ ink=max(dots(q,.045,1.7,.75,3.),hatch(turn(q,1.35),.07,1.1,.16,.5,1.6,5.,6.)*.8); tone=.2; } // topsoil and roots
      else if(y>-.95){ ink=max(dots(q,.09,1.7,.5,3.)*.85,hatch(g,.085,1.1,.34,.9,.6,5.,7.)*step(.55,n2(q*1.15+3.))); tone=.07; } // compacted fill
      else if(y>-1.9){ ink=dots(q,.07,1.4,.45,9.)*.8; tone=.02; } // coral sand
      else if(y>-2.65){ vec3 c=cells(q/.17); ink=(1.-smoothstep(uPx*.4,uPx*1.3,abs(c.x-.1)*.17/fw))*step(.3,c.y)*smoothstep(4.,9.,.17/fw/uPx); ink=max(ink,dots(q,.08,1.4,.4,4.)*.7); tone=.05+.07*c.y; } // coral rubble
      else { vec3 c=cells(q*vec2(1.6,2.6)); ink=1.-smoothstep(uPx*.5,uPx*1.6,c.x*.45/fw); ink=max(ink,hatch(turn(q,.5+c.y*1.6),.06,1.,.4,.7,.5,6.,6.)*.7); tone=.12+.05*c.y; } // coral rock
      for(int i=0;i<4;i++){ float b=i==0?-.32:i==1?-.95:i==2?-1.9:-2.65; ink=max(ink,(1.-smoothstep(uPx*.7,uPx*1.8,abs(y-b)/fw))*step(.12,n1(q.x*3.+b*9.))); }
      float r=P.y+1.5; if(r<0.) ink=max(ink,hatch(q,.16,1.,.3,.35,.5,8.,9.)*.6); ink=max(ink,(1.-smoothstep(uPx*.9,uPx*2.,abs(r)/fw))*step(.3,fract(q.x*2.2))); }
    else if(uMat==11){ vec3 c=cells(q/.085); ink=(1.-smoothstep(uPx*.35,uPx*1.15,c.x*.085/fw))*.9; ink=max(ink,step(c.y,.12)*.8*step(.1,c.x)); tone=.08*c.y; if(.085/fw<5.*uPx){ink=dots(q,.05,2.2,.8,2.);} }
    else if(uMat==13){ ink=dots(q,.045,1.5,.55,1.)*.9; vec3 c=cells(q/.12); float r=abs(c.x-.2)*.12/fw; ink=max(ink,(1.-smoothstep(uPx*.3,uPx*1.1,r))*step(c.y,.34)*smoothstep(6.,12.,.12/fw/uPx)); tone=.12; }
    else if(uMat==9){ ink=hatch(turn(q,.6),.028,1.1,.05,.55,1.5,2.,5.); tone=.16; }
    else if(uMat==10){ ink=1.; }
    else if(uMat==4){ ink=chip(q,.05,1.1,.7); tone=.02; }
    else if(uMat==3){ ink=.9; }
    else if(uMat==5||uMat==16||uMat==17){ ink=1.; }
    else if(uMat==0){ discard; }
    else { ink=hatch(turn(q,.86),.052,1.35,9.,1.,.35,7.,5.); tone=.1; }
  }
  else if(uMat==0){ if(length(P.xz)>31.+5.*n2(P.xz*.22)+1.5*n2(P.xz*1.7)) discard; // park: grass flicks, and the mosaic path that runs through the building
    float d=path(P),w=smoothstep(1.,.86,length(P.xz)/(uCut<50.?30.:26.)); float hexa=max(abs(P.x),max(abs(P.x*.5+P.z*.866),abs(P.x*.5-P.z*.866)));
    if(d<0.){ vec3 c=cells(P.xz/.42); ink=(1.-smoothstep(uPx*.45,uPx*1.4,(c.x-.055)*.42/fw))*step(.055,c.x)*.75*smoothstep(4.,9.,.42/fw/uPx); tone=c.y>.7?.13:c.y>.5?.05:0.; }
    else { float patchy=n2(P.xz*.42+3.); vec2 g=turn(P.xz,1.45); ink=hatch(g,.16,1.15,.16,.3*smoothstep(.45,.75,patchy),1.6,3.,9.)*.8; tone=.1*smoothstep(.4,.8,fb(P.xz*.35)); }
    ink=max(ink,(1.-smoothstep(uPx*.5,uPx*1.5,abs(d)/fw))*.8*step(.3,n1(P.x*2.+P.z)));
    if(hexa<6.4&&d>0.){ float c=chip(P.xz,.17,.95,.4); ink=c*.6; ink=max(ink,dots(P.xz,.09,1.1,.3,2.)*.5); tone=.02; // epoxy terrazzo, and a floor for each kind of art
      for(int i=2;i<6;i++){ float a=(float(i)*60.-90.)*.0174533; vec2 o=vec2(cos(a),sin(a)); float dd=dot(P.xz,o),s=dot(P.xz,vec2(-o.y,o.x)); vec2 z=vec2(s,dd-4.95);
        if(i==4&&abs(s)<1.55&&dd>3.85&&dd<6.15-.55*abs(s)){ vec2 g=.5-abs(fract(z/.32)-.5); ink=max(1.-smoothstep(uPx*.4,uPx*1.2,g.x*.32/fw),1.-smoothstep(uPx*.4,uPx*1.2,g.y*.32/fw))*.55; tone=.05; }
        if(i==2&&abs(s)<1.55&&dd>3.85&&dd<6.15-.55*abs(s)){ ink=hatch(z,.15,1.1,1.5,1.,.15,2.,6.)*.6; tone=.03; }
        if(i==3){ float r=length(z+vec2(0,.05)); if(r<1.32){ float k=fract(r/.13); ink=(1.-smoothstep(uPx*.5,uPx*1.3,min(k,1.-k)*.13/fw))*.6*step(.18,n1(atan(z.y,z.x)*5.+floor(r/.13)*9.)); tone=.04; } }
        if(i==5&&abs(s)<1.6&&abs(dd-4.6)<.95&&dd<6.15-.55*abs(s)){ vec2 e=vec2(1.6-abs(s),.95-abs(dd-4.6)); float q2=min(e.x,e.y)/fw; ink=(1.-smoothstep(uPx*.6,uPx*1.6,abs(q2-uPx*3.)))*.9; vec2 sp=z*2.2; vec3 b=cells(sp); float sz=.07+.12*h2(vec2(b.y,3.)); if(b.z<sz&&b.y>.45){ ink=0.; } }
      } }
    ink=max(ink,hatch(turn(P.xz,.6),.17,1.3,1.6,.95,.6,8.,7.)*sh*.75); tone+=.13*sh; ink*=w; tone*=w; edge=.0; dark=0.;
  }
  else if(uMat==1){ // timber casing: long grain with the odd knot
    vec2 g=q; float k=0.; vec2 kc=vec2(floor(q.x/1.3)+seed,1.); float kx=(fract(q.x/1.3)-.5)*1.3+(h2(kc)-.5)*.6; float ky=q.y-(h2(kc+3.)-.5)*.3; float kd=length(vec2(kx*.45,ky)); if(h2(kc+8.)>.45) g.y+=.03*exp(-kd*kd*900.)*sign(ky);
    ink=hatch(g,.026,1.05,.75,.62,.8,seed,5.5)*(.55+.45*dark); if(h2(kc+8.)>.45&&fw<.006) ink=max(ink,1.-smoothstep(uPx*.4,uPx*1.4,abs(kd-.012)/fw)); tone=.03+.13*dark; edge=1.5; }
  else if(uMat==2){ // the pods: stacked slats, one long wobbly line for each
    if(top){ ink=hatch(q,.045,1.,.5,.6,.7,seed,5.); tone=.03; }
    else { float v=(q.y-3.2)/.15; float w=(n1(q.x*3.+floor(v)*7.)-.5)*.1; float d=abs(fract(v)-.5+w); d=.5-d; d*=.15/fw; float p=uPx*mix(.8,1.6,n1(q.x*5.+floor(v)*3.))*(1.+dark*.4); ink=1.-smoothstep(p*.5,p*.5+1.,d); ink=max(ink,hatch(q,.03,.95,.4,.35+.4*dark,.8,seed,5.)*.75); tone=.03+.1*dark; }
    edge=.35; }
  else if(uMat==3){ // glass: three quick flicks, here and there
    vec2 c=vec2(1.25,.8),i=floor(q/c),f=q-(i+.5)*c; float r=h2(i+seed); f-=(h22(i+seed+2.)-.5)*c*.35; vec2 g=turn(f,.92); float a=0.; for(int k=0;k<4;k++){ float o=(float(k)-1.5)*.07+(h1(float(k)+r*30.)-.5)*.03; float L=mix(.07,.17,h1(float(k)*3.+r*50.)); float d=length(vec2(max(0.,abs(g.x-(h1(float(k)+r*9.)-.5)*.06)-L),g.y-o))/fw; a=max(a,1.-smoothstep(uPx*.5,uPx*1.5,d)); }
    ink=a*step(.3,r)*step(.5,abs(N.y)<.5?1.:0.); if(top) ink=a*step(.2,r); tone=.02+.05*sh; dark*=.25; edge=1.; if(uPrio<0.){ tone=0.; dark=0.; edge=0.; } }
  else if(uMat==4){ ink=chip(q,.17,1.05,.55)*.85; ink=max(ink,dots(q,.07,1.2,.25,2.)*.6); tone=.02; }
  else if(uMat==5||uMat==16){ ink=hatch(uMat==16?turn(q,1.57):q,.022,.9,.6,.3+.4*dark,.25,seed,6.)*.7; tone=.09+.12*dark+.06*(1.-lit); edge=1.2; }
  else if(uMat==6){ ink=dots(q,.13,1.4,.35+.35*dark,seed)*.8; tone=.0; edge=1.4; }
  else if(uMat==7){ tone=.12+.3*dark*(.75+wash)+.1*(1.-lit); ink=hatch(turn(q,.8),.11,.9,.9,.3,.8,seed,6.)*.25*dark; edge=1.4; }
  else if(uMat==8){ ink=(1.-dot(pc,vec3(.33)))*(1.-smoothstep(.1,.25,sat)); edge=0.; dark=0.; }
  else if(uMat==15){ ink=0.; edge=.8; dark*=.4; }
  else if(uMat==9){ ink=hatch(turn(q,.5+h2(floor(q/.2))*2.),.05,1.05,.07,.4,1.6,2.,6.); tone=.15; }
  else if(uMat==17){ vec2 g=abs(fract(q/.17)-.5)*.17/fw; ink=max(1.-smoothstep(uPx*.35,uPx*1.1,.085/fw-g.x),1.-smoothstep(uPx*.35,uPx*1.1,.085/fw-g.y))*.75*smoothstep(3.,8.,.17/fw/uPx); ink=max(ink,hatch(turn(q,.8),.05,1.1,.5,.6,.3,seed,5.)*.6); tone=.16+.1*dark; edge=1.3; }
  else if(uMat==10){ vec2 g=abs(fract(q/.2)-.5)*.2/fw; ink=max(1.-smoothstep(uPx*.4,uPx*1.3,.1/fw-g.x),1.-smoothstep(uPx*.4,uPx*1.3,.1/fw-g.y)); tone=.05; edge=1.2; }
  else if(uMat==11){ vec3 c=cells(q/.13); ink=1.-smoothstep(uPx*.45,uPx*1.5,c.x*.13/fw); ink=max(ink,step(c.y,.08)*.8*step(.12,c.x)); tone=.1*c.y; }
  else if(uMat==12){ ink=dots(q,.075,1.5,.5,3.)*.85; if(!top) ink=max(ink,hatch(turn(q,.95),.06,1.15,.2,.9,.6,5.,6.)*step(.45,n2(q*2.1+3.))); tone=.12; }
  else if(uMat==13){ ink=dots(q,.06,1.4,.5,seed); tone=.08; edge=1.4; }
  else if(uMat==14){ ink=top?dots(q,.22,1.3,.4,seed)*.7:hatch(turn(q,.86),.06,1.1,2.,.85,.4,seed,5.)*.8; tone=.02; edge=1.5; }
  // shade: one layer of slanted strokes, a second across it in the darkest places
  if(!cap&&uMat!=0&&uMat!=8&&uMat!=7){ vec2 g=turn(q,uMat==1||uMat==2?.5:.8); float a=hatch(g,.075,1.15,.85,.95,.7,seed+3.,6.5); ink=max(ink,a*smoothstep(.25,.6,dark)*.72); if(dark>.8) ink=max(ink,hatch(turn(q,-.55),.1,1.,.7,.8,.8,seed+5.,8.)*smoothstep(.8,1.,dark)*.4); tone+=.13*dark; }
  if(back&&!cap&&uMat!=8){ tone+=.16; ink=max(ink,.12); }
  tone*=1.+wash*.9; if(uMat!=8&&uMat!=15) ink*=uHatch; else ink*=1.; tone*=mix(.55,1.,uHatch);
  float low=smoothstep(-3.75,-3.05,P.y+.45*(fb(P.xz*1.3+P.xy)-.5)); if(uMat==12){ink*=low;tone*=low;edge*=step(.9,low);} if(uMat==12||uMat==0){ float w=smoothstep(13.6,10.5,abs(P.x)+1.2*(n2(vec2(P.y*2.,3.))-.5)); if(uMat==12){ink*=w;tone*=w;edge*=step(.5,w);} }
  vec4 col=vec4(uCol,uWarm); if(uMat==12&&cap&&P.y<-1.5) col=vec4(.6,.79,.93,.5*low); if((uMat==15||uMat==8)&&sat>.06) col=vec4(pc,smoothstep(.06,.25,sat)); if(uWarm>0.) { ink*=.7; } if(uMat==0&&uPrio==0.){ float a=2.094395*0.+(210.)*.0174533; vec2 o=vec2(cos(a),sin(a)); float dd=dot(P.xz,o),s=dot(P.xz,vec2(-o.y,o.x)); if(abs(s)<1.6&&abs(dd-4.6)<.95&&dd<6.15-.55*abs(s)&&path(P)>0.){ vec3 b=cells(vec2(s,dd-4.95)*2.2); float sz=.07+.12*h2(vec2(b.y,3.)); if(b.z<sz&&b.y>.45){ float h=fract(b.y*37.); col=vec4(h<.25?vec3(.9,.28,.23):h<.5?vec3(.96,.71,.14):h<.75?vec3(.33,.66,.31):vec3(.91,.4,.62),.9*uHatch); } } } oC=col; oA=vec4(clamp(ink,0.,1.),clamp(tone,0.,1.),cap||uCut<50.&&uMat==12?0.:lamp(P,N,uMat==8)*(1.-.16*dark),1.); oB=vec4(V.xy,edge>.01?(h1(vI*3.7+uSeed*11.)*.8+.1)+floor(edge*uEdge*4.+.5):0.,depth-uDeep);
  if(uMat==3&&uPrio<0.){ float v=.2+.12*(1.-abs(V.z)); oA=vec4(clamp(ink,0.,1.)*.9,.018,.75*v*step(length(P.xz),7.5),max(v,ink*.9)); oB=vec4(0); oC=vec4(vec3(.6,.79,.92)*v,v); } // a thin veil laid over what is behind the glass
}`;
const all = [];
// each material keeps only its own part of the drawing code, so the first load is quicker
const kept = {},
  only = (mat) =>
    (kept[mat] ??= (() => {
      let s = frag,
        from = 0;
      const re = /if\((uMat==\d+(?:\|\|uMat==\d+)*)\)\{/g;
      for (;;) {
        re.lastIndex = from;
        const m = re.exec(s);
        if (!m) return s;
        const open = m.index + m[0].length;
        from = open;
        if (m[1].split("||").some((t) => +t.slice(6) === mat)) continue;
        let d = 1,
          i = open;
        for (; d; i++) {
          if (s[i] === "/" && s[i + 1] === "/") while (s[i] !== "\n") i++;
          if (s[i] === "{") d++;
          else if (s[i] === "}") d--;
        }
        s = s.slice(0, m.index) + "if(false){" + s.slice(i - 1);
      }
    })());
export const setAll = (k, v) => all.forEach((m) => (m.uniforms[k].value = v));
export function mark(
  mat,
  {
    col = 0xffffff,
    cell = [0, 0, 1, 1],
    prio = 0,
    pic = null,
    edge = 1,
    hole = 0,
    win = 0,
    lo = 0,
    hi = 10,
    down = 0,
    warm = 0,
    side = T.DoubleSide,
  } = {},
) {
  const m = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    vertexShader: vert,
    defines: { uMat: mat },
    fragmentShader: only(mat),
    side,
    uniforms: {
      ...U,
      uSeed: { value: mat * 1.37 + all.length * 0.61 },
      uPrio: { value: prio },
      uEdge: { value: edge },
      uHoley: { value: hole },
      uWin: { value: win },
      uShow: { value: 1 },
      uLo: { value: lo },
      uHi: { value: hi },
      uDown: { value: down },
      uPic: { value: pic },
      uWarm: { value: warm },
      uCol: { value: new T.Color().setHex(col, T.LinearSRGBColorSpace) },
      uCell: { value: new T.Vector4(...cell) },
    },
  });
  if (mat === M.glass && prio < 0)
    Object.assign(m, {
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    });
  all.push(m);
  return m;
}
// The outline pen and the paper: finds where one thing ends and another starts, and draws it with a loose hand
export const SHEET = {
  uA: { value: null },
  uB: { value: null },
  uC: { value: null },
  uR: { value: new T.Vector2() },
  uPx: U.uPx,
  uSky: { value: 0 },
  uLow: { value: -0.2 },
  uInk: { value: new T.Color(0x1d1d1f) },
  uT: { value: 0 },
  uInv: { value: new T.Matrix4() },
  uEye: U.uEye,
  uDraw: { value: 1 },
  uPaint: { value: null },
  uHorizon: { value: 0 },
  uTele: { value: new T.Vector2() },
  uNight: { value: 0 },
};
export const sheetFrag = `
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uA,uB,uC,uPaint; uniform vec2 uR; uniform float uPx,uLow,uSky,uT,uDraw,uHorizon,uNight; uniform vec2 uTele; uniform vec3 uInk,uEye; uniform mat4 uInv;
${NOISE}
vec4 B(vec2 p){return texture(uB,p/uR);}
float far(vec4 b){return b.a<=0.?400.:b.a;}
float line(vec2 p,float w){ vec4 c=B(p); float dc=far(c),e=0.; float ec=floor(c.b)*.25;
  vec2 k[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.71,.71),vec2(.71,-.71));
  for(int i=0;i<4;i++){ vec4 a=B(p+k[i]*w),b=B(p-k[i]*w); float da=far(a),db=far(b); float ed=max(ec,max(da<dc+.5?floor(a.b)*.25:0.,db<dc+.5?floor(b.b)*.25:0.)); if(ed<.05) continue;
    float lap=max(da,db)-dc; float bend=abs(da+db-2.*dc)/(dc*.012+.03); float sil=smoothstep(.35,1.2,(max(da,db)-min(da,db))/(.05*dc+.12))*step(.6,bend);
    float nn=0.; if(c.a>0.&&a.a>0.&&b.a>0.) nn=smoothstep(.22,.55,length(a.rg-b.rg)); float id=(a.a>0.&&b.a>0.&&abs(fract(a.b)-fract(b.b))>.004&&a.b>.01&&b.b>.01)?.75:0.;
    e=max(e,max(sil*1.15,max(nn*.9,id))*min(1.35,ed)); }
  return e; }
void main(){ vec2 p=v*uR; float t=floor(uT*5.);
  vec2 wob=(vec2(n2(p/(46.*uPx)+t*3.1),n2(p/(46.*uPx)+t*3.1+50.))-.5)*2.6*uPx+(vec2(n2(p/(9.*uPx)),n2(p/(9.*uPx)+30.))-.5)*.9*uPx;
  float press=mix(.55,1.15,n2(p/(30.*uPx)+9.)); float w=.95*uPx*press; float l=line(p+wob,w); float l2=line(p+wob*-1.1+vec2(1.6,-1.2)*uPx,.6*uPx)*smoothstep(.52,.7,n2(p/(70.*uPx)+20.))*.55; float e=clamp(max(l,l2),0.,1.);
  vec4 a=texture(uA,v); bool hit=texture(uB,v).a>0.; vec2 ndc=v*2.-1.; vec4 f=uInv*vec4(ndc,1.,1.); vec3 ray=normalize(f.xyz/f.w-uEye); float az=atan(ray.x,-ray.z),el=ray.y; if(uTele.x>0.){ el=(ndc.y*uTele.x+uTele.y)/24.; az=ndc.x*.5; }
  // the sky: broad brush sweeps, rising from the horizon, with dry ragged ends
  float row=max(0.,floor(el*11.+.35*sin(az*3.))),fr=fract(el*11.+.35*sin(az*3.)); float dir=mod(row,2.)<.5?1.:-1.; float along=(az*dir+1.6)/3.2; float start=row*.085; float br=n2(vec2(el*260.,az*3.)); float reach=(uSky*2.1-start)*1.25+(br-.5)*.16; float sky=smoothstep(0.,.012,reach-along)*step(uLow,el); sky*=smoothstep(.0,.1,fr+(br-.35)*.35+step(1.6,uSky*2.1-start));
  vec2 m=min(p,uR-p)/uPx; float rim=min(m.x,m.y)-14.-9.*n2(p/(38.*uPx)+3.)-5.*n2(p/(6.*uPx)); sky*=smoothstep(0.,2.,rim);
  float hand=texture(uPaint,vec2(az/6.2832+.5,clamp(el*.5+.5,0.,1.))).r; sky=max(sky,smoothstep(.35,.6,hand+(br-.5)*.35)*step(uLow,el));
  float grain=h2(floor(p/uPx))*.035+n2(p/(3.*uPx))*.03; vec3 paper=vec3(.992,.99,.982); vec3 blue=vec3(.725,.853,.945); float skyWash=1.-.05*fb(vec2(az*4.,el*60.))-.03*br; 
  vec3 deep=vec3(.075,.17,.36); vec3 c=paper; if(!hit) c=mix(paper,blue*skyWash,sky);
  vec4 k=hit?texture(uC,v):vec4(0); c=mix(c,k.rgb,k.a*(.9+.1*n2(p/(2.*uPx)))); float tone=hit?a.g:0.; c*=1.-tone*vec3(.98,.95,.9)*(1.-.0); 
  float ink=max(hit?a.r*.9:0.,e*uDraw); ink*=mix(.86,1.,n2(p/(1.6*uPx))); 
  c=mix(c,uInk,ink*.95); c-=grain*.6;
  if(uNight>0.){ vec3 nb=mix(deep,vec3(.035,.085,.2),!hit?sky*.75:0.); nb=mix(nb,vec3(.42,.58,.8),tone*.45); nb=mix(nb,k.rgb*.95,k.a); float lamp=hit?smoothstep(.04,.74,a.b*(.94+.12*n2(p/(40.*uPx)))):0.; vec3 lit=mix(vec3(1.,.875,.56),k.rgb*vec3(1.,.97,.92),k.a)*(1.-tone*vec3(.5,.62,.85)); nb=mix(nb,lit,lamp*.94); nb=mix(nb,mix(vec3(.93,.96,1.),vec3(.16,.1,.1),smoothstep(.3,.5,lamp)),ink*.92)-grain*.35; float st=step(.988,h2(floor(vec2(az*90.,el*90.))))*step(.03,el)*(hit?0.:1.); vec2 sp=fract(vec2(az*90.,el*90.))-.5; nb=mix(nb,vec3(.95),st*smoothstep(.16,.05,length(sp))); c=mix(c,nb,uNight); }
  o=vec4(c,1.); }`;
