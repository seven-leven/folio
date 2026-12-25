/** Reads Semester 2's pack (made with tools/scenes/pack-pen.py) and opens its parts out into separate triangles. */
import * as T from "three";

export async function loadModel(url, say) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  const total = Number(res.headers.get("content-length")) || 0;
  const chunks = [];
  let got = 0;
  for (const reader = res.body.getReader(); ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    if (total) say(`Loading the scene… ${Math.min(100, Math.round((got / total) * 100))}%`);
  }
  const zipped = new Blob(chunks).stream().pipeThrough(new DecompressionStream("gzip"));
  const pack = await new Response(zipped).arrayBuffer();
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
    const g = new T.BufferGeometry();
    const put = (key, columns, by) => {
      const a = new Float32Array(used.length * columns.length);
      used.forEach((v, i) => {
        columns.forEach((c, k) => {
          a[i * columns.length + k] = c === null ? 0 : col[c][v] * by[k];
        });
      });
      g.setAttribute(key, new T.BufferAttribute(a, columns.length));
    };
    const m = 1 / head.scale;
    const n = 1 / 127;
    put("position", [0, 1, 2], [-m, m, -m]);
    put("normal", [3, 4, 5], [-n, n, -n]);
    put("q", [6, 7], [m, m]);
    put("id", [8], [1]);
    put("uv", [null, null], []);
    put("rng", [null, null, null, null], []);
    put("rnx", [null, null], []);
    return g;
  };
}
