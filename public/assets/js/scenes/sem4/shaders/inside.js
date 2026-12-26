/** The drawing code (GLSL) of ../design/inside.js. A shader that needs something from the scene is a function that asks for it. */

export const bulbVertex = /* glsl */ `
uniform vec2 screen;
uniform float t;
varying float lit;
void main(){
  lit=.5+.5*smoothstep(-.5,.8,sin(t*1.1-position.x*3.));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=.2*projectionMatrix[1][1]*screen.y*.5/gl_Position.w;
}
`;

export const bulbFragment = /* glsl */ `
uniform float opacity,night;
varying float lit;
void main(){
  vec2 q=(gl_PointCoord-.5)*2.;
  q.y=-q.y;
  float w=fwidth(q.x),d=length(q*vec2(1.18,1.)+vec2(0.,.06))-.32;
  float cap=max(abs(q.x)-.10,abs(q.y-.34)-.10);
  vec4 c=vec4(.86,.97,.98,pow(max(0.,1.-length(q)),1.6)*.55*lit);
  c=mix(c,vec4(mix(vec3(.985),mix(vec3(.74,.91,.93),vec3(1.,.90,.66),night),lit),1.),1.-smoothstep(0.,w,d));
  float line=max(1.-smoothstep(w*.5,w*1.5,abs(d)),1.-smoothstep(0.,w,cap));
  c=mix(c,vec4(.33,.43,.42,1.),line);
  gl_FragColor=vec4(c.rgb,c.a*opacity);
}
`;

export const lampGlowVertex = /* glsl */ `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const lampGlowFragment = ({ cone, i }) => /* glsl */ `
varying vec2 u;
uniform float t,opacity;
void main(){
  vec2 q=u*2.-1.;
  float a=${
    cone ? "(1.-smoothstep(.75,1.,abs(q.x)/(.17+.83*(1.-u.y))))*pow(u.y,1.3)*.46" : "pow(max(0.,1.-length(q)),1.5)*.7"
  };
  gl_FragColor=vec4(.90,.985,.99,a*(.86+.14*sin(t*.9+${(i * 1.7).toFixed(1)}))*opacity);
}
`;

export const steamVertex = /* glsl */ `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const steamFragment = /* glsl */ `
varying vec2 u;
uniform float t,opacity;
void main(){
  float a=0.;
  for(int i=0;i<3;i++){
    float f=float(i);
    float x=.3+.2*f+(.03+.10*u.y)*sin(u.y*8.-t*1.8+f*2.);
    a=max(a,1.-smoothstep(.012,.012+fwidth(u.x)*1.6,abs(u.x-x)));
  }
  a*=smoothstep(0.,.15,u.y)*(1.-smoothstep(.35,.95,u.y+.15*sin(t*.7)));
  gl_FragColor=vec4(.42,.55,.55,a*.6*opacity);
}
`;

export const dropsVertex = /* glsl */ `
attribute float n;
uniform float t;
uniform vec2 screen;
varying float f;
void main(){
  f=fract(t*.95+n);
  vec3 p=position+vec3(-(.10+.16*fract(n*7.3))*(.3+f)*1.3,-.62*f*f-.06*f,0.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_PointSize=.075*projectionMatrix[1][1]*screen.y*.5/gl_Position.w;
}
`;

export const dropsFragment = /* glsl */ `
varying float f;
uniform float opacity;
void main(){
  vec2 q=gl_PointCoord-.5;
  q.x*=2.;
  gl_FragColor=vec4(.45,.72,.84,(1.-smoothstep(.3,.5,length(q)))*(1.-smoothstep(.85,1.,f))*opacity);
}
`;
