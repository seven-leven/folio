/** The drawing code (GLSL) of ../life/brushes.js. A shader that needs something from the scene is a function that asks for it. */

export const BED = /* glsl */ `float bed(float x){return -5.72+.34*sin(x*.21+.6)+.15*sin(x*.53+2.)+.05*sin(x*1.7);}`;

export const strokeVertex = ({ heading, above, vertex }) => /* glsl */ `
${heading ? "attribute vec3 way;" : ""}
attribute vec4 at,size,paint;
varying vec2 vU,vT;
varying vec4 vP;
varying vec3 vW;
varying float vO;
uniform float t;
uniform vec3 wake;
${above}
void main(){
  vU=uv;
  vP=paint;
  vO=size.w;
  vT=vec2(mod(size.z,4.),1.-floor(size.z/4.));
  vec3 p=vec3(position.xy*size.xy,0.);
  ${vertex}
  vec4 w=modelMatrix*vec4(p,1.);
  vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;

export const strokeFragment = ({ head, cut, fragment }) => /* glsl */ `
varying vec2 vU,vT;
varying vec4 vP;
varying vec3 vW;
varying float vO;
uniform sampler2D tip;
uniform vec3 un;
uniform float ud,t,night;
${head}
void main(){
  ${cut ? "if(dot(vW,un)>ud)discard;" : ""}
  float k=texture2D(tip,(vT+vU)*vec2(.25,.5)).a*vP.a;
  vec3 c=vP.rgb;
  ${fragment}if(k<.02)discard;
  gl_FragColor=vec4(c,k);
}
`;

export const sandVertex = /* glsl */ `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const sandFragment = ({ far }) => /* glsl */ `
varying vec2 p;
uniform float t;
uniform sampler2D water;
${BED}
float h(vec2 q){
  return fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);
}
vec3 cell(vec2 p){
  vec2 i=floor(p),f=fract(p);
  vec3 r=vec3(8.,8.,0.);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+37.));
    float d=length(g+o-f);
    if(d<r.x)r=vec3(d,r.x,h(i+g+71.));
    else if(d<r.y)r.y=d;
  }
  return r;
}
void main(){
  float top=${far ? "bed(p.x*.62+21.)+.62" : "bed(p.x)"},d=top-p.y;
  if(d<0.)discard;
  float w=fwidth(d);
  float a=.36+.13*sin(p.x*.47+1.)+.05*sin(p.x*1.9),b2=a+.36+.10*sin(p.x*.31+4.)+.04*sin(p.x*2.3),e=b2+.30+.10*sin(p.x*.39+2.)+.05*sin(p.x*1.4);
  vec3 c=vec3(.60,.53,.40)*(1.-.10*smoothstep(.55,1.,sin((d*15.+.5*sin(p.x*1.1)+.35*sin(p.x*2.7+1.)))));
  ${
    far
      ? ""
      : `
vec3 v=cell(vec2(p.x*7.+.6*sin(d*5.),d*10.)); // broken coral, washed in
float bit=.20+.26*fract(v.z*7.3);vec3 rubble=mix(vec3(.43,.385,.32),mix(vec3(.68,.63,.54),vec3(.57,.45,.42),step(.8,v.z)),1.-smoothstep(bit-.05,bit+.03,v.x));rubble*=1.-.45*(1.-smoothstep(0.,.05,abs(v.x-bit-.02)));
vec3 shell=vec3(.53,.485,.40)*(1.-.16*smoothstep(.5,1.,sin(d*30.+1.2*sin(p.x*.9)+.6*sin(p.x*2.1))));shell+=.17*step(.978,h(p*vec2(11.,19.)+7.));
vec3 q=cell(vec2(p.x*1.25+.3*sin(d*2.),d*1.7)),pore=cell(p*7.5); // old reef, turned to stone
vec3 stone=vec3(.40,.385,.36)*(.88+.26*q.z);stone*=1.-.42*(1.-smoothstep(.02,.07,q.y-q.x));stone*=1.-.34*(1.-smoothstep(.10,.20,pore.x))*step(.45,pore.z);
stone*=1.-.13*smoothstep(.75,1.,sin((p.x+p.y)*21.))*step(.5,q.z);
c=mix(c,rubble,smoothstep(a-w,a+w,d));c=mix(c,shell,smoothstep(b2-w,b2+w,d));c=mix(c,stone,smoothstep(e-w,e+w,d));
float pen=min(min(abs(d-a),abs(d-b2)),abs(d-e));c*=1.-.55*(1.-smoothstep(w*.6+.004,w*1.4+.012,pen));c*=mix(vec3(1.),vec3(.62,.70,.80),smoothstep(1.4,4.5,d));`
  }
  c*=.93+.12*h(p*24.)-.14*step(.965,h(p*17.+3.))*step(d,a);
  float light=texture2D(water,vec2(p.x*.09+t*.006,d*.16-t*.004)).g;
  c+=.30*smoothstep(.42,.75,light)*exp(-d*1.1)*vec3(.8,.9,.85);
  c=mix(vec3(.72,.67,.54),c,smoothstep(0.,w*1.5+.035,d));
  ${far ? "c=mix(c,vec3(.17,.27,.38),.62);" : ""}
  gl_FragColor=vec4(c,smoothstep(0.,w,d)*${far ? ".8" : "1."});
}
`;

export const coralSway = /* glsl */ `
float up=position.y+.5;
float s=sin(at.w),q=cos(at.w);
p.y+=.5*size.y;
float g=.055*sin(t*.85+at.x*.5+size.w)+.03*sin(t*1.9+size.w*3.);
p.x+=up*up*size.y*g;
vec2 o=(at.xy+vec2(0.,size.y*.5))-wake.xy;
float away=exp(-dot(o,o)*.30-wake.z*wake.z*.4);
p.x+=up*up*size.y*.30*away*sign(o.x);
p=vec3(at.x+p.x*q-p.y*s,at.y+p.x*s+p.y*q,at.z);
`;

export const walkAhead = /* glsl */ `vec3 f=normalize(way),up=normalize(vec3(0.,1.,0.)-f*f.y+vec3(0.,1e-3,0.)),side=cross(f,up);`;

export const fishSwim = ({ AHEAD }) => /* glsl */ `
${AHEAD}
float back=.5-position.x,beat=sin(t*(8.+size.w*.4)+size.w*5.-back*2.6)*back*back;
p=at.xyz+f*p.x+up*(p.y+size.y*.07*beat)+side*size.y*.32*beat;
float deep=smoothstep(.4,-3.2,at.z);
vP.rgb=mix(vP.rgb,vec3(.42,.55,.66),deep*.75);
vP.a*=1.-.3*deep;
`;

export const birdFly = ({ AHEAD }) => /* glsl */ `
${AHEAD}
float glide=smoothstep(-.35,.25,sin(t*.7+size.w*1.7)),beat=mix(.80,.12+.88*sin(t*(9.+size.w*.35)+size.w*4.),glide);
float wing=max(position.y-.06,0.)*size.y;
p.y+=wing*(beat-1.);
p=at.xyz+f*p.x+up*p.y+side*wing*(1.-abs(beat))*.5;
`;

export const footstepVertex = /* glsl */ `float s=sin(at.w),q=cos(at.w);p=vec3(at.x+p.x*q-p.y*s,at.y,at.z-p.x*s-p.y*q);`;

export const footstepFragment = /* glsl */ `float who=floor(vO),far=len[int(who)],age=mod(t*.85+who*7.3-fract(vO)*far,far)/.85;
k*=smoothstep(0.,.07,age)*(1.-smoothstep(3.2,8.5,age))*.8;`;
