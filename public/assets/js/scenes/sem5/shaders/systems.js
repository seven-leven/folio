/** The drawing code (GLSL) of ../design/systems.js. A shader that needs something from the scene is a function that asks for it. */

export const pipeVertex = ({ world }) => /* glsl */ `
${world}void main(){
  vU=uv;
  vec4 w=modelMatrix*vec4(position,1.);
  vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}
`;

export const pipeFragment = ({ world, clipped, edge, wire }) => /* glsl */ `
${world}uniform vec3 un,c;
uniform float ud,t,show,night,way,len;
void main(){
  ${clipped}${
    edge
      ? "gl_FragColor=vec4(mix(vec3(.93,.88,.78),vec3(.16,.18,.22),night),show*.95);"
      : `float on=smoothstep(.05,.4,abs(way)),p=fract(vU.x*len/${wire ? ".42" : ".62"}-sign(way)*t*${wire ? "1.6" : ".75"});float d=${
          wire ? "smoothstep(0.,.08,p)*(1.-smoothstep(.5,.58,p))" : "smoothstep(0.,.5,p)*(1.-smoothstep(.72,.95,p))"
        }*on;vec3 k=mix(c*${wire ? ".16" : ".42"},c*1.25+${wire ? ".05" : ".10"},d);gl_FragColor=vec4(k*(1.+night*${wire ? "5.5*d" : ".8"}),show);`
  }
}
`;

export const waterVertex = /* glsl */ `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export const waterFragment = /* glsl */ `
varying vec2 p;
uniform float t,show,turn,slope,trim,night,inner[31],full[6];
uniform vec3 c[6];
void main(){
  float r=abs(p.x);
  if(r<4.02+.28*clamp((-2.2-p.y)/.22,0.,1.)||p.y<-2.86)discard;
  float f=clamp((p.y+3.)*10.,0.,27.);
  int i=int(f);
  if(r>mix(inner[i],inner[i+1],fract(f)))discard;
  float a=turn+(p.x<0.?3.14159:0.);
  int k=int(mod(floor(a/1.0472+.5),6.));
  bool ballast=k==0||k==2||k==4;
  float y=full[k]-p.x*slope+(ballast?-sign(p.x)*trim*4.:0.)+.012*sin(r*7.+t*2.1)+.008*sin(r*13.-t*3.);
  if(p.y>y)discard;
  vec3 q=c[k]*(.78+.35*smoothstep(-2.8,-1.8,p.y));
  q+=.22*smoothstep(.035,.0,y-p.y);
  q+=.05*sin(r*9.+t)*sin(p.y*14.-t*.7);
  gl_FragColor=vec4(q*(1.+.5*night),show*.93);
}
`;

export const labelFragment = ({ world, clipped }) => /* glsl */ `
${world}uniform vec3 un;
uniform float ud;
uniform sampler2D map;
void main(){
  ${clipped}gl_FragColor=vec4(texture2D(map,vU).rgb*.92,1.);
}
`;

export const bulbFragment = ({ world, clipped }) => /* glsl */ `
${world}uniform vec3 un;
uniform float ud,night;
void main(){
  ${clipped}gl_FragColor=vec4(mix(vec3(.93,.90,.82),vec3(7.,5.2,3.),night),1.);
}
`;

export const batteryFragment = ({ world, clipped }) => /* glsl */ `
${world}uniform vec3 un;
uniform float ud,t,night,level,store,i;
void main(){
  ${clipped}
  float row=floor(vU.y*7.),y=fract(vU.y*7.),x=vU.x;
  float bar=step(.12,x)*step(x,.88)*step(.2,y)*step(y,.86);
  float full=clamp(level*7.-row,0.,1.);
  float wave=.5+.5*sin(t*3.-(store>0.?1.:-1.)*row*1.1-i*.6);
  vec3 k=mix(vec3(.17,.20,.22),vec3(.95,.62,.20)*(.8+.3*wave)*(1.+night*3.2),bar*full);
  k=mix(k,vec3(.30,.34,.36),bar*(1.-full));
  gl_FragColor=vec4(k,1.);
}
`;
