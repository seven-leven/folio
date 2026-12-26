/** The drawing code (GLSL) of ../context/plot.js. A shader that needs something from the scene is a function that asks for it. */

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
