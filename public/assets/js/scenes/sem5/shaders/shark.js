/** The drawing code (GLSL) of ../life/shark.js. A shader that needs something from the scene is a function that asks for it. */

export const sharkBend = ({ LONG }) => /* glsl */ `
#include <begin_vertex>
vD=dark;
vS=place;
vP=position;
transformed.z+=${LONG.toFixed(1)}*(.010+.085*place.x*place.x)*sin(t*3.4-place.x*5.2);
`;

export const sharkInk = /* glsl */ `
#include <color_fragment>
float s=vS.x,v=vS.y,w=fwidth(s)*.7+.0008;
vec3 c=mix(vec3(.60,.62,.60),vec3(.12,.14,.155),smoothstep(-.42+.25*smoothstep(.0,.25,s)*(1.-smoothstep(.45,.8,s)),.38,v+.05*sin(s*31.)));
float sun=smoothstep(.62,.98,sin(vP.x*4.2+sin(vP.x*2.3+t*.5)*1.3+t*.8)*.5+.5)*smoothstep(.0,.9,v); // light through the waves
c+=sun*vec3(.15,.16,.15);
for(int i=0;i<5;i++)c*=1.-.5*(1.-smoothstep(w,w*2.2,abs(s-.222-.0125*float(i)+.012*v*v)))*smoothstep(-.42,-.1,v)*(1.-smoothstep(.0,.3,v));
c*=1.-.6*(1.-smoothstep(.03,.09,abs(v+.42+(s-.05)*4.)))*smoothstep(.02,.03,s)*(1.-smoothstep(.085,.095,s));
c=mix(c,vec3(.025,.03,.035),smoothstep(.35,.95,vD)*.85);
diffuseColor.rgb=c;
`;
