/** Behind everything: sky, stars, sea and breeze. */
import * as T from "three";
import { GUST } from "./background/breeze.js";
import { stars } from "./background/stars.js";
import { WL } from "./measures.js";

/** The island far off */
export function island({ scene, cut }) {
  const isle = cut("bed", scene, { file: "v31_island", x: -30, y: WL + 3.1, z: -95, w: 34, h: 7.8, order: 1 });
  return { isle };
}

/** The sky, the sea's surface, and the sheet of water the section cuts through */
export function skyAndSea({ tex, scene, U, sea, WAVE, near }) {
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(300, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { ...U, sky: { value: tex("sky") } },
        vertexShader:
          "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 v;uniform float t,night;uniform sampler2D sky;void main(){float a=atan(v.x,-v.z),e=asin(v.y);vec3 c=texture2D(sky,vec2(a*.9+t*.004+.3,e*1.5+.12)).rgb;c=pow(c,vec3(1.25));c=mix(vec3(.80,.86,.86),c,smoothstep(-.02,.13,e));c=mix(vec3(.66,.78,.83),c,smoothstep(-.02,-.004,e));c=mix(vec3(.05,.12,.24),c,smoothstep(-.15,-.09,e));
if(night>.001){vec3 k=mix(vec3(.10,.17,.33),vec3(.045,.075,.19),smoothstep(0.,.35,e))+c*vec3(.10,.12,.17);vec2 g=vec2(a*cos(e),e)*62.,i=floor(g);float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);
vec2 o=vec2(fract(s*91.7),fract(s*47.3))*.7+.15;k+=step(.95,s)*smoothstep(.07,.02,length(fract(g)-o))*vec3(1.1,1.2,1.4)*smoothstep(.0,.06,e);
vec3 m=normalize(vec3(-.27,.205,-1.));float d=length(normalize(v)-m);vec3 paper=texture2D(sky,v.xy*3.).rgb;k=mix(k,vec3(7.6,7.2,6.2)*(.55+.55*paper.g),smoothstep(.0375,.0355,d*1.9));k+=vec3(.16,.20,.30)*exp(-d*9.);c=mix(c,k,night*smoothstep(-.02,.0,e));}gl_FragColor=vec4(c,1.);}`,
      }),
    ),
  ).renderOrder = -5;
  const charted = stars(scene, U);
  const sg = new T.PlaneGeometry(260, 260, 220, 220);
  sg.rotateX(-Math.PI / 2);
  const surf = new T.Mesh(
    sg,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: {
        ...U,
        homes: { value: [new T.Vector2(), ...near.map((g) => new T.Vector2(g.position.x, g.position.z))] },
      },
      vertexShader: `varying vec3 w;uniform float t;${WAVE}void main(){vec3 p=position;p.xz*=mix(.12,1.,smoothstep(0.,130.,length(p.xz)));p.y=${WL.toFixed(2)}+wave(p.xz);w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 w;uniform float t,d,heave,night;uniform vec3 n;uniform sampler2D water;uniform vec2 homes[${near.length + 1}];${GUST}
void main(){if(dot(w,n)>d)discard;float R=length(w.xz);if(R<6.25)discard;vec2 u=w.xz*.07;vec3 a=texture2D(water,u+t*.006).rgb,b=texture2D(water,u.yx*1.7-t*.008).rgb;vec3 c=mix(vec3(.09,.25,.40),(a+b)*.5,.5);c+=.35*smoothstep(.55,.9,a.g*b.g*1.6);float puff=smoothstep(.62,.95,gust(w.xz+vec2(0.,3.*a.g),t)+.35*(a.r-.4));vec3 ruff=texture2D(water,w.xz*vec2(.34,.20)-vec2(t*.05,t*.012)).rgb;
c=mix(c,c*.70+.42*smoothstep(.40,.72,ruff.g)*vec3(.75,.95,1.),puff*.62*(1.-smoothstep(30.,80.,R)));c=mix(c,vec3(.93),.75*smoothstep(.55,0.,R-6.3+.18*sin(atan(w.x,w.z)*9.+t)));c=mix(c,vec3(.66,.78,.83),smoothstep(12.,110.,R));float e=smoothstep(.10,.0,d-dot(w,n));c=mix(c,vec3(.95),e*.7);
if(night>.001){vec2 g=w.xz*3.2,i=floor(g);float s=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);float spark=step(.72,s)*smoothstep(.34,.06,length(fract(g)-.5))*pow(.5+.5*sin(t*(1.2+s)+s*90.),3.);
float stir=exp(-max(R-6.3,0.)*.55)+.10*smoothstep(.5,.85,a.g*b.g*1.7)*(1.-smoothstep(10.,45.,R));c+=night*stir*(vec3(.05,.55,.72)*(.35+a.g)+vec3(.3,3.6,4.6)*spark);c*=mix(1.,.75,night);
float chop=smoothstep(.30,.62,ruff.g*.6+a.g*.6);vec3 warm=vec3(0.);for(int i=0;i<${near.length + 1};i++){float s=length(w.xz-homes[i])-6.2;warm+=exp(-max(s,0.)*.34);}
c+=night*warm*vec3(3.2,1.25,.30)*(.06+1.1*chop); // the houses' windows on the water
vec3 fine=texture2D(water,w.xz*vec2(.9,1.7)+vec2(-t*.03,t*.02)).rgb,v=normalize(w-cameraPosition),b2=normalize(vec3((a.r-.45)*.16+(fine.g-.45)*.42,1.,(fine.r-.45)*.5)),m=normalize(vec3(-.27,.205,-1.));
float gl=pow(max(dot(reflect(v,b2),m),0.),70.);c+=night*gl*smoothstep(.42,.6,fine.g)*vec3(1.7,2.,2.5);}
gl_FragColor=vec4(c,.9);}`,
    }),
  );
  surf.frustumCulled = false;
  surf.renderOrder = 2;
  scene.add(surf);
  const sheet = new T.Mesh(
    new T.PlaneGeometry(240, 46, 480, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: U,
      vertexShader: `varying vec3 w;varying vec2 l;uniform float t;${WAVE}void main(){vec4 p=modelMatrix*vec4(position,1.);if(position.y>0.)p.y=${WL.toFixed(2)}+wave(p.xz);else p.y=-46.;w=p.xyz;l=position.xy;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 w;varying vec2 l;uniform float t,d,heave;uniform vec2 slope;uniform sampler2D water;uniform float prof[31];
 void main(){float y=w.y-heave-l.x*slope.x;if(y>-3.&&y<0.){float f=(y+3.)*10.;int i=int(f);float R=mix(prof[i],prof[min(i+1,30)],fract(f));if(length(vec2(l.x,d))<R)discard;}
 float q=clamp((${WL.toFixed(2)}-w.y)/9.,0.,1.);vec3 a=texture2D(water,vec2(l.x,w.y)*.055+vec2(t*.006,t*.004)).rgb;vec3 c=mix(vec3(.30,.47,.62),vec3(.10,.16,.33),q);c+=(a-.35)*.22*(1.-q*.6);gl_FragColor=vec4(c,mix(.40,.92,smoothstep(.1,.85,q)));}`,
    }),
  );
  sheet.renderOrder = 4;
  sheet.frustumCulled = false;
  sea.add(sheet);
  return { charted, sheet };
}
