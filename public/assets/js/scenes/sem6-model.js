/** Reads Semester 6's pack (made with tools/scenes/pack-house.py): the words and places, and each part's triangles. */
import * as T from "three";

export async function loadHouse(url, say) {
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
  const { head, walk } = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, start - 4)));

  const part = (name) => {
    const [at, verts, tris, scale] = head.parts[name];
    const low = new Uint8Array(pack, start + at, verts * 6);
    const pos = new Float32Array(verts * 3);
    for (let c = 0; c < 3; c++)
      for (let i = 0, v = 0; i < verts; i++) {
        const k = c * verts + i;
        v = ((v + (low[k] | (low[k + verts * 3] << 8))) << 16) >> 16;
        pos[i * 3 + c] = v / scale;
      }
    const n = tris * 3;
    const b = new Uint8Array(pack, start + at + verts * 6, n * 4);
    const word = (k) => b[k] | (b[k + n] << 8) | (b[k + n * 2] << 16) | (b[k + n * 3] << 24);
    const tri = new Uint32Array(n);
    for (let i = 0, first = 0; i < tris; i++) {
      first += word(i);
      tri[i * 3] = first;
      tri[i * 3 + 1] = first + word(tris + i);
      tri[i * 3 + 2] = first + word(tris * 2 + i);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setIndex(new T.BufferAttribute(tri, 1));
    return g;
  };
  return { head, walk, part };
}
