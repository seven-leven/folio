/**
 * The sea breeze, left to right across the picture: dry brush strokes of wind over the lagoon, gusts that ruffle
 * the leaves, and the draught that comes in through the louvres and rises up the planted core.
 */
import * as T from "three";

/** Shader text: how hard it blows at a place, 0 to 1. Gusts travel with the wind. */
export const GUST = `float gust(vec2 p,float t){return .5+.28*sin(p.x*.16-t*.95+p.y*.07)+.22*sin(p.x*.37-t*1.7-p.y*.11);}`;

/** Leaves that give in it. Goes inside a material's onBeforeCompile; `much` in metres. */
export function sway(o, t, much, from = 0) {
  Object.assign(o.uniforms, { windT: t, windBy: { value: new T.Vector2(much, from) } });
  o.vertexShader = `uniform float windT;uniform vec2 windBy;${GUST}\n${o.vertexShader}`.replace(
    "#include <begin_vertex>",
    `#include <begin_vertex>
{vec4 at=modelMatrix*vec4(position,1.);float g=gust(at.xz,windT)*windBy.x*clamp(position.y-windBy.y,0.,1.);
transformed+=g*vec3(.9,-.18,.25)+g*.35*vec3(sin(windT*5.3+position.x*4.1+position.y*2.),sin(windT*6.1+position.z*4.7),cos(windT*4.7+position.y*5.));}`,
  );
}

export function breeze({ far, card, U, rnd }) {
  const strip = new T.PlaneGeometry(1, 1, 90, 1);
  function strokes(list, group, { path, order, fade }) {
    const g = new T.InstancedBufferGeometry();
    g.setIndex(strip.index);
    g.setAttribute("position", strip.attributes.position);
    g.setAttribute("a", new T.InstancedBufferAttribute(new Float32Array(list.flat()), 4));
    g.instanceCount = list.length;
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { t: U.t, fade },
        vertexShader: `attribute vec4 a;uniform float t;varying vec2 v;varying float s,own;vec3 way(float k){${path}}
void main(){float k=position.x+.5,run=a.z;own=a.w;v=vec2(k,position.y*2.);vec3 p=way(k),q=way(k+.004);vec2 d=normalize(q.xy-p.xy+vec2(1e-5,0.));s=k;
p.xy+=vec2(-d.y,d.x)*position.y*(.05+.06*fract(own*7.1))*pow(sin(3.1416*k),.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform float fade,t;varying vec2 v;varying float s,own;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float hair=n(vec2(s*16.+own*31.,v.y*3.2+own*9.));float edge=1.-smoothstep(.55,1.,abs(v.y));
float k=edge*smoothstep(.0,.16,s)*(1.-smoothstep(.72,1.,s))*smoothstep(.22,.62,hair+.22*(1.-abs(s-.5)*2.));gl_FragColor=vec4(.93,.92,.86,k*fade*(.58+.36*fract(own*3.7)));}`,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  }
  // over the water and the roofs: height, depth, speed, own number
  const over = Array.from({ length: 40 }, (_, i) => {
    const low = i % 3 === 0;
    return [
      low ? 0.2 + 1.7 * rnd() : 3 + 9.5 * rnd(),
      i % 5 === 1 ? 7.2 : -7.5 - 14 * rnd(),
      2.2 + 1.8 * rnd(),
      i + rnd(),
    ];
  });
  strokes(over, far, {
    order: 12,
    fade: { value: 1 },
    path: `float id=fract(a.w)*61.+a.w*13.7,x0=mod(t*a.z+id,74.)-40.,span=5.5+5.*fract(id*.37),x=x0+k*span;
float y=a.x+.30*sin(x*.33+id-t*.25)+.12*sin(x*.9+id*2.);float near=exp(-pow((x-.3)/6.5,2.));y+=near*(a.x>6.?1.3*exp(-max(a.x-8.5,0.)*.5):0.);return vec3(x,y,a.y);`,
  });
  // through the living floor and up the core, in the section
  const inside = { value: 0 };
  const through = Array.from({ length: 9 }, (_, i) => [
    3.75 + 0.2 * (i % 5) + 0.12 * rnd(),
    0.05,
    0.075 + 0.02 * rnd(),
    i + rnd(),
  ]);
  const draught = strokes(through, card, {
    order: 19,
    fade: inside,
    path: `float id=a.w*.618,u=fract(t*a.z+id)*1.5-.35+k*.30;u=clamp(u,0.,1.);
float turn=smoothstep(.42,.64,u),X=mix(-8.4,-.95+.16*fract(a.w*5.3),min(1.,u/.55));float Y=a.x+.12*sin(X*1.4+a.w*3.);
Y=mix(Y,9.9,smoothstep(.50,1.,u));X+=smoothstep(.86,1.,u)*2.4+.10*sin(Y*1.6+a.w*4.)*turn;return vec3(X,Y,a.y);`,
  });
  return (shown) => {
    inside.value = shown;
    draught.visible = shown > 0.01;
  };
}
