/** Around the design: neighbours, wet street, tree, bikes, what is under the street. */
import * as T from "three";
import { under } from "./context/underground.js";
import { FRONT, KERB, LINE, NAVY, ROAD } from "./measures.js";
import { town } from "./views/story.js";

/** The neighbours: dark, drawn in pale line, with lit windows */
export function neighbours({ scene, rnd, DAY, box }) {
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
    scene.add(m);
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
    scene.add(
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
  scene.add(new T.Mesh(glowG, glowM));
  return { dark, ink, faint, L, glowM };
}

/** The street: broken paving that holds water */
export function street({ scene, rnd, DAY }) {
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
      scene.add(m);
    }
  }
  street.receiveShadow = true;
  scene.add(street);
  const land = new T.Mesh(
    new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
    town(new T.MeshLambertMaterial({ color: 0x0d1430 }), DAY, 0.5),
  );
  land.position.y = ROAD - 0.06;
  scene.add(land);
  return { mirror, wet, road, street, paveM, kerbM, slabs, land };
}

/** The tree at the entrance, up through the first floor */
export function entranceTree({ scene, rnd, timber }) {
  const tree = new T.Group();
  tree.position.set(1.85, 0, 3.75);
  scene.add(tree);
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
  return { tree };
}

/** Parked bikes */
export function bikes({ scene, solid }) {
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
    scene.add(b);
  };
  [-13.5, -12.4, -11.2, -8, -6.9, -5.8, 5.4, 6.5, 7.6, 11.4, 12.5].forEach(bike);
  return { bikeM };
}

/** The drain and tanks under the street */
export function underground({ scene, DAY }) {
  const below = under(scene, DAY);
  return { below };
}
