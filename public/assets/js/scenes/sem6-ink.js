/** The last pass of Semester 6's scene: the sky, the ink lines, the soft corners and the paper grain. */
import * as T from "three";
import { NOISE, U } from "./sem6-look.js";

export function ink(RT, eye) {
  return new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    uniforms: {
      tC: { value: RT.textures[0] },
      tN: { value: RT.textures[1] },
      tD: { value: RT.depthTexture },
      px: { value: new T.Vector2() },
      inv: { value: new T.Matrix4() },
      dot_: { value: 1 },
      uDay: U.uDay,
      uSun: U.uSun,
      uNight: U.uNight,
      eye: { value: eye },
    },
    vertexShader: "out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `in vec2 v;out vec4 o;uniform sampler2D tC,tN,tD;uniform vec2 px;uniform vec3 eye;uniform float dot_,uDay,uNight;uniform mat4 inv;uniform vec3 uSun;${NOISE}
float z(vec2 u){float d=textureLod(tD,u,0.).r;return 1.*900./(900.-d*899.);}
void main(){vec4 c=texture(tC,v),n=texture(tN,v);float d=z(v);vec2 e=px*dot_;vec4 w=inv*vec4(v*2.-1.,1.,1.);vec3 ray=normalize(w.xyz/w.w-eye);
vec3 day=mix(vec3(.985,.91,.79),vec3(.72,.86,.88),smoothstep(.0,.20,ray.y));day=mix(day,vec3(.47,.69,.79),smoothstep(.18,.6,ray.y));float cl=smoothstep(.60,.70,fb(vec3(ray.x*3.,ray.y*26.,ray.z*3.)))*smoothstep(.02,.08,ray.y)*smoothstep(.4,.12,ray.y);day=mix(day,vec3(1.,.965,.90),cl*.7);
if(uNight>.01){vec3 dark=mix(vec3(.115,.145,.25),vec3(.03,.045,.10),smoothstep(-.02,.55,ray.y));vec3 g3=floor(ray*190.);float st=step(.9972,h1(g3+7.))*smoothstep(.02,.2,ray.y);dark+=st*(.35+.65*h1(g3))*vec3(.85,.9,1.);float mo=dot(ray,normalize(vec3(-.52,.46,.72)));dark+=vec3(.16,.19,.26)*smoothstep(.93,1.,mo)*.6;dark=mix(dark,vec3(.93,.93,.88),smoothstep(.9993,.9995,mo));day=mix(day,dark,uNight);}
vec3 sky=mix(vec3(.028,.028,.032),day,uDay);if(texture(tD,v).r>=1.){o=vec4(sky,1.);return;}
float dl=z(v-vec2(e.x,0)),dr=z(v+vec2(e.x,0)),du=z(v+vec2(0,e.y)),dd=z(v-vec2(0,e.y));vec4 a=texture(tN,v+vec2(e.x,0)),b=texture(tN,v+vec2(0,e.y));
float near=clamp(46./d,0.,1.);float ed=smoothstep(.012,.035,(max(abs(dl+dr-2.*d),abs(du+dd-2.*d)))/d*1.4);float en=smoothstep(.25,.6,length(a.xyz-n.xyz)+length(b.xyz-n.xyz))*near;float ei=step(.004,abs(a.w-n.w)+abs(b.w-n.w))*mix(.25,.7,near);
float ink=max(max(ed*.8,en*.6),ei)*c.a;
bool flat_=n.a>.997;float ao=0.,r=clamp(1.6/d/px.y*1.6,3.,70.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*6.28;for(int i=0;i<10;i++){float t=j+float(i)*2.4;vec2 s=v+vec2(cos(t),sin(t))*px*r*sqrt((float(i)+.5)/10.);s=1.-abs(1.-abs(s));float q=d-z(s);ao+=step(.18,q)*smoothstep(3.6,.5,q);}ao=flat_?0.:ao/10.;
vec3 x=c.rgb*mix(vec3(1),vec3(.62,.60,.68),ao*mix(.5,.8,1.-uDay));x=mix(x,mix(vec3(.169,.161,.149),vec3(.03,.035,.06),uNight),ink*.62);x=mix(x,sky,smoothstep(150.,620.,d-max(0.,length(eye)-140.))*uDay*.9);
float g=fb(vec3(gl_FragCoord.xy*.35,1.))-.5;x*=1.+g*.045;o=vec4(x,1.);}`,
  });
}
