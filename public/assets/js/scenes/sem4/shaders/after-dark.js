/** The drawing code (GLSL) of ../night/after-dark.js. A shader that needs something from the scene is a function that asks for it. */

export const afterDarkLight = ({ LAMPS, LIT, TURNED, EMBER }) => /* glsl */ `
uniform float night,slice,face;
uniform mat4 back;
uniform vec3 eye,place[${LAMPS.length}],low[${LAMPS.length}],high[${LAMPS.length}];
uniform vec4 home[${LIT.length}],beam,kind[${LAMPS.length}];
vec3 lamps(vec3 w,bool sheet){
  vec3 sum=vec3(0.);
  vec2 g=w.xz-vec2(-4.72,-4.);
  vec3 own=vec3(g.x*${Math.cos(TURNED).toFixed(5)}-g.y*${Math.sin(TURNED).toFixed(5)},w.y,g.x*${Math.sin(TURNED).toFixed(5)}+g.y*${Math.cos(TURNED).toFixed(5)});
  for(int i=0;i<${LAMPS.length};i++){
    vec4 o=kind[i];
    if(sheet&&o.w<.01)continue;
    vec3 q=o.z>.5?own:w;
    if(any(lessThan(q,low[i]))||any(greaterThan(q,high[i])))continue;
    vec3 rim=min(q-low[i],high[i]-q);
    float d=length(q-place[i])/o.x;
    sum+=o.y*exp(-d*d*.9)*smoothstep(0.,sheet?o.w:.05,min(rim.x,min(rim.y,rim.z)))*(i==${EMBER}?vec3(1.18,.66,.40):vec3(1.06,.90,.68));
  }
  return sum;
}
vec3 paint(vec3 k,float raw,float plain,vec2 u){
  vec4 h=back*vec4(vec3(u,raw)*2.-1.,1.);
  vec3 w=h.xyz/h.w,lit=vec3(0.);
  bool sky=raw>.99999;
  if(!sky){
    lit=lamps(w,false);
    vec2 d=w.xz-beam.xy;
    float f=dot(d,beam.zw),s=abs(d.x*beam.w-d.y*beam.z);
    lit+=vec3(1.,.93,.74)*.8*smoothstep(0.,.5,f)*(1.-smoothstep(1.5,6.5,f))*(1.-smoothstep(.2+.16*f,.5+.34*f,s))*step(w.y,1.7);
    if(abs(w.z+12.9)<.12)for(int i=0;i<${LIT.length};i++){
      vec4 b=home[i];
      if(w.x>b.x&&w.x<b.y&&w.y>b.z&&w.y<b.w)lit+=vec3(2.6,1.7,.75);
    }
  }
  if(slice>.01&&w.z<slice-.6&&!(sky&&plain>.5)){
    vec3 on=eye+(w-eye)*((slice-.6-eye.z)/(w.z-eye.z));
    lit=max(lit,lamps(on,true)*.92);
  }
  vec3 dark=k*mix(vec3(.33,.39,.55),vec3(1.,.95,.86),1.-exp(-lit*1.7));
  vec3 at=eye+(w-eye)*((face-eye.z)/(w.z-eye.z));
  float up=face<.01?1.:smoothstep(-.05,.05,at.y),pale=min(k.r,min(k.g,k.b));
  float own=sky?mix(smoothstep(.985,1.,pale),smoothstep(.70,.98,pale),up)*plain:0.; // stars and the moon, not pale stones in the cut ground
  own=max(own,smoothstep(.56,.70,k.r-k.b)); // the wires carrying power
  return mix(k,mix(min(dark,vec3(1.)),k,own),night);
}
`;
