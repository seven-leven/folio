/** The drawing code (GLSL) of ../background.js. A shader that needs something from the scene is a function that asks for it. */
import { GUST } from "./breeze.js";
import { GLOW, HORIZON, LAGOON } from "../palette.js";
import { chopCode } from "../waves.js";

export const skyVertex = /* glsl */ `
varying vec3 v;
void main(){
  v=normalize(position);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

export const skyFragment = /* glsl */ `
varying vec3 v;
uniform float t,night;
uniform sampler2D sky;
void main(){
  float a=atan(v.x,-v.z),e=asin(v.y);
  vec3 c=texture2D(sky,vec2(a*.9+t*.004+.3,e*1.5+.12)).rgb;
  c=pow(c,vec3(1.25));
  c=mix(vec3(.80,.86,.86),c,smoothstep(-.02,.13,e));
  c=mix(${HORIZON},c,smoothstep(-.02,-.004,e));
  c=mix(vec3(.05,.12,.24),c,smoothstep(-.15,-.09,e));
  if(night>.001){
    vec3 k=mix(vec3(.10,.17,.33),vec3(.045,.075,.19),smoothstep(0.,.35,e))+c*vec3(.10,.12,.17);
    vec2 g=vec2(a*cos(e),e)*62.,i=floor(g);
    float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);
    vec2 o=vec2(fract(s*91.7),fract(s*47.3))*.7+.15;
    k+=step(.95,s)*smoothstep(.07,.02,length(fract(g)-o))*vec3(1.1,1.2,1.4)*smoothstep(.0,.06,e);
    vec3 m=normalize(vec3(-.27,.205,-1.));
    float d=length(normalize(v)-m);
    vec3 paper=texture2D(sky,v.xy*3.).rgb;
    k=mix(k,vec3(7.6,7.2,6.2)*(.55+.55*paper.g),smoothstep(.0375,.0355,d*1.9));
    k+=vec3(.16,.20,.30)*exp(-d*9.);
    c=mix(c,k,night*smoothstep(-.02,.0,e));
  }
  gl_FragColor=vec4(c,1.);
}
`;

export const seaVertex = ({ WAVE, WATERLINE }) => /* glsl */ `
varying vec3 w;
uniform float t;
${WAVE}
void main(){
  vec3 p=position;
  p.xz*=mix(.12,1.,smoothstep(0.,130.,length(p.xz)));
  p.y=${WATERLINE.toFixed(2)}+wave(p.xz);
  w=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`;

export const seaFragment = ({ near }) => /* glsl */ `
varying vec3 w;
uniform float t,d,heave,night;
uniform vec2 drift;
uniform vec3 n;
uniform sampler2D water;
uniform vec2 homes[${near.length + 1}];
${GUST}
${chopCode}
void main(){
  if(dot(w,n)>d)discard;
  float R=length(w.xz-drift);
  if(R<6.25)discard;
  vec2 u=w.xz*.07;
  vec3 a=texture2D(water,u+t*.006).rgb,b=texture2D(water,u.yx*1.7-t*.008).rgb;
  float sandy=smoothstep(.30,.62,texture2D(water,w.xz*.013+vec2(.37,.11)).g*.75+texture2D(water,w.xz*.031).r*.3);
  vec3 c=mix(mix(${LAGOON[0]},${LAGOON[1]},.20+.65*sandy),(a+b)*.5*vec3(.80,1.25,1.15),.34);
  c+=.35*smoothstep(.55,.9,a.g*b.g*1.6);
  float puff=smoothstep(.62,.95,gust(w.xz+vec2(0.,3.*a.g),t)+.35*(a.r-.4));
  vec3 ruff=texture2D(water,w.xz*vec2(.34,.20)-vec2(t*.05,t*.012)).rgb;
  c=mix(c,c*.70+.42*smoothstep(.40,.72,ruff.g)*vec3(.75,.95,1.),puff*.62*(1.-smoothstep(30.,80.,R)));
  // the sun on the chop's near and far sides
  vec2 steep=chop(w.xz)*(1.-smoothstep(14.,48.,R));
  c*=1.+1.1*dot(steep,vec2(-.75,.66));
  c+=.10*smoothstep(.10,.26,dot(steep,vec2(-.75,.66)));
  c=mix(c,vec3(.93),.75*smoothstep(.55,0.,R-6.3+.18*sin(atan(w.x,w.z)*9.+t)));
  c=mix(c,${HORIZON},smoothstep(12.,110.,R));
  float e=smoothstep(.10,.0,d-dot(w,n));
  c=mix(c,vec3(.95),e*.7);
  if(night>.001){
    vec2 g=w.xz*3.2,i=floor(g);
    float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);
    float spark=step(.72,s)*smoothstep(.34,.06,length(fract(g)-.5))*pow(.5+.5*sin(t*(1.2+s)+s*90.),3.);
    float stir=exp(-max(R-6.3,0.)*.55)+.10*smoothstep(.5,.85,a.g*b.g*1.7)*(1.-smoothstep(10.,45.,R));
    c+=night*stir*(vec3(.05,.55,.72)*(.35+a.g)+vec3(.3,3.6,4.6)*spark);
    c*=mix(1.,.75,night);
    // the algae light up along the crests, in patches
    float crest=smoothstep(.09,.24,length(steep)),bloom=smoothstep(.35,.7,texture2D(water,w.xz*.021+t*.002).g);
    c+=night*crest*(.25+bloom)*(.25+1.2*a.g*a.g)*2.2*${GLOW};
    float chop=smoothstep(.30,.62,ruff.g*.6+a.g*.6);
    vec3 warm=vec3(0.);
    for(int i=0;i<${near.length + 1};i++){
      float s=length(w.xz-homes[i])-6.2;
      warm+=exp(-max(s,0.)*.34);
    }
    c+=night*warm*vec3(3.2,1.25,.30)*(.06+1.1*chop); // the houses' windows on the water
    vec3 fine=texture2D(water,w.xz*vec2(.9,1.7)+vec2(-t*.03,t*.02)).rgb,v=normalize(w-cameraPosition),b2=normalize(vec3((a.r-.45)*.16+(fine.g-.45)*.42,1.,(fine.r-.45)*.5)),m=normalize(vec3(-.27,.205,-1.));
    float gl=pow(max(dot(reflect(v,b2),m),0.),70.);
    c+=night*gl*smoothstep(.42,.6,fine.g)*vec3(1.7,2.,2.5);
  }
  gl_FragColor=vec4(c,.9);
}
`;

export const waterSheetVertex = ({ WAVE, WATERLINE }) => /* glsl */ `
varying vec3 w;
varying vec2 l;
uniform float t;
${WAVE}
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  if(position.y>0.)p.y=${WATERLINE.toFixed(2)}+wave(p.xz);
  else p.y=-46.;
  w=p.xyz;
  l=position.xy;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`;

export const waterSheetFragment = ({ WATERLINE }) => /* glsl */ `
varying vec3 w;
varying vec2 l;
uniform float t,d,heave,night;
uniform vec2 slope,aside;
uniform sampler2D water;
uniform float prof[31];
void main(){
  float x=l.x-aside.x,y=w.y-heave-x*slope.x;
  if(y>-3.&&y<0.){
    float f=(y+3.)*10.;
    int i=int(f);
    float R=mix(prof[i],prof[min(i+1,30)],fract(f));
    if(length(vec2(x,d-aside.y))<R)discard;
  }
  float q=clamp((${WATERLINE.toFixed(2)}-w.y)/9.,0.,1.);
  vec3 a=texture2D(water,vec2(l.x,w.y)*.055+vec2(t*.006,t*.004)).rgb;
  vec3 c=mix(vec3(.24,.58,.62),vec3(.05,.21,.33),q);
  c+=(a-.35)*.22*(1.-q*.6);
  c+=night*1.3*${GLOW}*exp(-max(${WATERLINE.toFixed(2)}-w.y,0.)*3.2)*(.3+.7*a.g)*(.55+.45*sin(l.x*.7+t*.5)); // and just under the surface
  gl_FragColor=vec4(c,mix(.24,.52,smoothstep(.1,.85,q)));
}
`;
