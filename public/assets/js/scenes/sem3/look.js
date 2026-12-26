/** The look of Semester 3: canvas, cuts, materials, paper. */
import * as T from "three";
import { dress as dressCanvas } from "../kit/controls.js";
import { loadPack } from "../kit/pack.js";

/** The canvas, scene and camera; the model is read */
export async function canvas({ say, label }) {
  const pack = await loadPack("sem3", say);
  const people = Object.fromEntries(["stand", "sofa", "yoga", "look"].map((n) => [n, pack.tex(n, false)]));
  await pack.ready();
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  dressCanvas(canvas, label);
  canvas.style.touchAction = "pan-y"; // a finger still scrolls the page
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x0b1020, 38, 85);
  const camera = new T.PerspectiveCamera(30, 1, 0.5, 400);
  return { pack, people, renderer, canvas, scene, camera };
}

/** The planes that slice the picture, and a steady chance */
export function cuts({ renderer }) {
  // one plane eats the scene from the right; one keeps the mirror picture above the street
  const cut = new T.Plane(new T.Vector3(1, 0, 0), 60),
    above = new T.Plane(new T.Vector3(0, 1, 0), 0.28);
  renderer.clippingPlanes = [cut];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return { cut, above, rnd };
}

/** What everything is made of; the inside of a cut shows flat */
export function materials() {
  const DAY = { value: 0 }; // 0 night, 1 day
  const solid = (color, o = {}) => {
    const { roughness, metalness, ...rest } = o,
      m = new T.MeshLambertMaterial({
        color,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        ...rest,
      });
    m.onBeforeCompile = (s) => {
      s.uniforms.uDay = DAY;
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\n uniform float uDay;")
        .replace(
          "#include <dithering_fragment>",
          "#include <dithering_fragment>\n if(!gl_FrontFacing) gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.30,.33,.46), vec3(.80,.58,.68), uDay), mix(.55, .7, uDay));",
        );
      if (!o.userData?.planks) {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\n varying vec3 vP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;");
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\n varying vec3 vP; float pH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);} float pN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(pH(i),pH(i+e.yxx),f.x),mix(pH(i+e.xyx),pH(i+e.yyx),f.x),f.y),mix(mix(pH(i+e.xxy),pH(i+e.yxy),f.x),mix(pH(i+e.xyy),pH(i+e.yyy),f.x),f.y),f.z);}",
          )
          .replace(
            "#include <color_fragment>",
            "#include <color_fragment>\n diffuseColor.rgb*=.88+.2*pN(vP*1.6)+.035*pN(vP*vec3(22.,4.,22.));",
          );
      }
      if (o.userData?.planks) {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\n varying vec3 vP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position;");
        s.fragmentShader = s.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\n varying vec3 vP; float h1(float n){return fract(sin(n*91.7)*4371.3);}",
          )
          .replace(
            "#include <color_fragment>",
            "#include <color_fragment>\n float b=floor(vP.x/.26); float g=smoothstep(.0,.045,abs(fract(vP.x/.26)-.0))*smoothstep(.0,.012,abs(fract(vP.z/2.4+h1(b))-.0)); float gr=sin(vP.z*1.7+h1(b)*40.+sin(vP.x*38.+vP.z*.8)*1.6)*.5+.5; diffuseColor.rgb*=(.82+.3*gr)*(.68+.55*h1(b+floor(vP.z/2.4+h1(b))*7.))*mix(.45,1.,g);",
          );
      }
    };
    if (o.userData?.planks) m.customProgramCacheKey = () => "planks";
    return m;
  };
  const steel = solid(0x3a4052, { roughness: 0.55, metalness: 0.35 }),
    pale = solid(0xb9b7bb),
    wood = solid(0x7d6353, { userData: { planks: 1 } }),
    timber = solid(0x7a6251),
    furn = solid(0xd6cec6);
  const glass = new T.MeshLambertMaterial({
    color: 0x9fb6d8,
    transparent: true,
    opacity: 0.1,
    side: T.DoubleSide,
    depthWrite: false,
  });
  // cracked-stone glass, as in the board's 2nd floor view: greyed panes, dark seams of one width, pattern lying flat on each pane
  const frost = new T.MeshLambertMaterial({
    color: 0xc4c4d0,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const CUT = { value: 90 };
  frost.onBeforeCompile = (s) => {
    s.uniforms.uDay = DAY;
    s.uniforms.uCut = CUT;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n varying vec3 vP, vQ;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vP = position; vQ = normal;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
  uniform float uDay, uCut; varying vec3 vP, vQ; vec2 hh(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
  float seamAt(vec2 u){ vec2 i=floor(u),f=fract(u),mg,mr; float m=9.;
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+hh(i+g)-f;float d=dot(r,r);if(d<m){m=d;mr=r;mg=g;}}
    m=9.; for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 g=mg+vec2(x,y),r=g+hh(i+g)-f;if(dot(mr-r,mr-r)>1e-5)m=min(m,dot(.5*(mr+r),normalize(r-mr)));} return m; }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  vec3 q=normalize(vQ); float side=1.-smoothstep(.3,.6,abs(q.y)); vec2 t=abs(q.x)>abs(q.z)?vec2(0.,1.):vec2(1.,0.);
  vec2 u=vec2(dot(vP.xz,t),vP.y)*vec2(2.5,2.9)+floor(dot(vP.xz,t.yx)*3.+.5)*7.3; float e=seamAt(u),w=max(fwidth(e),.004), seam=side*(1.-smoothstep(.03-w,.03+w,e));
  seam*=1.-.72*smoothstep(.1,.8,vP.x+uCut)*(1.-smoothstep(1.7,3.4,uCut)); // panes behind the cut are drawn lighter
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.07,.11),seam); diffuseColor.a=mix(mix(.6,mix(.2,.3,uDay),side),.62,seam);`,
      );
  };
  const cable = new T.MeshBasicMaterial({ color: 0x59607a, fog: false, toneMapped: false });
  const MATS = { steel, pale, wood, timber, furn, glass, frost };
  return { DAY, solid, steel, pale, timber, furn, glass, CUT, cable, MATS };
}

/** Paper grain and darkened corners over the whole picture */
export function paper({ DAY, state }) {
  Object.assign(state, { count: 0, mirrorEvery: 2, playing: false, baked: -1 });
  // paper grain and darkened corners over the whole picture
  const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sheet = new T.Scene();
  sheet.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: T.CustomBlending,
        blendSrc: T.ZeroFactor,
        blendDst: T.SrcColorFactor,
        uniforms: { uDay: DAY },
        vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader:
          "varying vec2 v; uniform float uDay; float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);} void main(){vec2 p=gl_FragCoord.xy; float g=.6*h(p)+.4*n(p*.35); vec2 c=v-.5; float d=smoothstep(.35,.85,length(c)); gl_FragColor=vec4(vec3((1.-mix(.2,.09,uDay)*g)*(1.-mix(.5,.1,uDay)*d)),1.);}",
      }),
    ),
  );
  return { flat, sheet };
}
