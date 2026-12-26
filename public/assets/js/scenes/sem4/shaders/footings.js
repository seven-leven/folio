/** The drawing code (GLSL) of ../design/footings.js. A shader that needs something from the scene is a function that asks for it. */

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
