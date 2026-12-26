/** The drawing code (GLSL) of ../design/cloth.js. A shader that needs something from the scene is a function that asks for it. */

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
