/** Semester 6's building, ground, solar panels and sea, in the colours of the final board. */
import * as T from "three";
import { FACE, FLAT, col, mat } from "../look/paint.js";

export function building(S, head, way, part) {
  // ---- the building, in the board's colours
  const C = {
    M01_concrete: "#e9dfcf",
    M02_render: "#efe8dc",
    M02_stone: "#e2d8c8",
    M03_ola: "#dcd5ca",
    M04_joali: "#c4955f",
    M04_jaali: "#c08a55",
    M04_screen: "#c4955f",
    RAFT: "#e9dfcf",
    M06_aluminium: "#f6f2ea",
    M07_glass_soft: "#bcd3d3",
    M08_steel: "#f6f2ea",
    M08_stair: "#efe6d6",
    M09_red_rail: "#a63d40",
    M11_setts: "#dcc6a3",
    M15_grille: "#c3bcb0",
    POOL: "#86c9c6",
    SOIL: "#8d7358",
    CTX_green: "#9ab56a",
    CTX_rock: "#cbc3b4",
    ATOLL_turquoise: "#12a89d",
    ATOLL_coral: "#e8553e",
    ATOLL_saffron: "#f5a623",
    ATOLL_leaf: "#5aa02c",
    ATOLL_ocean: "#1d5fae",
    ATOLL_frangipani: "#f08aa6",
    K_coral: "#d9604a",
    K_saffron: "#e3a63f",
    K_leaf: "#6f9a48",
    K_ocean: "#2f629f",
    K_teal: "#2f9a92",
    K_pink: "#dd92a4",
    K_white: "#f4f0e8",
    K_dark: "#4a4642",
    K_grey: "#b9b3a8",
    K_steelblue: "#8fa9b8",
    K_mirror: "#cfdfe0",
    K_lamp: "#f6e3bd",
    K_crust: "#c98f52",
    K_water: "#cfe9ea",
    K_beach: "#7fb3c9",
    K_study: "#e2c27f",
    K_work: "#8fb8b8",
    K_res: "#dda697",
    sand: "#ecdfc3",
    path: "#efeae1",
    road: "#d9d4cb",
    green: "#a9bf78",
  };
  const V = { uJoin: { value: 0 }, uCourt: { value: 0 }, uTint: { value: 0 } },
    G = {};
  for (const k of ["home", "low", "inn", "bridge", "court", "land", "site"]) S.add((G[k] = new T.Group()));
  G.land.userData.layer = G.site.userData.layer = "context"; // they come in the building's pack
  const n2 = head.axis.n,
    p2 = head.axis.p;
  let id = 1;
  for (const name of Object.keys(head.parts)) {
    const [where, m] = name.split("|"),
      g = part(name);
    const c = col(C[m] ?? "#ff00ff"),
      pool = m === "POOL",
      glass = m.startsWith("M07"),
      far = where === "site" || where === "land",
      solid = /M01|M02|RAFT|M03|M11|CTX_rock/.test(m);
    const grey = `vec3 studio=vec3(.62,.60,.57)*(.42+.58*max(dot(n,normalize(vec3(-.45,.75,.35))),0.));`;
    const mt = mat({
      uniforms: { ...V, uC: { value: c }, uId: { value: ((id++ * 37) % 251) / 255 + 0.001 } },
      side: T.DoubleSide,
      vert:
        where === "court"
          ? FLAT.replace("wp=w.xyz;", "w.y=mix(min(w.y,-.6),w.y,uCourt);wp=w.xyz;").replace(
              "out",
              "uniform float uCourt;out",
            )
          : FLAT,
      decl: "uniform vec3 uC;uniform float uId,uJoin,uCourt,uTint;" + (glass ? "float lamp=0.;" : ""),
      frag: `${where === "bridge" ? `float d=dot(wp.xz-vec2(${p2[0]},${p2[2]}),vec2(${n2[0].toFixed(5)},${n2[1].toFixed(5)}));if(abs(d)<8.*(1.-uJoin)&&uJoin<1.)discard;` : ""}${where === "court" ? "if(uCourt<.01)discard;" : ""}${where === "home" ? `if(wp.y>${(way.pts.at(-1)[1] + 0.05).toFixed(2)}){vec2 a=vec2(${way.pts.at(-22)[0].toFixed(2)},${way.pts.at(-22)[2].toFixed(2)}),b=vec2(${way.pts.at(-7)[0].toFixed(2)},${way.pts.at(-7)[2].toFixed(2)}),e=b-a,r=wp.xz-a;if(length(r-e*clamp(dot(r,e)/dot(e,e),0.,1.))<1.15&&wp.y<${(way.pts.at(-1)[1] + 1.6).toFixed(2)})discard;}` : ""}${far ? "" : `if(uCut.w<90.&&!gl_FrontFacing){${pool ? "oC=vec4(air(uC*.92),0.);" : m === "SOIL" || m === "CTX_green" ? "oC=vec4(air(vec3(.42,.33,.25)),0.);" : solid ? "oC=vec4(mix(vec3(.165,.145,.135),vec3(.42,.40,.42),uNight),0.);" : "oC=vec4(mix(uC*.62,uC*.42,uNight),0.);"}oN=vec4(-uCut.xyz*.5+.5,.999);return;}`}${where === "inn" && m === "RAFT" ? "discard;" : ""}${FACE}vec3 c=uC;${far ? "if(uFront<1.)discard;float dd=length(wp.xz)+(fb(wp*.12)-.5)*26.;if(dd>uFront)discard;" : ""}
${pool ? "float r=length(wp.xz-vec2(-1.6,-.1)),wv=abs(fract(r*.42-uTime*.07+(fb(vec3(wp.xz*.16,uTime*.03))-.5)*3.2)-.5);c=mix(c,vec3(.93,.97,.93),.75*(1.-smoothstep(.03,.055,wv)));" : ""}${glass ? "vec3 v=normalize(wp-cameraPosition);float up=reflect(v,n).y;c=mix(c,mix(vec3(.98,.90,.78),vec3(.58,.76,.84),smoothstep(-.1,.5,up)),.55);float cu=h1(floor(vec3(wp.x*.24,wp.y/1.55,wp.z*.24)));c=mix(c,vec3(.95,.92,.85),.55*step(.62,cu));lamp=step(.42,cu)*(.6+.4*fract(cu*7.));" : ""}
${m === "M04_joali" || m === "M04_jaali" ? "c*=.92+.14*h1(floor(wp*vec3(3.,.4,3.)));" : ""}${m === "M01_concrete" ? "if(n.y<-.8)c=vec3(.94,.885,.81);" : ""}vec3 t=toon(c,n,wp);${glass || m === "K_lamp" ? `t=mix(t,vec3(1.,.77,.48)*${glass ? "lamp" : "1."}+t*.25,uNight);` : ""}${m.startsWith("ATOLL") ? "t=mix(t,c,.35);float k_=smoothstep(.0,.012,uHere-lap(wp));t=mix(toon(vec3(.66,.64,.60),n,wp),t,k_);" : ""}${where === "court" || where === "bridge" ? grey + `t=mix(studio*(1.+${pool ? "-.55" : "0."}),t,smoothstep(0.,1.,uTint*1.7-length(wp.xz)*.012-fb(wp*.3)*.4));` : ""}
${far ? "t=mix(t,air(vec3(.97,.90,.78)),smoothstep(90.,190.,length(wp.xz)));" : ""}put(t,n,uId,${far ? "smoothstep(120.,50.,length(wp.xz))*.5" : m.startsWith("ATOLL") ? ".5" : "1."});`,
    });
    const mesh = new T.Mesh(g, mt);
    mesh.frustumCulled = false;
    G[where].add(mesh);
  }
  // solar panels, tilted, from the saved places
  const pv = [];
  for (const p of head.pv) {
    const c = Math.cos(p[3]),
      s = Math.sin(p[3]),
      q = (u, v) => [p[0] + u * c + v * s, p[1] + v * 0.17 + 0.2, p[2] - u * s + v * c],
      a = q(-0.5, -0.85),
      b = q(0.5, -0.85),
      d = q(0.5, 0.85),
      e = q(-0.5, 0.85);
    pv.push(...a, ...b, ...d, ...a, ...d, ...e);
  }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.BufferAttribute(new Float32Array(pv), 3));
  G.home.add(new T.Mesh(pg, mat({ vert: FLAT, frag: FACE + "put(toon(vec3(.29,.435,.60),n,wp),n,.77,1.);" })));
  // the floor: black studio cloth, then sand; the lagoon west and south of it
  const floor = new T.Mesh(
    new T.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2).translate(0, -0.35, 0),
    mat({
      vert: FLAT,
      frag: `vec3 n=vec3(0,1,0);float d=length(wp.xz);vec3 cloth=vec3(.045,.045,.05)*(1.+.9*exp(-d*.022))*(.75+.5*lit(wp,n))*(.9+.2*fb(wp*3.));vec3 c=cloth;float dd=d+(fb(wp*.12)-.5)*26.;if(dd<uFront){float shore=dot(wp.xz,normalize(vec2(-1.,.38)))+(fb(vec3(wp.xz*.03,1.))-.5)*22.;float k=smoothstep(62.,64.,shore);vec3 sand=toon(vec3(.925,.875,.765),n,wp);float w=abs(fract(shore*.09-uTime*.03+(fb(vec3(wp.xz*.05,uTime*.02))-.5)*1.6)-.5);vec3 sea=mix(vec3(.60,.83,.82),vec3(.42,.72,.78),smoothstep(64.,150.,shore));sea*=mix(vec3(1),vec3(.15,.22,.36),uNight);sea=mix(sea,mix(vec3(.93,.97,.94),vec3(.42,.50,.62),uNight),(1.-smoothstep(.02,.05,w))*.5*smoothstep(150.,66.,shore));c=mix(sand,sea,k);c=mix(c,air(vec3(.97,.90,.78)),smoothstep(110.,420.,d)*(1.-k*.75));}put(c,n,.05,0.);`,
    }),
  );
  floor.frustumCulled = false;
  floor.userData.layer = "context";
  S.add(floor);
  return { G, V, floor };
}
