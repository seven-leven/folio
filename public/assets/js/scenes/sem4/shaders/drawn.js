/** The drawing code (GLSL) of ../look/drawn.js. A shader that needs something from the scene is a function that asks for it. */

export const skyVertex = /* glsl */ `varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,.99999,1.);}`;

export const skyFragment = /* glsl */ `
varying vec2 n;
uniform vec2 half_,mid;
uniform float t,e,dot_,night;
uniform vec3 paper,ink;
float h(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float v(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
float wash(vec2 p){
  return .5*v(p)+.3*v(p*2.1+4.)+.2*v(p*4.7+9.);
}
float line(float d,float w){
  return 1.-smoothstep(w,w+dot_*1.2,abs(d));
}
void main(){
  vec2 p=mid+n*half_;
  float w=wash(p*.22+vec2(t*.006,0.)),g=wash(p*1.3);
  vec3 c=paper;
  float up=p.y+(w-.5)*7.;
  vec3 blue=mix(vec3(.80,.885,.935),vec3(.745,.865,.915),e);
  c=mix(c,vec3(.985,.895,.855),e*smoothstep(-4.,-1.,up)*(1.-smoothstep(3.,7.,up))*.62);
  c=mix(c,vec3(.985,.915,.87),(1.-e)*smoothstep(1.,-12.,up)*.75);
  c=mix(c,blue,mix(.30+.62*smoothstep(-9.,9.,up),smoothstep(2.5,8.5,up)*.95,e)*(.78+.44*(g-.3)));
  vec2 s=mix(vec2(-13.2,8.6),vec2(-6.2,7.35),e);
  float d=length(p-s),r=mix(1.05,.72,e);
  c=mix(c,vec3(.99,.90,.85),exp(-max(d-r,0.)*.9)*.55);
  c=mix(c,vec3(.955,.70,.62)+(g-.5)*.12,(1.-smoothstep(r-.03,r+.02,d+(g-.5)*.10))*.9);
  c=mix(c,ink,line(length(p-s-vec2(.05,-.04))-r,dot_*.5)*.55);
  if(night>.001){
    vec3 o=mix(c*.5,vec3(.33,.39,.50)+.10*(w-.5)-.012*up,.72);
    vec2 q=p*1.15,i=floor(q);
    float a=h(i+3.);
    vec2 m=abs(q-i-.2-.6*vec2(h(i),h(i+7.)))/1.15;
    float sz=(.35+.65*h(i+5.))*(.75+.25*sin(t*1.4+a*40.));
    float star=step(.80,a)*max(1.-smoothstep(dot_*1.1*sz,dot_*2.2*sz,length(m)),(1.-smoothstep(dot_*.3,dot_*.9,min(m.x,m.y)))*(1.-smoothstep(0.,.13*sz,max(m.x,m.y)))*step(.93,a));
    o=mix(o,vec3(1.),star);
    o=mix(o,vec3(.52,.58,.68),exp(-max(d-r,0.)*1.5)*.5);
    float moon=1.-smoothstep(r-.02,r+.01,d);
    float sea=smoothstep(.50,.60,v((p-s)*2.6/r+3.))*.5+smoothstep(.62,.68,v((p-s)*5.+8.))*.35;
    o=mix(o,mix(vec3(1.),vec3(.80,.83,.88),sea),moon);
    o=mix(o,vec3(.45,.5,.6),line(length(p-s-vec2(.05,-.04))-r,dot_*.5)*.6);
    c=mix(c,o,night);
  }
  for(int i=0;i<9;i++){
    float f=float(i),z=(.75+.55*h(vec2(f,3.)))*mix(1.35,1.,e);
    if(f>5.5&&e>.6)continue;
    vec2 o=vec2(mod(f*7.3-t*(.10+.05*z)+30.,42.)-21.,mix(f>3.5?-3.2-mod(f*2.9,8.4):7.6+mod(f*2.37,4.4),5.9+mod(f*2.37,5.4),e));
    vec2 q=(p-o)/z;
    if(abs(q.x)>2.4||abs(q.y)>1.3)continue;
    float k=9.;
    for(int j=0;j<5;j++){
      float a=float(j);
      k=min(k,length(q-vec2((a-2.)*.62,.12+.30*sin(a*1.57)*step(.5,a)*step(a,3.5)))-(.36+.16*h(vec2(f,a))));
    }
    k=max(k,-(q.y+.12))*z;
    float in_=1.-smoothstep(0.,dot_*1.5,k);
    c=mix(c,mix(vec3(.995),vec3(.60,.65,.74),night),in_*.88);
    float hatch=line(abs(fract(q.y*9.+q.x*.8)-.5)*.11*z,dot_*.35)*step(q.y,.16)*step(.35,h(vec2(floor(q.y*9.+q.x*.8),f)+floor(q.x*1.6)));
    c=mix(c,ink,in_*hatch*.22);
    c=mix(c,ink,line(k,dot_*.55)*.62);
  }
  for(int i=0;i<7;i++){
    float f=float(i);
    vec2 o=vec2(mod(26.-t*.75+f*.95*(mod(f,2.)*2.-1.)*.8,46.)-23.,mix(10.6,7.5,e)+.42*f*.6+.25*sin(t*.6+f));
    vec2 q=(p-o)/(.30+.05*mod(f,3.));
    float x=abs(q.x);
    if(x>1.||abs(q.y)>1.)continue;
    float y=(.75+.55*sin(t*5.+f*1.9))*x*(1.15-x)-.18*x;
    c=mix(c,ink,line((q.y-y)*.3,dot_*.7)*.9*(1.-night));
  }
  gl_FragColor=vec4(c,1.);
}
`;

export const soilVertex = /* glsl */ `varying vec2 p;varying float wz,lit;
#ifdef SIDE
attribute vec2 along;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xy;wz=w.z;lit=1.;
#ifdef SIDE
p=vec2(along.x,w.y);lit=along.y;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;

export const soilFragment = ({ FROM, SPAN }) => /* glsl */ `
varying vec2 p;
varying float wz,lit;
uniform float e,cutZ,grow;
uniform vec2 range;
uniform sampler2D strata;
float h(vec2 a){
  return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);
}
vec2 h2(vec2 a){
  return vec2(h(a),h(a+17.3));
}
float v(vec2 a){
  vec2 i=floor(a),f=fract(a);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
float px;
float dots(vec2 a,float s,float keep){
  a*=s;
  vec2 i=floor(a);
  float m=0.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){
    vec2 c=i+vec2(x,y);
    if(h(c+5.)>keep)continue;
    float r=.07+.13*h(c+9.);
    m=max(m,1.-smoothstep(r,r+px*s*1.3,length(a-c-h2(c))));
  }
  return m;
}
float ticks(vec2 a,float s,float keep){
  a*=s;
  vec2 i=floor(a);
  float m=0.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){
    vec2 c=i+vec2(x,y);
    if(h(c+3.)>keep)continue;
    float t=h(c)*3.1416;
    vec2 u=vec2(cos(t),sin(t)),d=a-c-h2(c+2.);
    d+=.10*vec2(-u.y,u.x)*sin(dot(d,u)*7.);
    d-=u*clamp(dot(d,u),-.38,.38);
    m=max(m,1.-smoothstep(.05,.05+px*s*1.3,length(d)));
  }
  return m;
}
void main(){
  px=fwidth(p.x);
  vec2 q=p+.10*(vec2(v(p*2.1),v(p*2.1+31.))-.5)+.03*(vec2(v(p*9.),v(p*9.+13.))-.5);
  float d=-q.y;
  vec3 L=texture2D(strata,vec2((q.x-(${FROM.toFixed(1)}))/${SPAN.toFixed(1)},.5)).rgb;
  vec3 ink=vec3(.33,.43,.42);
  float w=v(p*.8)*.6+v(p*3.1)*.4;
  vec3 c;
  if(d<L.x){
    c=vec3(.655,.615,.60)-.09*w;
    c=mix(c,ink*.8,.6*ticks(p,9.,.75));
    c=mix(c,vec3(.90,.87,.83),.6*dots(p+3.,8.,.22));
  }
  else if(d<L.y){
    c=mix(vec3(.945,.885,.835),vec3(.90,.82,.77),w);
    float deep=clamp((d-L.x)/max(L.y-L.x,.05),0.,1.);
    c=mix(c,vec3(.55,.47,.44),.62*dots(p,13.,.22+.45*deep*v(p*1.4)));
    c=mix(c,ink,.45*ticks(p+8.,3.2,.10));
  }
  else if(d<L.z){
    c=mix(vec3(.80,.785,.785),vec3(.74,.745,.75),w);
    vec2 a=q*vec2(2.7,3.5),i=floor(a);
    float f1=9.,f2=9.;
    vec2 id=vec2(0.);
    for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){
      vec2 g=i+vec2(x,y);
      float r=length(a-g-.12-.76*h2(g))*(.8+.5*h(g+4.));
      if(r<f1){
        f2=f1;
        f1=r;
        id=g;
      }
      else f2=min(f2,r);
    }
    float gap=f2-f1-.10-.10*v(p*4.),r=h(id+6.);
    float in_=smoothstep(0.,px*4.,gap)*step(.24,r);
    c=mix(c,mix(vec3(.915,.905,.89),vec3(.955,.86,.82),step(.80,r)),in_*.85);
    c=mix(c,ink,.72*(1.-smoothstep(.02,.02+px*5.,abs(gap)))*step(.24,r)*step(.18,v(p*6.)));
    c=mix(c,ink,.5*in_*dots(p+1.,17.,.30*step(.5,h(id))));
    c=mix(c,ink,.5*(1.-in_)*dots(p+6.,11.,.55));
  }
  else{
    c=mix(vec3(.665,.715,.735),vec3(.60,.665,.70),w);
    vec2 a=mat2(.7071,.7071,-.7071,.7071)*(p+.34*(vec2(v(p*.9),v(p*.9+7.))-.5))*1.5,i=floor(a);
    float j=h(i),u=mod(i.x+i.y,2.)<.5?a.x:a.y;
    u+=.10*sin((a.x+a.y)*3.+j*6.);
    float s=fract(u*3.+j)-.5,wd=.05+.07*v(p*5.);
    c=mix(c,ink,.62*(1.-smoothstep(wd,wd+px*7.,abs(s)))*smoothstep(.30,.42,v(p*3.3+j*9.)));
    c=mix(c,ink,.4*dots(p,7.,.25));
  }
  for(int k=0;k<3;k++){
    float l=k==0?L.x:k==1?L.y:L.z;
    float wide=.008+.026*v(vec2(p.x*2.2,float(k)*9.));
    float a=1.-smoothstep(wide,wide+px*1.5,abs(d-l));
    float b=1.-smoothstep(.006,.006+px*1.5,abs(d-l-.05-.06*v(vec2(p.x*1.7,float(k)+4.))));
    c=mix(c,ink*.85,max(a*(.55+.4*v(vec2(p.x*7.,2.))),b*.5*step(.52,v(vec2(p.x*2.7,float(k)*3.)))));
  }
  // where the block of ground ends: ragged below, and square at its sides until the section takes over
  float low=2.35+.75*v(vec2(p.x*.45,3.))+.30*v(vec2(p.x*2.1,8.)),more=0.;
  #ifdef SIDE
  if(wz>cutZ)discard;
  #else
  more=70.*grow;
  if(p.x<range.x-more||p.x>range.y+more)discard;
  #endif
  low+=more;
  if(-p.y>low)discard;
  c=mix(c,mix(c,vec3(1.,.965,.92),.30),1.-e)*mix(1.,lit,1.-e);
  c=mix(c,mix(vec3(.62,.20,.15),ink,e),1.-smoothstep(.035,.035+px*1.5,low+p.y));
  gl_FragColor=vec4(c,1.);
}
`;

export const footingsVertex = /* glsl */ `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const footingsFragment = ({ decimal, from, top, to, walls, low }) => /* glsl */ `
varying vec2 p;
uniform float opacity;
float px;
float h(vec2 a){
  return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);
}
float v(vec2 a){
  vec2 i=floor(a),f=fract(a);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
float dots(vec2 a,float s,float keep){
  a*=s;
  vec2 i=floor(a);
  float m=0.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){
    vec2 c=i+vec2(x,y);
    if(h(c+5.)>keep)continue;
    float r=.10+.16*h(c+9.);
    m=max(m,1.-smoothstep(r,r+px*s,length(a-c-vec2(h(c),h(c+17.3)))));
  }
  return m;
}
float box(vec2 q,vec4 b){
  vec2 d=max(b.xy-q,q-b.zw);
  return max(d.x,d.y);
}
// b: left, bottom, right, top; negative inside
vec4 k=vec4(0.);
void lay(float d,vec3 c,float pen){
  float in_=1.-smoothstep(-px*.5,px*.5,d);
  k=mix(k,vec4(c,1.),in_);
  float l=1.-smoothstep(pen,pen+px,abs(d));
  k=mix(k,vec4(.27,.37,.36,1.),l*.95);
}
void main(){
  px=fwidth(p.x);
  vec2 q=p+.012*(vec2(v(p*5.),v(p*5.+9.))-.5);
  float n=v(p*3.);
  vec3 sand=mix(vec3(.925,.80,.70),vec3(.89,.75,.65),n);
  sand=mix(sand,vec3(.42,.36,.34),.75*dots(p,34.,.55));
  lay(box(q,vec4(${decimal(from)},${decimal(top - 0.205)},${decimal(to)},${decimal(top - 0.105)})),sand,.004);
  vec3 screed=mix(vec3(.86,.865,.87),vec3(.80,.81,.815),n);
  screed=mix(screed,vec3(.50,.54,.54),.55*dots(p+3.,19.,.28));
  lay(box(q,vec4(${decimal(from)},${decimal(top - 0.105)},${decimal(to)},${decimal(top - 0.005)})),screed,.004);
  ${walls
    .map(([a, b, mid = (a + b) / 2]) => {
      return `{float s=fract((p.x+p.y)*9.);vec3 w=mix(vec3(.31,.404,.396),vec3(.93),smoothstep(.36,.42,s)*(1.-smoothstep(.58,.64,s))*.75);lay(box(q,vec4(${decimal(a)},${decimal(low + 0.2)},${decimal(b)},${decimal(top)})),w,.005);
vec3 c=mix(vec3(.72,.715,.725),vec3(.66,.66,.67),n);c=mix(c,vec3(.42,.44,.45),.7*dots(p+7.,15.,.42));lay(box(q,vec4(${decimal(mid - 0.1)},${decimal(low)},${decimal(mid + 0.1)},${decimal(low + 0.2)})),c,.009);
vec2 r=abs(p-vec2(${decimal(mid)},${decimal(low + 0.1)}));float bar=min(length(r-.058)-.011,abs(max(r.x,r.y)-.072)-.0025);k=mix(k,vec4(.22,.31,.30,1.),1.-smoothstep(0.,px,bar));}`;
    })
    .join("\n")}
  float fin=max(0.,${decimal(top)}-p.y);
  if(p.x>${decimal(from)}&&p.x<${decimal(to)}&&p.y<${decimal(top)}&&fin<max(.005,px*1.6))k=vec4(.80,.47,.40,1.);
  gl_FragColor=vec4(k.rgb,k.a*opacity);
}
`;

export const curtainVertex = /* glsl */ `uniform float t;uniform vec4 at;uniform vec2 how;varying vec2 u;varying float air;
void main(){float s=uv.x,k=1.-uv.y,T=t+how.y;u=vec2(s,k);
float late=T-k*1.1; // lower down, the cloth follows a moment later
air=clamp(.50+.34*sin(late*.62)+.20*sin(late*1.37+1.)+.10*sin(late*2.9),.04,1.1);
float w=at.w*mix(.42,1.,smoothstep(0.,.9,k))*(1.+.35*air*k);
float push=air*how.x*pow(k,1.35)*(1.-.18*k*k);
float ripple=k*(.050*sin(T*2.3-k*6.5+s*1.6)+.022*sin(T*4.1-k*12.+s*4.2));
vec3 p=vec3(at.x+(s-.5)*w-push*(1.+.28*(.5-s))+ripple,at.y-k*at.z,0.);
p.y+=.30*push*push+k*k*k*(.018*sin(s*15.7+T*1.6)+.05*air*(1.-s));
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;

export const curtainFragment = /* glsl */ `
uniform float t,opacity;
varying vec2 u;
varying float air;
void main(){
  float s=u.x,k=u.y;
  float f=s*5.+.22*sin(k*4.2-t*1.1)*k+.10*sin(k*9.+t*.8);
  float fold=.5+.5*cos(f*6.2832),w=fwidth(f),a=abs(fract(f)-.5);
  vec3 ink=vec3(.35,.45,.44),c=mix(vec3(.775,.865,.875),vec3(.99),smoothstep(.05,.85,fold));
  c=mix(c,vec3(.965,.90,.875),.35*smoothstep(.4,1.,air)*k);
  float pleat=(1.-smoothstep(w*.45,w*1.5,.5-a))*(1.-smoothstep(.55,1.02,k+.25*sin(floor(f+.5)*2.4)));
  c=mix(c,ink,pleat*.6);
  float es=fwidth(s),ek=fwidth(k),edge=1.-smoothstep(es*1.,es*2.2,min(s,1.-s));
  edge=max(edge,1.-smoothstep(ek*1.,ek*2.2,min(k,1.-k)));
  edge=max(edge,.6*(1.-smoothstep(ek*.5,ek*1.6,abs(k-.955))));
  edge=max(edge,.6*(1.-smoothstep(ek*.5,ek*1.6,abs(k-.035))));
  c=mix(c,ink,edge*.9);
  gl_FragColor=vec4(c,max(mix(.70,.88,fold),max(edge,pleat*.8))*opacity);
}
`;

export const screenDoorVertex = /* glsl */ `
varying vec2 p;
uniform vec2 size;
void main(){
  p=uv*size;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

export const screenDoorFragment = /* glsl */ `
varying vec2 p;
uniform vec2 size;
uniform float e,leaf;
uniform vec3 line;
float h(vec2 a){
  return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);
}
void main(){
  float w=max(fwidth(p.x),fwidth(p.y));
  vec2 q=min(p,size-p);
  float edge=min(q.x,q.y);
  float mid=abs(p.y-.78),frame=min(edge-.07,mid-.035); // a frame round it and a rail across
  vec2 g=p/vec2(.086,.074);
  float row=floor(g.y);
  g.x+=.5*mod(row,2.);
  vec2 id=floor(g),f=(fract(g)-.5)*vec2(.086,.074);
  f+=.006*(vec2(h(id),h(id+9.))-.5);
  float wave=.5+.5*sin(p.x*5.2+1.1*sin(p.y*3.1+.6)+p.y*2.4); // bigger and smaller holes, in drifts
  float r=mix(.014,.030,wave)*(.93+.14*h(id+4.));
  float hole=length(f)-r;
  float in_=smoothstep(.012,.012+w,frame);
  float open=in_*(1.-smoothstep(-w*.6,w*.6,hole));
  vec3 c=mix(mix(vec3(.975,.955,.91),vec3(.62,.755,.815),e),mix(vec3(.93,.90,.85),vec3(.55,.69,.755),e),leaf/3.);
  c+=.03*(h(floor(p*vec2(3.,40.)))-.5);
  float pen=max(1.-smoothstep(.006,.006+w,edge),1.-smoothstep(.003,.003+w,abs(frame)));
  pen=max(pen,.8*in_*(1.-smoothstep(.0025,.0025+w,abs(hole)))*(1.-smoothstep(.008,.02,w)));
  vec2 k=abs(p-vec2(size.x-.035,1.02));
  pen=max(pen,1.-smoothstep(0.,w,max(k.x-.010,k.y-.09))); // its pull
  c=mix(c,line,pen);
  if(open>.5)discard;
  gl_FragColor=vec4(c,1.-open);
}
`;

export const buntingVertex = /* glsl */ `
attribute vec3 f;
varying vec3 v;
uniform float t;
void main(){
  v=f;
  vec3 p=position;
  float w=sin(t*3.1-f.z*.9)+.5*sin(t*5.3+f.z*2.1);
  p.x-=f.y*(.07+.05*w);
  p.z+=f.y*.10*w;
  p.y+=f.y*.03*abs(w);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`;

export const buntingFragment = /* glsl */ `
varying vec3 v;
uniform float e;
uniform vec3 line;
void main(){
  float i=mod(floor(v.z+.5),3.);
  vec3 c=i<.5?mix(vec3(.87,.42,.36),vec3(.90,.74,.68),e):i<1.5?vec3(.98):mix(vec3(.42,.54,.86),vec3(.77,.895,.905),e);
  float d=min(v.y,min(v.x-v.y*.5,1.-v.y*.5-v.x)),w=fwidth(v.x)+fwidth(v.y)*.5;
  c=mix(c,line,1.-smoothstep(w*.6,w*1.5,d));
  gl_FragColor=vec4(c,1.);
}
`;
