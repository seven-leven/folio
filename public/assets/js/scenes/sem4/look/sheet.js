/** Semester 4's drawing tools: a sheet to draw on, and flat shapes and pipes given a body. */
import * as T from "three";

export const sheet = (w, h, draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const pen = canvas.getContext("2d");
  pen.lineCap = pen.lineJoin = "round";
  pen.strokeStyle = "#222";
  pen.fillStyle = "#fff";
  pen.lineWidth = 4;
  draw(pen);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.NoColorSpace;
  texture.anisotropy = 8;
  return texture;
};

export const path = (g, pts, { close = false, fill = false } = {}) => {
  g.beginPath();
  pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p));
  if (close) g.closePath();
  if (fill) g.fill();
  g.stroke();
};

/** A flat outline given a thickness: corners [x, y, z] in order round it, and the way it is thickened. */
export function prism(corners, shift) {
  const back = corners.map((c) => c.map((v, i) => v + shift[i]));
  const all = [...corners, ...back];
  const mid = [0, 1, 2].map((i) => all.reduce((a, c) => a + c[i], 0) / all.length);
  const points = [];
  const face = (list) => {
    for (let i = 1; i < list.length - 1; i++) {
      const [a, b, c] = [list[0], list[i], list[i + 1]];
      const [u, v] = [b.map((n, k) => n - a[k]), c.map((n, k) => n - a[k])];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = n.reduce((q, w, k) => q + w * (a[k] - mid[k]), 0) > 0;
      points.push(...a, ...(out ? b : c), ...(out ? c : b));
    }
  };
  face(corners);
  face(back);
  corners.forEach((c, i) => {
    const j = (i + 1) % corners.length;
    face([c, corners[j], back[j], back[i]]);
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A round pipe or rail through points, with elbows. */
export function pipe(points, r) {
  const path = /** @type {T.CurvePath<T.Vector3>} */ (new T.CurvePath());
  const v = points.map((p) => new T.Vector3(...p));
  for (let i = 1; i < v.length; i++) path.add(new T.LineCurve3(v[i - 1], v[i]));
  return new T.TubeGeometry(path, Math.max(12, points.length * 14), r, 10, false);
}
