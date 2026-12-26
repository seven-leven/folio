// The Shops view: along the street, one stop for every shop and the room above it. Names and uses are the student's plans'.
import * as T from "three";
import { ease } from "../../kit/ease.js";
const SIDE = { W: "the beach side", S: "the bus-route road", E: "the school side", N: "the commercial street" },
  HUE = { beach: "#2f7f9d", study: "#a8791f", work: "#2f7a7a", res: "#b0563f", service: "#6b655c" },
  KIND = { beach: "To let", study: "To let", work: "To let", res: "For residents", service: "Runs the building" };
export function shops(stops, box) {
  const n = stops.length,
    tag = document.createElement("div"),
    v = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3();
  let shown = -1;
  tag.className = "model-viewer__sign";
  box.append(tag);
  const where = (t) => {
    const x = Math.min(n - 1, t * (n - 0.4)),
      i = Math.floor(x);
    return [i, i < n - 1 ? ease(0.6, 1, x - i) : 0];
  };
  return {
    length: n * 3.4,
    note: (t) => {
      const [i, k] = where(t),
        s = stops[k > 0.5 ? i + 1 : i];
      return s.lv
        ? `Level 1: ${s.n[0].toLowerCase() + s.n.slice(1)}, above the ${s.of[0].toLowerCase() + s.of.slice(1)}`
        : `Ground: ${s.n[0].toLowerCase() + s.n.slice(1)}, on ${SIDE[s.k]}`;
    },
    at: (i) => (i + 0.3) / (n - 0.4),
    view(t, turn, tip, zoom, tall, at, look) {
      const [i, k] = where(t),
        p = stops[i],
        q = stops[Math.min(n - 1, i + 1)];
      const polar = (e, o) => o.set(Math.atan2(e[2], e[0]), Math.hypot(e[0], e[2]), e[1]);
      polar(p.eye, a);
      polar(q.eye, b);
      let d = b.x - a.x;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const g = a.x + d * k,
        r =
          a.y +
          (b.y - a.y) * k +
          Math.min(1, Math.abs(d) * 2.4) * 6 * Math.sin(k * Math.PI) * (Math.abs(d) > 0.3 ? 1 : 0) +
          (p.lv !== q.lv ? 1.6 * Math.sin(k * Math.PI) : 0);
      at.set(Math.cos(g) * r, a.z + (b.z - a.z) * k, Math.sin(g) * r);
      look.set(...p.at).lerp(v.set(...q.at), k);
      const h = (-turn * Math.PI) / 180,
        x = at.x - look.x,
        z = at.z - look.z,
        f = zoom * (tall ? 1.12 : 1);
      at.set(
        look.x + (x * Math.cos(h) - z * Math.sin(h)) * f,
        Math.max(0.6, look.y + (at.y - look.y) * f + tip * 0.09),
        look.z + (x * Math.sin(h) + z * Math.cos(h)) * f,
      );
      return tall ? 66 : 54;
    },
    tags(t, cam) {
      const [i, k] = t < 0 ? [0, 0.5] : where(t),
        j = k > 0.5 ? i + 1 : i,
        s = stops[j];
      if (j !== shown) {
        shown = j;
        tag.textContent = s.n;
        const e = document.createElement("small");
        e.textContent = KIND[s.kind];
        tag.append(e);
        tag.style.background = HUE[s.kind];
      }
      v.set(...s.p).project(cam);
      tag.style.opacity = t < 0 ? 0 : Math.max(0, 1 - Math.min(k, 1 - k) * 5);
      tag.style.transform = `translate(${((v.x + 1) / 2) * box.clientWidth}px,${((1 - v.y) / 2) * box.clientHeight}px) translate(-50%,-50%)`;
    },
  };
}
