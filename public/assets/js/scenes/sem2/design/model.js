/** Reads Semester 2's pack (made with tools/scenes/pack-pen.py) and opens its parts out into separate triangles. */
import * as T from "three";
import { download, unzip } from "../../kit/pack.js";

export async function loadModel(name, say) {
  const pack = await unzip(await download(name, say));
  const start = 4 + new DataView(pack).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, start - 4)));

  // Each part is read once or twice, and turned so the stair is at the back of the cut. keep(y) picks triangles by height
  return (name, keep) => {
    const [at, corners, verts] = head.parts[name];
    const tri = new Int32Array(pack, start + at, corners).slice();
    for (let i = 1; i < corners; i++) tri[i] += tri[i - 1];
    const col = [...Array(9)].map((_, c) => {
      const a = new Int16Array(pack, start + at + corners * 4 + c * verts * 2, verts).slice();
      for (let i = 1; i < verts; i++) a[i] += a[i - 1];
      return a;
    });
    const used = [];
    for (let i = 0; i < corners; i += 3) {
      const three = [tri[i], tri[i + 1], tri[i + 2]];
      if (!keep || keep(three.reduce((s, v) => s + col[1][v], 0) / 3 / head.scale)) used.push(...three);
    }
    const geometry = new T.BufferGeometry();
    const put = (key, columns, by) => {
      const a = new Float32Array(used.length * columns.length);
      used.forEach((v, i) => {
        columns.forEach((c, k) => {
          a[i * columns.length + k] = c === null ? 0 : col[c][v] * by[k];
        });
      });
      geometry.setAttribute(key, new T.BufferAttribute(a, columns.length));
    };
    const metres = 1 / head.scale;
    const unit = 1 / 127;
    put("position", [0, 1, 2], [-metres, metres, -metres]);
    put("normal", [3, 4, 5], [-unit, unit, -unit]);
    put("q", [6, 7], [metres, metres]);
    put("id", [8], [1]);
    put("uv", [null, null], []);
    put("rng", [null, null, null, null], []);
    put("rnx", [null, null], []);
    return geometry;
  };
}
