/** Around the design: neighbours, wet street, tree, bikes, what is under the street. */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { under } from "./context/underground.js";
import { FRONT, KERB, ROAD } from "./measures.js";
import { town } from "./views/story.js";
import { roadNoise, roadStones, roadMirror } from "./shaders/context.js";
import { BIKE, KERBSTONE, LAND, LINE, NAVY, PAVING, ROAD_GREY } from "./palette.js";

/**
 * The neighbours: dark, drawn in pale line, with lit windows
 * @param {Made} made
 */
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
    const geometry = new T.BoxGeometry(x1 - x0, h - ROAD, z1 - z0),
      mesh = new T.Mesh(geometry, dark);
    mesh.position.set((x0 + x1) / 2, (h + ROAD) / 2, (z0 + z1) / 2);
    mesh.receiveShadow = mesh.castShadow = true;
    const edges = new T.LineSegments(new T.EdgesGeometry(geometry), ink);
    mesh.add(edges);
    scene.add(mesh);
    const lines = []; // shuttered windows and floor lines, only as line
    for (let y = 3; y < h - 0.5; y += 3) lines.push(x0, y, z1 + 0.01, x1, y, z1 + 0.01);
    if (!blank)
      for (let y = 0.9; y < h - 2; y += 3)
        for (let x = x0 + 0.9; x < x1 - 1.4; x += 2.3) {
          const left = x,
            right = x + 1.2,
            bottom = y + 0.1,
            paneTop = y + 1.4,
            z = z1 + 0.01;
          if (rnd() < 0.42) {
            const e = z1 + 0.005,
              g = GLOW[Math.floor(rnd() * 4)],
              v = 0.16 + rnd() * 0.4,
              top = rnd() < 0.35 ? bottom + 0.4 + rnd() * 0.5 : paneTop;
            panes.push(left, bottom, e, right, bottom, e, right, top, e, left, bottom, e, right, top, e, left, top, e);
            for (let i = 0; i < 6; i++) {
              const f = i === 2 || i > 3 ? 1.1 : 0.7;
              tint.push(g[0] * v * f, g[1] * v * f, g[2] * v * f);
            }
          }
          lines.push(
            left,
            bottom,
            z,
            right,
            bottom,
            z,
            right,
            bottom,
            z,
            right,
            paneTop,
            z,
            right,
            paneTop,
            z,
            left,
            paneTop,
            z,
            left,
            paneTop,
            z,
            left,
            bottom,
            z,
          );
          for (let i = 1; i < 5; i++) lines.push(left, bottom + i * 0.26, z, right, bottom + i * 0.26, z);
        }
    scene.add(
      new T.LineSegments(
        new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(lines, 3)),
        faint,
      ),
    );
  };
  const siteLeft = box.min.x - 0.12,
    siteRight = box.max.x + 0.12,
    BACK = box.min.z;
  // a zero lot: party walls on both sides and behind; the row behind is built back to back with this one and faces the next street
  block(siteLeft - 8, siteLeft, 7.2, BACK, FRONT - 0.2);
  block(siteLeft - 15.5, siteLeft - 8.1, 10.4, BACK, FRONT - 0.5);
  block(siteLeft - 25, siteLeft - 15.6, 6.4, BACK, FRONT - 0.2);
  block(siteRight, siteRight + 7.4, 9.3, BACK, FRONT - 0.2);
  block(siteRight + 7.5, siteRight + 15, 12.4, BACK, FRONT - 0.4);
  block(siteRight + 15.1, siteRight + 24, 7, BACK, FRONT - 0.2);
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
  return { dark, ink, faint, siteLeft, glowM };
}

/**
 * The street: broken paving that holds water
 * @param {Made} made
 */
export function street({ scene, rnd, DAY }) {
  const mirror = new T.WebGLRenderTarget(768, 768, { samples: 2, type: T.HalfFloatType }),
    wet = {
      uDay: DAY,
      uW: { value: 0 },
      tM: { value: mirror.texture },
      uR: { value: new T.Vector2() },
      uT: { value: 0 },
    };
  const road = new T.MeshStandardMaterial({ color: ROAD_GREY.night, roughness: 0.95 });
  road.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, wet);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n varying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", roadNoise)
      .replace("#include <color_fragment>", roadStones)
      .replace("#include <dithering_fragment>", roadMirror);
  };
  town(road, DAY, 0.8);
  const street = new T.Mesh(new T.PlaneGeometry(90, 4).rotateX(-Math.PI / 2), road);
  street.position.set(0, ROAD, FRONT + 0.6 + 2); // 4 m road
  const paveM = town(new T.MeshLambertMaterial({ color: PAVING.night }), DAY, 0.8),
    kerbM = town(new T.MeshLambertMaterial({ color: KERBSTONE.night }), DAY, 0.8);
  let slabs;
  {
    // 600 mm pavement in slabs, with its kerb
    const slabPose = new T.Object3D(),
      slab = new T.InstancedMesh(new T.BoxGeometry(0.585, 0.12, 0.46), paveM, 150),
      kerb = new T.InstancedMesh(new T.BoxGeometry(0.885, 0.16, 0.12), kerbM, 100);
    for (let i = 0; i < 150; i++) {
      slabPose.position.set(-45 + i * 0.6, KERB - 0.06, FRONT + 0.235);
      slabPose.rotation.set((rnd() - 0.5) * 0.02, 0, (rnd() - 0.5) * 0.03);
      slabPose.updateMatrix();
      slab.setMatrixAt(i, slabPose.matrix);
      slab.setColorAt(i, new T.Color().setScalar(0.82 + rnd() * 0.3));
    }
    slabPose.rotation.set(0, 0, 0);
    for (let i = 0; i < 100; i++) {
      slabPose.position.set(-45 + i * 0.9, KERB - 0.075, FRONT + 0.54);
      slabPose.updateMatrix();
      kerb.setMatrixAt(i, slabPose.matrix);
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
    town(new T.MeshLambertMaterial({ color: LAND.night }), DAY, 0.5),
  );
  land.position.y = ROAD - 0.06;
  scene.add(land);
  return { mirror, wet, road, street, paveM, kerbM, slabs, land };
}

/**
 * The tree at the entrance, up through the first floor
 * @param {Made} made
 */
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
    leafPose = new T.Object3D();
  for (let i = 0; i < 2400; i++) {
    const y = 1.9 + 6.2 * rnd() ** 1.15,
      r = 1.1 * (1 - (y - 1.9) / 6.8) * Math.sqrt(rnd()),
      a = rnd() * 6.3;
    leafPose.position.set(Math.cos(a) * r, y - r * 0.25, Math.sin(a) * r);
    leafPose.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3);
    leafPose.updateMatrix();
    leaf.setMatrixAt(i, leafPose.matrix);
    leaf.setColorAt(i, new T.Color().setHSL(0.31 + rnd() * 0.05, 0.22, 0.36 + rnd() * 0.25));
  }
  leaf.castShadow = true;
  tree.add(leaf);
  return { tree };
}

/**
 * Parked bikes
 * @param {Made} made
 */
export function bikes({ scene, solid }) {
  // parked bikes, drawn in the same dark
  const bikeM = solid(BIKE.night, { roughness: 0.5, metalness: 0.3 });
  const bike = (x) => {
    const bike = new T.Group(),
      add = (g, a, h, z, r = 0) => {
        const mesh = new T.Mesh(g, bikeM);
        mesh.position.set(a, h, z);
        mesh.rotation.x = r;
        mesh.castShadow = true;
        bike.add(mesh);
      };
    const wheel = new T.TorusGeometry(0.24, 0.06, 6, 18).rotateY(Math.PI / 2);
    add(wheel, 0, 0.3, -0.62);
    add(wheel, 0, 0.3, 0.62);
    add(new T.BoxGeometry(0.24, 0.3, 0.75), 0, 0.55, -0.35);
    add(new T.BoxGeometry(0.26, 0.1, 0.8), 0, 0.76, -0.3);
    add(new T.BoxGeometry(0.3, 0.1, 0.5), 0, 0.34, 0.2);
    add(new T.BoxGeometry(0.3, 0.62, 0.08), 0, 0.65, 0.48, -0.25);
    add(new T.BoxGeometry(0.62, 0.05, 0.05), 0, 1.02, 0.4);
    bike.position.set(x, ROAD, FRONT + 1.6);
    bike.rotation.set(0, 0.35, -0.1);
    scene.add(bike);
  };
  [-13.5, -12.4, -11.2, -8, -6.9, -5.8, 5.4, 6.5, 7.6, 11.4, 12.5].forEach(bike);
  return { bikeM };
}

/**
 * The drain and tanks under the street
 * @param {Made} made
 */
export function underground({ scene, DAY }) {
  const below = under(scene, DAY);
  return { below };
}
