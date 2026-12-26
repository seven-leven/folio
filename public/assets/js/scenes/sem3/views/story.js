// The needle moment, after the parti on the board: stress, contained, pinpointed, released; then the section.
import * as T from "three";
import { ease } from "../../kit/ease.js";
import { townPlace, townWindows, townColour, townGlow } from "../shaders/story.js";
const land_ = (a, b, v) => {
  v = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return v >= 1 ? 1 : 1 - (1 - v) ** 3;
};
export const TOWN = { uRel: { value: 0 }, uHit: { value: -1 }, uDay: null };
// everything that belongs to the city: grey until the release reaches it, then stirred with the atoll colours of the palette artwork
export const town = (m, DAY, amount = 1) => {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r);
    s.uniforms.uRel = TOWN.uRel;
    s.uniforms.uHit = TOWN.uHit;
    if (!s.uniforms.uDay) s.uniforms.uDay = DAY;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n varying vec3 vT;")
      .replace("#include <project_vertex>", townPlace);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", townWindows({ s }))
      .replace("#include <color_fragment>", townColour({ amount }))
      .replace("#include <emissivemap_fragment>", townGlow);
  };
  m.customProgramCacheKey = () => "town" + amount + (before ? before.toString().length : 0) + m.type;
  return m;
};
// which storey a piece belongs to, by height
export const storey = (y) => [2.7, 5.52, 8.48, 11.48, 14.52].filter((v) => y >= v).length;

export const story = ({ S, F, G, steel, needles, DAY, tree, folk, wet, slabs, MAUVE }) => {
  // the stress: grey blocks jammed into the gap
  const stone = town(
      new T.MeshLambertMaterial({
        color: 0xc3c5cc,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
      DAY,
      0,
    ),
    wire = new T.LineBasicMaterial({ color: 0xb9c0dc, transparent: true });
  const pile = [
    [-1.75, 1.3, 2.9, 3.1, 0.06, 0.1],
    [1.7, 1.25, 2.7, 3.0, -0.05, -0.18],
    [0.1, 1.2, -1.6, 3.2, 0.02, 0.3],
    [-1.5, 4.15, 2.3, 2.8, 0.12, -0.32],
    [1.5, 4.1, 1.9, 2.9, -0.16, 0.24],
    [0.2, 6.75, 2.3, 2.9, 0.2, 0.5],
    [-1.6, 6.6, -1.2, 2.6, -0.1, 0.2],
    [0.7, 9.35, 1.5, 2.6, -0.26, -0.35],
    [-0.5, 11.7, 2.2, 2.1, 0.34, 0.6],
  ].map(([x, y, z, w, rz, ry], i) => {
    const g = new T.BoxGeometry(w, w, w),
      m = new T.Mesh(g, stone),
      e = new T.LineSegments(new T.EdgesGeometry(g), wire);
    m.castShadow = m.receiveShadow = true;
    const o = new T.Group();
    o.add(m, e);
    o.position.set(x, y - 0.1, z);
    o.userData.layer = "design";
    S.add(o);
    return { o, m, x, y: y - 0.1, z, rz, ry, i };
  });
  const tip = new T.Mesh(new T.ConeGeometry(2.2, 4, 12).rotateX(Math.PI), steel);
  tip.position.y = -2.2;
  F.add(tip);
  const M = new T.Object3D(),
    off = [0, 0, 0, 0, 0, 0],
    bend = Array.from({ length: slabs.count }, (_, i) => {
      const r = (n) => {
        const v = Math.sin(i * 12.9 + n * 78.2) * 43758.5;
        return v - Math.floor(v) - 0.5;
      };
      return [r(1) * 0.42, r(2) * 0.3, r(3) * 0.5, r(4) * 0.12 - (r(5) > 0.3 ? 0.14 : 0)];
    });
  let mended = -1;
  const pale = new T.Color(0xa8b2da),
    none = new T.Color(0),
    lilac = new T.Color(MAUVE),
    stoneLine = new T.Color();
  return (s, day) => {
    // 1 the needle falls, 2 opens into the frame
    const fall = Math.max(0, Math.min(1, (s - 0.02) / 0.16)) ** 1.35,
      open = ease(0.215, 0.31, s),
      hit = (s - 0.18) / 0.2;
    F.visible = s > 0.02;
    F.position.y = 34 * (1 - fall);
    F.scale.set(0.06 + 0.94 * open, 1, 0.04 + 0.96 * open);
    tip.visible = open < 0.5;
    steel.emissive.lerpColors(none, pale, (1 - open) * (1.3 - 1.3 * day));
    TOWN.uHit.value = hit > 0 && hit < 1 ? hit : -1;
    // the blocks jolt, turn to wire, square up inside the frame, and are gone
    const jolt = hit > 0 ? Math.exp(-hit * 9) * Math.sin(hit * 46) : 0,
      solid_ = 1 - ease(0.26, 0.34, s),
      line = 1 - ease(0.36, 0.46, s),
      square = ease(0.25, 0.36, s);
    stone.opacity = solid_;
    stone.depthWrite = solid_ > 0.98;
    wire.opacity = (0.55 + 0.45 * (1 - solid_)) * line;
    stoneLine.set(day > 0.5 ? 0x4a4357 : 0xb9c0dc);
    wire.color.lerpColors(stoneLine, lilac, 1 - solid_);
    for (const b of pile) {
      b.o.visible = line > 0.001;
      b.m.visible = b.m.castShadow = solid_ > 0.01;
      b.o.position.set(b.x + jolt * 0.12 * (b.x > 0 ? 1 : -1), b.y + Math.abs(jolt) * 0.05 * b.i, b.z);
      b.o.rotation.set(0, b.ry * (1 - square), b.rz * (1 - square) + jolt * 0.03);
    }
    // 3 floors thread down the needle; the first waits on the ground for its cables
    const drop = (a) => 30 * (1 - land_(a, a + 0.1, s)),
      hang = ease(0.5, 0.585, s),
      after = Math.max(0, s - 0.585),
      sway = s > 0.5 ? Math.sin(after * 150) * Math.exp(-after * 42) * 0.1 : 0,
      low = -2.78 * (1 - hang) + sway;
    off[1] = drop(0.3) + low;
    off[2] = drop(0.33);
    off[3] = drop(0.36);
    off[4] = drop(0.39);
    off[5] = drop(0.42);
    off[0] = -4.6 * (1 - land_(0.535, 0.61, s));
    G.forEach((g, i) => {
      g.position.y = off[i];
      g.visible = i === 0 ? s > 0.535 : off[i] < 29.9;
    });
    const reach = ease(0.44, 0.5, s); // cables run down to the waiting floor, then haul it up
    for (const n of needles) {
      const { lo, hi } = n.userData;
      n.visible = reach > 0.01;
      const y = hi.y + (lo.y + low - hi.y) * reach;
      n.scale.y = Math.hypot((lo.x - hi.x) * reach, y - hi.y, (lo.z - hi.z) * reach);
      n.position.set(hi.x + ((lo.x - hi.x) * reach) / 2, (hi.y + y) / 2, hi.z + ((lo.z - hi.z) * reach) / 2);
      n.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(
          hi.x - (hi.x + (lo.x - hi.x) * reach),
          hi.y - y,
          hi.z - (hi.z + (lo.z - hi.z) * reach),
        ).normalize(),
      );
    }
    // 4 the release
    const rel = Math.max(0, Math.min(1, (s - 0.6) / 0.1));
    TOWN.uRel.value = rel;
    wet.uW.value = 1 - 0.35 * ease(0.6, 0.69, s) - 0.65 * ease(0.89, 0.985, s);
    const grow = ease(0.57, 0.68, s);
    tree.visible = grow > 0.01;
    tree.scale.set(0.3 + 0.7 * grow, grow, 0.3 + 0.7 * grow);
    const mend = ease(0.6, 0.67, s);
    if (mend !== mended) {
      mended = mend;
      bend.forEach(([a, b, c, d], i) => {
        const k = 1 - mend;
        M.position.set(-45 + i * 0.6, slabs.userData.y + d * k, slabs.userData.z);
        M.rotation.set(a * k, b * k, c * k);
        M.updateMatrix();
        slabs.setMatrixAt(i, M.matrix);
      });
      slabs.instanceMatrix.needsUpdate = true;
    }
    for (const f of folk) {
      const u = f.userData,
        k = ease(0.62 + u.i * 0.004, 0.67 + u.i * 0.004, s);
      f.visible = k > 0.02;
      if (u.walk) {
        f.position.x = u.x + (1 - ease(0.6, 0.71, s)) * u.walk;
        f.position.y = u.y + Math.abs(Math.sin(f.position.x * 3.2)) * 0.03 * (k < 1 ? 1 : 0);
      } else {
        f.scale.y = k;
        f.position.y = u.y - (u.h / 2) * (1 - k);
      }
    }
    return (i) => ease(0.585 + i * 0.018, 0.605 + i * 0.018, s); // lamps, floor by floor
  };
};
