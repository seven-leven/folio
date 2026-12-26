/** The drawing code (GLSL) of ../background/stars.js. A shader that needs something from the scene is a function that asks for it. */

export const starVertex = /* glsl */ `
attribute vec2 corner,kind;
varying vec2 q,k;
void main(){
  q=corner;
  k=kind;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;

export const starFragment = /* glsl */ `
varying vec2 q,k;
uniform float t,night;
void main(){
  if(k.x<0.){
    float hand=.75+.25*sin(q.x*k.y*1.3+k.y*7.);
    gl_FragColor=vec4(1.9,2.3,3.1,.34*hand*night*(1.-smoothstep(.45,1.,abs(q.y))));
    return;
  }
  float d=length(q);
  if(d>1.)discard;
  float w=fwidth(d),blink=.86+.14*sin(t*(1.1+fract(k.y*3.7))+k.y*40.);
  float core=1.-smoothstep(.40-w,.40+w,d),halo=exp(-d*d*5.)*(1.-d)*.22;
  gl_FragColor=vec4(vec3(7.,7.4,8.)*blink,clamp(core*min(1.,k.x)+halo*k.x,0.,1.)*night);
}
`;
