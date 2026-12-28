// Below the street, from the board's systems diagram: a french drain at the kerb takes the flood water to a soak tank,
// which lets it into the ground; the rain water tank (5 cbm) sits beside it. Depths and pipe runs are assumed.
import * as T from "three";
import { ease } from "../../kit/ease.js";
import { earthVertex, earthFragment } from "../shaders/underground.js";
import { DROP, INK } from "../palette.js";
export function under(scene, DAY) {
  const group = new T.Group();
  scene.add(group);
  const WEST = -1.6,
    EAST = 3.75,
    NORTH = -1.75,
    SOUTH = 6.54,
    DEEP = -2.3;
  const uniforms = { uDay: DAY, uT: { value: 0 }, uSoak: { value: 0 } };
  const earth = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: uniforms,
    vertexShader: earthVertex,
    fragmentShader: earthFragment,
  });
  const wall = (g, x, y, z) => {
    g.translate(x, y, z);
    const mesh = new T.Mesh(g, earth);
    group.add(mesh);
  };
  const face = (z0, z1, y0, y1, x = WEST) =>
    wall(new T.PlaneGeometry(z1 - z0, y1 - y0).rotateY(-Math.PI / 2), x, (y0 + y1) / 2, (z0 + z1) / 2);
  face(-70, NORTH, DEEP, -0.33);
  face(SOUTH, 9.92, DEEP, -0.5);
  face(9.92, 70, DEEP, -0.33);
  face(-70, 70, -16, DEEP);
  face(NORTH, SOUTH, DEEP, -0.33, EAST);
  for (const z of [NORTH, SOUTH])
    wall(new T.PlaneGeometry(EAST - WEST, -0.33 - DEEP), (WEST + EAST) / 2, (DEEP - 0.33) / 2, z);
  wall(
    new T.PlaneGeometry(EAST - WEST, SOUTH - NORTH).rotateX(-Math.PI / 2),
    (WEST + EAST) / 2,
    DEEP,
    (NORTH + SOUTH) / 2,
  );
  const flat = (n, d) => {
      const material = new T.MeshLambertMaterial({ side: T.DoubleSide });
      material.userData = { n: new T.Color(n), d: new T.Color(d) };
      flats.push(material);
      return material;
    },
    flats = [];
  const conc = flat(0x7d8096, 0xb9b0b6),
    pipe = flat(0xc2c4d2, 0xf3eeee),
    hole = flat(0x10131f, INK),
    stone = flat(0x8e92aa, 0xbdb3b6);
  const box = (m, x, y, z, w, h, d) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  box(conc, (WEST + EAST) / 2, -0.42, (SOUTH + 9.92) / 2, EAST - WEST, 0.22, 9.92 - SOUTH);
  box(conc, (WEST + EAST) / 2, -0.39, 5.6, EAST - WEST, 0.16, 0.62);
  for (const z of [0.1, 5.05]) {
    box(conc, 3.3, -1.5, z, 0.85, 0.3, 0.85);
    box(conc, 3.38, -0.85, z, 0.32, 1.1, 0.32);
  } // pad footings
  // gravel: the drain's trench and the bed round the soak tank
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    pose = new T.Object3D();
  const heap = (count, x0, x1, y0, y1, z0, z1, skip) => {
    const stones = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), stone, count);
    for (let i = 0; i < count; i++) {
      let x, y, z;
      do {
        x = x0 + random() ** 1.6 * (x1 - x0);
        y = y0 + random() * (y1 - y0);
        z = z0 + random() * (z1 - z0);
      } while (skip?.(x, y, z));
      pose.position.set(x, y, z);
      pose.scale.set(0.05 + random() * 0.04, 0.04 + random() * 0.03, 0.05 + random() * 0.04);
      pose.rotation.set(random() * 6, random() * 6, random() * 6);
      pose.updateMatrix();
      stones.setMatrixAt(i, pose.matrix);
      stones.setColorAt(i, new T.Color().setScalar(0.72 + random() * 0.5));
    }
    stones.frustumCulled = false;
    group.add(stones);
  };
  heap(
    1500,
    WEST + 0.06,
    EAST,
    -1.4,
    -0.36,
    6.03,
    6.5,
    (x, y, z) => x < WEST + 0.4 && Math.hypot(y + 1.1, z - 6.26) < 0.17,
  );
  heap(900, 0.55, 2.0, DEEP + 0.05, -2.0, 2.35, 5.2);
  heap(260, 0.6, 1.6, -2.0, -1.0, 2.32, 2.55);
  heap(260, 0.6, 1.6, -2.0, -1.35, 4.97, 5.2);
  const tube = (a, b, rad) => {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      mesh = new T.Mesh(new T.CylinderGeometry(rad, rad, A.distanceTo(B), 20, 1, true), pipe);
    mesh.position.copy(A).lerp(B, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    group.add(mesh);
  };
  tube([WEST - 0.01, -1.1, 6.26], [EAST, -1.1, 6.26], 0.13);
  const mouth = new T.Mesh(new T.CircleGeometry(0.115, 24).rotateY(-Math.PI / 2), hole);
  mouth.position.set(WEST, -1.1, 6.26);
  group.add(mouth);
  tube([0.9, -1.12, 6.2], [0.9, -1.2, 4.9], 0.1);
  tube([0.9, -0.92, 2.55], [0.9, -0.92, 1.1], 0.07);
  tube([1.2, -0.3, -0.9], [1.2, -0.8, -0.9], 0.07); // to the soak tank; the rain tank's overflow; down from the roof
  // the two tanks, dashed as on the board
  const dash = new T.LineDashedMaterial({ dashSize: 0.13, gapSize: 0.08 }),
    glassy = new T.MeshLambertMaterial({
      color: 0xcfd6ea,
      transparent: true,
      opacity: 0.13,
      side: T.DoubleSide,
      depthWrite: false,
    });
  const tank = (z, y, col, slots) => {
    const geometry = new T.BoxGeometry(1.9, 1.2, 2.2),
      edges = new T.LineSegments(new T.EdgesGeometry(geometry), dash);
    edges.computeLineDistances();
    const tank = new T.Mesh(geometry, glassy);
    tank.renderOrder = 3;
    for (const o of [edges, tank]) {
      o.position.set(1.6, y, z);
      group.add(o);
    }
    const waterGeometry = new T.BoxGeometry(1.84, 1, 2.14).translate(0, 0.5, 0),
      waterMaterial = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.74 }),
      water = new T.Mesh(waterGeometry, waterMaterial);
    water.position.set(1.6, y - 0.59, z);
    group.add(water);
    if (slots)
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 4; j++) box(hole, 0.645, y - 0.42 + j * 0.28, z - 0.9 + i * 0.3, 0.01, 0.035, 0.13);
    return water;
  };
  const soak = tank(3.75, -1.38, 0x4f9fb4, true),
    rain = tank(0.0, -1.38, 0x4a6fae, false);
  rain.scale.y = 0.86;
  // the water itself, as drops: through the gravel, along the pipe, into the tank, and out into the sand
  const dropM = new T.MeshBasicMaterial({ color: DROP }),
    DROPS = 150,
    drops = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), dropM, DROPS * 2);
  drops.frustumCulled = false;
  group.add(drops);
  const chances = Array.from({ length: DROPS * 2 }, () => [random(), random(), random(), random()]);
  const words = /** @type {[string, number, number][]} */ ([
    ["French drain", 7.62, -1.1],
    ["Soak tank", 3.75, -2.52],
    ["Rain water tank, 5 cbm", 0.25, -2.52],
  ]).map(([label, z, y]) => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 80;
    const pen = canvas.getContext("2d");
    pen.font = "500 46px system-ui";
    pen.fillStyle = "#fff";
    pen.textAlign = "center";
    pen.fillText(label, 320, 56);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map: texture, transparent: true, depthTest: false, fog: false, toneMapped: false }),
    );
    sprite.position.set(-1.0, y, z);
    sprite.scale.set(3.5, 0.4375, 1);
    sprite.renderOrder = 20;
    group.add(sprite);
    return sprite;
  });
  const inkN = new T.Color(0xcdd6f5),
    inkD = new T.Color(INK);
  return (all, day, time) => {
    group.visible = all > 0.69;
    if (!group.visible) return;
    const dug = Math.max(0, (all - 0.87) / 0.13),
      flow = ease(0.1, 0.3, dug) * (1 - 0.65 * ease(0.85, 1, dug)),
      out = ease(0.45, 0.7, dug);
    uniforms.uT.value = time;
    uniforms.uSoak.value = ease(0.45, 1, dug);
    for (const m of flats) m.color.lerpColors(m.userData.n, m.userData.d, day);
    dash.color.lerpColors(inkN, inkD, day);
    soak.scale.y = 0.08 + 0.86 * ease(0.25, 0.75, dug) - 0.2 * ease(0.82, 1, dug) + Math.sin(time * 1.3) * 0.006;
    dropM.color.set(DROP).lerp(new T.Color(0x2f8aa6), day);
    for (let i = 0; i < DROPS * 2; i++) {
      const [start, drift, size, pace] = chances[i];
      let shown;
      if (i < DROPS) {
        const along = (time * (0.1 + 0.05 * pace) + start) % 1;
        if (along < 0.4) {
          const q = along / 0.4;
          pose.position.set(
            WEST + 0.02 - 0.05 * drift,
            -0.3 - 0.78 * q,
            6.1 + 0.33 * size + Math.sin(q * 17 + drift * 9) * 0.03,
          );
        } else if (along < 0.8) {
          const q = (along - 0.4) / 0.4;
          pose.position.set(0.78, -1.06 - 0.08 * q - 0.05 * drift, 5.98 - 1.08 * q);
        } else {
          const q = (along - 0.8) / 0.2,
            fl = -1.96 + soak.scale.y;
          pose.position.set(0.63, -1.16 + (fl + 1.16) * q * q, 4.8 - 0.25 * q * (0.5 + drift));
        }
        shown = flow * (along > 0.4 && along < 0.44 ? 0 : 1);
        pose.scale.set(1, along < 0.4 || along > 0.8 ? 1.5 : 0.8, along < 0.4 || along > 0.8 ? 0.8 : 1.7);
      } else {
        const p = (time * (0.05 + 0.04 * pace) + start) % 1;
        pose.position.set(WEST - 0.012, -2.28 - 0.78 * p, 3.75 + (drift - 0.5) * (2.2 + 1.3 * p));
        shown = out * Math.sin(p * 3.14);
        pose.scale.set(1, 1.7, 0.8);
      }
      pose.rotation.set(0, 0, 0);
      pose.scale.multiplyScalar((0.02 + 0.014 * size) * shown + 1e-5);
      pose.updateMatrix();
      drops.setMatrixAt(i, pose.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
    for (const s of words) {
      s.material.opacity = ease(0.05, 0.3, dug);
      s.material.color.lerpColors(inkN, inkD, day);
      s.visible = s.material.opacity > 0.01;
    }
  };
}
