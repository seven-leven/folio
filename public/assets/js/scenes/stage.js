/**
 * What the drawn 3D scenes share (scenes/sem4.js, scenes/sem5.js): reading a scene's pack (made with
 * tools/scenes/pack.py), and running it inside its figure: size, sharpness, pausing off screen, and tilt.
 */
import * as THREE from "three";

export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const settled = (img) =>
  new Promise((done, failed) => {
    const look = () => (img.naturalWidth ? done() : failed(new Error("A picture in the scene didn't open")));
    if (img.complete) look();
    else img.onload = img.onerror = look;
  });

/** Reads a pack: { head, parts: { material: BufferGeometry }, lines, tex(name, repeat), ready() }. */
export async function loadPack(url, say) {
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
  const pack = await new Blob(chunks).arrayBuffer();
  const start = 4 + new DataView(pack).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, start - 4)));
  const file = (name) =>
    new Blob([new Uint8Array(pack, start + head.files[name][0], head.files[name][1])], { type: "image/webp" });

  const model = await new Response(file("model").stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const parts = {};
  for (const [name, p] of Object.entries(head.parts)) {
    const at = p.at + p.index * 4;
    const position = Float32Array.from(new Int16Array(model, at, p.verts * 3), (v) => v / head.scale);
    const normal = new Int8Array(model, at + Math.ceil((p.verts * 6) / 4) * 4, p.verts * 3);
    const g = new THREE.BufferGeometry();
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(model, p.at, p.index), 1));
    g.setAttribute("position", new THREE.BufferAttribute(position, 3));
    g.setAttribute(
      "normal",
      new THREE.BufferAttribute(
        Float32Array.from(normal, (v) => v / 127),
        3,
      ),
    );
    parts[name] = g;
  }
  const lines = {}; // drawn edges, as x y z x y z for each segment
  for (const [name, l] of Object.entries(head.lines ?? {}))
    lines[name] = Float32Array.from(new Int16Array(model, l.at, l.segs * 6), (v) => v / head.scale);

  const pictures = new Map();
  const waiting = [];
  const tex = (name, repeat = true) => {
    const key = `${name}|${repeat}`;
    if (pictures.has(key)) return pictures.get(key);
    const t = new THREE.Texture();
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    const img = new Image();
    img.src = URL.createObjectURL(file(name));
    waiting.push(
      // decode() can fail when many pictures open at once; the picture itself may still load
      img
        .decode()
        .catch(() => settled(img))
        .then(() => {
          t.image = img;
          t.needsUpdate = true;
          URL.revokeObjectURL(img.src);
        }),
    );
    pictures.set(key, t);
    return t;
  };
  return { head, parts, lines, tex, ready: () => Promise.all(waiting) };
}

/**
 * Runs a scene while it is on screen. resize(w, h, dots) and frame(ms, dt) are the scene's own;
 * lighter(step) is asked to do less, a step at a time, when frames take too long.
 */
export function run({ stage, renderer, resize, frame, lighter }) {
  let dots = Math.min(devicePixelRatio, stage.clientWidth < 700 ? 2.5 : 2); // small screens show every dot
  let seen = true;
  let last = 0;
  let slow = 0;
  let count = 0;
  let step = 0;
  const fit = () => {
    if (stage.clientWidth && stage.clientHeight) resize(stage.clientWidth, stage.clientHeight, dots);
  };
  const tick = (ms) => {
    const gap = ms - last;
    last = ms;
    frame(ms, Math.min(0.05, gap / 1000 || 0.016));
    // Forty frames in a row decide; a gap over 250 ms is a pause, not a slow frame
    if (gap > 250) return;
    count++;
    if (gap > 26) slow++;
    if (count < 40) return;
    if (slow > 24 && step < 3) {
      step++;
      if (step < 3) lighter(step);
      else if (dots > 1.6) {
        dots = 1.6; // no lower: a blurred drawing is worse than a slow one
        fit();
      }
    }
    count = slow = 0;
  };
  const play = () => renderer.setAnimationLoop(seen && !document.hidden ? tick : null);
  new IntersectionObserver((entries) => {
    seen = entries.at(-1).isIntersecting; // several may arrive at once: the last is now
    play();
  }).observe(stage);
  document.addEventListener("visibilitychange", play);
  new ResizeObserver(fit).observe(stage);
  fit();
  play();
}

/**
 * Lean, from the pointer or a tilted phone: { x, z } from -1 to 1. A phone's level is where it is
 * held, followed slowly. The button shows on touch screens; iPhones ask for permission on its tap.
 */
export function leaning(stage, button, note) {
  const lean = { x: 0, z: 0 };
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const box = stage.getBoundingClientRect();
    lean.x = ((e.clientX - box.left) / box.width) * 2 - 1;
    lean.z = ((e.clientY - box.top) / box.height) * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => {
    lean.x = lean.z = 0;
  });
  if (!button || !matchMedia("(pointer: coarse)").matches || !("DeviceOrientationEvent" in window)) return lean;

  const say = (text) => note && (note.textContent = text);
  let level = null;
  let on = false;
  let heard = false;
  const turn = (e) => {
    if (e.beta === null || e.gamma === null) return;
    heard = true;
    const side = Math.abs(screen.orientation?.angle ?? 0) % 180 === 90;
    const now = side ? { x: e.beta, z: e.gamma } : { x: e.gamma, z: e.beta };
    level ??= { ...now };
    for (const k of ["x", "z"]) {
      level[k] += (now[k] - level[k]) * 0.002;
      lean[k] = Math.max(-1, Math.min(1, (now[k] - level[k]) / 22));
    }
  };
  const set = (want) => {
    on = want;
    button.setAttribute("aria-pressed", String(on));
    level = null;
    lean.x = lean.z = 0;
    if (on) addEventListener("deviceorientation", turn);
    else removeEventListener("deviceorientation", turn);
  };
  const begin = async (asked) => {
    try {
      const answer = (await DeviceOrientationEvent.requestPermission?.()) ?? "granted";
      if (answer !== "granted") throw new Error(answer);
    } catch {
      if (asked) say("Tilt is blocked: allow motion for this site in the browser's settings, then press Tilt again.");
      return;
    }
    say("");
    set(true);
    setTimeout(() => {
      if (heard || !on) return;
      set(false);
      if (asked) say("This device doesn't report its tilt.");
    }, 1500);
  };
  button.hidden = false;
  button.addEventListener("click", () => (on ? set(false) : begin(true)));
  if (!reduceMotion) begin(false);
  return lean;
}
