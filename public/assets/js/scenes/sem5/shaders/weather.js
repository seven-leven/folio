/**
 * What sun, salt and rain do to each material, by where it stands on the house: rust on the steel, silver-grey on the
 * timber left out in the sun, and on the fibreglass walls a chalky bloom, rain runs and green at the foot. Set how
 * much of each with WORN.
 */
const WORN = { rust: 0.95, silver: 0.85, chalk: 0.75, runs: 1.15, green: 0.95 };
const n = (x) => x.toFixed(2);

export const weatherNoise = /* glsl */ `
float wh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float wn(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(wh(i),wh(i+vec2(1.,0.)),f.x),mix(wh(i+vec2(0.,1.)),wh(i+vec2(1.,1.)),f.x),f.y);
}
float patches(vec2 p){return .5*wn(p)+.3*wn(p*2.3+7.)+.2*wn(p*5.1+19.);}
`;

// round the house and up it, so that marks lie flat on the walls
const AT = "float wr=length(vL.xz),wa=atan(vL.z,vL.x)*4.;";

const steel = /* glsl */ `{
  ${AT}
  float spots=patches(vec2(wa+vL.x,vL.y*1.3+vL.z)*1.9);
  float wet=1.-smoothstep(-.5,6.5,vL.y);          // nearer the sea, more salt
  float under=.12*step(vN.y,-.4);                 // and where drops hang
  float rust=smoothstep(.60-.16*wet-under,.76-.12*wet-under,spots);
  float runs=smoothstep(.62,.9,wn(vec2(wa*7.,vL.y*.5)))*(1.-abs(vN.y))*.5;
  float grain=wn(vec2(wa*31.,vL.y*27.+vL.x*19.));
  vec3 brown=mix(vec3(.36,.19,.11),vec3(.66,.36,.18),grain);
  c=mix(c,brown*(.8+.5*c.g),clamp(rust+runs*wet,0.,1.)*${n(WORN.rust)});
}`;

const timber = /* glsl */ `{
  ${AT}
  float outside=max(smoothstep(3.5,4.1,wr)*(1.-smoothstep(.2,.5,vL.y)),smoothstep(3.1,3.5,wr)*smoothstep(2.9,3.1,vL.y));
  float sun=.45+.55*max(vN.y,0.);
  float worn=smoothstep(.22,.72,patches(vL.xz*vec2(.55,1.1)+vL.y*.9));
  float board=wh(vec2(floor(vL.x/.17),3.));
  float grain=wn(vec2(vL.x*42.,vL.z*2.6+vL.y*3.));
  float grey=dot(c,vec3(.3,.55,.15));
  vec3 silver=vec3(.74,.73,.70)*(.62+.62*grey)*(.93+.14*grain);
  c=mix(c,silver,clamp(outside*sun*(.42+.5*worn+.22*(board-.5)),0.,1.)*${n(WORN.silver)});
}`;

const fibreglass = /* glsl */ `{
  ${AT}
  float out1=smoothstep(-.1,.35,dot(vN.xz,vL.xz)/max(wr,.01));
  float side=1.-abs(vN.y);
  // the sun takes the shine off, unevenly, and yellows what is left
  float bloom=smoothstep(.3,.75,patches(vec2(wa*.55,vL.y*.6)));
  c=mix(c,vec3(.93,.92,.88)*(.80+.20*c.g),bloom*${n(WORN.chalk)}*out1);
  c*=mix(vec3(1.),vec3(1.,.965,.875),(1.-bloom)*.6*out1);
  // rain runs from under each floor and the roof, thinning as they go down
  float top=vL.y<2.9?2.75-vL.y:vL.y<5.9?5.8-vL.y:8.6-vL.y;
  float run=smoothstep(.56,.86,wn(vec2(wa*4.2,vL.y*.35)))*.7+smoothstep(.66,.92,wn(vec2(wa*13.,vL.y*.6+5.)))*.5;
  float fade=exp(-max(top,0.)*(.55+.9*wh(vec2(floor(wa*4.2),1.))));
  c*=1.-run*fade*side*out1*${n(WORN.runs)}*vec3(.42,.45,.52);
  // a few brown ones, below bolts
  float bolt=step(.955,wh(vec2(floor(wa*5.),floor(vL.y/2.9))))*smoothstep(.5,.0,abs(fract(wa*5.)-.5)*2.4);
  c=mix(c,vec3(.55,.36,.22),bolt*fade*side*out1*.5);
  // algae, up from the deck where spray reaches
  float foot=(1.-smoothstep(.02,.62,vL.y+.42*patches(vec2(wa*1.3,2.))-.12))*step(-.3,vL.y);
  c=mix(c,vec3(.42,.46,.33)*(.7+.4*c.g),foot*side*out1*${n(WORN.green)});
}`;

const tideLine = /* glsl */ `{
  ${AT}
  float edge=.10*patches(vec2(wa*1.6,1.));
  float band=smoothstep(-1.55,-1.18,vL.y)*(1.-smoothstep(-.98+edge,-.80+edge,vL.y))*step(6.,wr);
  c=mix(c,vec3(.33,.37,.27)*(.75+.4*c.g),band*.6);
}`;

/** The marks for this kind of skin; most have none. */
export const weather = (kind) =>
  ({ steel, frame: steel, wood: timber, paper: fibreglass, concrete: tideLine })[kind] ?? "";
