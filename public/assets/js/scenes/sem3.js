/**
 * Semester 3's acupuncture point as a story, after the parti on its board: grey blocks jammed into a dark, flooded
 * street; a needle that falls through them and opens into the steel frame; the first floor hung from its cables;
 * the release; then section X-X and the french drain below. The slider moves through it. Metres; y up; +z the street.
 * The pack is made with tools/scenes/ (see its README).
 */
import * as T from "three";
import { contents } from "./sem3-rooms.js";
import { PX, sky as heavens } from "./sem3-sky.js";
import { ease, storey, story, town } from "./sem3-story.js";
import { under } from "./sem3-under.js";
import { loadPack, reduceMotion, run } from "./stage.js";

const DONE = 0.72; // the slider where the building stands, before the cut

export async function start({ stage, slider, say: tell, label, note, night, play: go, whole: swap }) {
  const pack = await loadPack(new URL("../../projects/sem3/scene.pack", import.meta.url), tell);
  const people = Object.fromEntries(["stand", "sofa", "yoga", "look"].map((n) => [n, pack.tex(n, false)]));
  await pack.ready();
  const NAVY = 0x4a5070,
    LINE = 0x8e9cc8,
    MAUVE = 0xd08bb4,
    WARM = 0xffddba;
  const R = new T.WebGLRenderer({ antialias: true });
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;
  const el = R.domElement;
  el.className = "model-viewer__canvas";
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  el.style.touchAction = "pan-y"; // a finger still scrolls the page
  const S = new T.Scene();
  S.fog = new T.Fog(0x0b1020, 38, 85);
  const cam = new T.PerspectiveCamera(30, 1, 0.5, 400);
  // one plane eats the scene from the right; one keeps the mirror picture above the street
  const cut = new T.Plane(new T.Vector3(1, 0, 0), 60),
    above = new T.Plane(new T.Vector3(0, 1, 0), 0.28);
  R.clippingPlanes = [cut];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // The inside of anything cut shows flat, like the ink of a section.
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
  const home = new T.Group(),
    F = new T.Group(),
    G = [0, 1, 2, 3, 4, 5].map(() => new T.Group());
  home.add(F, ...G);
  S.add(home);
  // everything is sorted into the frame and the six storeys, then merged by material
  const needles = [],
    bins = [F, ...G].map(() => new Map()),
    into = (i, mat, part) => bins[i].set(mat, [...(bins[i].get(mat) ?? []), part]);
  for (const [name, g] of Object.entries(pack.parts)) {
    const [i, mat] = name.split(" ");
    into(+i, MATS[mat], g.toNonIndexed().attributes.position.array);
  }
  for (const [lo, hi] of pack.head.cables) {
    const n = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6), cable);
    n.userData = { lo: new T.Vector3(...lo), hi: new T.Vector3(...hi) };
    needles.push(n);
    home.add(n);
  }
  const plain = (color, o) => solid(color, o),
    lit = (color) => new T.MeshBasicMaterial({ color, side: T.DoubleSide });
  const LEAF = new T.MeshLambertMaterial({ color: 0x64806a, side: T.DoubleSide });
  const extra = contents({
    steel,
    pale,
    timber,
    furn,
    white: plain(0xe9e6e6),
    dark: plain(0x2b2f3d),
    blue: plain(0x5b77a8),
    mauve: plain(0xb06a8e),
    rug: plain(0x8d7f92),
    leaf: LEAF,
    ember: lit(0xc9603c),
    lamp: lit(0xf3e4d2),
    screen: lit(0xaebbd6),
  });
  for (const [mat, parts] of extra)
    for (const p of parts) {
      let lo = 1e9,
        hi = -1e9;
      for (let i = 1; i < p.length; i += 3) {
        lo = Math.min(lo, p[i]);
        hi = Math.max(hi, p[i]);
      }
      into(1 + storey((lo + hi) / 2), mat, p);
    }
  const pen = new T.LineBasicMaterial({ color: 0xaab4d6, transparent: true, opacity: 0.3 }); // the section's fine linework
  bins.forEach((bin, i) => {
    for (const [mat, parts] of bin) {
      const all = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
      let k = 0;
      for (const p of parts) {
        all.set(p, k);
        k += p.length;
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(all, 3));
      g.computeVertexNormals();
      const m = new T.Mesh(g, mat),
        to = i ? G[i - 1] : F;
      m.castShadow = m.receiveShadow = !mat.transparent;
      to.add(m);
      if (!mat.isMeshBasicMaterial && mat !== LEAF && mat !== glass)
        to.add(new T.LineSegments(new T.EdgesGeometry(g, 32), pen));
    }
  });
  const box = new T.Box3(new T.Vector3(-3.52, -0.75, -5.33), new T.Vector3(3.52, 17.95, 5.33));
  const FRONT = 5.32,
    ROAD = -0.27,
    KERB = -0.13; // the floor sits above the pavement, the pavement above the road

  // neighbours: dark, drawn in pale line, as on the board's exterior view
  const dark = town(
      new T.MeshLambertMaterial({
        color: NAVY,
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
      DAY,
    ),
    ink = new T.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.55 }),
    faint = new T.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.16 });
  const panes = [],
    tint = [],
    GLOW = [
      [1, 0.8, 0.58],
      [0.95, 0.84, 0.7],
      [0.62, 0.74, 0.95],
      [0.98, 0.72, 0.5],
    ];
  const block = (x0, x1, h, z0, z1, blank) => {
    if (x0 < -1.7 && x1 > -1.5) {
      block(x0, -1.6, h, z0, z1, blank);
      return block(-1.6, x1, h, z0, z1, blank);
    } // closed where the section will pass
    const g = new T.BoxGeometry(x1 - x0, h - ROAD, z1 - z0),
      m = new T.Mesh(g, dark);
    m.position.set((x0 + x1) / 2, (h + ROAD) / 2, (z0 + z1) / 2);
    m.receiveShadow = m.castShadow = true;
    const e = new T.LineSegments(new T.EdgesGeometry(g), ink);
    m.add(e);
    S.add(m);
    const p = []; // shuttered windows and floor lines, only as line
    for (let y = 3; y < h - 0.5; y += 3) p.push(x0, y, z1 + 0.01, x1, y, z1 + 0.01);
    if (!blank)
      for (let y = 0.9; y < h - 2; y += 3)
        for (let x = x0 + 0.9; x < x1 - 1.4; x += 2.3) {
          const a = x,
            b = x + 1.2,
            c = y + 0.1,
            d = y + 1.4,
            z = z1 + 0.01;
          if (rnd() < 0.42) {
            const e = z1 + 0.005,
              g = GLOW[Math.floor(rnd() * 4)],
              v = 0.16 + rnd() * 0.4,
              top = rnd() < 0.35 ? c + 0.4 + rnd() * 0.5 : d;
            panes.push(a, c, e, b, c, e, b, top, e, a, c, e, b, top, e, a, top, e);
            for (let i = 0; i < 6; i++) {
              const f = i === 2 || i > 3 ? 1.1 : 0.7;
              tint.push(g[0] * v * f, g[1] * v * f, g[2] * v * f);
            }
          }
          p.push(a, c, z, b, c, z, b, c, z, b, d, z, b, d, z, a, d, z, a, d, z, a, c, z);
          for (let i = 1; i < 5; i++) p.push(a, c + i * 0.26, z, b, c + i * 0.26, z);
        }
    S.add(
      new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p, 3)), faint),
    );
  };
  const L = box.min.x - 0.12,
    Q = box.max.x + 0.12,
    BACK = box.min.z;
  // a zero lot: party walls on both sides and behind; the row behind is built back to back with this one and faces the next street
  block(L - 8, L, 7.2, BACK, FRONT - 0.2);
  block(L - 15.5, L - 8.1, 10.4, BACK, FRONT - 0.5);
  block(L - 25, L - 15.6, 6.4, BACK, FRONT - 0.2);
  block(Q, Q + 7.4, 9.3, BACK, FRONT - 0.2);
  block(Q + 7.5, Q + 15, 12.4, BACK, FRONT - 0.4);
  block(Q + 15.1, Q + 24, 7, BACK, FRONT - 0.2);
  [
    [-33, -25.2, 9.6],
    [-25.1, -18.4, 13.2],
    [-18.3, -11.4, 8.4],
    [-11.3, -4.4, 12.2],
    [-4.3, 4.6, 10.6],
    [4.7, 11.2, 7.6],
    [11.3, 18.6, 13.6],
    [18.7, 27, 9.4],
    [27.1, 36, 11.6],
  ].forEach(([a, b, h], i) => block(a, b, h, BACK - 9 - (i % 3) * 0.7, BACK - 0.1, true));
  for (let i = 0; i < 11; i++) {
    const x = -36 + i * 7 + rnd() * 1.4;
    block(x, x + 6, 9 + rnd() * 9, BACK - 26 - rnd() * 4, BACK - 16);
  }

  const glowM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true }),
    glowG = new T.BufferGeometry();
  glowG.setAttribute("position", new T.Float32BufferAttribute(panes, 3));
  glowG.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  S.add(new T.Mesh(glowG, glowM));

  // the street: broken paving that holds water
  const mirror = new T.WebGLRenderTarget(768, 768, { samples: 2, type: T.HalfFloatType }),
    wet = {
      uDay: DAY,
      uW: { value: 0 },
      tM: { value: mirror.texture },
      uR: { value: new T.Vector2() },
      uT: { value: 0 },
    };
  const road = new T.MeshStandardMaterial({ color: 0x4a4e62, roughness: 0.95 });
  road.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, wet);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n varying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
  varying vec3 vW; uniform sampler2D tM; uniform vec2 uR; uniform float uT, uW; uniform float uDay;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
  float puddle(vec2 p){return smoothstep(.55-.29*uW,.66-.26*uW,n2(p*.42+3.)*.62+n2(p*1.3)*.28+n2(p*4.)*.1);}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  vec2 pb=vec2(vW.x/.42,vW.z/.21); pb.x+=.5*mod(floor(pb.y),2.); vec2 f=fract(pb); float gap=smoothstep(0.,.05,f.x)*smoothstep(0.,.1,f.y);
  diffuseColor.rgb*=(.75+.4*h2(floor(pb)))*mix(.5,1.,gap); float dr=step(vW.z,6.42)*step(6.08,vW.z)*smoothstep(1.,.7,uW); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.28,.34)*mix(.35,1.,mix(smoothstep(.3,.5,abs(fract(vW.x*9.)-.5)*2.),.6,smoothstep(.15,.5,fwidth(vW.x*9.)))),dr);`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
  float w=puddle(vW.xz+vec2(0.,(1.-uW)*.8))*(1.-.8*step(vW.z,6.42)*step(6.08,vW.z)*smoothstep(1.,.7,uW)); vec2 uv=gl_FragCoord.xy/uR; uv.y=1.-uv.y;
  vec2 rip=(vec2(n2(vW.xz*5.+uT*.35),n2(vW.zx*5.-uT*.3))-.5);
  vec3 r=texture2D(tM,uv+rip*mix(.02,.006,w)).rgb;
  gl_FragColor.rgb=mix(gl_FragColor.rgb+r*.10, r*.72+vec3(.008,.012,.03), w*mix(.85,.45,uDay));`,
      );
  };
  town(road, DAY, 0.8);
  const street = new T.Mesh(new T.PlaneGeometry(90, 4).rotateX(-Math.PI / 2), road);
  street.position.set(0, ROAD, FRONT + 0.6 + 2); // 4 m road
  const paveM = town(new T.MeshLambertMaterial({ color: 0x6a6d80 }), DAY, 0.8),
    kerbM = town(new T.MeshLambertMaterial({ color: 0x8d90a4 }), DAY, 0.8);
  let slabs;
  {
    // 600 mm pavement in slabs, with its kerb
    const M4 = new T.Object3D(),
      slab = new T.InstancedMesh(new T.BoxGeometry(0.585, 0.12, 0.46), paveM, 150),
      kerb = new T.InstancedMesh(new T.BoxGeometry(0.885, 0.16, 0.12), kerbM, 100);
    for (let i = 0; i < 150; i++) {
      M4.position.set(-45 + i * 0.6, KERB - 0.06, FRONT + 0.235);
      M4.rotation.set((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.03);
      M4.updateMatrix();
      slab.setMatrixAt(i, M4.matrix);
      slab.setColorAt(i, new T.Color().setScalar(0.82 + rnd() * 0.3));
    }
    M4.rotation.set(0, 0, 0);
    for (let i = 0; i < 100; i++) {
      M4.position.set(-45 + i * 0.9, KERB - 0.075, FRONT + 0.54);
      M4.updateMatrix();
      kerb.setMatrixAt(i, M4.matrix);
    }
    slabs = slab;
    slab.userData = { y: KERB - 0.06, z: FRONT + 0.235 };
    for (const m of [slab, kerb]) {
      m.receiveShadow = m.castShadow = true;
      m.frustumCulled = false;
      S.add(m);
    }
  }
  street.receiveShadow = true;
  S.add(street);
  const land = new T.Mesh(
    new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
    town(new T.MeshLambertMaterial({ color: 0x0d1430 }), DAY, 0.5),
  );
  land.position.y = ROAD - 0.06;
  S.add(land);

  // the tree at the entrance, up through the first floor
  const tree = new T.Group();
  tree.position.set(1.85, 0, 3.75);
  S.add(tree);
  const trunk = new T.Mesh(new T.CylinderGeometry(0.05, 0.11, 7.6, 7), timber);
  trunk.position.y = 3.8;
  trunk.castShadow = true;
  tree.add(trunk);
  const leaf = new T.InstancedMesh(
      new T.CircleGeometry(0.13, 5).scale(0.75, 0.42, 1),
      new T.MeshLambertMaterial({ color: 0x74897c, side: T.DoubleSide }),
      2400,
    ),
    M = new T.Object3D();
  for (let i = 0; i < 2400; i++) {
    const y = 1.9 + 6.2 * rnd() ** 1.15,
      r = 1.1 * (1 - (y - 1.9) / 6.8) * Math.sqrt(rnd()),
      a = rnd() * 6.3;
    M.position.set(Math.cos(a) * r, y - r * 0.25, Math.sin(a) * r);
    M.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
    M.updateMatrix();
    leaf.setMatrixAt(i, M.matrix);
    leaf.setColorAt(i, new T.Color().setHSL(0.31 + rnd() * 0.05, 0.22, 0.36 + rnd() * 0.25));
  }
  leaf.castShadow = true;
  tree.add(leaf);

  // the white cut-out people from the board's own interior views
  const folk = [];
  for (const [n, h, x, y, z] of [
    ["stand", 1.72, 1.3, 11.85, 1.9],
    ["sofa", 1.32, 2.55, 8.87, 4.3],
    ["yoga", 0.98, 2.05, 5.92, -1.2],
    ["stand", 1.7, -1.4, ROAD, FRONT + 2.6],
    ["look", 1.72, 0.1, 3.05, -2.6],
    ["look", 1.74, 1.9, KERB, FRONT + 0.32],
    ["stand", 1.7, -1.2, 8.85, -3.3],
    ["stand", 1.7, -0.9, 0, -2.1],
    ["sofa", 1.3, 1.45, 3.05, -1.35],
    ["look", 1.7, 1.2, 14.9, -4.1],
  ]) {
    const t = people[n];
    const m = new T.Mesh(
      new T.PlaneGeometry((h * t.image.width) / t.image.height, h),
      new T.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: T.DoubleSide, color: 0xe0dce0 }),
    );
    m.position.set(x, y + h / 2, z);
    m.userData = { x, y: y + h / 2, h, i: folk.length, walk: z > FRONT ? (x > 0 ? 9 : -10) : 0 };
    (z > FRONT ? S : G[storey(y + 0.3)]).add(m);
    folk.push(m);
  }

  // parked bikes, drawn in the same dark
  const bikeM = solid(0x2a3250, { roughness: 0.5, metalness: 0.3 });
  const bike = (x) => {
    const b = new T.Group(),
      add = (g, a, h, z, r = 0) => {
        const m = new T.Mesh(g, bikeM);
        m.position.set(a, h, z);
        m.rotation.x = r;
        m.castShadow = true;
        b.add(m);
      };
    const wheel = new T.TorusGeometry(0.24, 0.06, 6, 18).rotateY(Math.PI / 2);
    add(wheel, 0, 0.3, -0.62);
    add(wheel, 0, 0.3, 0.62);
    add(new T.BoxGeometry(0.24, 0.3, 0.75), 0, 0.55, -0.35);
    add(new T.BoxGeometry(0.26, 0.1, 0.8), 0, 0.76, -0.3);
    add(new T.BoxGeometry(0.3, 0.1, 0.5), 0, 0.34, 0.2);
    add(new T.BoxGeometry(0.3, 0.62, 0.08), 0, 0.65, 0.48, -0.25);
    add(new T.BoxGeometry(0.62, 0.05, 0.05), 0, 1.02, 0.4);
    b.position.set(x, ROAD, FRONT + 1.6);
    b.rotation.set(0, 0.35, -0.1);
    S.add(b);
  };
  [-13.5, -12.4, -11.2, -8, -6.9, -5.8, 5.4, 6.5, 7.6, 11.4, 12.5].forEach(bike);

  // light: blue dark outside, a lamp on every floor
  const sky = new T.HemisphereLight(0x8d96bd, 0x3a4060, 1.15);
  S.add(sky);
  const lamps = [];
  const sun = new T.DirectionalLight(0xfff3e6, 0.001);
  sun.position.set(-16, 34, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -22, near: 1, far: 90 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0008;
  S.add(sun);
  const fill = new T.DirectionalLight(0xd9d2e2, 0);
  fill.position.set(-20, 9, 6);
  S.add(fill);
  const moon = new T.DirectionalLight(0x9fb1e6, 0.7);
  moon.position.set(-14, 30, 24);
  S.add(moon);
  [
    [0.4, 2.55, 2.2, 34],
    [0.6, 5.35, 2.4, 30],
    [0.6, 8.35, 2.2, 26],
    [0.8, 11.35, 2.2, 24],
    [0.8, 14.3, 1.6, 20],
  ].forEach(([x, y, z, p], i) => {
    const l = new T.PointLight(WARM, p, 17, 1.8);
    l.position.set(x, y, z);
    l.castShadow = i < 3;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.002;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 5;
    S.add(l);
    lamps.push([l, p, i]);
    const b = new T.PointLight(WARM, p * 0.55, 9, 1.8);
    b.position.set(x, y, z - 5.2);
    S.add(b);
    lamps.push([b, p * 0.55, i]);
  });

  const wash = new T.SpotLight(WARM, 260, 16, 1.0, 0.9, 1.6);
  wash.position.set(0.4, 5.6, FRONT + 0.4);
  wash.target.position.set(0.4, 0, FRONT + 4.2);
  S.add(wash, wash.target);
  lamps.push([wash, 260, 0.6]);
  // day and night: every colour that differs, as [thing, night, day]
  const C = (h) => new T.Color(h),
    PAIRS = [
      [S.fog.color, 0x161e38, 0xeee6ea],
      [dark.color, NAVY, 0xf7f4f7],
      [ink.color, LINE, 0x4a4357],
      [faint.color, LINE, 0x6f6679],
      [sky.color, 0x8d96bd, 0xffffff],
      [sky.groundColor, 0x3a4060, 0xd9ccd4],
      [road.color, 0x4a4e62, 0xa79fab],
      [paveM.color, 0x6a6d80, 0xe6dfe4],
      [kerbM.color, 0x8d90a4, 0xf4eff2],
      [land.material.color, 0x0d1430, 0xf1e6ec],
      [bikeM.color, 0x2a3250, 0xb9b1bd],
      [steel.color, 0x3a4052, 0x4a4a57],
      [glass.color, 0x9fb6d8, 0xb7cfe0],
    ].map(([c, n, d]) => [c, C(n), C(d)]);
  night.hidden = false;
  night.setAttribute("aria-pressed", "true"); // the story starts in the dark
  night.addEventListener("click", () =>
    night.setAttribute("aria-pressed", String(night.getAttribute("aria-pressed") !== "true")),
  );
  const wantDay = () => (night.getAttribute("aria-pressed") === "true" ? 0 : 1);
  const INK = new T.Color(0x2b2634);
  let lampOn = () => 0;
  const dawn = (k) => {
    DAY.value = k;
    for (const [c, a, b] of PAIRS) c.lerpColors(a, b, k);
    const dusk = 1 - ease(0.56, 0.7, view);
    sky.intensity = 1.15 + 1.25 * k + 1.1 * dusk * (1 - k);
    moon.intensity = (0.7 + 1.5 * dusk) * (1 - k);
    sun.intensity = 0.001 + 2.6 * k;
    ink.opacity = 0.55 + 0.35 * k;
    faint.opacity = 0.16 + 0.3 * k;
    glowM.opacity = (1 - k) * (0.12 + 0.88 * ease(0.62, 0.7, view));
    pen.color.set(0xaab4d6).lerp(INK, k);
    pen.opacity = 0.26 + 0.34 * k;
    for (const [l, p, i] of lamps) l.intensity = p * lampOn(i) * (l === wash ? 1 - k : 1 - 0.8 * k);
  };
  let day = wantDay();
  let yaw = 0,
    pitch = 0,
    drag = null,
    view = +slider.value;
  el.onpointerdown = (e) => {
    settle = false;
    drag = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
  };
  el.onpointerup = el.onpointercancel = () => (drag = null);
  el.onpointermove = (e) => {
    if (!drag) return;
    yaw -= (e.clientX - drag[0]) * 0.005;
    pitch = Math.max(-0.2, Math.min(0.5, pitch + (e.clientY - drag[1]) * 0.003));
    drag = [e.clientX, e.clientY];
  };
  const act = story({ S, F, G, steel, needles, DAY, tree, folk, wet, slabs, MAUVE });
  const heaven = heavens(S, DAY),
    below = under(S, DAY);
  const eye = cam.clone(),
    target = new T.Vector3(),
    size = new T.Vector2();
  const place = (all) => {
    const dig = ease(0.86, 0.94, all),
      s = Math.max(0, (all - 0.71) / 0.15),
      t = ease(0, 1, s),
      w = ease(0, 0.17, all),
      tall = cam.aspect < 1,
      a = -0.12 - w * 0.2 - t * 0.96 + yaw,
      up = 0.07 + w * 0.05 - t * 0.04 + pitch,
      d =
        (31 + 15 * w + 4 * ease(0.4, 0.55, all) * (tall ? 0 : 1) - t) *
        (tall ? 1.36 : 1) *
        (1 - (tall ? 0.33 : 0.54) * dig);
    S.fog.near = d + 8;
    S.fog.far = d + 95;
    target.set(
      t * 0.2,
      3.4 + w * (tall ? 2.6 : 2.7) + ease(0.4, 0.55, all) * (tall ? 0 : 1.7) + t * (tall ? 0 : 0.4),
      1 - t,
    );
    target.y += ((tall ? -0.3 : 0.3) - target.y) * dig;
    target.z += 3.3 * dig;
    cam.position.set(
      target.x + Math.sin(a) * Math.cos(up) * d,
      Math.max(0.6, target.y + Math.sin(up) * d),
      target.z + Math.cos(a) * Math.cos(up) * d,
    );
    cam.lookAt(target);
    cut.constant =
      s < 0.004
        ? 90
        : s < 0.45
          ? T.MathUtils.lerp(27, 0.05 - L, ease(0, 0.45, s))
          : T.MathUtils.lerp(0.05 - L, 1.62, ease(0.45, 0.9, s));
    CUT.value = cut.constant;
    cable.color
      .set(0x59607a)
      .lerp(
        new T.Color(MAUVE).multiplyScalar(1.12),
        Math.max(ease(0.6, 0.95, s), ease(0.42, 0.47, all) * (1 - ease(0.6, 0.7, all))),
      );
    fill.intensity = (1.5 - 0.7 * day) * ease(0.45, 0.9, s);
    const thick = 0.012 + 0.018 * Math.max(ease(0.6, 0.95, s), ease(0.42, 0.47, all) * (1 - ease(0.6, 0.7, all)));
    for (const n of needles) n.scale.x = n.scale.z = thick;
    for (const f of folk) f.rotation.y = Math.atan2(cam.position.x - f.position.x, cam.position.z - f.position.z);
  };
  const resize = (w, h, dots) => {
    PX.value = dots;
    R.setPixelRatio(dots);
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    R.getDrawingBufferSize(size);
    wet.uR.value.copy(size);
  };
  let n = 0,
    mirrorEvery = 2,
    playing = false,
    baked = -1;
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
  // the steps, in the board's words
  const STEPS = [
    [0, "Mapping overwhelming urban stress"],
    [0.1, "Pinpointing pressure"],
    [0.21, "Containing urban stress"],
    [0.43, "The first floor, hung"],
    [0.6, "Releasing pressure"],
    [0.75, "Section X-X"],
    [0.885, "Infiltrating flood water using french drain"],
  ];
  const caption = (s) => {
    const k = STEPS.findLast(([a]) => s >= a)[1];
    if (note.textContent !== k) note.textContent = k;
  };
  // once it stands, the section can be closed and opened at will; the street stays as the story left it
  let whole = false,
    out = 0,
    settle = false,
    shown = null;
  const isWhole = () => whole || +slider.value < 0.76,
    close = (on) => {
      whole = on;
    }; // the button names where it goes
  swap.addEventListener("click", () => {
    play(false);
    if (!whole && isWhole()) {
      slider.value = 1;
      view = 1;
      out = 1;
    } else close(!whole);
    settle = true;
  });
  let spot = 0;
  const play = (on) => {
    playing = on;
    spot = +slider.value;
    go.textContent = on ? "Pause" : "Play";
  };
  go.hidden = false;
  go.addEventListener("click", () => {
    if (!playing && +slider.value >= 0.995) {
      slider.value = 0;
      view = 0;
    }
    close(false);
    play(!playing);
  });
  slider.addEventListener("input", () => {
    play(false);
    close(false);
  });
  if (+slider.value === 0) {
    if (reduceMotion) slider.value = view = DONE;
    else play(true);
  }
  const frame = (ms, dt) => {
    const step = dt * 1000;
    if (playing && n > 4) {
      spot = Math.min(1, spot + step / 18000); // kept here, because the slider rounds to its own steps
      slider.value = spot;
      if (spot >= 1) play(false);
    }
    view += (+slider.value - view) * (1 - Math.exp(-step / 170));
    const want = wantDay();
    day = Math.abs(want - day) < 0.002 ? want : day + (want - day) * 0.06;
    const now = view;
    if (n < 2) view = n ? 0.71 : 0.34; // everything is drawn once, unseen, so nothing stutters when it first appears
    lampOn = act(view, day);
    dawn(day);
    heaven(ease(0.6, 0.72, view), ms / 1000);
    out = Math.max(0, Math.min(1, out + ((whole ? 1 : -1) * step) / 2400));
    const at = view > DONE ? T.MathUtils.lerp(view, DONE, ease(0, 1, out)) : view;
    if (settle) {
      yaw *= 0.93;
      pitch *= 0.93;
      if (Math.abs(yaw) + Math.abs(pitch) < 0.002) settle = false;
    }
    const label = isWhole() ? "Section" : "Whole building";
    if (swap.textContent !== label) swap.textContent = label;
    const can = now > 0.715;
    if (can !== shown) {
      shown = can;
      swap.hidden = !can;
    }
    below(at, day, ms / 1000);
    place(at);
    caption(n < 2 ? now : at);
    wet.uT.value = ms / 1000;
    eye.copy(cam);
    eye.position.y = 2 * ROAD - eye.position.y;
    eye.lookAt(target.x, 2 * ROAD - target.y, target.z);
    eye.updateMatrixWorld();
    if (n % mirrorEvery === 0 || n < 5) {
      street.visible = land.visible = false;
      R.clippingPlanes = [cut, above];
      R.setRenderTarget(mirror);
      R.render(S, eye);
      R.setRenderTarget(null);
      street.visible = land.visible = true;
    }
    if (Math.abs(view - baked) > 0.0004 && view < 0.73 && n % 3 === 0) {
      baked = view;
      R.shadowMap.needsUpdate = true;
    }
    R.clippingPlanes = [cut];
    R.render(S, cam);
    R.autoClear = false;
    R.render(sheet, flat);
    R.autoClear = true;
    view = now;
    if (++n === 2) {
      R.shadowMap.autoUpdate = false;
      baked = -1;
    }
  };
  stage.append(el);
  run({
    stage,
    renderer: R,
    resize,
    frame,
    lighter: (step) => {
      mirrorEvery = 2 + step * 2;
      if (step === 2) mirror.setSize(384, 384);
    },
  });
}
