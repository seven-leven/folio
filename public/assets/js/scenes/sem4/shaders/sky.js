/** The drawing code (GLSL) of ../background/sky.js. A shader that needs something from the scene is a function that asks for it. */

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
