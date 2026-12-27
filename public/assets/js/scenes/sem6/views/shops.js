// The Shops view: along the street, one stop for every shop and the room above it. Names and uses are the student's plans'.
/** @import { Point } from "types/kit.ts" */
import * as T from "three";
import { ease } from "../../kit/ease.js";
const SIDE = { W: "the beach side", S: "the bus-route road", E: "the school side", N: "the commercial street" },
  HUE = { beach: "#2f7f9d", study: "#a8791f", work: "#2f7a7a", res: "#b0563f", service: "#6b655c" },
  KIND = { beach: "To let", study: "To let", work: "To let", res: "For residents", service: "Runs the building" };
export function shops(stops, box) {
  const count = stops.length,
    tag = document.createElement("div"),
    spot = new T.Vector3(),
    eyeA = new T.Vector3(),
    eyeB = new T.Vector3();
  let shown = -1;
  tag.className = "model-viewer__sign";
  box.append(tag);
  const where = (t) => {
    const x = Math.min(count - 1, t * (count - 0.4)),
      i = Math.floor(x);
    return [i, i < count - 1 ? ease(0.6, 1, x - i) : 0];
  };
  return {
    length: count * 3.4,
    note: (t) => {
      const [i, k] = where(t),
        s = stops[k > 0.5 ? i + 1 : i];
      return s.lv
        ? `Level 1: ${s.n[0].toLowerCase() + s.n.slice(1)}, above the ${s.of[0].toLowerCase() + s.of.slice(1)}`
        : `Ground: ${s.n[0].toLowerCase() + s.n.slice(1)}, on ${SIDE[s.k]}`;
    },
    at: (i) => (i + 0.3) / (count - 0.4),
    view(along, turn, tip, zoom, tall, at, look) {
      const [i, share] = where(along),
        stop = stops[i],
        next = stops[Math.min(count - 1, i + 1)];
      const polar = (e, o) => o.set(Math.atan2(e[2], e[0]), Math.hypot(e[0], e[2]), e[1]);
      polar(stop.eye, eyeA);
      polar(next.eye, eyeB);
      let turnBy = eyeB.x - eyeA.x;
      turnBy = Math.atan2(Math.sin(turnBy), Math.cos(turnBy));
      const angle = eyeA.x + turnBy * share,
        radius =
          eyeA.y +
          (eyeB.y - eyeA.y) * share +
          Math.min(1, Math.abs(turnBy) * 2.4) * 6 * Math.sin(share * Math.PI) * (Math.abs(turnBy) > 0.3 ? 1 : 0) +
          (stop.lv !== next.lv ? 1.6 * Math.sin(share * Math.PI) : 0);
      at.set(Math.cos(angle) * radius, eyeA.z + (eyeB.z - eyeA.z) * share, Math.sin(angle) * radius);
      look.set(.../** @type {Point} */ (stop.at)).lerp(spot.set(.../** @type {Point} */ (next.at)), share);
      const h = (-turn * Math.PI) / 180,
        x = at.x - look.x,
        z = at.z - look.z,
        scale = zoom * (tall ? 1.12 : 1);
      at.set(
        look.x + (x * Math.cos(h) - z * Math.sin(h)) * scale,
        Math.max(0.6, look.y + (at.y - look.y) * scale + tip * 0.09),
        look.z + (x * Math.sin(h) + z * Math.cos(h)) * scale,
      );
      return tall ? 66 : 54;
    },
    tags(along, cam) {
      const [i, share] = along < 0 ? [0, 0.5] : where(along),
        j = share > 0.5 ? i + 1 : i,
        stop = stops[j];
      if (j !== shown) {
        shown = j;
        tag.textContent = stop.n;
        const e = document.createElement("small");
        e.textContent = KIND[stop.kind];
        tag.append(e);
        tag.style.background = HUE[stop.kind];
      }
      spot.set(.../** @type {Point} */ (stop.p)).project(cam);
      tag.style.opacity = String(along < 0 ? 0 : Math.max(0, 1 - Math.min(share, 1 - share) * 5));
      tag.style.transform = `translate(${((spot.x + 1) / 2) * box.clientWidth}px,${((1 - spot.y) / 2) * box.clientHeight}px) translate(-50%,-50%)`;
    },
  };
}
