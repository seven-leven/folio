/** The drawing code (GLSL) of ../design/building.js. A shader that needs something from the scene is a function that asks for it. */
import { FACE } from "./paint.js";

export const studioGrey = /* glsl */ `vec3 studio=vec3(.62,.60,.57)*(.42+.58*max(dot(n,normalize(vec3(-.45,.75,.35))),0.));`;

export const wallDeclare = ({ glass }) =>
  "uniform vec3 uC;uniform float uId,uJoin,uCourt,uTint;" + (glass ? "float lamp=0.;" : "");

export const wallFragment = ({
  where,
  bridgePoint,
  bridgeNormal,
  way,
  far,
  pool,
  kind,
  solid,
  glass,
  grey,
}) => /* glsl */ `
${where === "bridge" ? `float d=dot(wp.xz-vec2(${bridgePoint[0]},${bridgePoint[2]}),vec2(${bridgeNormal[0].toFixed(5)},${bridgeNormal[1].toFixed(5)}));if(abs(d)<8.*(1.-uJoin)&&uJoin<1.)discard;` : ""}
${where === "court" ? "if(uCourt<.01)discard;" : ""}
${where === "home" ? `if(wp.y>${(way.pts.at(-1)[1] + 0.05).toFixed(2)}){vec2 a=vec2(${way.pts.at(-22)[0].toFixed(2)},${way.pts.at(-22)[2].toFixed(2)}),b=vec2(${way.pts.at(-7)[0].toFixed(2)},${way.pts.at(-7)[2].toFixed(2)}),e=b-a,r=wp.xz-a;if(length(r-e*clamp(dot(r,e)/dot(e,e),0.,1.))<1.15&&wp.y<${(way.pts.at(-1)[1] + 1.6).toFixed(2)})discard;}` : ""}${far ? "" : `if(uCut.w<90.&&!gl_FrontFacing){${pool ? "oC=vec4(air(uC*.92),0.);" : kind === "SOIL" || kind === "CTX_green" ? "oC=vec4(air(vec3(.42,.33,.25)),0.);" : solid ? "oC=vec4(mix(vec3(.165,.145,.135),vec3(.42,.40,.42),uNight),0.);" : "oC=vec4(mix(uC*.62,uC*.42,uNight),0.);"}oN=vec4(-uCut.xyz*.5+.5,.999);return;}`}${where === "inn" && kind === "RAFT" ? "discard;" : ""}${FACE}vec3 c=uC;
${far ? "if(uFront<1.)discard;float dd=length(wp.xz)+(fb(wp*.12)-.5)*26.;if(dd>uFront)discard;" : ""}
${pool ? "float r=length(wp.xz-vec2(-1.6,-.1)),wv=abs(fract(r*.42-uTime*.07+(fb(vec3(wp.xz*.16,uTime*.03))-.5)*3.2)-.5);c=mix(c,vec3(.93,.97,.93),.75*(1.-smoothstep(.03,.055,wv)));" : ""}
${glass ? "vec3 v=normalize(wp-cameraPosition);float up=reflect(v,n).y;c=mix(c,mix(vec3(.98,.90,.78),vec3(.58,.76,.84),smoothstep(-.1,.5,up)),.55);float cu=h1(floor(vec3(wp.x*.24,wp.y/1.55,wp.z*.24)));c=mix(c,vec3(.95,.92,.85),.55*step(.62,cu));lamp=step(.42,cu)*(.6+.4*fract(cu*7.));" : ""}
${kind === "M04_joali" || kind === "M04_jaali" ? "c*=.92+.14*h1(floor(wp*vec3(3.,.4,3.)));" : ""}
${kind === "M01_concrete" ? "if(n.y<-.8)c=vec3(.94,.885,.81);" : ""}
vec3 t=toon(c,n,wp);
${glass || kind === "K_lamp" ? `t=mix(t,vec3(1.,.77,.48)*${glass ? "lamp" : "1."}+t*.25,uNight);` : ""}
${kind.startsWith("ATOLL") ? "t=mix(t,c,.35);float k_=smoothstep(.0,.012,uHere-lap(wp));t=mix(toon(vec3(.66,.64,.60),n,wp),t,k_);" : ""}
${where === "court" || where === "bridge" ? grey + `t=mix(studio*(1.+${pool ? "-.55" : "0."}),t,smoothstep(0.,1.,uTint*1.7-length(wp.xz)*.012-fb(wp*.3)*.4));` : ""}
${far ? "t=mix(t,air(vec3(.97,.90,.78)),smoothstep(90.,190.,length(wp.xz)));" : ""}
put(t,n,uId,${far ? "smoothstep(120.,50.,length(wp.xz))*.5" : kind.startsWith("ATOLL") ? ".5" : "1."});
`;

export const floorFragment = /* glsl */ `
vec3 n=vec3(0,1,0);
float d=length(wp.xz);
vec3 cloth=vec3(.045,.045,.05)*(1.+.9*exp(-d*.022))*(.75+.5*lit(wp,n))*(.9+.2*fb(wp*3.));
vec3 c=cloth;
float dd=d+(fb(wp*.12)-.5)*26.;
if(dd<uFront){
  float shore=dot(wp.xz,normalize(vec2(-1.,.38)))+(fb(vec3(wp.xz*.03,1.))-.5)*22.;
  float k=smoothstep(62.,64.,shore);
  vec3 sand=toon(vec3(.925,.875,.765),n,wp);
  float w=abs(fract(shore*.09-uTime*.03+(fb(vec3(wp.xz*.05,uTime*.02))-.5)*1.6)-.5);
  vec3 sea=mix(vec3(.60,.83,.82),vec3(.42,.72,.78),smoothstep(64.,150.,shore));
  sea*=mix(vec3(1),vec3(.15,.22,.36),uNight);
  sea=mix(sea,mix(vec3(.93,.97,.94),vec3(.42,.50,.62),uNight),(1.-smoothstep(.02,.05,w))*.5*smoothstep(150.,66.,shore));
  c=mix(sand,sea,k);
  c=mix(c,air(vec3(.97,.90,.78)),smoothstep(110.,420.,d)*(1.-k*.75));
}
put(c,n,.05,0.);
`;
