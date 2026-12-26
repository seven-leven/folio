// What fills the rooms, placed from the student's floor plans (x: across, towards the tree side; z: towards the street).
// Each piece is a list of plain solids; the scene merges them by material.
import * as T from "three";
export function contents(mat) {
  const out = new Map(),
    matrix = new T.Matrix4(),
    euler = new T.Euler(),
    quaternion = new T.Quaternion(),
    ONE = new T.Vector3(1, 1, 1);
  const put = (m, g, x, y, z, ry = 0, rx = 0, rz = 0) => {
    const h = g.index ? g.toNonIndexed() : g.clone();
    h.applyMatrix4(matrix.compose(new T.Vector3(x, y, z), quaternion.setFromEuler(euler.set(rx, ry, rz, "YXZ")), ONE));
    out.set(m, [...(out.get(m) ?? []), h.attributes.position.array]);
  };
  // a box standing on y
  const box = (m, x, y, z, w, h, d, ry = 0) => put(m, new T.BoxGeometry(w, h, d), x, y + h / 2, z, ry);
  const rod = (m, x, y, z, r, h, r2 = r) => put(m, new T.CylinderGeometry(r2, r, h, 14), x, y + h / 2, z);
  const turn = (x, z, ry, a, b) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)];
  const chair = (x, y, z, ry, m = mat.timber) => {
    const at = (mm, a, b, h0, w, h, d) => {
      const [X, Z] = turn(x, z, ry, a, b);
      box(mm, X, y + h0, Z, w, h, d, ry);
    };
    at(m, 0, 0, 0.44, 0.42, 0.04, 0.42);
    at(m, 0, -0.2, 0.5, 0.4, 0.38, 0.035);
    for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) at(mat.steel, a, b, 0, 0.025, 0.44, 0.025);
  };
  const legs = (x, y, z, w, d, h) => {
    for (const a of [-1, 1])
      for (const b of [-1, 1]) box(mat.steel, x + (a * w) / 2, y, z + (b * d) / 2, 0.035, h, 0.035);
  };
  const pedestal = (x, y, z, h) => {
    rod(mat.steel, x, y, z, 0.035, h);
    rod(mat.steel, x, y, z, 0.24, 0.025);
  };
  const plant = (x, y, z, h = 1) => {
    rod(mat.pale, x, y, z, 0.13, 0.3, 0.17);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 0.08 + (0.2 * ((i * 7) % 10)) / 10;
      put(
        mat.leaf,
        new T.CircleGeometry(0.11, 5).scale(0.5, 1.5, 1),
        x + Math.cos(a) * r,
        y + 0.36 + (h - 0.36) * (i / 26),
        z + Math.sin(a) * r,
        a,
        0.7,
      );
    }
  };
  const laptop = (x, y, z, ry) => {
    box(mat.dark, x, y, z, 0.32, 0.015, 0.22, ry);
    const [X, Z] = turn(x, z, ry, 0, 0.12);
    put(mat.screen, new T.BoxGeometry(0.32, 0.2, 0.012), X, y + 0.1, Z, ry, 0.25);
  };

  {
    // ground: print shop and shared desks
    const y = 0;
    for (const z of [-2.71, -0.69]) {
      pedestal(1.2, y, z, 0.8);
      for (let i = 0; i < 4; i++) {
        const a = 0.6 + i * 1.57;
        chair(1.2 + Math.sin(a) * 0.72, y, z + Math.cos(a) * 0.72, a + Math.PI);
      }
    }
    laptop(1.35, 0.86, -0.8, 1.2);
    legs(-1.07, y, -2.74, 1.9, 0.4, 0.85); // work bench, with its two printers, paper and shelf
    box(mat.pale, -1.6, 0.9, -2.74, 0.55, 0.34, 0.42);
    box(mat.dark, -1.6, 1.24, -2.74, 0.45, 0.05, 0.32);
    box(mat.screen, -1.42, 1.3, -2.6, 0.12, 0.02, 0.08);
    box(mat.pale, -0.75, 0.9, -2.74, 0.42, 0.26, 0.38);
    box(mat.dark, -0.75, 1.16, -2.74, 0.36, 0.03, 0.3);
    for (let i = 0; i < 5; i++) box(mat.pale, -1.8 + i * 0.36, 0.2, -2.74, 0.3, 0.1 + 0.05 * (i % 3), 0.32);
    box(mat.timber, -1.07, 0.16, -2.74, 1.9, 0.03, 0.42);
    box(mat.dark, -0.5, 0.9, -1.5, 0.34, 0.03, 0.2);
    put(mat.screen, new T.BoxGeometry(0.42, 0.27, 0.02), -0.5, 1.12, -1.5); // the till
    for (const x of [-0.87, -1.66]) {
      rod(mat.pale, x, y, 0.75, 0.27, 0.42, 0.29);
    }
    for (const x of [0.65, -0.74]) {
      chair(x, y, -4.1, Math.PI, mat.furn);
      laptop(x, 0.9, -4.85, Math.PI);
    }
    rod(mat.pale, 3.05, 0.9, -1.9, 0.13, 0.3);
    box(mat.dark, 3.08, 0.9, -1.1, 0.3, 0.32, 0.26);
    for (let i = 0; i < 4; i++) rod(mat.furn, 3.05, 0.9, -0.75 + i * 0.12, 0.035, 0.09); // pantry
    box(mat.timber, 3.1, 1.5, -1.25, 0.24, 0.03, 1.9);
    for (let i = 0; i < 9; i++)
      box(i % 3 ? mat.furn : mat.mauve, 3.1, 1.53, -2 + i * 0.18, 0.17, 0.16 + 0.05 * (i % 4), 0.05 + 0.02 * (i % 2));
    // benches round the tree, on gravel
    const bench = (x, z, ry) => {
      for (let i = 0; i < 4; i++) {
        const [X, Z] = turn(x, z, ry, 0, -0.17 + i * 0.12);
        box(mat.timber, X, 0.42, Z, 1.7, 0.035, 0.09, ry);
      }
      for (let i = 0; i < 3; i++) {
        const [X, Z] = turn(x, z, ry, 0, -0.26 - i * 0.03);
        box(mat.timber, X, 0.55 + i * 0.13, Z, 1.7, 0.09, 0.03, ry);
      }
      for (const a of [-0.7, 0.7]) {
        const [X, Z] = turn(x, z, ry, a, 0);
        box(mat.steel, X, 0, Z, 0.05, 0.42, 0.42, ry);
      }
    };
    bench(1.45, 1.95, 0);
    bench(0.62, 3.95, Math.PI / 2);
  }
  {
    // first, hung: shared desks
    const y = 3.05;
    for (const [x, z] of [
      [1.59, -3.33],
      [1.51, -0.64],
    ]) {
      pedestal(x, y, z, 0.75);
      for (let i = 0; i < 4; i++) {
        const a = 0.3 + i * 1.57;
        chair(x + Math.sin(a) * 0.7, y, z + Math.cos(a) * 0.7, a + Math.PI);
      }
    }
    for (const z of [-3.8, -1.52]) {
      legs(-0.82, y, z, 0.42, 0.86, 0.8);
      chair(-1.32, y, z, Math.PI / 2, mat.furn);
      laptop(-0.82, y + 0.85, z, Math.PI / 2);
    }
    laptop(1.45, y + 0.8, -3.5, 2.2);
    plant(2.25, y, -4.2, 1.2);
  }
  {
    // second: yoga and wellness
    const y = 5.9,
      matt = (x, z) => box(mat.blue, x, y, z, 0.62, 0.02, 1.8);
    matt(2.75, -3.3);
    matt(1.7, -3.3);
    matt(2.05, -1.2);
    matt(0.45, -1);
    matt(1.55, 0.9);
    for (const [x, z] of [
      [2.75, -4.3],
      [1.7, -4.3],
    ])
      rod(mat.mauve, x, y + 0.02, z, 0.09, 0.09);
    // the toilet and its basin, as the section cuts them
    box(mat.white, -0.86, y + 0.42, -3.75, 0.2, 0.42, 0.44);
    put(mat.white, new T.CylinderGeometry(0.22, 0.15, 0.42, 18).scale(1.2, 1, 1), -1.16, y + 0.21, -3.75);
    box(mat.white, -1.9, y + 0.75, -3.35, 0.4, 0.14, 0.45);
    box(mat.timber, -1.05, y + 0.45, -1.5, 0.35, 0.05, 1.2);
    for (let i = 0; i < 4; i++) {
      rod(mat.steel, -0.95, y + 1.7, -2 + i * 0.32, 0.012, 0.1);
      if (i % 2) box(mat.blue, -0.98, y + 1.05, -2 + i * 0.32, 0.06, 0.65, 0.2);
    }
    plant(-0.35, y, -4.15, 1.3);
    plant(2.9, y, 1.7, 1.1);
  }
  {
    // third: kitchen, dining, living
    const y = 8.85;
    box(mat.pale, -1.35, y, -4.2, 2.45, 0.88, 0.55);
    box(mat.dark, -1.35, y + 0.88, -4.18, 2.5, 0.04, 0.62);
    box(mat.timber, -1.35, y + 1.55, -4.32, 2.45, 0.7, 0.34);
    rod(mat.steel, -0.8, y + 0.92, -4.2, 0.13, 0.16);
    rod(mat.steel, -1.25, y + 0.92, -4.2, 0.1, 0.1);
    box(mat.pale, -0.28, y, -2.6, 0.55, 0.88, 1.5);
    box(mat.dark, -0.3, y + 0.88, -2.6, 0.62, 0.04, 1.55);
    box(mat.timber, -0.18, y + 1.55, -2.7, 0.34, 0.7, 1.7); // section's second counter
    for (let i = 0; i < 3; i++) rod(i % 2 ? mat.mauve : mat.furn, -0.2, y + 0.92, -3.1 + i * 0.2, 0.05, 0.2);
    box(mat.timber, 1.2, y + 0.72, 0.95, 1.5, 0.05, 0.85);
    legs(1.2, y, 0.95, 1.35, 0.7, 0.72); // dining
    for (const x of [0.8, 1.55]) {
      chair(x, y, 0.35, 0);
      chair(x, y, 1.55, Math.PI);
    }
    chair(2.15, y, 0.95, -Math.PI / 2);
    rod(mat.furn, 1.2, y + 0.77, 0.95, 0.12, 0.08, 0.18);
    rod(mat.steel, 1.2, y + 1.75, 0.95, 0.01, 1.0);
    put(mat.lamp, new T.CylinderGeometry(0.07, 0.24, 0.18, 20, 1, true), 1.2, y + 1.7, 0.95);
    box(mat.rug, 1.4, y, 3.85, 2.3, 0.015, 2.1);
    const sofa = (x, z, w, ry) => {
      const at = (a, b, h0, ww, h, d) => {
        const [X, Z] = turn(x, z, ry, a, b);
        box(mat.furn, X, y + h0, Z, ww, h, d, ry);
      };
      at(0, 0, 0.08, w, 0.32, 0.8);
      at(0, -0.33, 0.4, w, 0.4, 0.17);
      for (const s of [-1, 1]) {
        at((s * (w - 0.16)) / 2, 0, 0.4, 0.16, 0.2, 0.8);
        at((s * (w - 0.36)) / 4, 0.06, 0.4, (w - 0.4) / 2, 0.12, 0.62);
      }
    };
    sofa(1.35, 2.85, 1.7, 0);
    sofa(2.8, 4.25, 1.5, -Math.PI / 2);
    box(mat.mauve, 0.85, y + 0.52, 2.75, 0.36, 0.34, 0.12, 0.2);
    box(mat.dark, 1.6, y + 0.36, 4.25, 0.65, 0.04, 1.05);
    legs(1.6, y, 4.25, 0.55, 0.9, 0.36);
    rod(mat.white, 1.6, y + 0.4, 4.25, 0.09, 0.07, 0.17);
    for (let i = 0; i < 5; i++)
      put(
        mat.mauve,
        new T.SphereGeometry(0.05, 8, 6),
        1.6 + Math.cos(i * 1.26) * 0.08,
        y + 0.5,
        4.25 + Math.sin(i * 1.26) * 0.08,
      );
    box(mat.pale, -0.3, y, 3.5, 0.36, 0.45, 1.5);
    box(mat.dark, -0.3, y + 0.52, 3.5, 0.05, 0.72, 1.25);
    plant(3, y, 2.4, 1.5);
    box(mat.furn, 2.15, y + 0.2, -1.2, 0.95, 0.3, 1.8);
    box(mat.white, 2.15, y + 0.5, -0.5, 0.6, 0.1, 0.35);
  }
  {
    // fourth: bedroom, study, the curved shelf and the skylight
    const y = 11.85,
      bedX = -0.35,
      bedZ = -3.2;
    box(mat.timber, bedX, y + 0.1, bedZ, 1.95, 0.22, 1.65);
    box(mat.white, bedX - 0.05, y + 0.32, bedZ, 1.9, 0.2, 1.6);
    box(mat.mauve, bedX - 0.55, y + 0.5, bedZ, 0.9, 0.05, 1.66);
    for (const s of [-0.4, 0.4]) box(mat.white, bedX + 0.68, y + 0.52, bedZ + s, 0.38, 0.13, 0.62);
    put(
      mat.timber,
      new T.CylinderGeometry(0.85, 0.85, 0.06, 28, 1, false, 0, Math.PI).scale(1, 1, 0.75),
      bedX + 1.02,
      y + 0.6,
      bedZ,
      0,
      0,
      Math.PI / 2,
    );
    box(mat.timber, bedX + 1.02, y + 0.1, bedZ, 0.06, 0.5, 1.7);
    box(mat.timber, bedX + 0.85, y, bedZ + 1.12, 0.4, 0.42, 0.36);
    rod(mat.steel, bedX + 0.85, y + 0.42, bedZ + 1.12, 0.03, 0.2);
    put(mat.lamp, new T.CylinderGeometry(0.07, 0.13, 0.16, 16, 1, true), bedX + 0.85, y + 0.7, bedZ + 1.12);
    // seven curved shelves on rods, around the study
    const curveX = 1.1,
      curveZ = 0.95,
      arc = (r0, r1, a0, a1, h) => {
        const shape = new T.Shape();
        shape.absarc(0, 0, r1, a0, a1, false);
        shape.absarc(0, 0, r0, a1, a0, true);
        return new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 22 }).rotateX(-Math.PI / 2);
      };
    for (let i = 0; i < 7; i++)
      put(mat.timber, arc(1.85, 2.12, 0.55, 1.85, 0.035), curveX, y + 0.25 + i * 0.32, curveZ);
    for (const a of [0.6, 1.0, 1.4, 1.8])
      rod(mat.steel, curveX + Math.cos(a) * 1.98, y, curveZ - Math.sin(a) * 1.98, 0.014, 2.5);
    for (let i = 0; i < 30; i++) {
      const angle = 0.65 + ((i * 0.37) % 1.12),
        radius = 1.98,
        h = 0.15 + (0.08 * ((i * 3) % 4)) / 3;
      if (i % 6 === 5)
        rod(
          mat.white,
          curveX + Math.cos(angle) * radius,
          y + 0.285 + (i % 6) * 0.32,
          curveZ - Math.sin(angle) * radius,
          0.06,
          0.12,
        );
      else
        for (let k = 0; k < 4; k++)
          box(
            [mat.furn, mat.mauve, mat.blue, mat.pale][(i + k) % 4],
            curveX + Math.cos(angle + k * 0.022) * radius,
            y + 0.285 + (i % 6) * 0.32,
            curveZ - Math.sin(angle + k * 0.022) * radius,
            0.17,
            h,
            0.035,
            angle,
          );
    }
    put(mat.timber, arc(0.45, 1.05, -Math.PI, 0, 0.045), curveX, y + 0.74, curveZ);
    for (const a of [0.15, 1.57, 3])
      rod(mat.steel, curveX + Math.cos(a) * 0.8, y, curveZ + Math.sin(a) * 0.8, 0.018, 0.74);
    rod(mat.timber, curveX, y + 0.45, curveZ + 0.05, 0.19, 0.04);
    rod(mat.steel, curveX, y, curveZ + 0.05, 0.03, 0.45);
    laptop(curveX + 0.1, y + 0.785, curveZ + 0.78, 0);
    [
      [0.62, 14.5],
      [0.5, 14.36],
      [0.36, 14.22],
      [0.22, 14.08],
    ].forEach(([r, h]) => rod(mat.lamp, 1.1, h, 0.5, r, 0.02));
    for (let i = 0; i < 6; i++)
      rod(mat.steel, 1.1 + Math.cos(i * 1.05) * 0.3, 14.1, 0.5 + Math.sin(i * 1.05) * 0.3, 0.006, 0.65);
  }
  {
    // terrace: the barbecue bowl gets its legs, grill, coals and tools
    const tableX = -0.28,
      tableZ = -0.05;
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + i * 2.094,
        d = new T.Vector3(Math.cos(a) * 0.17, -1.05, Math.sin(a) * 0.17);
      put(
        mat.steel,
        new T.CylinderGeometry(0.018, 0.018, 1.07, 8).applyQuaternion(
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().normalize()),
        ),
        tableX + Math.cos(a) * 0.38,
        15.42,
        tableZ + Math.sin(a) * 0.38,
      );
    }
    rod(mat.dark, tableX, 16.2, tableZ, 0.5, 0.02);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 0.44 * Math.sqrt(i / 26);
      put(
        i % 3 ? mat.ember : mat.dark,
        new T.IcosahedronGeometry(0.05, 0),
        tableX + Math.cos(a) * r,
        16.25,
        tableZ + Math.sin(a) * r,
        i,
      );
    }
    for (let i = -8; i <= 8; i++) {
      const h = Math.sqrt(0.55 ** 2 - (i * 0.064) ** 2);
      box(mat.steel, tableX + i * 0.064, 16.37, tableZ, 0.01, 0.01, h * 2);
    }
    for (const z of [-0.25, 0.25]) box(mat.steel, tableX, 16.365, tableZ + z, 0.96, 0.012, 0.014);
    for (const [x, z] of [
      [-0.2, 0.1],
      [0.05, -0.15],
      [0.18, 0.2],
      [-0.12, -0.28],
    ])
      put(mat.mauve, new T.SphereGeometry(0.075, 10, 6).scale(1.3, 0.4, 0.8), tableX + x, 16.41, tableZ + z, x * 9);
    put(mat.steel, new T.TorusGeometry(0.565, 0.014, 6, 36).rotateX(Math.PI / 2), tableX, 16.37, tableZ);
    box(mat.timber, tableX - 0.78, 16.3, tableZ, 0.34, 0.03, 0.5);
    for (let i = 0; i < 3; i++) box(mat.steel, tableX - 0.86 + i * 0.08, 15.95, tableZ + 0.27, 0.02, 0.36, 0.012);
  }
  for (let i = 0; i < 1500; i++) {
    const chance = (n) => {
        const v = Math.sin(i * n + n) * 43758.5;
        return v - Math.floor(v);
      },
      x = -2.1 + chance(12.9) * 4.3,
      z = -3.7 + chance(78.2) * 3.2;
    if (Math.sin(x * 2.3) + Math.cos(z * 2.9 + x) < -0.35) continue;
    const hang = chance(5.1) > 0.9 ? chance(9.7) * 0.5 : 0;
    put(
      mat.leaf,
      new T.CircleGeometry(0.1, 5).scale(1, 0.6, 1),
      x,
      17.52 + chance(3.3) * 0.16 - hang,
      z,
      chance(1.7) * 6,
      chance(2.3) * 3,
    );
  }
  for (const z of [-2.9, -1.5]) {
    box(mat.timber, 0.75, 15.35, z, 0.3, 0.05, 1);
  }
  plant(2.2, 14.9, -4, 1);
  plant(2.2, 14.9, 0.6, 0.9);
  return out;
}
