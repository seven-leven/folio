// The section: a cut that slides through the building, square to the west and east wings, looking south. Solid parts are filled where cut.
import * as T from "three";
import { mat } from "../look/paint.js";
import { ease } from "../../kit/ease.js";
import { soilVertex, soilFragment } from "../shaders/section.js";
const NORMAL = [0.10152, 0, -0.99483],
  STOP = 1.7,
  mix = (a, b, t) => a + (b - a) * t; // the view that shows both halves: gym over surf shop, childcare over stationery, the tree between
export function soil() {
  const geometry = new T.PlaneGeometry(400, 9).translate(0, -4.5, 0);
  const material = mat({
    vert: soilVertex,
    decl: "in vec2 q;",
    frag: soilFragment,
  });
  material.depthFunc = T.AlwaysDepth;
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  mesh.visible = false;
  return mesh;
}
export function section(head, box) {
  const label = (c, t) => {
      const e = document.createElement("div");
      e.className = c;
      e.textContent = t;
      box.append(e);
      return e;
    },
    HUE = { beach: "#2f7f9d", study: "#a8791f", work: "#2f7a7a", res: "#b0563f", service: "#6b655c" };
  const where = (t) =>
      t < 0.55 ? mix(30, STOP, ease(0, 0.55, t)) : t < 0.66 ? STOP : mix(STOP, -25, ease(0.66, 1, t)),
    ACROSS = [-NORMAL[2], 0, NORMAL[0]],
    put = (x, y, d, o) => o.set(NORMAL[0] * d + ACROSS[0] * x, y, NORMAL[2] * d + ACROSS[2] * x),
    spot = new T.Vector3();
  const levels = [];
  for (const [x, b, _name] of /** @type {[number, number, string][]} */ ([
    [-29.4, 0, "A"],
    [31.2, 1.55, "B"],
  ]))
    for (let i = 0; i < 10; i++) {
      const y = i ? 3.1 * i + b : 0;
      levels.push([label("model-viewer__level", `${i === 9 ? "Roof " : ""}${y ? "+" : "±"}${y.toFixed(2)}`), x, y]);
    }
  const tag = head.stops
    .filter((s) => ["Surf and dive shop", "Gym", "Stationery and print", "Childcare"].includes(s.n))
    .map((s) => {
      const e = label("model-viewer__sign", s.n);
      e.style.background = HUE[s.kind];
      return [e, () => spot.set(s.p[0] * 0.5 + s.at[0] * 0.5, s.p[1] - 0.05, s.p[2] * 0.5 + s.at[2] * 0.5)];
    });
  for (const [n, x, y, c] of /** @type {[string, number, number, string][]} */ ([
    ["Building A", -22, 30.6, "#4a4642"],
    ["Building B, half a storey higher", 23.5, 32.2, "#4a4642"],
    ["Homes", -19.8, 16.9, "#b0563f"],
    ["The one walk", 13.4, 15.4, "#a63d40"],
    ["Courtyard", 5.4, 1.1, "#4f7a3e"],
  ])) {
    const e = label("model-viewer__sign", n);
    e.style.background = c;
    tag.push([e, () => put(x, y, STOP, spot)]);
  }
  return {
    hero: 0.6,
    plane: (t) => [...NORMAL, where(t)],
    note: (t) =>
      t < 0.5
        ? "The cut moves in from the north wing"
        : t < 0.7
          ? "Section: two halves, half a storey apart, round one courtyard"
          : "Through the courtyard to the south wing",
    view(turn, tip, zoom, asp, at, look) {
      const g = Math.max(-1.2, Math.min(1.2, (-turn * Math.PI) / 180)),
        r = 110 * zoom * Math.max(1, 1.5 / asp),
        up = Math.max(-0.05, Math.min(1.1, 0.07 + tip * 0.02)),
        y = asp < 1 ? 11 : 12.4;
      look.set(0.8, y, 0);
      const cos = Math.cos(g),
        sin = Math.sin(g);
      at.set(
        0.8 + (NORMAL[0] * cos - NORMAL[2] * sin) * r * Math.cos(up),
        y + Math.sin(up) * r,
        (NORMAL[0] * sin + NORMAL[2] * cos) * r * Math.cos(up),
      );
      return 24;
    },
    tags(along, cam) {
      const on = along >= 0 ? 1 : 0,
        near = on * Math.max(0, 1 - Math.abs(where(Math.max(0, along)) - STOP) / 1.2),
        small = box.clientWidth < 700;
      const place = (e, o) => {
        e.style.opacity = o;
        if (!o) return;
        spot.project(cam);
        e.style.transform = `translate(${((spot.x + 1) / 2) * box.clientWidth}px,${((1 - spot.y) / 2) * box.clientHeight}px) translate(-50%,-50%)`;
      };
      const depth = where(Math.max(0, along));
      for (const [e, x, y] of levels) {
        put(x, y, Math.min(depth, 12), spot);
        place(e, on && !small ? 0.85 : 0);
      }
      for (const [e, f] of tag) {
        f();
        place(e, small ? 0 : near);
      }
    },
  };
}
