// Night: every lamp in the building added up once into a block of light (0.5 m cells). A lamp lights its own storey only.
import * as T from "three";
export function glow(head, way, B) {
  const nx = 128,
    ny = 90,
    nz = 128,
    a = new Float32Array(nx * ny * nz),
    cx = B.x / nx,
    cy = B.y / ny,
    cz = B.z / nz;
  const lamp = (x, floor, z, power, r = 4.6, h = 2.75) => {
    if (power <= 0) return;
    const i0 = Math.max(0, Math.floor((x - r + 32) / cx)),
      i1 = Math.min(nx - 1, Math.ceil((x + r + 32) / cx)),
      k0 = Math.max(0, Math.floor((z - r + 32) / cz)),
      k1 = Math.min(nz - 1, Math.ceil((z + r + 32) / cz)),
      j0 = Math.max(0, Math.floor((floor - B.y0) / cy)),
      j1 = Math.min(ny - 1, Math.floor((floor + h - B.y0) / cy));
    for (let k = k0; k <= k1; k++)
      for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5) * cx - 32 - x,
          dz = (k + 0.5) * cz - 32 - z,
          q = 1 - (dx * dx + dz * dz) / (r * r);
        if (q > 0) for (let j = j0; j <= j1; j++) a[(k * ny + j) * nx + i] += power * q * q;
      }
  };
  for (const [x, y, z, p] of head.lamps) lamp(x, y, z, p * 0.8, 3.7);
  for (const p of head.stops)
    for (const v of [1.9, 5.9]) {
      const dx = p.at[0] - p.p[0],
        dz = p.at[2] - p.p[2],
        l = Math.hypot(dx, dz);
      lamp(
        p.p[0] + (dx / l) * v,
        p.lv ? p.p[1] - 2.28 : 0,
        p.p[2] + (dz / l) * v,
        p.kind === "service" ? 0.4 : 0.95,
        4.6,
        p.lv ? 2.75 : "SE".includes(p.k) ? 4.3 : 2.75,
      );
    }
  const step = Math.round(4.2 / way.step);
  for (let i = 0; i < way.pts.length; i += step)
    lamp(
      way.pts[i][0],
      Math.round(way.pts[i][1] / 0.3875) * 0.3875,
      way.pts[i][2],
      way.bridge[i] ? 0.45 : 0.42,
      3.4,
      2.4,
    );
  const lap = way.ends[1] / way.step;
  for (let i = 0; i < lap; i += step) {
    lamp(way.pts[i][0] * 0.94, 0, way.pts[i][2] * 0.94, 0.34, 3.6, 1.6);
    lamp(way.pts[i][0], way.pts[i][1] - 3.1, way.pts[i][2], 0.4, 3.6, 2.6);
  }
  for (const [n, base] of [
    ["A", 0],
    ["B", 1.55],
  ]) {
    const c = head.cores[n],
      d = [c.along[0] - c.foot[0], c.along[1] - c.foot[1]],
      w = [c.across[0] - c.foot[0], c.across[1] - c.foot[1]];
    for (let l = 0; l < 9; l++)
      for (const [s, t, p] of [
        [1.9, 1.3, 0.6],
        [2.5, 5.2, 0.5],
        [6, 5.6, 0.4],
      ])
        lamp(c.foot[0] + d[0] * s + w[0] * t, l ? l * 3.1 + base : 0, c.foot[1] + d[1] * s + w[1] * t, p, 4.4);
  }
  for (const [a_, b_] of head.routes)
    if (a_[1] < 0.5)
      for (const k of [0.15, 0.5, 0.85])
        lamp(a_[0] + (b_[0] - a_[0]) * k, 0, a_[2] + (b_[2] - a_[2]) * k, 0.07, 4, 2.4);
  lamp(head.funa[0], 0, head.funa[2], 0.55, 7, 5.5);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        if (!i || !k || i === nx - 1 || k === nz - 1 || j === ny - 1) a[(k * ny + j) * nx + i] = 0; // nothing leaks past the block
  const o = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = Math.min(255, 255 * (1 - Math.exp(-a[i] * 1.15)));
  const t = new T.Data3DTexture(o, nx, ny, nz);
  t.format = T.RedFormat;
  t.type = T.UnsignedByteType;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
