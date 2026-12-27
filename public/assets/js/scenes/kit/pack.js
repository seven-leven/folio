/**
 * Reading a scene's pack: public/assets/projects/semN/scene.pack, made with tools/scenes/ (see its README).
 * Semesters 3, 4 and 5 share one kind, read here; 2 and 6 open their own kinds in design/model.js.
 */
import * as THREE from "three";

/** Fetches a scene's pack by its semester's name, saying how far it has got. */
export async function download(name, say) {
  const url = new URL(`../../../projects/${name}/scene.pack`, import.meta.url);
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
  return new Blob(chunks);
}

export const unzip = (blob) => new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();

const settled = (img) =>
  new Promise((/** @type {(value?: any) => void} */ done, failed) => {
    const look = () => (img.naturalWidth ? done() : failed(new Error("A picture in the scene didn't open")));
    if (img.complete) look();
    else img.onload = img.onerror = look;
  });

/** Reads a pack: { head, parts: { material: BufferGeometry }, lines, tex(name, repeat), ready() }. */
export async function loadPack(from, say) {
  const pack = await (await download(from, say)).arrayBuffer();
  const start = 4 + new DataView(pack).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, start - 4)));
  const file = (name) =>
    new Blob([new Uint8Array(pack, start + head.files[name][0], head.files[name][1])], { type: "image/webp" });

  const model = await unzip(file("model"));
  const parts = {};
  for (const [name, entry] of Object.entries(head.parts)) {
    const at = entry.at + entry.index * 4;
    const position = Float32Array.from(new Int16Array(model, at, entry.verts * 3), (v) => v / head.scale);
    const normal = new Int8Array(model, at + Math.ceil((entry.verts * 6) / 4) * 4, entry.verts * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(model, entry.at, entry.index), 1));
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute(
      "normal",
      new THREE.BufferAttribute(
        Float32Array.from(normal, (v) => v / 127),
        3,
      ),
    );
    parts[name] = geometry;
  }
  const lines = {}; // drawn edges, as x y z x y z for each segment
  for (const [name, l] of Object.entries(head.lines ?? {}))
    lines[name] = Float32Array.from(new Int16Array(model, l.at, l.segs * 6), (v) => v / head.scale);

  const pictures = new Map();
  const waiting = [];
  const tex = (name, repeat = true) => {
    const key = `${name}|${repeat}`;
    if (pictures.has(key)) return pictures.get(key);
    const texture = new THREE.Texture();
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    if (repeat) texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping;
    const img = new Image();
    img.src = URL.createObjectURL(file(name));
    waiting.push(
      // decode() can fail when many pictures open at once; the picture itself may still load
      img
        .decode()
        .catch(() => settled(img))
        .then(() => {
          texture.image = img;
          texture.needsUpdate = true;
          URL.revokeObjectURL(img.src);
        }),
    );
    pictures.set(key, texture);
    return texture;
  };
  return { head, parts, lines, tex, ready: () => Promise.all(waiting) };
}
