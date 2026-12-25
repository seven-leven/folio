/**
 * Brush strokes that live. The drawings' fish, corals and footprints were painted with stamp brushes, so here they
 * are strokes again: one tip placed many times along a path, each with its own size, colour and turn. The fish
 * school and the birds flock by the rules in sem5-flock.js; corals sway one by one; footprints
 * land in step. The sea bed they grow on is here too. The tips are the drawings' own brushes, except the fish
 * and bird, redrawn from the painted schools and flock.
 */
import * as T from "three";
import { LEVEL, SWELL } from "./sem5-pontoon.js";
import { flock } from "./sem5-flock.js";

const [FOOT, CORAL] = [0, 2];
const [BIRD, FISH] = [3, 4];
const lin = (hex) => new T.Color(hex);
const REEF = [0x8a6f85, 0x6b5274, 0x86506f, 0x5c4250, 0x5f6a62, 0x7d9670, 0x6e7289, 0x8c5a63].map(lin);

/** The top of the sand across the picture. */
const bed = (x) => -5.72 + 0.34 * Math.sin(x * 0.21 + 0.6) + 0.15 * Math.sin(x * 0.53 + 2) + 0.05 * Math.sin(x * 1.7);
const BED = `float bed(float x){return -5.72+.34*sin(x*.21+.6)+.15*sin(x*.53+2.)+.05*sin(x*1.7);}`;

export function brushes({ far, sea, card, plan, scene, U, tex, night, rnd, hullR, walks, wake }) {
  const tip = tex("brush", false);

  /** Many copies of one tip in one draw. `marks`: at, size, tile, turn, colour, opacity, own number. */
  function stroke(
    marks,
    group,
    { vertex, fragment = "", head = "", above = "", order, cut = false, depth = true, heading = false, uniforms = {} },
  ) {
    const g = new T.InstancedBufferGeometry();
    const flat = new T.PlaneGeometry(1, 1, 5, 5);
    g.setIndex(flat.index);
    g.setAttribute("position", flat.attributes.position);
    g.setAttribute("uv", flat.attributes.uv);
    const fill = (n, f) => new T.InstancedBufferAttribute(new Float32Array(marks.flatMap(f)), n);
    const at = fill(4, (m) => [...m.at, m.turn ?? 0]);
    at.setUsage(T.DynamicDrawUsage);
    g.setAttribute("at", at);
    g.setAttribute(
      "size",
      fill(4, (m) => [...m.size, m.tile, m.own ?? 0]),
    );
    g.setAttribute(
      "paint",
      fill(4, (m) => [m.colour.r, m.colour.g, m.colour.b, m.op ?? 1]),
    );
    const way = new T.InstancedBufferAttribute(new Float32Array(marks.length * 3).fill(1), 3);
    if (heading) {
      way.setUsage(T.DynamicDrawUsage);
      g.setAttribute("way", way);
    }
    g.instanceCount = marks.length;
    const mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: depth,
        side: T.DoubleSide,
        polygonOffset: cut,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -4,
        uniforms: { t: U.t, un: U.n, ud: U.d, night, tip: { value: tip }, wake, ...uniforms },
        vertexShader: `${heading ? "attribute vec3 way;" : ""}attribute vec4 at,size,paint;varying vec2 vU,vT;varying vec4 vP;varying vec3 vW;varying float vO;uniform float t;uniform vec3 wake;${above}
void main(){vU=uv;vP=paint;vO=size.w;vT=vec2(mod(size.z,4.),1.-floor(size.z/4.));vec3 p=vec3(position.xy*size.xy,0.);${vertex}
vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader: `varying vec2 vU,vT;varying vec4 vP;varying vec3 vW;varying float vO;uniform sampler2D tip;uniform vec3 un;uniform float ud,t,night;${head}
void main(){${cut ? "if(dot(vW,un)>ud)discard;" : ""}float k=texture2D(tip,(vT+vU)*vec2(.25,.5)).a*vP.a;vec3 c=vP.rgb;${fragment}if(k<.02)discard;gl_FragColor=vec4(c,k);}`,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return { mesh, at, way };
  }

  // ---- the sea bed: a pale bank behind, and in front the ground cut in section: loose sand, coral
  // rubble, shelly sand, then coral stone, with a pen line between
  const sand = (z, order, far) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(150, 14).translate(0, -10.6, 0),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: !far, // hides what is buried in it
        uniforms: { t: U.t, water: { value: tex("water") } },
        vertexShader:
          "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 p;uniform float t;uniform sampler2D water;${BED}float h(vec2 q){return fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);}
vec3 cell(vec2 p){vec2 i=floor(p),f=fract(p);vec3 r=vec3(8.,8.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+37.));float d=length(g+o-f);if(d<r.x)r=vec3(d,r.x,h(i+g+71.));else if(d<r.y)r.y=d;}return r;}
void main(){float top=${far ? "bed(p.x*.62+21.)+.62" : "bed(p.x)"},d=top-p.y;if(d<0.)discard;float w=fwidth(d);
float a=.36+.13*sin(p.x*.47+1.)+.05*sin(p.x*1.9),b2=a+.36+.10*sin(p.x*.31+4.)+.04*sin(p.x*2.3),e=b2+.30+.10*sin(p.x*.39+2.)+.05*sin(p.x*1.4);
vec3 c=vec3(.60,.53,.40)*(1.-.10*smoothstep(.55,1.,sin((d*15.+.5*sin(p.x*1.1)+.35*sin(p.x*2.7+1.)))));${
          far
            ? ""
            : `
vec3 v=cell(vec2(p.x*7.+.6*sin(d*5.),d*10.)); // broken coral, washed in
float bit=.20+.26*fract(v.z*7.3);vec3 rubble=mix(vec3(.43,.385,.32),mix(vec3(.68,.63,.54),vec3(.57,.45,.42),step(.8,v.z)),1.-smoothstep(bit-.05,bit+.03,v.x));rubble*=1.-.45*(1.-smoothstep(0.,.05,abs(v.x-bit-.02)));
vec3 shell=vec3(.53,.485,.40)*(1.-.16*smoothstep(.5,1.,sin(d*30.+1.2*sin(p.x*.9)+.6*sin(p.x*2.1))));shell+=.17*step(.978,h(p*vec2(11.,19.)+7.));
vec3 q=cell(vec2(p.x*1.25+.3*sin(d*2.),d*1.7)),pore=cell(p*7.5); // old reef, turned to stone
vec3 stone=vec3(.40,.385,.36)*(.88+.26*q.z);stone*=1.-.42*(1.-smoothstep(.02,.07,q.y-q.x));stone*=1.-.34*(1.-smoothstep(.10,.20,pore.x))*step(.45,pore.z);
stone*=1.-.13*smoothstep(.75,1.,sin((p.x+p.y)*21.))*step(.5,q.z);
c=mix(c,rubble,smoothstep(a-w,a+w,d));c=mix(c,shell,smoothstep(b2-w,b2+w,d));c=mix(c,stone,smoothstep(e-w,e+w,d));
float pen=min(min(abs(d-a),abs(d-b2)),abs(d-e));c*=1.-.55*(1.-smoothstep(w*.6+.004,w*1.4+.012,pen));c*=mix(vec3(1.),vec3(.62,.70,.80),smoothstep(1.4,4.5,d));`
        }
c*=.93+.12*h(p*24.)-.14*step(.965,h(p*17.+3.))*step(d,a);
float light=texture2D(water,vec2(p.x*.09+t*.006,d*.16-t*.004)).g;c+=.30*smoothstep(.42,.75,light)*exp(-d*1.1)*vec3(.8,.9,.85);
c=mix(vec3(.72,.67,.54),c,smoothstep(0.,w*1.5+.035,d));${far ? "c=mix(c,vec3(.17,.27,.38),.62);" : ""}
gl_FragColor=vec4(c,smoothstep(0.,w,d)*${far ? ".8" : "1."});}`,
      }),
    );
    m.position.z = z;
    m.renderOrder = order;
    return m;
  };
  const floor = new T.Group();
  sea.add(floor);
  floor.add(sand(0.012, 9, true), sand(0.02, 9.4, false));

  // ---- corals along it, in clumps with sand between, swaying, and leaning away as the shark goes by
  const sway = `float up=position.y+.5;float s=sin(at.w),q=cos(at.w);p.y+=.5*size.y;
float g=.055*sin(t*.85+at.x*.5+size.w)+.03*sin(t*1.9+size.w*3.);p.x+=up*up*size.y*g;
vec2 o=(at.xy+vec2(0.,size.y*.5))-wake.xy;float away=exp(-dot(o,o)*.30-wake.z*wake.z*.4);p.x+=up*up*size.y*.30*away*sign(o.x);
p=vec3(at.x+p.x*q-p.y*s,at.y+p.x*s+p.y*q,at.z);`;
  const reef = [];
  for (const [n, low, high, sink, pale] of [
    [58, 1.3, 2.5, 0.05, 0.42],
    [86, 0.6, 1.5, 0.45, 0],
  ])
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.8 * rnd()) / n - 0.5) * 74;
      const thick = 0.5 + 0.5 * Math.sin(x * 0.55 + 1.2) * Math.sin(x * 0.23 + (pale ? 2 : 0.4));
      const roll = [rnd(), rnd(), rnd(), rnd()];
      if (roll[0] > 0.25 + thick) continue;
      const h = (low + (high - low) * roll[1] ** 1.6) * (0.65 + 0.5 * thick);
      reef.push({
        at: [x, bed(x) - sink * roll[2] - 0.08, 0.03 + reef.length * 0.0001],
        size: [h * 1.45 * (roll[3] > 0.5 ? 1 : -1), h * 1.45], // the tip fills two thirds of its square
        tile: CORAL,
        turn: (roll[2] - 0.5) * 0.35,
        colour: REEF[Math.floor(roll[3] * 7.99)].clone().lerp(lin(0x5f7f98), pale),
        op: pale ? 0.75 : 0.93,
        own: roll[1] * 6.3,
      });
    }
  stroke(reef, floor, { vertex: sway, order: 10 });
  // and the stroke of coral that hugs the hull where it is cut
  const skirt = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const y = -1.5 - 1.42 * (i / 12) ** 0.62;
      const [x, x2] = [hullR(y), hullR(Math.min(-0.1, y + 0.12))];
      const turn = Math.atan2(-side * 0.12, x - x2); // square to the hull
      const h = 0.34 + 0.4 * rnd();
      skirt.push({
        at: [side * (x - 0.04), y, 0.02],
        size: [h * 1.45, h * 1.45],
        tile: CORAL,
        turn: turn + (rnd() - 0.5) * 0.4,
        colour: REEF[(i * 5 + (side > 0 ? 2 : 0)) % 8],
        op: 0.9,
        own: rnd() * 6.3,
      });
    }
  const onHull = { value: 0 };
  stroke(skirt, card, {
    vertex: sway,
    order: 6.5,
    head: "uniform float on;",
    fragment: "k*=on;",
    uniforms: { on: onHull },
  }); // drawn with the section

  // ---- schools and the flock: boids, each drawn along its own heading, so a turn shows as a turn
  const AHEAD = "vec3 f=normalize(way),up=normalize(vec3(0.,1.,0.)-f*f.y+vec3(0.,1e-3,0.)),side=cross(f,up);";
  let lift = 0;
  const schools = [
    {
      n: 74,
      gap: 0.4,
      cruise: 0.85,
      size: 0.27,
      round: { x: -7.2, y: -3.9, z: -0.9, a: 5.4, b: 1.5, rise: 0.45, from: 2.2 },
    },
    {
      n: 62,
      gap: 0.38,
      cruise: 0.8,
      way: -1,
      size: 0.25,
      round: { x: 7.6, y: -3.7, z: -0.9, a: 4.8, b: 1.5, rise: 0.5, from: 0.9 },
    },
    {
      n: 40,
      gap: 0.36,
      cruise: 0.7,
      size: 0.23,
      round: { x: 0.5, y: -4.7, z: -2.2, a: 11, b: 1.2, rise: 0.2, from: 4.4 },
    },
  ];
  const fish = schools.flatMap((s) =>
    Array.from({ length: s.n }, () => ({
      at: [0, 0, 0],
      size: Array(2).fill(s.size * (0.88 + 0.24 * rnd())),
      tile: FISH + Math.floor(rnd() * 3.99),
      colour: lin(0xf3efe2),
      op: 0.94,
      own: rnd() * 6.3,
    })),
  );
  const swim = stroke(fish, sea, {
    order: 11,
    heading: true,
    // the tail beats, faster when it hurries; those further back are paler
    vertex: `${AHEAD}float back=.5-position.x,beat=sin(t*(8.+size.w*.4)+size.w*5.-back*2.6)*back*back;
p=at.xyz+f*p.x+up*(p.y+size.y*.07*beat)+side*size.y*.32*beat;float deep=smoothstep(.4,-3.2,at.z);vP.rgb=mix(vP.rgb,vec3(.42,.55,.66),deep*.75);vP.a*=1.-.3*deep;`,
  });
  const school = flock(schools, rnd, (q, dt) => {
    // under the hull they stay below it, and nobody swims into the sand
    const x = Math.abs(q.x);
    const top = -3.4 + 1.8 * T.MathUtils.smoothstep(x, 5.8, 8.6) + lift * 0.2;
    const low = bed(q.x) + 0.28 + lift * 0.17;
    if (q.y > top - 0.25) q.vy -= (q.y - top + 0.25) * 14 * dt;
    if (q.y < low + 0.25) q.vy += (low + 0.25 - q.y) * 14 * dt;
    q.y = Math.max(low, Math.min(top, q.y));
    q.z = Math.max(-4, Math.min(0.9, q.z));
  });
  const flocks = [
    { n: 38, gap: 1.35, cruise: 2.8, size: 1.15, round: { x: -2, y: 12, z: -17, a: 15, b: 5, rise: 1, from: 2.3 } },
  ];
  const birds = Array.from({ length: flocks[0].n }, () => ({
    at: [0, 0, 0],
    size: Array(2).fill(flocks[0].size * (0.85 + 0.3 * rnd())),
    tile: BIRD,
    colour: lin(0xf6f3e8),
    op: 0.95,
    own: rnd() * 6.3,
  }));
  const fly = stroke(birds, far, {
    order: 5,
    heading: true,
    // wings beat in bursts with a glide between, up past the back and down past the belly
    vertex: `${AHEAD}float glide=smoothstep(-.35,.25,sin(t*.7+size.w*1.7)),beat=mix(.80,.12+.88*sin(t*(9.+size.w*.35)+size.w*4.),glide);
float wing=max(position.y-.06,0.)*size.y;p.y+=wing*(beat-1.);p=at.xyz+f*p.x+up*p.y+side*wing*(1.-abs(beat))*.5;`,
  });
  const soar = flock(flocks, rnd);

  // ---- footprints: a few people walking, each print landing in turn and fading behind them
  const prints = { deck: [], path: [] };
  const lengths = [];
  function walker(curve, into, y, { pace = 0.6, wide = 0.1, colour = 0xf6efdf } = {}) {
    const long = curve.getLength();
    const n = Math.floor(long / pace);
    const who = lengths.push(long) - 1;
    for (let i = 0; i < n; i++) {
      const p = curve.getPointAt(i / n);
      const d = curve.getTangentAt(i / n);
      const s = i % 2 ? 1 : -1;
      into.push({
        at: [p.x - d.z * wide * s, y ?? p.y, p.z + d.x * wide * s],
        turn: Math.atan2(-d.x, -d.z),
        size: [0.31, 0.31],
        tile: FOOT + (i % 2),
        colour: lin(colour),
        own: who + i / n,
      });
    }
  }
  const round = (r, from, to, squash = 1) =>
    new T.CatmullRomCurve3(
      Array.from({ length: 24 }, (_, i) => {
        const a = from + ((to - from) * i) / 23;
        const R = r + 0.16 * Math.sin(i * 1.3);
        return new T.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R * squash);
      }),
    );
  walker(round(5.45, 0.4, 5.6), prints.deck, 0.03);
  walker(round(4.75, 6.4, 2.6), prints.deck, 0.03);
  walker(round(1.5, 0.2, 5.9), prints.deck, 0.03);
  walker(round(1.75, 6, 0.4), prints.deck, 2.96);
  walker(round(1.3, 0.3, 5.8), prints.deck, 6.03);
  for (const c of walks) {
    walker(c, prints.path, LEVEL + 0.03, { wide: 0.12 });
    walker(
      new T.CatmullRomCurve3(
        c.points.map((p, i) => p.clone().add(new T.Vector3(0.45 * Math.sin(i * 2), 0, 0.4))).reverse(),
      ),
      prints.path,
      LEVEL + 0.03,
      { wide: 0.12 },
    ); // prettier-ignore
  }
  const step = {
    head: `uniform float len[${lengths.length}];`,
    cut: true,
    order: 3,
    vertex: `float s=sin(at.w),q=cos(at.w);p=vec3(at.x+p.x*q-p.y*s,at.y,at.z-p.x*s-p.y*q);`,
    fragment: `float who=floor(vO),far=len[int(who)],age=mod(t*.85+who*7.3-fract(vO)*far,far)/.85;
k*=smoothstep(0.,.07,age)*(1.-smoothstep(3.2,8.5,age))*.8;`,
    uniforms: { len: { value: lengths } },
  };
  for (const [marks, group] of [
    [prints.deck, plan],
    [prints.path, scene],
  ]) {
    // those on the paths ride with them
    const rides = { ...step, above: SWELL, vertex: `${step.vertex}p.y+=swell(at.xz);` };
    stroke(marks, group, group === scene ? rides : step);
  }

  /** Once a frame: time, the step, how far the cut is in front of the middle, how much of the section shows, the tide. */
  return (t, dt, deep, shown, tide) => {
    floor.position.y = -tide + deep * 0.17;
    onHull.value = shown;
    lift = deep;
    school(t, dt, swim.at, swim.way, wake.value);
    soar(t, dt, fly.at, fly.way);
  };
}
