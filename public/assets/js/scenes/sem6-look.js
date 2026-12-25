// The 4A board's look: flat colour, three steps of light, one sun. Every material writes colour + (normal, id) for the ink lines.
import * as T from "three";
export const U = {
  uSun: { value: new T.Vector3() },
  uShadow: { value: null },
  uSunM: { value: new T.Matrix4() },
  uDay: { value: 0 },
  uTime: { value: 0 },
  uFront: { value: 0 },
  uIn: { value: 0 },
  uHere: { value: 99 },
  uCut: { value: new T.Vector4(0, 0, 0, 0) },
  uNight: { value: 0 },
  uGlow: { value: null },
};
export const BOX = { x: 64, y: 34.875, z: 64, y0: -0.3875 };
export const NOISE = `
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.03)*.28+ns(p*4.1)*.15+ns(p*8.3)*.07;}`;
const HEAD = `layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;in vec3 wp;
uniform vec3 uSun;uniform sampler2D uShadow;uniform mat4 uSunM;uniform float uDay,uTime,uFront,uIn,uHere,uNight;uniform vec4 uCut;uniform highp sampler3D uGlow;
${NOISE}
// where a point sits on the one walk up, counted in laps: building A's level, then B's half a storey higher
float lap(vec3 p){float a=mod(atan(-p.z,p.x)-.64,6.28318)/6.28318;return a<.533?floor((p.y-6.)/3.1)+a:floor((p.y-7.55)/3.1)+a;}
float lit(vec3 p,vec3 n){vec4 q=uSunM*vec4(p+n*.12,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return 1.;float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)/2600.;s+=step(c.z-.0009,textureLod(uShadow,c.xy+o,0.).r);}return s*.25;}
vec3 toon(vec3 base,vec3 n,vec3 p){float l=dot(n,uSun);vec3 turned=mix(vec3(.80,.77,.76),vec3(.93,.90,.87),uIn),sh=mix(vec3(.60,.585,.65),vec3(.86,.845,.84),uIn),sun=vec3(1.03,.985,.90);float k=smoothstep(.02,.10,l)*lit(p,n);vec3 day=base*mix(l<.02?turned:sh,sun,k);if(uNight<.01)return day;
float g=texture(uGlow,(p+n*.24-vec3(-32.,-.3875,-32.))/vec3(64.,34.875,64.)).r;vec3 night=base*(vec3(.13,.17,.30)*(.7+.3*n.y)+vec3(.13,.17,.27)*k+vec3(1.34,.94,.58)*g*(.78+.22*abs(n.y)));return mix(day,night,uNight);}
vec3 air(vec3 c){return mix(c,vec3(.085,.115,.215),uNight);}
void put(vec3 c,vec3 n,float id,float ink){oC=vec4(c,ink);oN=vec4(n*.5+.5,id);}`;
export const mats = [];
export function mat({ vert, frag, uniforms = {}, side = T.DoubleSide, decl = "" }) {
  const m = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    side,
    uniforms: { ...U, ...uniforms },
    vertexShader: vert,
    fragmentShader:
      HEAD + decl + `void main(){if(uCut.w<90.&&dot(uCut,vec4(uCut.xyz==vec3(0)?vec3(0):wp,-1.))>0.)discard;${frag}}`,
  });
  mats.push(m);
  return m;
}
export const FLAT =
  "out vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}";
export const FACE = "vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(n,cameraPosition-wp)<0.)n=-n;";
export const col = (h) => new T.Color(h).convertLinearToSRGB(); // shaders work in the board's own sRGB numbers
export const ease = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
