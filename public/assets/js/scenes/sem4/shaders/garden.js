/** The drawing code (GLSL) of ../context/garden.js. A shader that needs something from the scene is a function that asks for it. */

export const movingVertex = /* glsl */ `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const movingFragment = ({ fragment }) =>
  /* glsl */ `varying vec2 u;uniform float t,a;uniform vec3 line;void main(){${fragment}}`;

export const waterMoves = /* glsl */ `
float a_=0.;
for(int i=0;i<7;i++){
  float f=float(i);
  float x=.5+(f-3.)*(.055+.05*(1.-u.y));
  float w=fwidth(u.x)*1.3;
  float d=step(.45,fract(u.y*5.+t*2.6+f*.37));
  a_=max(a_,(1.-smoothstep(w*.5,w*1.3,abs(u.x-x)))*d);
}
gl_FragColor=vec4(.45,.68,.79,a_*a);
`;

export const swingMoves = /* glsl */ `
float a_=0.;
for(int i=0;i<4;i++){
  float f=float(i);
  float y=u.y;
  float x=.5+(f-1.5)*.07+(.02+.17*y)*sin(y*7.-t*1.3+f*1.7)+.12*y*y;
  float w=.004+.007*y;
  a_=max(a_,(1.-smoothstep(w,w+fwidth(u.x)*1.6,abs(u.x-x)))*smoothstep(.0,.08,y)*(1.-smoothstep(.35+.12*f,.6+.12*f,y+.06*sin(t*.8+f))));
}
gl_FragColor=vec4(mix(line,vec3(.62,.68,.74),.75),a_*.7*a);
`;
