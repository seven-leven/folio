/**
 * Semester 4's homestay as its own drawings: the axonometric from outside (new house in red, the family's
 * house in green dashes, daily life in blue), and the 1:40 section when it is sliced. The model, its edges,
 * the people, trees and hand-drawn details all come from the project's files.
 * Metres; x runs from the family's house to the garden, y up, z towards the reader of the section.
 */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  bicycle,
  bunting,
  butterfly,
  curtain,
  floorAndFootings,
  kite,
  palm,
  pipe,
  plotOutline,
  plotSides,
  prism,
  roots,
  scooter,
  screenDoor,
  sky,
  soil,
  vane,
  washing,
} from "./sem4-extras.js";
import { buggy } from "./sem4-buggy.js";
import { courtyard } from "./sem4-garden.js";
import { onRoof, PANELS, power, sunlit, TURN as SLANT } from "./sem4-energy.js";
import { planting } from "./sem4-hedge.js";
import { afterDark } from "./sem4-night.js";
import { garland, leaves, planter, rooms, vine } from "./sem4-rooms.js";
import { houseRoof } from "./sem4-roof.js";
import { neighbours, street } from "./sem4-street.js";
import { leaning, loadPack, reduceMotion, run } from "./stage.js";

const CUT = 1.6; // where the 1:40 section is cut
const WHOLE = 9; // the cut plane when nothing is cut
const FLOOR = 4.52; // the guests' floor
const DECK = 0.47;
// The section sheet (9260 x 6438 px) placed on the model by its roof edge and eaves
const SHEET = { x: -8.13, y: 8.236, w: 13.43, h: 9.335 };
// A point on board 19's section, in metres
const at19 = (x, y) => [(x - 296) / 134.8 - 5.53, 8.01 - (y - 220) / 134.8];

export async function start({ stage, slider, say, label, tilt, note, night }) {
  T.ColorManagement.enabled = false; // flat printed colours, mixed as they are written
  const pack = await loadPack(new URL("../../projects/sem4/scene.pack", import.meta.url), say);
  const tex = (name) => {
    const t = pack.tex(name, false);
    t.colorSpace = T.NoColorSpace;
    return t;
  };
  const r = new T.WebGLRenderer({ antialias: false });
  r.outputColorSpace = T.LinearSRGBColorSpace;
  r.localClippingEnabled = true;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  r.shadowMap.autoUpdate = false;
  r.domElement.className = "model-viewer__canvas";
  r.domElement.setAttribute("role", "img");
  r.domElement.setAttribute("aria-label", label);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(18, 1, 10, 220);
  const ctl = new OrbitControls(cam, r.domElement);
  ctl.enableDamping = true;
  ctl.enablePan = false;
  ctl.minPolarAngle = 0.5;
  ctl.maxPolarAngle = 1.57;

  const plane = new T.Plane(new T.Vector3(0, 0, -1), WHOLE);
  const clip = [plane];
  const E = { value: 0 }; // 0 the axonometric, 1 the section
  const time = { value: 0 };
  const N = { value: night?.getAttribute("aria-pressed") === "true" ? 1 : 0 }; // 0 by day, 1 at night
  const dusk = afterDark();
  const cutZ = { value: 400 };
  const shape = { value: 0 }; // 1 while the outline's shape is drawn
  const inks = []; // [colour, outside, sliced]
  const ink = (a, b) => {
    const c = new T.Color(a);
    inks.push([c, new T.Color(a), new T.Color(b)]);
    return c;
  };
  const paper = ink(0xfbf6ec, 0xfafafa);
  const teal = 0x4f6765;

  scene.add(new T.HemisphereLight(0xffffff, 0xd8d8d8, 2.15));
  const sun = new T.DirectionalLight(0xffffff, 1.5);
  sun.position.set(16, 26, 13);
  sun.target.position.set(2, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 70 });
  scene.add(sun, sun.target);

  // ---- surfaces: paper outside; in the section each wears its own tint, and shows a cut face
  // kind: [tint outside, tint in section, cut colour, cut pattern (0 plain, 1 speckled, 2 hatched), bricks]
  const KIND = {
    concrete: [0xfbf6ec, 0xc9c8ca, 0xbdbcbe, 1, 0],
    footing: [0xfbf6ec, 0xc4c3c5, 0xb8b7b9, 1, 0],
    wall: [0xfbf6ec, 0xf1f3f3, 0x4f6765, 2, 1],
    frame: [0xfbf6ec, 0xf0ddd5, 0x4f6765, 0, 0],
    deck: [0xf7f1e4, 0xf0ddd5, 0xf0d9cf, 0, 0],
    misc: [0xfbf6ec, 0xf0f2f2, 0x4f6765, 0, 0],
    rail: [0xfdf4ea, 0xf8eae6, 0x4f6765, 0, 0],
    stair: [0xfbf6ec, 0xeceeee, 0xbdbcbe, 1, 0],
    boundary: [0xfbf6ec, 0xf6efec, 0x4f6765, 2, 2],
    plastic: [0xb9bfbd, 0x7f8b8b, 0x2f4042, 0, 0],
    cloth: [0xfbf6ec, 0xf3e3dc, 0x8f7f7a, 0, 0],
    paver: [0xf4f0e6, 0xe9e4dc, 0xa9aba6, 0, 0],
    timber: [0xf9efe0, 0xf0ddd5, 0xcf9d88, 0, 0],
    metal: [0xfdf6ea, 0xb9cccd, 0x4f6765, 0, 0],
    exwall: [0xf6f7ef, 0xf4f5f5, 0x4f6765, 2, 1],
    exroof: [0xf6f7ef, 0xe4e7e7, 0x4f6765, 0, 3],
    exshower: [0xf6f7ef, 0xeceeee, 0x4f6765, 0, 0],
    extruss: [0xf6f7ef, 0xf6e6e0, 0xe2bda9, 0, 0],
    ceiling: [0xf6f7ef, 0xfafafa, 0x4f6765, 0, 0],
  };
  const NOISE = `float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float grit(vec2 p){vec2 c=floor(p),f=fract(p);float d=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(i,j),h=vec2(hash(c+o),hash(c+o+7.3));float s=.10+.22*hash(c+o+3.1);d=min(d,length((f-o-h)*vec2(1.,1.5))/s);}return 1.-smoothstep(.85,1.15,d);}`;
  // corrugated sheets: ribs down the slope, a shadow under each lap, a little rust at the ends
  const CORRUGATED = `if(abs(vN.y)>.3){bool side=abs(vN.x)>abs(vN.z);float a=side?vW.z:vW.x,b=side?vW.x:vW.z;
float s=a/.15,w=fwidth(s),wave=sin(s*6.2832),k=mix(.55,1.,e);c*=1.+.075*k*wave*(1.-smoothstep(.35,.9,w));
c=mix(c,vec3(.36,.47,.47),.5*k*(1.-smoothstep(.03,.03+w*1.4,abs(fract(s+.25)-.5)))*(1.-smoothstep(.3,.8,w)));
float lap=b/1.18+.012*wave,f=fract(lap),v=fwidth(lap);c=mix(c,vec3(.36,.47,.47),.75*k*(1.-smoothstep(.006,.006+v*1.5,min(f,1.-f))));
c*=1.-.10*k*(1.-smoothstep(0.,.10,f));float n=hash(floor(vec2(a/.75,lap)));c*=1.-.045*k*n;
c=mix(c,vec3(.86,.72,.66),.30*k*step(.62,n)*smoothstep(.55,1.,f)*(.6+.4*wave));}`;
  function skin(kind, old) {
    const [a, b, cut, pattern, bricks] = KIND[kind];
    const m = new T.MeshLambertMaterial({
      color: 0xffffff,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      clippingPlanes: clip,
      polygonOffset: true,
      polygonOffsetFactor: 1.2,
      polygonOffsetUnits: 2,
      transparent: Boolean(old),
    });
    m.customProgramCacheKey = () => `sem4-${kind}`; // each kind is its own program
    m.onBeforeCompile = (o) => {
      Object.assign(o.uniforms, {
        e: E,
        shape,
        cutZ,
        ca: { value: new T.Color(a) },
        cb: { value: new T.Color(b) },
        cc: { value: new T.Color(cut) },
      });
      o.vertexShader = o.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW,vN;centroid varying float vZ;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=position;vN=normal;vZ=position.z;");
      o.fragmentShader = o.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>\nvarying vec3 vW,vN;centroid varying float vZ;uniform float e,shape,cutZ;uniform vec3 ca,cb,cc;${NOISE}`,
        )
        .replace(
          "#include <opaque_fragment>",
          `#include <opaque_fragment>
if(vZ>cutZ)discard;${kind === "deck" ? "if(e>.6&&vW.x<-2.1||vW.x>-2.17&&vW.y>.28&&vW.y<.48&&vW.z>-4.37)discard;" : ""}
float l=clamp(dot(gl_FragColor.rgb,vec3(.3333)),0.,1.);
vec3 c=mix(ca,cb,e);
vec2 q=abs(vN.z)>.6?vW.xy:abs(vN.x)>.6?vW.zy:vW.xz;
${pattern === 1 ? "c-=.16*e*grit(q*6.)+.10*e*grit(q*11.+4.);" : ""}
${bricks === 1 ? "if(abs(vN.y)<.5){vec2 k=q/vec2(.42,.2);k.x+=.5*mod(floor(k.y),2.);vec2 f=abs(fract(k)-.5),w=max(fwidth(k),vec2(.001));float j=max(smoothstep(.5-w.x*1.4,.5,f.x),smoothstep(.5-w.y*1.4,.5,f.y));c-=vec3(.10,.07,.07)*j*e;}" : bricks === 2 ? "if(abs(vN.y)<.5&&e>.01){vec2 a=(q+.035*sin(q.yx*6.))*vec2(4.6,6.2),i=floor(a);float f1=9.,f2=9.;vec2 id=i;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=i+vec2(x,y);float r=length(a-g-.14-.72*vec2(hash(g),hash(g+7.7)));if(r<f1){f2=f1;f1=r;id=g;}else f2=min(f2,r);}float w=fwidth(a.x);float patch_=sin(id.x*.55+1.7*sin(id.y*.6))+.6*sin(id.x*.23+id.y*.9)+.9*hash(id+3.);float on=smoothstep(-.25,.35,patch_);c=mix(c,vec3(.995,.98,.97)-.085*hash(id+5.),e*(.35+.65*on));c=mix(c,vec3(.47,.56,.55),e*(.10+.72*on)*(1.-smoothstep(.045,.045+w*1.7,f2-f1)));}" : bricks === 3 ? CORRUGATED : ""}
c=mix(c*mix(vec3(.80,.815,.80),vec3(.84,.86,.865),e),c,smoothstep(.45,1.,l));
if(e>.01&&vW.x<-3.5&&vW.x>-11.4&&vW.y<4.757-.364*max(abs(vW.x+6.85),-2.85-vW.z)&&(vW.y>3.03||vW.x>-5.12&&vW.y>2.36&&vW.z>1.)){ // no daylight gets under the family house's roof
float in_=cutZ-vW.z;c*=mix(vec3(1.),vec3(.65,.70,.735),e*(.28*smoothstep(.02,.12,in_)+.72*smoothstep(.1,1.6,in_)));}
if(e>.02&&!gl_FrontFacing){c=cc;${
            pattern === 1
              ? "c-=.13*grit(vW.xy*7.)+.07*grit(vW.xy*13.+4.);"
              : pattern === 2
                ? "float h=fract((vW.x+vW.y)*9.);c=mix(c,vec3(.93),smoothstep(.36,.42,h)*smoothstep(.64,.58,h)*.75);"
                : ""
          }}
gl_FragColor=vec4(c,${old ? "mix(.42,1.,e)" : kind === "deck" ? "shape" : "1."});`,
        );
    };
    return m;
  }

  // ---- the model, and its edges as pen lines
  const pens = [];
  const screen = { value: new T.Vector2(1, 1) };
  const strip = new T.PlaneGeometry(1, 2); // x from one end to the other, y across the line
  /** Segments (x y z x y z …) as lines of one width on screen, dashed in metres. */
  function pen(points, colour, width, { dash = 0, clipped = true, parent = scene } = {}) {
    const g = new T.InstancedBufferGeometry();
    g.setIndex(strip.index);
    g.setAttribute("position", strip.attributes.position);
    const both = new T.InstancedInterleavedBuffer(new Float32Array(points), 6);
    g.setAttribute("from", new T.InterleavedBufferAttribute(both, 3, 0));
    g.setAttribute("to", new T.InterleavedBufferAttribute(both, 3, 3));
    g.instanceCount = points.length / 6;
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        colour: { value: colour },
        opacity: { value: 1 },
        wide: { value: width },
        dash: { value: new T.Vector2(dash, dash * 0.7) },
        screen,
        cutZ: clipped ? cutZ : { value: 400 },
      },
      vertexShader: `attribute vec3 from,to;uniform vec2 screen;uniform float wide;varying float z,s;
void main(){float k=position.x+.5;vec3 w=mix(from,to,k);z=(modelMatrix*vec4(w,1.)).z;s=k*distance(from,to);mat4 M=projectionMatrix*modelViewMatrix;vec4 a=M*vec4(from,1.),b=M*vec4(to,1.),c=mix(a,b,k);
vec2 d=(b.xy/b.w-a.xy/a.w)*screen;d=length(d)>1e-4?normalize(d):vec2(1.,0.);c.xy+=(vec2(-d.y,d.x)*position.y+d*(k*2.-1.)*.5)*wide/screen*c.w;c.z-=.00002*c.w;gl_Position=c;}`,
      fragmentShader: `uniform vec3 colour;uniform float opacity,cutZ;uniform vec2 dash;varying float z,s;
void main(){if(z>cutZ+.002)discard;if(dash.x>0.&&mod(s,dash.x+dash.y)>dash.x)discard;gl_FragColor=vec4(colour,opacity);}`,
    });
    const line = new T.Mesh(g, m);
    line.frustumCulled = false;
    line.renderOrder = 3;
    parent.add(line);
    pens.push({ m, width, dash });
    return line;
  }
  const red = ink(0xc2473a, teal);
  const redSoft = ink(0xd0695c, 0x7f9391);
  const green = ink(0x5f8a72, teal);
  const blue = ink(0x2f55cc, 0x7f9f9d);
  const blueDark = ink(0x1c3fb8, teal);

  // the toilet's walls stop under the roof's ties, like the walls around them
  const lowered = (list, of) => {
    for (let i = 0; i < list.length; i += 3)
      if (list[i] > -5.3 && list[i] < -3.4 && Math.abs(list[i + 1] - 3.171) < 0.01) list[i + 1] = 3.02;
    // and stand a hair clear of the wall they touch
    for (let i = 0; i < list.length; i += 3)
      if (Math.abs(list[i] + 5.25) < 0.003 && list[i + 2] > 0.9 && list[i + 2] < 1.9) list[i] = -5.24;
    if (of) of.needsUpdate = true;
  };
  lowered(pack.parts.wall.attributes.position.array, pack.parts.wall.attributes.position);
  lowered(pack.lines.wall);
  const oldParts = [];
  for (const [k, g] of Object.entries(pack.parts)) {
    if (!KIND[k] || k === "extruss") continue; // the roof is framed afresh below
    const old = k.startsWith("ex");
    const m = new T.Mesh(g, skin(k, old));
    m.castShadow = !old || k === "exwall";
    m.receiveShadow = true;
    if (old) {
      m.renderOrder = 1;
      oldParts.push(m);
    } else m.layers.enable(1);
    if (k === "footing") m.layers.disable(1);
    scene.add(m);
  }
  let deckPen;
  let innerPen;
  const fine = new Set(["rail", "frame", "glass", "stair"]);
  for (const [k, p] of Object.entries(pack.lines)) {
    if (k === "tank" || k === "extruss") continue;
    if (k.startsWith("ex")) pen(p, green, 1.15, { dash: 0.2 });
    else if (k === "deck") {
      const [inside, outside] = [[], []];
      for (let i = 0; i < p.length; i += 6) {
        // the two ground decks are built up below, piece by piece
        const [x, y, z] = [0, 1, 2].map((k) => (p[i + k] + p[i + 3 + k]) / 2);
        if (x > -2.17 && y > 0.28 && y < 0.48 && z > -4.37) continue;
        (p[i] < -2.1 && p[i + 3] < -2.1 ? inside : outside).push(...p.subarray(i, i + 6));
      }
      deckPen = pen(outside, redSoft, 0.7);
      innerPen = pen(inside, redSoft, 0.7);
    } else pen(p, fine.has(k) ? redSoft : red, fine.has(k) ? 0.75 : 1.1);
  }
  const { frame: timber, ceiling } = houseRoof();
  for (const [kind, { solids }] of [
    ["extruss", timber],
    ["ceiling", ceiling],
  ]) {
    const g = new T.BufferGeometry();
    for (const name of ["position", "normal"])
      g.setAttribute(
        name,
        new T.Float32BufferAttribute(
          solids.flatMap((s) => [...s.attributes[name].array]),
          3,
        ),
      );
    const m = new T.Mesh(g, skin(kind, true));
    m.receiveShadow = true;
    m.renderOrder = 1;
    oldParts.push(m);
    scene.add(m);
  }
  const truss = pen([...timber.lines, ...ceiling.lines], green, 0.7);

  // the print reads the picture's alpha as "may be outlined": what is drawn over the model clears it
  const over = { blending: T.CustomBlending, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
  const flat = (colour, opacity, more = {}) =>
    new T.MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
      clippingPlanes: clip,
      ...more,
    });
  const glass = new T.Mesh(pack.parts.glass, flat(0xbfd4d6, 0.22));
  glass.renderOrder = 2;
  scene.add(glass);
  const tankWet = new T.Color(0xd3e3e4);
  const TANK_AT = [-0.93, 0, 6.43];
  const tank = new T.Group();
  tank.position.set(...TANK_AT);
  scene.add(tank);
  const tankSkin = flat(0xf1ebbd, 1, { transparent: false, depthWrite: true, ...over });
  const tankLines = [];
  {
    const side = [
      [0.92, 0.17],
      [0.92, 2.3],
      [0.86, 2.44],
      [0.62, 2.6],
      [0.3, 2.68],
      [0.3, 2.8],
      [0, 2.82],
    ]; // prettier-ignore
    const body = new T.Mesh(
      new T.LatheGeometry(
        side.map((p) => new T.Vector2(...p)),
        48,
      ),
      tankSkin,
    ); // prettier-ignore
    const plinth = new T.Mesh(
      new T.CylinderGeometry(1.02, 1.02, 0.17, 40).translate(0, 0.085, 0),
      flat(0xeeeae0, 1, { transparent: false, depthWrite: true, ...over }),
    ); // prettier-ignore
    tank.add(body, plinth);
    const ring = (r, y) => {
      for (let i = 0; i < 40; i++)
        for (const k of [i, i + 1]) tankLines.push(r * Math.cos(k * 0.15708), y, r * Math.sin(k * 0.15708));
    };
    for (const [r, y] of [
      [1.025, 0.01],
      [1.025, 0.17],
      [0.925, 0.18],
      ...[0.5, 0.86, 1.22, 1.58, 1.94].flatMap((y) => [
        [0.925, y],
        [0.925, y + 0.05],
      ]),
      [0.925, 2.3],
      [0.865, 2.44],
      [0.62, 2.605],
      [0.305, 2.685],
      [0.305, 2.8],
    ])
      ring(r, y); // prettier-ignore
    // its tap
    tankLines.push(
      0.92,
      0.42,
      0,
      1.12,
      0.42,
      0,
      1.12,
      0.42,
      0,
      1.12,
      0.3,
      0,
      1.04,
      0.5,
      0,
      1.04,
      0.42,
      0,
      0.98,
      0.5,
      0,
      1.1,
      0.5,
      0,
    );
  }
  const outer_ = []; // the two sides of it, wherever they are seen from
  for (const s of [-1, 1])
    for (const [a, b] of [
      [
        [0.925, 0.17],
        [0.925, 2.3],
      ],
      [
        [0.925, 2.3],
        [0.865, 2.44],
      ],
      [
        [0.865, 2.44],
        [0.62, 2.605],
      ],
      [
        [1.025, 0],
        [1.025, 0.17],
      ],
      [
        [0.305, 2.685],
        [0.305, 2.8],
      ],
    ]) // prettier-ignore
      outer_.push(s * a[0], a[1], 0, s * b[0], b[1], 0);

  const air = {
    half_: { value: new T.Vector2() },
    mid: { value: new T.Vector2() },
    t: time,
    e: E,
    dot_: { value: 0.01 },
  };
  scene.add(sky({ ...air, night: N, paper: { value: paper }, ink: { value: ink(0x5f7fcf, 0x6f8b8b) } }));
  // ---- the ground: the garden's stipple inside the coral wall, plain paper beyond it
  const garden = new T.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: clip, transparent: true });
  garden.onBeforeCompile = (o) => {
    Object.assign(o.uniforms, { e: E, t: time, bg: { value: paper } });
    o.vertexShader = o.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
    o.fragmentShader = o.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vW;uniform float e,t;uniform vec3 bg;${NOISE}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`,
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
float l=clamp(dot(gl_FragColor.rgb,vec3(.3333)),0.,1.);vec3 c=bg;vec2 p=vW.xz;
vec2 k=p-vec2(12.3,-3.9);bool in_=p.x>-4.2&&p.x<15.8&&p.y>-7.4&&p.y<7.65&&!(k.x>0.&&k.y<0.&&length(k)>3.5);
if(in_){vec2 g=p*5.5,i=floor(g);float d=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(a,b);float t=hash(i+o)*6.283;vec2 h=i+o+.5+.35*(vec2(hash(i+o+2.),hash(i+o+5.))-.5)-g,u=vec2(cos(t),sin(t));float s=clamp(-dot(h,u),-.34,.34);d=min(d,length(h+u*s));}
float w=fwidth(g.x)+fwidth(g.y);c=mix(c*vec3(.985,.975,.95),vec3(.64,.60,.52),smoothstep(.075+w*.5,.075-w*.2,d)*.62*(1.-.8*e));}
float sh=smoothstep(.55,1.,l);if(in_){float cl=.65*soft(p*.16+vec2(t*.035,t*.012))+.35*soft(p*.41+vec2(t*.05,7.));c*=1.-vec3(.10,.085,.06)*smoothstep(.52,.68,cl)*(1.-e);c=mix(c*vec3(.87,.88,.875),c,sh);gl_FragColor=vec4(c,1.);}else{
vec2 b=vec2(p.x-12.35,-4.-p.y);float dp=length(max(b,0.))+min(max(b.x,b.y),0.)-3.5,w=fwidth(p.x)+fwidth(p.y);vec3 inkc=vec3(.52,.58,.60);
bool far=p.y<-12.05,yard=dp<0.||p.y<-12.95,walk=!yard&&(dp<1.25||far);
if(yard){if(p.y>7.75||p.y<-12.95){c=vec3(.905,.93,.875)-.03*soft(p*1.3);vec2 g=p*2.2,i=floor(g);vec2 h=g-i-.5-.5*(vec2(hash(i),hash(i+3.))-.5);float n=step(.55,hash(i+9.));float tk=min(abs(h.x-.25*h.y)+max(abs(h.y)-.16,0.)*3.,abs(h.x+.5*h.y+.06)+max(abs(h.y)-.12,0.)*3.);c=mix(c,vec3(.45,.60,.50),n*.7*(1.-smoothstep(.02,.02+w*2.,tk)));}else c*=.985;}
else if(walk){c=vec3(.965,.935,.90)-.035*hash(floor(p*vec2(2.5,2.5)));vec2 g=p*2.5;g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);c=mix(c,inkc,.42*max(smoothstep(.5-w*2.,.5,f.x),smoothstep(.5-w*2.,.5,f.y)));}
else{c=vec3(.795,.835,.865)+.045*(soft(p*.9)-.5)+.03*(soft(p*4.)-.5);float s=b.x<0.?p.x:p.y,mid=abs(dp-2.9+.03*sin(s*3.));
float dash=(1.-smoothstep(.06,.06+w,mid))*smoothstep(.0,.03,fract(s*.42))*(1.-smoothstep(.52,.55,fract(s*.42)));
float zebra=b.x<0.&&abs(p.x-10.4)<1.15&&dp>1.5&&dp<4.3?smoothstep(.06,.06+w,abs(fract(p.y*1.45)-.5)-.18):0.;if(abs(p.x-10.4)<1.6&&b.x<0.)dash=0.;
c=mix(c,vec3(.985),max(dash,zebra)*.92);vec2 i=floor(p*3.);float r=length(fract(p*3.)-vec2(hash(i),hash(i+5.)));c=mix(c,inkc,.45*step(.72,hash(i+2.))*(1.-smoothstep(.05,.05+w*3.,r)));}
float kerb=min(min(abs(dp-1.25),abs(dp-1.38)),min(abs(p.y+12.05),abs(p.y+11.92)));if(dp>0.&&!yard)c=mix(c,inkc*.85,.85*(1.-smoothstep(.012,.012+w,kerb)));
float cl=.65*soft(p*.16+vec2(t*.035,t*.012))+.35*soft(p*.41+vec2(t*.05,7.));c*=1.-vec3(.10,.085,.06)*smoothstep(.52,.68,cl);
c=mix(c,bg,e*.8);c=mix(c*vec3(.84,.855,.86),c,sh);gl_FragColor=vec4(c,1.);}`,
      );
  };
  const outline = plotOutline([-14, 21, -19, 11.5], 3);
  const lid = new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2);
  const ground = new T.Mesh(lid, garden);
  ground.position.y = -0.005;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  scene.add(ground);
  const under = new T.Mesh(ground.geometry, new T.MeshBasicMaterial({ colorWrite: false, clippingPlanes: clip }));
  under.position.y = -0.012;
  under.layers.enable(1);
  under.renderOrder = -2;
  scene.add(under);
  const range = { value: new T.Vector2(-14, 21) };
  const grow = { value: 0 };
  const earth = soil({ e: E, cutZ, range, grow });
  earth.renderOrder = -1;
  scene.add(earth);
  const flanks = soil({ e: E, cutZ, range, grow }, plotSides(outline));
  flanks.position.y = -0.005;
  flanks.material.side = T.BackSide; // only the sides that face the reader
  flanks.renderOrder = -1.5; // before the cut face, which covers the sides behind it
  scene.add(flanks);
  const rim = pen(
    outline.flatMap(([x, z], i) => [
      x,
      0,
      z,
      outline[(i + 1) % outline.length][0],
      0,
      outline[(i + 1) % outline.length][1],
    ]),
    red,
    2.2,
  );
  /** Where the block starts and ends, along a cut at z. */
  const across = (z) => {
    const at = [];
    outline.forEach(([x, a], i) => {
      const [u, b] = outline[(i + 1) % outline.length];
      if (a > z !== b > z) at.push(x + ((u - x) * (z - a)) / (b - a));
    });
    return at.length > 1 ? [Math.min(...at), Math.max(...at)] : null;
  };

  // ---- solar panels, two rows of five along the roof
  {
    const L = [];
    const D = [];
    const seg = (to, a, b) => to.push(...a, ...b);
    const y = 8.12;
    const on = (u, v, h = y) => onRoof(u, v, h);
    for (const [n, { u, v, w, d }] of PANELS.entries()) {
      const g = new T.BoxGeometry(w, 0.07, d);
      g.rotateY(SLANT);
      g.translate(...on(u + w / 2, v + d / 2, y - 0.04));
      const m = new T.Mesh(
        g,
        sunlit(
          flat(0xf1f4fb, 1, {
            transparent: false,
            depthWrite: true,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 2,
          }),
          n,
          { t: time, night: N },
        ),
      );
      m.castShadow = true;
      m.layers.enable(1);
      scene.add(m);
      for (let k = 0; k <= 7; k++) seg(k % 7 ? L : D, on(u, v + (d * k) / 7), on(u + w, v + (d * k) / 7));
      for (let k = 0; k <= 4; k++) seg(k % 4 ? L : D, on(u + (w * k) / 4, v), on(u + (w * k) / 4, v + d));
      for (const [a, b] of [
        [0, 0],
        [w, 0],
        [w, d],
        [0, d],
      ])
        seg(D, on(u + a, v + b), on(u + a, v + b, y - 0.08));
    }
    pen(L, blue, 0.9);
    pen(D, blueDark, 1.8);
  }
  // the living room's tiles
  {
    const L = [];
    for (let x = -5.25; x <= -2.2; x += 0.6) L.push(x, 0.19, -7.2, x, 0.19, 1.6);
    for (let z = -7.2; z <= 1.6; z += 0.6) L.push(-5.25, 0.19, z, -2.25, 0.19, z);
    pen(L, blue, 0.6);
  }
  // the buggy's charger by the stair: its sign, cable and charging light
  const charging = flat(0x58c4b4, 1);
  {
    const [x, y, z] = [-0.62, 1.66, -6.12];
    const L = [];
    const stroke = (pts, at = z) =>
      pts.slice(1).forEach((p, i) => {
        L.push(...pts[i], at, ...p, at);
      });
    const oval = (u, v, a, b, from = 0, to = 6.2832) =>
      Array.from({ length: 25 }, (_, i) => {
        const t = from + ((to - from) * i) / 24;
        return [u + a * Math.cos(t), v + b * Math.sin(t)];
      });
    const disc = (radius, u, v, material, at) => {
      const m = new T.Mesh(new T.CircleGeometry(radius, 28), material);
      m.position.set(u, v, at);
      m.renderOrder = 3;
      scene.add(m);
    };
    disc(0.145, x, y, flat(0xfafafa, 1), z - 0.01);
    stroke(oval(x, y, 0.145, 0.145));
    stroke([
      [x + 0.03, y + 0.1],
      [x - 0.055, y - 0.012],
      [x + 0.005, y - 0.008],
      [x - 0.03, y - 0.1],
      [x + 0.055, y + 0.02],
      [x - 0.003, y + 0.016],
      [x + 0.03, y + 0.1],
    ]); // prettier-ignore
    stroke([
      [x + 0.145, y],
      [x + 0.24, y],
    ]); // prettier-ignore
    for (const k of [0, 0.022, 0.045]) stroke(oval(x + 0.02 + k * 0.4, 1.12 - k, 0.105 - k * 0.5, 0.2 - k));
    stroke([
      [x + 0.24, 1.34],
      [x + 0.1, 1.35],
      [x + 0.02, 1.32],
    ]); // prettier-ignore
    stroke([
      [x + 0.1, 0.98],
      [x + 0.13, 0.86],
      [x + 0.1, 0.78],
      [x + 0.13, 0.7],
      [x + 0.17, 0.78],
      [x + 0.13, 0.86],
    ]); // prettier-ignore
    pen(L, blueDark, 1.2);
    disc(0.05, -0.32, 1.66, charging, z + 0.02);
  }
  // ---- the two ground decks: plastic deck blocks set on the ground, bearers in their slots, joists, boards
  {
    const timber = skin("timber", false);
    const plastic = skin("plastic", false);
    const [L, M, B] = [[], [], []];
    const add = (g, material, lines, lit = false) => {
      const m = new T.Mesh(g, material);
      m.castShadow = m.receiveShadow = true;
      if (lit) m.layers.enable(1);
      scene.add(m);
      if (lines) lines.push(...new T.EdgesGeometry(g, 20).attributes.position.array);
    };
    const [TOP, BOARD, JOIST, BEARER] = [0.46, 0.028, 0.14, 0.19];
    const under_ = TOP - BOARD - JOIST;
    const ground_ = under_ - BEARER;
    const board = (corners) =>
      add(
        prism(
          corners.map(([x, z]) => [x, TOP - BOARD, z]),
          [0, BOARD, 0],
        ),
        timber,
        L,
      ); // prettier-ignore
    const joist = (x0, x1, z) =>
      add(new T.BoxGeometry(x1 - x0, JOIST, 0.05).translate((x0 + x1) / 2, under_ + JOIST / 2, z), timber, M); // prettier-ignore
    // one block: a wide foot, ribbed sloping sides, and four lugs that leave a cross-shaped slot
    const deckBlock = (x, z) => {
      const [foot, top, h] = [0.15, 0.11, ground_ - 0.004];
      const body = new T.CylinderGeometry(top * Math.SQRT2, foot * Math.SQRT2, h - 0.018, 4, 1).rotateY(Math.PI / 4);
      add(body.translate(x, 0.018 + (h - 0.018) / 2, z), plastic, B);
      add(new T.BoxGeometry(0.33, 0.018, 0.33).translate(x, 0.009, z), plastic, B);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          add(new T.BoxGeometry(0.052, 0.045, 0.052).translate(x + a * 0.079, h + 0.0225, z + b * 0.079), plastic, B);
      for (const k of [-0.6, -0.2, 0.2, 0.6])
        for (const q of [-1, 1]) {
          const [u, v, lo] = [foot * 1.01, top * 1.01, 0.018];
          B.push(x + k * u, lo, z + q * u, x + k * v, h, z + q * v, x + q * u, lo, z + k * u, x + q * v, h, z + k * v);
        }
    };
    const bearer = ([x0, z0], [x1, z1], blocks) => {
      const w = 0.045;
      add(
        prism(
          [
            [x0 - w, ground_, z0],
            [x0 + w, ground_, z0],
            [x1 + w, ground_, z1],
            [x1 - w, ground_, z1],
          ],
          [0, BEARER, 0],
        ),
        timber,
        M,
      ); // prettier-ignore
      for (const k of blocks) {
        const [x, z] = [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k];
        deckBlock(x, z);
      }
    };
    // by the garden: boards run away from the section; the far corner is left clear for the water tank
    const TANK = 0.1;
    for (let x = -2.14; x < 1.3; x += 0.12) {
      const to = x + 0.1 < TANK ? 5.42 : 7.37;
      board([
        [x, 1],
        [x + 0.1, 1],
        [x + 0.1, to],
        [x, to],
      ]); // prettier-ignore
    }
    for (let z = 1.04; z < 7.4; z += 0.45) joist(z > 5.4 ? 0.14 : -2.12, 1.3, z);
    joist(-2.12, 0.14, 5.38);
    bearer([-1.9, 1.02], [-1.9, 5.4], [0.05, 0.36, 0.67, 0.97]);
    bearer([-0.4, 1.02], [-0.4, 5.4], [0.05, 0.36, 0.67, 0.97]);
    bearer([1.1, 1.02], [1.1, 7.35], [0.034, 0.25, 0.5, 0.75, 0.97]);
    // by the stair: straight boards, then skewed to the new building's slant
    for (let x = -2.14; x < 0.6; x += 0.12)
      board([
        [x, -4.35],
        [x + 0.1, -4.35],
        [x + 0.1, -3.04],
        [x, -3.04],
      ]); // prettier-ignore
    const lean_ = 0.68;
    for (let x = -2.74; x < 0.6; x += 0.12) {
      const at = (u, z) => [Math.max(-2.14, u + (lean_ * (z + 3.02)) / 2.1), z];
      const cross = (u) => -3.02 + ((-2.14 - u) * 2.1) / lean_; // where a board meets the old floor's edge
      const c = [];
      for (const [u, z] of [
        [x, -3.02],
        [x + 0.1, -3.02],
        [x + 0.1, -0.92],
        [x, -0.92],
      ])
        c.push([u, z]); // prettier-ignore
      const line = [];
      if (x + 0.1 < -2.14) line.push([-2.14, cross(x + 0.1)]);
      else line.push(at(x + 0.1, -3.02));
      line.push(at(x + 0.1, -0.92), at(x, -0.92));
      if (x < -2.14) line.push([-2.14, cross(x)]);
      else line.push(at(x, -3.02));
      if (x < -2.14 && x + 0.1 > -2.14) line.push([-2.14, -3.02]);
      board(line);
    }
    for (const z of [-4.31, -3.9, -3.48, -3.07, -2.63, -2.2, -1.78, -1.36, -0.96])
      joist(-2.12, 0.62 + (z > -3.02 ? (lean_ * (z + 3.02)) / 2.1 : 0), z);
    bearer([-1.85, -4.33], [-1.85, -0.94], [0.04, 0.5, 0.96]);
    bearer([-0.6, -4.33], [-0.6, -0.94], [0.04, 0.5, 0.96]);
    bearer([0.45, -4.33], [0.45, -3.02], [0.1, 0.9]);
    bearer([0.45, -3.02], [1.12, -0.94], [0.5, 0.95]);
    pen(L, redSoft, 0.7);
    pen(M, red, 0.8);
    pen(B, red, 0.6);
  }
  // ---- keeping the rain out of the old house where its roof was cut, and the stair's railing
  {
    const metal = skin("metal", false);
    const L = [];
    const solid = (g, edges = true) => {
      const m = new T.Mesh(g, metal);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      if (edges) L.push(...new T.EdgesGeometry(g, 20).attributes.position.array);
    };
    // the open ends of the cut, closed from the roof down to the wall
    solid(
      prism(
        [
          [-4.25, 3.0, -7.47],
          [-4.25, 3.08, -7.47],
          [-4.25, 3.82, -5.44],
          [-4.25, 3.82, -4.56],
          [-4.25, 3.0, -4.56],
        ],
        [0.03, 0, 0],
      ),
    ); // prettier-ignore
    solid(
      prism(
        [
          [-4.25, 3.0, -4.57],
          [-4.25, 3.82, -4.57],
          [-2.22, 3.08, -4.57],
          [-2.22, 3.0, -4.57],
        ],
        [0, 0, -0.03],
      ),
    ); // prettier-ignore
    // flashing folded over each cut edge: a strip lying on the roof, and its turned-down lip
    const fold = (a, b, over_, out) => {
      const up = 0.02;
      const at = (p, q, y) => [p[0] + q[0], p[1] + q[1] + y, p[2] + q[2]];
      solid(prism([at(a, over_, up), at(b, over_, up), at(b, out, up), at(a, out, up)], [0, 0.015, 0]));
      solid(
        prism(
          [at(a, out, up), at(b, out, up), at(b, out, -0.15), at(a, out, -0.15)],
          out.map((v) => v * 0.3),
        ),
      );
    };
    fold([-4.26, 3.08, -7.49], [-4.26, 3.83, -5.44], [-0.2, 0, 0], [0.06, 0, 0]);
    fold([-4.26, 3.83, -5.44], [-4.26, 3.83, -4.56], [-0.2, 0.073, 0], [0.06, 0, 0]);
    fold([-4.26, 3.83, -4.56], [-2.2, 3.08, -4.56], [0, 0, 0.2], [0, 0, -0.06]);
    // hip caps; the ridge is left as the bare sheets
    solid(
      pipe(
        [
          [-6.85, 4.79, -2.85],
          [-11.45, 3.11, -7.45],
        ],
        0.04,
      ),
      false,
    ); // prettier-ignore
    solid(
      pipe(
        [
          [-6.85, 4.79, -2.85],
          [-4.27, 3.85, -5.43],
        ],
        0.04,
      ),
      false,
    ); // prettier-ignore
    // collars where the new columns come up through it
    for (const z of [-1.87, 3.24]) {
      solid(new T.BoxGeometry(0.27, 0.34, 0.27).translate(-2.61, 3.34, z));
      solid(
        prism(
          [
            [-2.84, 3.325, z - 0.24],
            [-2.38, 3.158, z - 0.24],
            [-2.38, 3.158, z + 0.24],
            [-2.84, 3.325, z + 0.24],
          ],
          [0, 0.02, 0],
        ),
      ); // prettier-ignore
    }
    // gutters along the eaves
    const gutter = (a, b, n) => {
      const at = (p, k, y) => [p[0] + n[0] * k, 3.055 + y, p[2] + n[2] * k];
      solid(
        prism([at(a, 0.0, 0), at(b, 0.0, 0), at(b, 0.0, -0.12), at(a, 0.0, -0.12)], [n[0] * 0.012, 0, n[2] * 0.012]),
      );
      solid(
        prism(
          [at(a, 0.14, -0.01), at(b, 0.14, -0.01), at(b, 0.14, -0.12), at(a, 0.14, -0.12)],
          [n[0] * 0.012, 0, n[2] * 0.012],
        ),
      );
      solid(prism([at(a, 0, -0.12), at(b, 0, -0.12), at(b, 0.152, -0.12), at(a, 0.152, -0.12)], [0, -0.012, 0]));
    };
    gutter([-2.2, 0, -4.64], [-2.2, 0, 7.75], [1, 0, 0]);
    gutter([-11.49, 0, -7.6], [-11.49, 0, 7.75], [-1, 0, 0]);
    gutter([-11.6, 0, -7.49], [-4.2, 0, -7.49], [0, 0, -1]);
    // downpipes: back to the columns and down, and one that fills the rainwater tank
    const down = (points) => {
      solid(pipe(points, 0.045), false);
    };
    for (const z of [-1.87, 3.24]) {
      down([
        [-2.12, 2.94, z],
        [-2.12, 2.82, z],
        [-2.44, 2.55, z],
        [-2.44, 0.16, z],
        [-2.3, 0.08, z],
      ]); // prettier-ignore
      for (const y of [2.3, 1.3, 0.5]) solid(new T.BoxGeometry(0.14, 0.035, 0.13).translate(-2.46, y, z));
    }
    down([
      [-2.12, 2.94, 6.43],
      [-2.12, 2.86, 6.43],
      [-1.42, 2.78, 6.43],
      [-1.42, 2.5, 6.43],
    ]); // prettier-ignore
    down([
      [-11.56, 2.94, 7.5],
      [-11.56, 0.1, 7.5],
    ]); // prettier-ignore
    pen(L, red, 0.8);
  }
  pen(
    tankLines.map((v, i) => v + TANK_AT[i % 3]),
    blue,
    0.9,
  );
  const tankSides = new T.Group();
  tankSides.position.set(...TANK_AT);
  scene.add(tankSides);
  pen(outer_, blue, 1.3, { clipped: false, parent: tankSides });
  {
    // the stair's railing: up the outside, round the landing, and one between the flights
    const rail = skin("rail", false);
    const fine_ = [];
    const HIGH = 0.95;
    for (const path of [
      [
        [0.08, 0.74, -4.4],
        [-2.7, 2.59, -4.4],
        [-3.53, 2.59, -4.4],
        [-3.53, 2.59, -5.33],
        [-3.53, 2.74, -5.34],
        [-3.53, 2.74, -6.27],
        [-2.7, 2.74, -6.27],
        [-0.22, 4.39, -6.27],
        [0.4, 4.69, -6.27],
      ], // prettier-ignore
      [
        [-0.22, 0.94, -5.3],
        [-2.66, 2.57, -5.3],
      ], // prettier-ignore
      [
        [-2.66, 2.77, -5.45],
        [-0.22, 4.39, -5.45],
      ], // prettier-ignore
    ]) {
      const up = (h) => path.map(([x, y, z]) => [x, y + h, z]);
      for (const [h, r] of [
        [HIGH, 0.026],
        [0.1, 0.012],
      ])
        scene.add(new T.Mesh(pipe(up(h), r), rail));
      for (let i = 1; i < path.length; i++) {
        const [a, b] = [path[i - 1], path[i]];
        const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
        if (l < 0.1) continue;
        const n = Math.max(2, Math.round(l / 0.125));
        const bays = Math.max(1, Math.round(l / 0.95));
        fine_.push(a[0], a[1] + HIGH, a[2], b[0], b[1] + HIGH, b[2], a[0], a[1] + 0.1, a[2], b[0], b[1] + 0.1, b[2]);
        fine_.push(a[0], a[1] + 0.52, a[2], b[0], b[1] + 0.52, b[2]);
        const at = (k) => a.map((v, q) => v + (b[q] - v) * k);
        for (let k = 0; k <= n; k++) {
          const [x, y, z] = at(k / n);
          fine_.push(x, y + 0.1, z, x, y + HIGH, z);
        }
        for (let k = 0; k <= bays; k++) {
          const [x, y, z] = at(k / bays);
          scene.add(
            new T.Mesh(new T.CylinderGeometry(0.02, 0.02, HIGH + 0.1, 8).translate(x, y + HIGH / 2 - 0.05, z), rail),
          );
        }
      }
    }
    pen(fine_, red, 0.75);
  }
  // the perforated screen that can part the guests from the family, and its track top and bottom
  const parting = screenDoor({ x: -2.18, to: 1.3, y: 0.48, z: 0.945 }, { e: E, line: { value: red } });
  scene.add(parting.group);
  for (const [y, h] of [
    [0.45, 0.03],
    [2.58, 0.07],
  ]) {
    const g = new T.BoxGeometry(3.5, h, 0.24).translate(-0.44, y + h / 2, 0.87);
    scene.add(new T.Mesh(g, skin("frame", false)));
    pen(new T.EdgesGeometry(g).attributes.position.array, red, 0.9);
  }
  /** Open for a good while, then drawn across, held, and pushed back. */
  const parted = (t) => {
    const s = t % 24;
    return T.MathUtils.smootherstep(s, 8, 11.5) - T.MathUtils.smootherstep(s, 18, 21.5);
  };
  // the neighbour, dashed
  const next = (() => {
    const [x0, x1, z0, z1] = [-2.8, 15.7, 8.9, 11.45];
    const [hip, high_] = [2.4, 3.95]; // the roof, where the block is cut through it
    const L = [];
    const run = (...p) => p.slice(1).forEach((q, i) => L.push(...p[i], ...q));
    for (const y of [0, 3]) run([x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]);
    run([x0, 0, z0], [x0, 3, z0], [x0 + hip, high_, z1]);
    run([x1, 0, z0], [x1, 3, z0], [x1 - hip, high_, z1]);
    run([x0, 0, z1], [x0, 3, z1], [x0 + hip, high_, z1], [x1 - hip, high_, z1], [x1, 3, z1], [x1, 0, z1]);
    return pen(L, green, 0.8, { dash: 0.3, clipped: false });
  })();

  // ---- people, trees and the buggy: the drawing's cut-outs, inked blue, standing where the plan has them
  const plant = { lo: 0.42, hi: 0.88, fill: 0xe3eedf }; // drawn finer than the people, and a little green
  const life = [];
  function stand(
    name,
    x,
    z,
    h,
    { y = 0, lo = 0.5, hi = 0.93, op = 0.92, flip = 1, sway = 0, keep = 0.1, low = false, fill = 0xf7f8f6 } = {},
  ) {
    const map = typeof name === "string" ? tex(name) : name;
    const g = new T.PlaneGeometry(1, 1);
    g.translate(0, 0.5, 0);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        ...over,
        uniforms: {
          map: { value: map },
          e: E,
          t: time,
          a: { value: op },
          line: { value: blue },
          fill: { value: new T.Color(fill) },
          k: { value: new T.Vector3(lo, hi, sway) },
          ph: { value: x * 2.1 + z },
        },
        vertexShader: `varying vec2 u;uniform float t,ph;uniform vec3 k;void main(){u=uv;vec3 p=position;p.x+=k.z*${low ? "(1.-uv.y)*(1.-uv.y)*(.2+uv.x*(1.-uv.x)*4.)" : "uv.y*uv.y"}*sin(t*1.1+ph${low ? "+uv.x*9." : ""});gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec2 u;uniform sampler2D map;uniform vec3 line,fill,k;uniform float a;void main(){vec4 c=texture2D(map,u,-1.2);if(c.a<.3)discard;float l=dot(c.rgb,vec3(.3,.59,.11));gl_FragColor=vec4(mix(line,fill,smoothstep(k.x,k.y,l)),c.a*a);}`,
      }),
    );
    m.position.set(x, y, z);
    m.renderOrder = 4;
    m.userData = { h, flip, op, map, keep };
    scene.add(m);
    life.push(m);
    if (y < 1) {
      const s = new T.Mesh(
        new T.CircleGeometry(h * (keep > 0.1 ? 0.12 : 0.27), 24).rotateX(-Math.PI / 2),
        flat(0x7d847c, 0.13, { polygonOffset: true, polygonOffsetFactor: -1 }),
      );
      s.position.set(x - h * 0.12, y + 0.012, z - h * 0.1);
      s.renderOrder = 1;
      scene.add(s);
      m.userData.shade = s;
    }
    return m;
  }
  const plan = (px, py) => [15.9 - (1560 - px) / 48.5, -7.5 + (py - 650) / 48.5];
  [
    [997, 790, 2.9, 1],
    [1185, 787, 2.5, 3],
    [1300, 787, 2.1, 2],
    [980, 955, 2.0, 2],
    [1120, 958, 2.7, 1],
    [1000, 1113, 2.1, 3],
    [1120, 1270, 2.9, 1],
    [1257, 1252, 2.2, 2],
  ].forEach(([px, py, h, n], i) => {
    stand(`tree${n}`, ...plan(px, py), h, { ...plant, op: 0.86, sway: 0.012, flip: i % 2 ? -1 : 1 });
  });
  stand("hedge", 12.2, 1.6, 1.8, { lo: 0.42, hi: 0.86 });
  stand("fish", 10.9, -3.1, 1.15);
  stand("cards", -0.6, -3.7, 1.4, { y: DECK });
  stand("lounge", 0.4, 4.1, 1.15, { y: DECK, lo: 0.5, hi: 0.77 });
  stand("balcony", 2.1, 0.1, 1.72, { y: FLOOR, lo: 0.5, hi: 0.77 });

  // beyond the drawing: palms behind the wall, washing out, a bicycle by the gate, butterflies
  const palms = [palm(0), palm(1)];
  [
    [-12.6, -12.4, 6.8, 0],
    [-9, -12.4, 7.8, 1],
    [4.2, -12.4, 6.4, 1],
    [7.3, -12.4, 7.6, 0],
    [13.4, -12.4, 6.2, 1],
    [16.5, -4.9, 5.6, 0],
  ].forEach(([x, z, h, n], i) => {
    stand(palms[n], x, z, h, { ...plant, op: 0.9, sway: 0.03, keep: 0.62, flip: i % 3 ? 1 : -1 });
  });
  stand(washing(), 6.2, -5.9, 1.9, { sway: 0.02, low: true, lo: 0.45, hi: 0.9 });
  stand(bicycle(), 17.2, -2.2, 1.15, { lo: 0.45, hi: 0.9 });
  stand(scooter(), 5.6, -8.3, 1.15, { lo: 0.45, hi: 0.9 });
  stand(scooter(), 16.6, 6.4, 1.15, { lo: 0.45, hi: 0.9, flip: -1 });
  const wings = butterfly();
  for (const [i, [x, z]] of [
    [8.2, -2.6],
    [12.4, 4.6],
    [5.4, 4.8],
    [13.8, -4.2],
  ].entries()) {
    const m = stand(wings, x, z, 0.42, { y: 1.3, lo: 0.4, hi: 0.9 });
    m.userData.fly = i;
    m.userData.home = [x, z];
  }
  planting({ scene, over, time, cutZ, sliced: E });
  const lively = courtyard({ scene, skin, pen, stand, over, time, life, red, soft: redSoft, blue, green });
  const [cart, drive] = buggy({ scene, flat, ink, over, pen, blue });
  const flutter = (m) => {
    const { fly, home } = m.userData;
    const t = time.value * 0.5 + fly * 5;
    m.position.set(
      home[0] + 1.3 * Math.sin(t) + 0.4 * Math.sin(t * 2.7),
      1.4 + 0.5 * Math.sin(t * 1.9),
      home[1] + 1.1 * Math.sin(t * 0.77 + 2),
    );
    m.scale.x *= 0.25 + 0.75 * Math.abs(Math.cos(time.value * 6 + fly));
  };

  // ---- across the road: the same houses the section shows behind the wall, with some depth
  const sharp = stage.clientWidth < 700 ? 230 : 300;
  const [fronts, roofs] = neighbours(sharp * 0.55);
  for (const [g, map] of [...fronts, ...roofs]) {
    const above = roofs.some(([o]) => o === g);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        ...over,
        uniforms: {
          map: { value: map },
          e: E,
          grow,
          above: { value: above ? 1 : 0 },
          line: { value: new T.Color(0x3f7359) },
        },
        vertexShader:
          "varying vec2 u;varying float x;void main(){u=uv;x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 u;varying float x;uniform sampler2D map;uniform float e,grow,above;uniform vec3 line;void main(){vec4 c=texture2D(map,u);if(c.a<.25||(above>.5&&grow<.02)||((x<-13.35||x>20.6)&&grow<.3))discard;
float l=dot(c.rgb,vec3(.3,.59,.11));vec3 o=mix(line,mix(vec3(.995,.985,.96),c.rgb,.8),smoothstep(.46,.76,l));gl_FragColor=vec4(mix(o,c.rgb,e),c.a*mix(1.,.62,grow)*(above>.5?smoothstep(0.,.6,grow):1.));}`,
      }),
    );
    m.position.z = above ? -12.89 : -12.9;
    m.renderOrder = above ? 1.1 : 1;
    scene.add(m);
  }
  const outdoors = []; // what the section leaves out: [material, how strong]
  {
    outdoors.push(...street({ scene, flat, pen, green, blue: blueDark }));
    // lamp posts along the far pavement, and the cable slung between them
    const C = [];
    const posts = [-11.2, -4.4, 2.6, 9.7, 16.2];
    for (const [i, x] of posts.entries()) {
      C.push(x, 0, -12.35, x, 5, -12.35, x + 0.05, 0, -12.35, x + 0.05, 5, -12.35);
      C.push(x, 4.75, -12.35, x + 0.1, 4.95, -11.6, x + 0.1, 4.95, -11.6, x + 0.1, 4.88, -11.2);
      C.push(x - 0.3, 4.55, -12.35, x + 0.35, 4.55, -12.35);
      const to = posts[i + 1];
      if (to === undefined) continue;
      for (const [o, sag] of [
        [-0.28, 0.5],
        [0.3, 0.62],
      ]) // prettier-ignore
        for (let n = 0; n < 12; n++)
          for (const k of [n / 12, (n + 1) / 12]) C.push(x + o + (to - x) * k, 4.55 - sag * 4 * k * (1 - k), -12.35);
    }
    const wires = pen(C, blueDark, 0.9);
    outdoors.push([wires.material, 0.85]);
  }

  // on the roof: spinning vents, a weathervane, flags and a kite
  const ROOF = 8.06;
  const roofAt = (u, v, h = ROOF) => {
    const a = Math.atan(0.31);
    return [-4.72 + u * Math.cos(a) + v * Math.sin(a), h, -4 - u * Math.sin(a) + v * Math.cos(a)];
  };
  const perch = (texture, u, v, h, more) => {
    const [x, y, z] = roofAt(u, v);
    return stand(texture, x, z, h, { y, lo: 0.45, hi: 0.9, op: 1, keep: 1, ...more });
  };
  perch(vane(), -0.4, 4.6, 0.85);
  const vents = [
    [5.25, 0.9],
    [5.35, 3.7],
    [-0.45, 2.2],
  ].map(([u, v]) => {
    const vent = new T.Group();
    vent.position.set(...roofAt(u, v));
    const base = new T.CylinderGeometry(0.15, 0.2, 0.2, 20).translate(0, 0.1, 0);
    const ball = new T.SphereGeometry(1, 20, 14).scale(0.25, 0.2, 0.25).translate(0, 0.38, 0);
    const solid = { transparent: false, depthWrite: true };
    vent.add(new T.Mesh(base, flat(0xeef0ee, 1, solid)), new T.Mesh(ball, flat(0xfafaf8, 1, solid)));
    const L = [];
    const hoop = (r, y) => {
      for (let i = 0; i < 20; i++)
        for (const k of [i, i + 1]) L.push(r * Math.cos(k * 0.31416), y, r * Math.sin(k * 0.31416));
    };
    hoop(0.155, 0.2);
    hoop(0.205, 0.005);
    hoop(0.09, 0.575);
    for (let n = 0; n < 12; n++)
      for (let i = 0; i < 8; i++)
        for (const k of [i, i + 1]) {
          const lat = -1.1 + k * 0.29;
          const a = n * 0.5236 + k * 0.07;
          L.push(
            0.258 * Math.cos(lat) * Math.cos(a),
            0.38 + 0.208 * Math.sin(lat),
            0.258 * Math.cos(lat) * Math.sin(a),
          );
        }
    pen(L, blueDark, 0.9, { clipped: false, parent: vent });
    scene.add(vent);
    return vent;
  });
  {
    // flags along the garden side, between two poles
    const [a, b] = [roofAt(5.95, 0.2, ROOF + 0.95), roofAt(5.95, 5.1, ROOF + 0.95)];
    const { flags, rope } = bunting(a, b, 15, 0.26, { t: time, e: E, line: { value: blueDark } });
    scene.add(flags);
    for (const p of [a, b]) rope.push(p[0], ROOF, p[2], p[0], p[1] + 0.06, p[2]);
    pen(rope, blueDark, 1.3);
  }
  const kiteUp = stand(kite(), 5, -2.4, 1.25, { y: 9, lo: 0.45, hi: 0.9, op: 1, keep: 1 });
  const thread = pen(new Array(60).fill(0), blueDark, 0.6);
  const breezy = (t) => {
    for (const [i, v] of vents.entries()) v.rotation.y = t * (2.6 + 0.5 * i);
    const [x, y, z] = [5 + 0.35 * Math.sin(t * 0.5), 8.6 + 0.22 * Math.sin(t * 0.83 + 1), -2.4];
    kiteUp.position.set(x, y - 0.35, z);
    const from = roofAt(5.35, 4.9, ROOF + 0.55);
    const line = thread.geometry.attributes.from.data;
    for (let i = 0; i < 10; i++)
      for (const k of [0, 1]) {
        const s = (i + k) / 10;
        const p = [
          from[0] + (x - from[0]) * s,
          from[1] + (y + 0.25 - from[1]) * s - 0.9 * s * (1 - s),
          from[2] + (z - from[2]) * s,
        ]; // prettier-ignore
        line.array.set(p, i * 6 + k * 3);
      }
    line.needsUpdate = true;
  };
  // ---- what only the section shows
  const sheet = new T.Group();
  scene.add(sheet);
  const shown = []; // materials that fade in with it, and how far
  const put = (mesh, z, order, op) => {
    mesh.position.z = z;
    mesh.renderOrder = order;
    shown.push([mesh.material, op]);
    sheet.add(mesh);
    return mesh;
  };
  // rooms: doors, beds, desk, wardrobe, lamps and the rest
  const onlyFlat = [];
  for (const [i, [g, map]] of rooms(sharp).entries()) {
    const m = put(new T.Mesh(g, flat(0xffffff, 1, { map, clippingPlanes: null, ...over })), -0.03, 5, 1);
    if (i === 2) onlyFlat.push(m); // the wall lanterns
  }
  // what turns in them: the ceiling fan, the exhaust, and a clock that tells the time
  const drawn = (points, width, z, x = 0, y = 0, parent = sheet) => {
    const line = pen(points, ink(teal, teal), width, { clipped: false, parent });
    line.position.set(x, y, z);
    line.renderOrder = 6;
    shown.push([line.material, 1]);
    return line;
  };
  const ring = (a, b, n = 28) =>
    Array.from({ length: n }, (_, i) => {
      const [p, q] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832];
      return [a * Math.cos(p), b * Math.sin(p), 0, a * Math.cos(q), b * Math.sin(q), 0];
    }).flat();
  const [hub, hubY] = at19(931, 375);
  drawn([...ring(0.25, 0.066), -0.03, 0.07, 0, -0.03, 0.66, 0, 0.03, 0.07, 0, 0.03, 0.66, 0], 1, -0.02, hub, hubY);
  const blade = [
    [0.24, 0.03],
    [0.7, 0.05],
    [1.08, 0.03],
    [1.08, -0.01],
    [0.7, -0.03],
    [0.24, -0.02],
  ]; // prettier-ignore
  const fan = drawn(
    [-1, 1].flatMap((s) =>
      blade.slice(1).flatMap((q, i) => [s * blade[i][0], blade[i][1] * s, 0, s * q[0], q[1] * s, 0]),
    ),
    1,
    -0.02,
    hub,
    hubY,
  );
  const exhaust = drawn(
    [0, 1, 2, 3].flatMap((n) => {
      const petal = [
        [0.02, 0],
        [0.07, 0.045],
        [0.125, 0.04],
        [0.125, -0.015],
        [0.02, 0],
      ]; // prettier-ignore
      const [c, d] = [Math.cos(n * 1.5708), Math.sin(n * 1.5708)];
      const at = ([x, y]) => [x * c - y * d, x * d + y * c, 0];
      return petal.slice(1).flatMap((q, i) => [...at(petal[i]), ...at(q)]);
    }),
    0.8,
    -0.02,
    -3.9,
    2.155,
  );
  exhaust.scale.setScalar(0.8);
  const hands = [
    [0.075, 2.2],
    [0.115, 1.5],
  ].map(([long, width]) => drawn([0, -0.02, 0, 0, long, 0], width, -0.02, -7.35, 2.05));
  {
    const line = pen(
      roots([
        [2.95, 1.1],
        [4.9, 0.6],
        [1.6, 0.5],
      ]),
      ink(teal, teal),
      0.9,
      { clipped: false, parent: sheet },
    ); // prettier-ignore
    line.renderOrder = 6;
    shown.push([line.material, 0.75]);
  }
  // the family house's floor and footings
  const footings = floorAndFootings(
    [-11.49, -2.14, 0.17],
    [
      [-11.49, -11.34],
      [-5.25, -5.1],
      [-3.65, -3.5],
    ],
    { opacity: { value: 0 } },
  );
  put(footings, -0.012, 4, 1);
  // curtains at the door and the window, on the ends of their rods
  for (const c of [
    { x: -2.33, y: 6.76, long: 2.14, wide: 0.36, blow: 0.42, phase: 0 },
    { x: 0.72, y: 6.76, long: 2.1, wide: 0.4, blow: 0.62, phase: 2.6 },
  ]) {
    put(curtain(c, { t: time, opacity: { value: 0 } }), 0.01, 7, 1);
    const L = [];
    for (let i = 0; i < 14; i++)
      for (const k of [i, i + 1])
        L.push(c.x + 0.032 * Math.cos(k * 0.4488), c.y + 0.035 + 0.032 * Math.sin(k * 0.4488), 0);
    const rod = pen(L, ink(teal, teal), 1.1, { clipped: false, parent: sheet });
    rod.position.z = 0.012;
    rod.renderOrder = 7;
    shown.push([rod.material, 1]);
  }
  // what the breeze moves on it, in 1/1400 of the sheet's width: [left, top, right, bottom], [hinge, reach,
  // how far, ripple], [speed, phase, 1 if held at both ends, lean]. The lines are the drawing's, only bent.
  let drops;
  const MOVES = [
    [
      [452, 193, 478, 226],
      [228, -34, 5, 1.5],
      [1.6, 0, 0, 0],
    ], // the cat's tail
  ];
  const BREEZE = `uniform float t;
vec2 breeze(vec2 q){vec2 d=vec2(0.);float gust=.72+.28*sin(t*.43+q.x*.004);vec4 b,m,w;
${MOVES.map(
  (row) =>
    `${row.map((v, i) => `${"bmw"[i]}=vec4(${v.map((n) => n.toFixed(2)).join()});`).join("")}
{float k=clamp((q.y-m.x)/m.y,0.,1.),s=smoothstep(b.x-13.,b.x,q.x)*(1.-smoothstep(b.z,b.z+13.,q.x))*smoothstep(b.y-10.,b.y,q.y)*(1.-smoothstep(b.w,b.w+10.,q.y));d.x+=s*gust*m.z*mix(k,sin(k*3.1416),w.z)*(sin(t*w.x+w.y-k*m.w)+w.w);}`,
).join("\n")}
return d;}`;
  const ON = SHEET.w / 1400;
  // the hand-drawn figures, cut out one by one from the sheet: [left, top, right, bottom], how deep, moved over
  const PAIR = -1.7 - CUT;
  const figures = [
    [[390, 186, 482, 276], 0.9 - CUT, 0.12], // the cat, on the railing behind
    [[522, 732, 608, 775], 0.02, 0], // the one asleep
    [[1025, 203, 1098, 399], 0.02, 0], // on the balcony
    [[783, 644, 1004, 818], PAIR, -0.2], // the two at the table, on the far deck
    [[1036, 664, 1236, 868], 0.02, 0], // hedge
    [[1236, 652, 1356, 868], 0.03, 0], // watering
  ].map(([[x0, y0, x1, y1], z, over_]) => {
    const g = new T.PlaneGeometry((x1 - x0) * ON, (y1 - y0) * ON);
    const tall = (1400 * SHEET.h) / SHEET.w;
    const uv = g.attributes.uv;
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (x0 + (x1 - x0) * uv.getX(i)) / 1400, 1 - (y0 + (y1 - y0) * (1 - uv.getY(i))) / tall);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      ...over,
      uniforms: {
        t: time,
        map: { value: tex("section") },
        opacity: { value: 0 },
        line: { value: new T.Color(0x5b7371) },
      },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform vec3 line;uniform float opacity;${BREEZE}
void main(){vec2 S=vec2(1400.,1400.*${(SHEET.h / SHEET.w).toFixed(5)}),q=vec2(u.x,1.-u.y)*S,p=q-breeze(q);
vec4 c=texture2D(map,vec2(p.x,S.y-p.y)/S);gl_FragColor=vec4(mix(line,vec3(.995),smoothstep(.2,.9,c.r)),c.a*opacity);}`,
    });
    const mesh = put(new T.Mesh(g, m), z, z < 0 ? 3.5 : 8, 1);
    mesh.userData.flat = y0 > 700; // asleep on its boxes
    mesh.position.x = SHEET.x + ((x0 + x1) / 2) * ON + over_;
    mesh.position.y = SHEET.y - ((y0 + y1) / 2) * ON;
    return mesh;
  });
  // and its z's, drifting off
  const dozing = [0, 1, 2].map(() =>
    drawn([-0.5, 0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], 1.5, 0.05),
  ); // prettier-ignore
  // string lights under the beams
  const string = garland(
    [
      [-3.16, -0.95, 0.42],
      [-2.32, -0.62, 0.24],
      [-0.95, 0.72, 0.27],
      [-0.5, 1.5, 0.4],
      [1.72, 2.12, 0.1],
    ],
    3.99,
  );
  const cord = drawn(string.cord(0, new Float32Array(string.cords)), 0.9, 1.04 - CUT);
  const bulbs = new T.BufferGeometry();
  bulbs.setAttribute("position", new T.BufferAttribute(string.bulbs(0, new Float32Array(string.count * 3)), 3));
  put(
    new T.Points(
      bulbs,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: time, screen, night: N, opacity: { value: 0 } },
        vertexShader:
          "uniform vec2 screen;uniform float t;varying float lit;void main(){lit=.5+.5*smoothstep(-.5,.8,sin(t*1.1-position.x*3.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=.2*projectionMatrix[1][1]*screen.y*.5/gl_Position.w;}",
        fragmentShader: `uniform float opacity,night;varying float lit;void main(){vec2 q=(gl_PointCoord-.5)*2.;q.y=-q.y;float w=fwidth(q.x),d=length(q*vec2(1.18,1.)+vec2(0.,.06))-.32;float cap=max(abs(q.x)-.10,abs(q.y-.34)-.10);
vec4 c=vec4(.86,.97,.98,pow(max(0.,1.-length(q)),1.6)*.55*lit);c=mix(c,vec4(mix(vec3(.985),mix(vec3(.74,.91,.93),vec3(1.,.90,.66),night),lit),1.),1.-smoothstep(0.,w,d));
float line=max(1.-smoothstep(w*.5,w*1.5,abs(d)),1.-smoothstep(0.,w,cap));c=mix(c,vec4(.33,.43,.42,1.),line);gl_FragColor=vec4(c.rgb,c.a*opacity);}`,
      }),
    ),
    1.045 - CUT,
    7,
    1,
  ).frustumCulled = false;
  // planters on their cords, and the vine up the column
  const planters = [
    [-1.76, 3.99, 1.02, 5, 1.06],
    [-1.24, 3.99, 1.42, 9, 1.07],
    [2.31, 7.74, 0.86, 14, 0.72],
  ].map(([x, y, long, seed, z]) => {
    const { lines, shape: corners, list } = planter(long, seed);
    const at = new T.Group();
    at.position.set(x, y, z - CUT);
    sheet.add(at);
    const pot = new T.ShapeGeometry(new T.Shape(corners.map((c) => new T.Vector2(...c))));
    const body = put(new T.Mesh(pot, flat(0xe9c5b8, 1, { clippingPlanes: null, ...over })), 0, 6, 1);
    const line = drawn(lines, 0.65, 0, 0, 0, at);
    line.renderOrder = 6.5;
    const green = put(leaves(list, { t: time, opacity: { value: 0 } }), 0, 7, 1);
    at.add(body, green);
    return at;
  });
  {
    const { stems, list } = vine(1.7, 3.98);
    drawn(stems, 0.95, -1.73 - CUT);
    put(leaves(list, { t: time, opacity: { value: 0 } }), -1.72 - CUT, 7, 1);
  }
  // the lamps, lit the same way: by the bed, on the walls, and in the ceilings either side of the fans
  {
    const k = SHEET.w / 1400;
    const on = (x, y) => [SHEET.x + x * k, SHEET.y - y * k];
    for (const [i, [[x, y], w, h, cone]] of [
      [[-1.57, 5.72], 1.4, 1.4, 0],
      [[-0.2, 5.72], 1.4, 1.4, 0],
      [[-3.95, 6.82], 1.3, 1.6, 0],
      [[-2.77, 6.82], 1.3, 1.6, 0],
      [[-1.76, 7.37], 1.9, 2.9, 1],
      [[0.12, 7.37], 1.9, 2.9, 1],
      [[-10, 2.86], 1.7, 2.6, 1],
      [[-7.8, 2.86], 1.7, 2.6, 1],
      [[-6.9, 2.86], 1.7, 2.6, 1],
      [[-4.24, 2.22], 1.15, 2, 1],
      [[-8.82, 1.25], 1.2, 1.2, 0],
    ].entries()) {
      const g = new T.PlaneGeometry(w, h);
      g.translate(x, cone ? y - h / 2 : y, 0);
      const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: time, opacity: { value: 0 } },
        vertexShader:
          "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 u;uniform float t,opacity;void main(){vec2 q=u*2.-1.;float a=${
          cone
            ? "(1.-smoothstep(.75,1.,abs(q.x)/(.17+.83*(1.-u.y))))*pow(u.y,1.3)*.46"
            : "pow(max(0.,1.-length(q)),1.5)*.7"
        };gl_FragColor=vec4(.90,.985,.99,a*(.86+.14*sin(t*.9+${(i * 1.7).toFixed(1)}))*opacity);}`,
      });
      const lamp = put(new T.Mesh(g, m), -0.02, 7, 1);
      if (i === 2 || i === 3) onlyFlat.push(lamp);
    }
    // steam off the coffee, and water from the can
    const g = new T.PlaneGeometry(0.42, 0.55);
    g.translate(on(873, 648)[0] - 0.2, on(873, 648)[1], 0);
    put(
      new T.Mesh(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          ...over,
          uniforms: { t: time, opacity: { value: 0 } },
          vertexShader:
            "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `varying vec2 u;uniform float t,opacity;void main(){float a=0.;for(int i=0;i<3;i++){float f=float(i);float x=.3+.2*f+(.03+.10*u.y)*sin(u.y*8.-t*1.8+f*2.);a=max(a,1.-smoothstep(.012,.012+fwidth(u.x)*1.6,abs(u.x-x)));}a*=smoothstep(0.,.15,u.y)*(1.-smoothstep(.35,.95,u.y+.15*sin(t*.7)));gl_FragColor=vec4(.42,.55,.55,a*.6*opacity);}`,
        }),
      ),
      PAIR + 0.02,
      9,
      1,
    );
    const n = 14;
    const d = new T.BufferGeometry();
    d.setAttribute(
      "position",
      new T.Float32BufferAttribute(Array.from({ length: n }, () => [...on(1241, 795), 0]).flat(), 3),
    );
    d.setAttribute(
      "n",
      new T.Float32BufferAttribute(
        Array.from({ length: n }, (_, i) => i / n),
        1,
      ),
    ); // prettier-ignore
    drops = put(
      new T.Points(
        d,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { t: time, screen, opacity: { value: 0 } },
          vertexShader:
            "attribute float n;uniform float t;uniform vec2 screen;varying float f;void main(){f=fract(t*.95+n);vec3 p=position+vec3(-(.10+.16*fract(n*7.3))*(.3+f)*1.3,-.62*f*f-.06*f,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=.075*projectionMatrix[1][1]*screen.y*.5/gl_Position.w;}",
          fragmentShader:
            "varying float f;uniform float opacity;void main(){vec2 q=gl_PointCoord-.5;q.x*=2.;gl_FragColor=vec4(.45,.72,.84,(1.-smoothstep(.3,.5,length(q)))*(1.-smoothstep(.85,1.,f))*opacity);}",
        }),
      ),
      0.04,
      9,
      1,
    );
    drops.frustumCulled = false;
  }
  const supply = power({ scene, put, strip, screen, pens, cutZ, t: time, night: N });
  // the wind through it: cool from the garden, warm as it leaves
  const TURN = 1.8; // how fast the fan's pushes come round, radians a second
  const winds = [
    [
      [1490, 384],
      [1400, 345],
      [1310, 336],
      [1240, 350],
      [1160, 368],
      [1040, 352],
      [930, 345],
      [850, 362],
      [770, 415],
      [690, 444],
      [610, 425],
      [522, 385],
    ],
    [
      [1668, 1031],
      [1600, 1003],
      [1540, 1006],
      [1470, 1045],
      [1400, 1066],
      [1330, 1048],
      [1250, 1010],
      [1180, 1002],
      [1110, 1024],
      [1050, 1034],
      [965, 1002],
      [925, 940],
      [900, 860],
      [830, 832],
      [740, 838],
      [650, 812],
      [560, 790],
      [430, 745],
      [340, 718],
      // and on over the old roof, up one slope and down the other
      [219, 661],
      [111, 623],
      [-10, 658],
      [-239, 744],
      [-509, 836],
      [-711, 855],
    ],
    // along the top of the new roof, over the panels
    [
      [1769, 255],
      [1621, 228],
      [1486, 167],
      [1351, 151],
      [1190, 167],
      [1001, 154],
      [812, 173],
      [624, 159],
      [448, 181],
      [287, 181],
      [138, 221],
      [-10, 219],
    ],
  ].map((pts, row) => {
    const curve = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(...at19(x, y), 0)));
    const len = curve.getLength();
    const n = Math.ceil(len * 14);
    const P = [];
    const V = [];
    const I = [];
    for (let i = 0; i <= n; i++) {
      const p = curve.getPointAt(i / n);
      const d = curve.getTangentAt(i / n);
      for (const s of [-1, 1]) {
        P.push(p.x - d.y * s * 0.2, p.y + d.x * s * 0.2, 0);
        V.push((i / n) * len, s);
      }
      if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(V, 2));
    g.setIndex(I);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      ...over,
      side: T.DoubleSide,
      uniforms: { t: time, len: { value: len }, night: N, opacity: { value: 0 } },
      vertexShader: `uniform float t;varying vec2 u;varying float x_;
float knock(float p){p=fract(p);return smoothstep(0.,.055,p)*exp(-5.*p)*cos(p*9.5);} // down at once, then up past where it was
void main(){u=uv;x_=position.x;vec3 p=position;${
        row
          ? ""
          : `float x=p.x-(${hub.toFixed(3)}),turn=t*${(TURN / 6.2832).toFixed(5)};float under=exp(-x*x/.75);p.y-=.80*under*knock(turn);
p.y-=.30*(1.-under)*step(x,0.)*exp(x*.45)*knock(turn+x*.16);`
      }gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      // dashes that travel, with an arrowhead every few metres
      fragmentShader: `varying vec2 u;varying float x_;uniform float t,len,opacity,night;void main(){float s=u.x-t*.55,y=abs(u.y)*.2,w=fwidth(y)+.004;
float dash=step(fract(s/.27),.62)*smoothstep(.02+w,.02,y);float a=mod(s,3.4);float head=smoothstep(.022+w,.022,abs(a+y*1.1-3.2))*step(y,.17);if(abs(a-3.1)<.24)dash*=step(a,3.2);
vec3 c=mix(vec3(.62,.85,.95),vec3(.96,.66,.67),smoothstep(.15,.65,u.x/min(len,12.)));float k=max(dash,head)*smoothstep(0.,.5,u.x)*smoothstep(len,len-.5,u.x);if(k<.06)discard;
k*=1.-(1.-night)*max(${row ? "0." : ".4"},.75*exp(-pow((x_+3.3)/.55,2.))); // by day it gives way to the wires
gl_FragColor=vec4(c,k*opacity);}`,
    });
    return put(new T.Mesh(g, m), 0.03, 9, row === 2 ? 0.7 : 1);
  });

  // ---- the print: pen lines where one thing passes in front of another, and the heavy red outline
  let rt;
  let mask;
  const outer = ink(0xb32a1f, teal);
  const post = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      c: { value: null },
      z: { value: null },
      mk: { value: null },
      px: { value: new T.Vector2() },
      lw: { value: 1 },
      nf: { value: new T.Vector2(10, 220) },
      e: E,
      thin: { value: red },
      thick: { value: outer },
      ...dusk.uniforms,
    },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D c,z,mk;uniform vec2 px;uniform vec2 nf;uniform float lw,e;uniform vec3 thin,thick;
${dusk.glsl}
float D(vec2 o){return nf.x*nf.y/(nf.y-texture2D(z,u+o*px).r*(nf.y-nf.x));}
void main(){vec4 pic=texture2D(c,u);vec3 k=pic.rgb;float s=max(1.,lw*.45),m=D(vec2(0)),a=D(vec2(s,0)),b=D(vec2(-s,0)),f=D(vec2(0,s)),g=D(vec2(0,-s));
float j=max(max(a+b-2.*m,f+g-2.*m),0.);k=mix(k,thin,.8*smoothstep(.12,.4,j)*step(m,nf.y-20.)*pic.a);
float o=0.;for(int i=0;i<16;i++){float t=float(i)*.3927;vec2 q=vec2(cos(t),sin(t))*px*lw;o=max(o,max(texture2D(mk,u+q).a,texture2D(mk,u+q*.5).a));}
k=mix(k,thick,smoothstep(.3,.7,o)*(1.-smoothstep(.3,.7,texture2D(mk,u).a))*(1.-e)*pic.a);if(night>.001)k=paint(k,texture2D(z,u).r,step(.99,pic.a),u);gl_FragColor=vec4(k,1.);}`,
  });
  const ps = new T.Scene();
  const pc = new T.Camera();
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  page.frustumCulled = false;
  ps.add(page);
  scene.traverse((o) => o.isLight && o.layers.enable(1));

  // ---- two views: the axonometric's, and square on to the section
  const HOME = { th: 0.86, ph: 1.0, at: new T.Vector3(3.6, -0.5, -2.2) };
  const FRONT = { th: 0, ph: 1.567, at: new T.Vector3(-1.45, 3.25, CUT) };
  let high = [18, 10]; // metres seen from top to bottom, whole and sliced
  let radius = 50;
  let steer = true;
  const lean = { x: 0, z: 0 };
  const push = leaning(stage, tilt, note);
  const sph = new T.Spherical();
  const place = (k, hurry) => {
    sph.setFromVector3(cam.position.clone().sub(ctl.target));
    const mix = (a, b) => a + (b - a) * k;
    sph.theta += (mix(HOME.th, FRONT.th) - sph.theta) * hurry;
    sph.phi += (mix(HOME.ph, FRONT.ph) - sph.phi) * hurry;
    const zoom = sph.radius / radius;
    cam.fov = mix(18, 5);
    cam.updateProjectionMatrix();
    radius = mix(...high) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    sph.radius = radius * (zoom + (1 - zoom) * hurry);
    ctl.minDistance = radius * 0.4;
    ctl.maxDistance = radius * 1.25;
    ctl.target.lerp(HOME.at.clone().lerp(FRONT.at, k), hurry);
    cam.position.setFromSpherical(sph).add(ctl.target);
  };
  r.domElement.addEventListener("pointerdown", () => {
    steer = false;
  });
  slider.addEventListener("input", () => {
    steer = true;
    stage.classList.toggle("is-sliced", slider.value > 0.5);
  });

  let cutAt = Number(slider.value);
  const ease = (v) => v * v * (3 - 2 * v);
  function resize(w, h, dots) {
    r.setPixelRatio(dots);
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    high = [Math.max(27.5, (cam.aspect < 1 ? 31 : 34) / cam.aspect), Math.max(12.5, 12 / cam.aspect)];
    place(ease(cutAt), 1);
    const a = r.getDrawingBufferSize(new T.Vector2());
    rt?.dispose();
    mask?.dispose();
    rt = new T.WebGLRenderTarget(a.x, a.y, {
      samples: 4,
      depthTexture: new T.DepthTexture(a.x, a.y, T.UnsignedIntType),
    });
    mask = new T.WebGLRenderTarget(a.x, a.y, { samples: 4 });
    post.uniforms.c.value = rt.texture;
    post.uniforms.z.value = rt.depthTexture;
    post.uniforms.mk.value = mask.texture;
    post.uniforms.px.value.set(1 / a.x, 1 / a.y);
    screen.value.copy(a);
    post.uniforms.lw.value = dots * Math.max(1.5, Math.min(2.4, w / 480));
    const fat = Math.max(0.8, Math.min(1.25, w / 1000));
    for (const p of pens) p.m.uniforms.wide.value = p.width * fat * dots;
  }

  let every = 1;
  if (night) {
    night.hidden = false;
    night.addEventListener("click", () =>
      night.setAttribute("aria-pressed", night.getAttribute("aria-pressed") !== "true"),
    );
  }
  let count = 0;
  let cast = -1;
  function frame(_, dt) {
    if (!reduceMotion) time.value += dt;
    const dark = night?.getAttribute("aria-pressed") === "true" ? 1 : 0;
    N.value += (dark - N.value) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 2.2));
    if (Math.abs(dark - N.value) < 0.002) N.value = dark;
    const before = cutAt;
    cutAt += (slider.value - cutAt) * (reduceMotion ? 1 : 1 - Math.exp(-dt * 4));
    if (Math.abs(slider.value - cutAt) < 0.0005) cutAt = Number(slider.value);
    const e = ease(cutAt);
    if (steer) {
      place(e, reduceMotion ? 1 : 1 - Math.exp(-dt * 7));
      if (
        before === cutAt &&
        Math.abs(sph.radius / radius - 1) < 0.001 &&
        Math.abs(sph.theta - HOME.th * (1 - e)) < 0.002
      )
        steer = false;
    }
    ctl.update();

    E.value = T.MathUtils.smoothstep(e, 0.25, 0.9);
    const cut = WHOLE + (CUT - WHOLE) * e;
    plane.constant = cutZ.value = e < 0.002 ? 400 : cut;
    for (const [c, a, b] of inks) c.lerpColors(a, b, E.value);
    r.setClearColor(paper, 1);
    earth.position.set(0, -15.01, cut);
    const ends = across(cut);
    earth.visible = e >= 0.002 && Boolean(ends);
    if (ends) range.value.set(...ends);
    const aside = Math.abs(sph.theta) + Math.abs(sph.phi - FRONT.ph);
    grow.value = T.MathUtils.smoothstep(E.value, 0.55, 1) * (1 - T.MathUtils.smoothstep(aside, 0.12, 0.6));
    ground.scale.x = under.scale.x = 1 + 4 * grow.value; // square on, the section runs on past the block
    flanks.visible = grow.value < 0.6;
    rim.material.uniforms.opacity.value = 1 - T.MathUtils.smoothstep(grow.value, 0.0, 0.3);
    rim.visible = grow.value < 0.3;
    for (const [m, op] of outdoors) {
      const k = op * (1 - T.MathUtils.smoothstep(grow.value, 0.1, 0.8));
      if (m.uniforms) m.uniforms.opacity.value = k;
      else m.opacity = k;
      m.visible = k > 0.01;
    }
    for (const p of pens) if (p.dash) p.m.uniforms.dash.value.y = p.dash * 0.7 * (1 - E.value);
    deckPen.material.uniforms.opacity.value = 0.1 + 0.7 * E.value;
    innerPen.material.uniforms.opacity.value = 0.1 * (1 - E.value);
    truss.material.uniforms.opacity.value = 0.25 + 0.75 * E.value;
    const far = 0.7 * (1 - Math.min(1, e * 4));
    next.material.uniforms.opacity.value = far;
    next.visible = far > 0.01;
    for (const m of oldParts) m.material.depthWrite = E.value > 0.5;

    const show = T.MathUtils.smoothstep(e, 0.93, 1);
    sheet.visible = show > 0;
    sheet.position.z = cut;
    parting.slide(parted(time.value));
    breezy(time.value);
    lively(time.value);
    drive(time.value);
    for (const m of onlyFlat) m.visible = aside < 0.25; // on a wall further back than the drawing
    drops.visible = aside < 0.2; // the can turns away with whoever holds it
    // seen from the side; it kicks as it knocks the breeze down, and runs down until the next
    const beat = (time.value * TURN) / 6.2832;
    const p = beat % 1;
    fan.scale.x = Math.cos(6.2832 * 3 * (0.12 * p + 0.88 * (1 - (1 - p) ** 2.6)));
    tankSides.rotation.y = Math.atan2(cam.position.x - TANK_AT[0], cam.position.z - TANK_AT[2]);
    tankSides.visible = cut > TANK_AT[2];
    tankSkin.color.set(0xf1ebbd).lerp(tankWet, E.value);
    if (sheet.visible) {
      for (const m of figures)
        if (!m.userData.flat)
          m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z - cut);
      const t = time.value;
      const now = new Date();
      exhaust.rotation.z = -t * 3.4;
      dozing.forEach((z, i) => {
        const k = (t * 0.2 + i / 3) % 1;
        z.position.x = SHEET.x + 541 * ON + 0.3 * k + 0.045 * Math.sin(k * 9 + i);
        z.position.y = SHEET.y - 728 * ON + 0.72 * k;
        z.scale.setScalar(
          (0.06 + 0.1 * k) * T.MathUtils.smoothstep(k, 0, 0.12) * (1 - T.MathUtils.smoothstep(k, 0.82, 1)),
        );
        z.rotation.z = 0.16 * Math.sin(t * 1.3 + i * 2);
      });
      hands[0].rotation.z = -((now.getHours() % 12) + now.getMinutes() / 60) * 0.5236;
      hands[1].rotation.z = -(now.getMinutes() + now.getSeconds() / 60) * 0.10472;
      planters.forEach((p, i) => {
        p.rotation.y = Math.atan2(cam.position.x - p.position.x, cam.position.z - p.position.z - cut);
        p.rotation.z = -0.025 - 0.045 * (0.7 + 0.3 * Math.sin(t * 0.43 + i)) * Math.sin(t * (1.75 - i * 0.2) + i * 1.7);
      });
      const threads = cord.geometry.attributes.from.data;
      string.cord(t, threads.array);
      threads.needsUpdate = true;
      string.bulbs(t, bulbs.attributes.position.array);
      bulbs.attributes.position.needsUpdate = true;
    }
    for (const [m, op] of shown) {
      if (m.uniforms) m.uniforms.opacity.value = op * show;
      else m.opacity = op * show;
    }
    for (const m of life) {
      const { h, flip, op, map, shade, keep } = m.userData;
      if (map.image) m.scale.set(((h * map.image.width) / map.image.height) * flip, h, 1);
      m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z);
      const left = T.MathUtils.smoothstep(cut - m.position.z, 0, 0.8) * (1 - (1 - keep) * E.value);
      m.material.uniforms.a.value = op * left;
      m.visible = left > 0.11;
      if (m.userData.fly !== undefined) flutter(m);
      if (shade) shade.visible = m.visible;
    }

    charging.opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time.value * 2.2));
    // shadows only change with the cut
    if (cast !== cut && count++ % every === 0) {
      cast = cut;
      r.shadowMap.needsUpdate = true;
    }
    // the drawing leans a little towards the pointer, or with the phone
    const ease1 = 1 - Math.exp(-dt * 4);
    lean.x += (push.x - lean.x) * ease1;
    lean.z += (push.z - lean.z) * ease1;
    const from = cam.position.clone();
    if (!reduceMotion) {
      const s = sph.setFromVector3(from.clone().sub(ctl.target));
      s.theta += lean.x * 0.07 * (1 - 0.6 * E.value);
      s.phi = Math.min(1.57, Math.max(0.45, s.phi + lean.z * 0.03 * (1 - E.value)));
      cam.position.setFromSpherical(s).add(ctl.target);
      cam.lookAt(ctl.target);
    }
    const away = from.distanceTo(ctl.target); // near and far keep to the house, however long the lens
    cam.near = Math.max(1, away - 45);
    cam.far = away + 90;
    cam.updateProjectionMatrix();
    post.uniforms.nf.value.set(cam.near, cam.far);
    const tall = Math.tan((cam.fov * Math.PI) / 360) * away;
    air.half_.value.set(tall * cam.aspect, tall);
    air.mid.value.set(ctl.target.x, ctl.target.y);
    air.dot_.value = (tall * 2) / screen.value.y;
    r.setRenderTarget(rt);
    r.render(scene, cam);
    if (e < 0.98) {
      cam.layers.set(1);
      shape.value = 1;
      r.setRenderTarget(mask);
      r.setClearColor(0, 0);
      r.clear();
      r.render(scene, cam);
      cam.layers.set(0);
      shape.value = 0;
    }
    if (!reduceMotion || N.value === dark) supply(reduceMotion ? 0 : dt);
    dusk.set(N.value, cam, E.value > 0.6 ? cut : 0, e < 0.002 ? 0 : cut, cart, time.value);
    r.setRenderTarget(null);
    r.render(ps, pc);
    cam.position.copy(from);
    cam.lookAt(ctl.target);
  }

  cam.position.copy(HOME.at).add(new T.Vector3(1, 1, 1));
  await pack.ready();
  winds.forEach((w) => {
    w.frustumCulled = false;
  });
  run({
    stage,
    renderer: r,
    resize,
    frame,
    lighter: (step) => {
      every = step === 1 ? 3 : 6;
    },
  });
  stage.append(r.domElement);
}
