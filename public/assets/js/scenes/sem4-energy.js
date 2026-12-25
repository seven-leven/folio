/**
 * Semester 4's power. By day the panels feed the inverter, and it runs the house and fills the battery;
 * after dark the battery runs the house. Wires are drawn thin, with dashes moving the way the power goes.
 */
import { CEILING } from "./sem4-roof.js";
import * as T from "three";

export const TURN = Math.atan(0.31); // the new roof's slant on plan
/** A point on the new roof: across it, along it, and its height. */
export const onRoof = (u, v, h) => [
  -4.72 + u * Math.cos(TURN) + v * Math.sin(TURN),
  h,
  -4 - u * Math.sin(TURN) + v * Math.cos(TURN),
];
export const PANELS = Array.from({ length: 10 }, (_, n) => {
  const [i, j] = [n >> 1, n % 2];
  return { u: j * 2.45, v: i * 2.3 + j * 0.35, w: 1.95, d: 1.7, right: j };
});

/** A panel's cells catch the sun one after another. Goes on a MeshBasicMaterial. */
export function sunlit(material, n, { t, night }) {
  material.onBeforeCompile = (o) => {
    Object.assign(o.uniforms, { t, night, which: { value: n } });
    o.vertexShader = `varying vec2 vC;varying float vTop;\n${o.vertexShader}`.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvC=uv;vTop=normal.y;",
    );
    o.fragmentShader = `varying vec2 vC;varying float vTop;uniform float t,night,which;\n${o.fragmentShader}`.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
{vec2 c=floor(vC*vec2(4.,7.)),f=fract(vC*vec2(4.,7.));float p=fract(t*.22-(c.x+c.y)/13.-which*.17);
float on=smoothstep(0.,.10,p)*(1.-smoothstep(.12,.75,p)),day=1.-night,top=step(.5,vTop);
float shine=1.-smoothstep(.0,.9,length(f-vec2(.35,.65)));
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.78,.86,.97),vec3(1.,.76,.33),on*(.72+.28*shine)),day*(top*.95+(1.-top)*.6*(.5+.5*sin(t*1.6-which))));}`,
    );
  };
  return material;
}

/** Wires with power moving along them. `lines` are lists of points; `way` is +1 to run from first to last. */
function wire(lines, way, width, { strip, uniforms, pens, clip }) {
  const from = [];
  const s = [];
  for (const line of lines) {
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      from.push(...a, ...b);
      s.push(run, run + long);
      run += long;
    }
  }
  const g = new T.InstancedBufferGeometry();
  g.setIndex(strip.index);
  g.setAttribute("position", strip.attributes.position);
  const both = new T.InstancedInterleavedBuffer(new Float32Array(from), 6);
  g.setAttribute("from", new T.InterleavedBufferAttribute(both, 3, 0));
  g.setAttribute("to", new T.InterleavedBufferAttribute(both, 3, 3));
  g.setAttribute("run", new T.InstancedBufferAttribute(new Float32Array(s), 2));
  g.instanceCount = s.length / 2;
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      ...uniforms,
      way,
      opacity: { value: 1 },
      wide: { value: width },
      dash: { value: new T.Vector2() },
      cutZ: clip,
    },
    vertexShader: `attribute vec3 from,to;attribute vec2 run;uniform vec2 screen;uniform float wide;varying float z,s,side;
void main(){float k=position.x+.5;vec3 w=mix(from,to,k);z=(modelMatrix*vec4(w,1.)).z;s=mix(run.x,run.y,k);side=position.y*2.;mat4 M=projectionMatrix*modelViewMatrix;vec4 a=M*vec4(from,1.),b=M*vec4(to,1.),c=mix(a,b,k);
vec2 d=(b.xy/b.w-a.xy/a.w)*screen;d=length(d)>1e-4?normalize(d):vec2(1.,0.);c.xy+=(vec2(-d.y,d.x)*position.y+d*(k*2.-1.)*.3)*wide/screen*c.w;c.z-=.00006*c.w;gl_Position=c;}`,
    fragmentShader: `uniform float opacity,cutZ,t,way;varying float z,s,side;
void main(){if(z>cutZ+.002)discard;float on=smoothstep(.05,.35,abs(way)),p=fract(s/.42-sign(way)*t*1.5);
float dash=smoothstep(0.,.08,p)*(1.-smoothstep(.50,.58,p))*on,x=abs(side);
vec4 c=vec4(.31,.40,.40,(1.-smoothstep(.22,.40,x))*.9);c=mix(c,vec4(.97,.64,.13,1.),dash*(1.-smoothstep(.78,1.,x)));gl_FragColor=vec4(c.rgb,c.a*opacity);}`,
  });
  pens.push({ m, width, dash: 0 });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  return mesh;
}

/** Draws it all; returns what to call once a frame with the seconds since the last. */
export function power({ scene, put, strip, screen, pens, cutZ, t, night }) {
  const uniforms = { screen, t };
  const [sun, store, house] = [{ value: 1 }, { value: 1 }, { value: 1 }]; // which way each part runs
  const wires = (lines, way, width, clip) => wire(lines, way, width, { strip, uniforms, pens, clip });

  // on the roof: each panel to the run between the rows, then across and in under the edge
  const y = 8.09;
  const MID = 2.2;
  const IN = 6.6;
  const roof = PANELS.map(({ u, v, w, d, right }) =>
    [
      [right ? u : u + w, v + d / 2],
      [MID, v + d / 2],
      [MID, IN],
      [-0.32, IN],
      [-0.32, IN, 7.75],
    ] // prettier-ignore
      .map(([a, b, h]) => onRoof(a, b, h ?? y)),
  );
  // taps are drawn whole, the shared run only once
  const longest = [roof[0], roof[9]];
  const taps = roof.slice(1, 9).map((line) => line.slice(0, 2));
  const top = wires([...longest, ...taps], sun, 5, cutZ);
  top.renderOrder = 3.2;
  scene.add(top);

  // in the section, in metres on the cut
  const [X, Y] = [-3.12, 7.08]; // the inverter over the battery, on the wall under the roof
  const OUT = -0.5; // the box hangs on the balcony wall, a little behind the cut
  const flat = (...pts) => pts.map(([a, b, c = 0]) => [a, b, c]);
  const open = { value: 400 };
  const inn = [X, Y + 0.41, OUT];
  const down = [0.35, -0.65, -1.95].map((x) => flat([x, 8.02], [x, 7.66], [-2.6, 7.66], [X, 7.66, OUT], inn));
  put(wires([down[0], ...down.slice(1).map((l) => l.slice(0, 2))], sun, 5, open), 0.035, 8, 1);
  put(wires([flat([X, Y + 0.19, OUT], [X, Y + 0.13, OUT])], store, 5, open), 0.036, 8, 1);
  const out = [X + 0.15, Y + 0.3, OUT];
  const side = [X - 0.15, Y + 0.3, OUT];
  const RAIL = 7.55;
  const HALL = 2.985;
  put(
    wires(
      [
        // the guest room: two lamps and the fan
        flat(out, [X + 0.24, Y + 0.3, OUT], [X + 0.24, RAIL, OUT], [-2.55, RAIL], [0.12, RAIL], [0.12, 7.5]),
        flat([-0.82, RAIL], [-0.82, 7.46]),
        flat([-1.75, RAIL], [-1.75, 7.5]),
        // down the outside to the family's house, and its lamps
        flat(
          side,
          [-3.46, Y + 0.3, OUT],
          [-3.46, 3.9, OUT],
          [-3.46, 3.9],
          [-3.46, HALL],
          [-10, HALL],
          [-10, HALL - 0.05],
        ),
        ...[-6.9, -7.8].map((x) => flat([x, HALL], [x, HALL - 0.05])),
        flat([-4.24, HALL], [-4.24, CEILING - 0.02]), // down through the toilet's ceiling
      ],
      house,
      5,
      open,
    ),
    0.035,
    8,
    1,
  );
  const level = { value: 0.35 };
  const box = put(
    new T.Mesh(
      new T.PlaneGeometry(0.5, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t, level, store, opacity: { value: 0 } },
        vertexShader:
          "varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 q;uniform float t,level,store,opacity;
float box(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){float w=fwidth(q.x);vec3 ink=vec3(.31,.40,.40);vec4 c=vec4(0.);
for(int i=0;i<4;i++){float d=i==0?box(q-vec2(0.,.30),vec2(.15,.11),.02):i==1?box(q-vec2(0.,-.17),vec2(.2,.28),.025):box(q-vec2(i==2?-.1:.1,.122),vec2(.035,.02),.005);
c=mix(c,vec4(.98,.985,.98,1.),1.-smoothstep(0.,w,d));c=mix(c,vec4(ink,1.),1.-smoothstep(w*.6,w*1.6,abs(d)));}
vec2 v=q-vec2(0.,.30);if(abs(v.x)<.09)c=mix(c,vec4(ink,1.),1.-smoothstep(w*.5,w*1.5,abs(v.y-.035*sin(v.x*35.))));
float s=(q.y+.40)/.092,n=floor(s);if(n>=0.&&n<5.){float d=box(vec2(q.x,(fract(s)-.5)*.092),vec2(.155,.035),.01);
float full=clamp(level*5.-n,0.,1.);if(full>0.&&full<1.)full*=.55+.45*sin(t*4.);
c=mix(c,vec4(mix(vec3(.90,.92,.92),vec3(.97,.66,.16),full),1.),1.-smoothstep(0.,w,d));}
gl_FragColor=vec4(c.rgb,c.a*opacity);}`,
      }),
    ),
    OUT - 0.002,
    7.5,
    1,
  );
  box.position.x = X;
  box.position.y = Y;
  let set = false;
  return (dt) => {
    const dark = night.value;
    if (!set) level.value = dark > 0.5 ? 0.92 : 0.35;
    set = true;
    sun.value = 1 - T.MathUtils.smoothstep(dark, 0.1, 0.6);
    store.value = 1 - 2 * T.MathUtils.smoothstep(dark, 0.2, 0.8);
    level.value = T.MathUtils.clamp(level.value + dt * (dark > 0.5 ? -0.018 : 0.035), 0.15, 0.97);
  };
}
