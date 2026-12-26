/** The drawing code (GLSL) of ../context/hedge.js. A shader that needs something from the scene is a function that asks for it. */

export const leavesVertex = ({ PLANTS }) => /* glsl */ `
attribute vec3 at;
attribute vec4 kind;
uniform float t;
varying vec2 u;
varying float z;
void main(){
  u=vec2((kind.x+(kind.w>0.?uv.x:1.-uv.x))/${PLANTS.length}.,uv.y);
  z=at.z;
  vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
  float x=position.x*kind.y+.022*uv.y*uv.y*sin(t*1.2+at.x*1.7+at.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(at+right*x+vec3(0.,position.y*kind.z,0.),1.);
}
`;

export const leavesFragment = /* glsl */ `
uniform sampler2D map;
uniform float cutZ,e;
varying vec2 u;
varying float z;
void main(){
  if(z>cutZ)discard;
  vec4 c=texture2D(map,u,-.8);
  if(c.a<.45)discard;
  float l=dot(c.rgb,vec3(.3,.59,.11));
  gl_FragColor=vec4(mix(c.rgb,mix(vec3(l),c.rgb,.7)*.82+.17,e),1.);
}
`;
