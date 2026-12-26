/** The look of Semester 4: canvas, inks, light, surfaces, pens, the print (small things drawn in code: look/drawn.js). */
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { dress } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";
import { WHOLE } from "./measures.js";
import { afterDark } from "./night/after-dark.js";

/** The canvas, scene and camera; the model is read */
export async function canvas({ say, label }) {
  T.ColorManagement.enabled = false; // flat printed colours, mixed as they are written
  const pack = await loadPack("sem4", say);
  const tex = (name) => {
    const t = pack.tex(name, false);
    t.colorSpace = T.NoColorSpace;
    return t;
  };
  const renderer = new T.WebGLRenderer({ antialias: false });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  dress(renderer.domElement, label);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(18, 1, 10, 220);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = 1.57;
  return { pack, tex, renderer, scene, camera, controls };
}

/** The cut, the hour, and inks that change from the axonometric to the section */
export function inks({ nightButton }) {
  const plane = new T.Plane(new T.Vector3(0, 0, -1), WHOLE);
  const clip = [plane];
  const sliced = { value: 0 }; // 0 the axonometric, 1 the section
  const time = { value: 0 };
  const night = { value: nightButton?.getAttribute("aria-pressed") === "true" ? 1 : 0 }; // 0 by day, 1 at night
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
  return { plane, clip, sliced, time, night, dusk, cutZ, shape, inks, ink, paper, teal };
}

/** One soft sun */
export function light({ scene }) {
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
}

/** Each kind of surface: tint, cut face, pattern */
export function materials({ clip, sliced, cutZ, shape }) {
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
        e: sliced,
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
  return { KIND, NOISE, skin };
}

/** Edges as pen lines, of one width on screen */
export function pens({ scene, cutZ, ink, teal }) {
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
  return { pens, screen, strip, pen, red, redSoft, green, blue, blueDark };
}

/** Flat washes, and what is drawn over the model */
export function washes({ clip }) {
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
  return { over, flat };
}

/** Stands one of the drawing's cut-outs in the scene, inked blue, with its shadow */
export function cutOuts({ tex, scene, sliced, time, blue, over, flat }) {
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
          e: sliced,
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
  return { plant, life, stand };
}

/** The print: pen lines at every edge, and the heavy red outline */
export function print({ scene, sliced, dusk, ink, teal, red }) {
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
      e: sliced,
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
  return { post, ps, pc };
}
