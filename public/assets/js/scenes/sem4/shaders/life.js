/** The drawing code (GLSL) of ../life.js. A shader that needs something from the scene is a function that asks for it. */

export const figureBreeze = ({ MOVES }) => /* glsl */ `
uniform float t;
vec2 breeze(vec2 q){
  vec2 d=vec2(0.);
  float gust=.72+.28*sin(t*.43+q.x*.004);
  vec4 b,m,w;
  ${MOVES.map(
    (row) =>
      `${row.map((v, i) => `${"bmw"[i]}=vec4(${v.map((n) => n.toFixed(2)).join()});`).join("")}
{float k=clamp((q.y-m.x)/m.y,0.,1.),s=smoothstep(b.x-13.,b.x,q.x)*(1.-smoothstep(b.z,b.z+13.,q.x))*smoothstep(b.y-10.,b.y,q.y)*(1.-smoothstep(b.w,b.w+10.,q.y));d.x+=s*gust*m.z*mix(k,sin(k*3.1416),w.z)*(sin(t*w.x+w.y-k*m.w)+w.w);}`,
  ).join("\n")}
  return d;
}
`;

export const figureVertex = /* glsl */ `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const figureFragment = ({ BREEZE, SHEET }) => /* glsl */ `
varying vec2 u;
uniform sampler2D map;
uniform vec3 line;
uniform float opacity;
${BREEZE}
void main(){
  vec2 S=vec2(1400.,1400.*${(SHEET.h / SHEET.w).toFixed(5)}),q=vec2(u.x,1.-u.y)*S,p=q-breeze(q);
  vec4 c=texture2D(map,vec2(p.x,S.y-p.y)/S);
  gl_FragColor=vec4(mix(line,vec3(.995),smoothstep(.2,.9,c.r)),c.a*opacity);
}
`;
