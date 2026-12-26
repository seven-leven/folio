/** The drawing code (GLSL) of ../life/crane.js. A shader that needs something from the scene is a function that asks for it. */

export const wingBeat = /* glsl */ `float root=.31,up=max(uv.y-root,0.)*smoothstep(.31,.37,uv.x),tip=clamp(up/.62,0.,1.);
float f=mix(beat,late,tip*tip);transformed.y+=up*full.y*(f-1.);
transformed.x+=up*full.x*(1.-abs(f))*.55; // level wings sweep back
float legs=smoothstep(.72,1.,uv.x)*(1.-smoothstep(.2,.34,uv.y));transformed.y+=legs*full.y*.05*late;
float neck=1.-smoothstep(.05,.40,uv.x);transformed.y-=neck*full.y*.045*power;`;

export const craneLean = /* glsl */ `float k=smoothstep(.25,1.,uv.y);transformed.x+=k*k*full.x*beat;transformed.y-=k*k*full.y*late;`;
