// The section: a cut that slides through the building, square to the west and east wings, looking south. Solid parts are filled where cut.
import * as T from "three";
import { mat } from "../look/paint.js";
import { ease } from "../../kit/ease.js";
const N = [0.10152, 0, -0.99483],
  D = 1.7,
  mix = (a, b, t) => a + (b - a) * t; // the view that shows both halves: gym over surf shop, childcare over stationery, the tree between
export function soil() {
  const g = new T.PlaneGeometry(400, 9).translate(0, -4.5, 0);
  const m = mat({
    vert: "uniform vec4 uCut;out vec3 wp;out vec2 q;void main(){q=position.xy;vec3 t=vec3(-uCut.z,0.,uCut.x);wp=uCut.xyz*(uCut.w-.01)+t*position.x+vec3(0,position.y-.02,0);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}",
    decl: "in vec2 q;",
    frag: `float y=wp.y,w=(fb(vec3(q.x*.09,3.,0.))-.5)*.5;vec3 c=vec3(.925,.86,.72);float sp=step(.86,h1(floor(vec3(q*9.,1.))));c-=sp*.07;if(y<-.8){c=mix(c,vec3(.56,.74,.75),.42);}if(y<-2.6+w){c=vec3(.80,.74,.64)-.09*step(.5,ns(vec3(q*vec2(1.1,2.2),2.)));}if(y<-5.+w*2.){c=vec3(.70,.65,.58)-.08*step(.55,ns(vec3(q*vec2(.6,1.3),5.)));}
float ln=1.-smoothstep(.02,.05,abs(y+.8));c=mix(c,vec3(.25,.50,.56),ln*step(.35,fract(q.x*.4)));c=mix(c,vec3(.45,.38,.30),.8*(1.-smoothstep(.02,.06,abs(y+2.6-w))));float fade=smoothstep(-8.4,-6.2,y+(fb(vec3(q*.5,7.))-.5)*2.);if(fade<.5)discard;c*=mix(vec3(1),vec3(.34,.38,.52),uNight);oC=vec4(c,0.);oN=vec4(.5,.5,1.,.999);gl_FragDepth=.9951;`,
  });
  m.depthFunc = T.AlwaysDepth;
  const o = new T.Mesh(g, m);
  o.frustumCulled = false;
  o.renderOrder = -5;
  o.visible = false;
  return o;
}
export function section(head, box) {
  const el = (c, t) => {
      const e = document.createElement("div");
      e.className = c;
      e.textContent = t;
      box.append(e);
      return e;
    },
    HUE = { beach: "#2f7f9d", study: "#a8791f", work: "#2f7a7a", res: "#b0563f", service: "#6b655c" };
  const where = (t) => (t < 0.55 ? mix(30, D, ease(0, 0.55, t)) : t < 0.66 ? D : mix(D, -25, ease(0.66, 1, t))),
    T_ = [-N[2], 0, N[0]],
    put = (x, y, d, o) => o.set(N[0] * d + T_[0] * x, y, N[2] * d + T_[2] * x),
    v = new T.Vector3();
  const lv = [];
  for (const [x, b, _name] of [
    [-29.4, 0, "A"],
    [31.2, 1.55, "B"],
  ])
    for (let i = 0; i < 10; i++) {
      const y = i ? 3.1 * i + b : 0;
      lv.push([el("model-viewer__level", `${i === 9 ? "Roof " : ""}${y ? "+" : "±"}${y.toFixed(2)}`), x, y]);
    }
  const tag = head.stops
    .filter((s) => ["Surf and dive shop", "Gym", "Stationery and print", "Childcare"].includes(s.n))
    .map((s) => {
      const e = el("model-viewer__sign", s.n);
      e.style.background = HUE[s.kind];
      return [e, () => v.set(s.p[0] * 0.5 + s.at[0] * 0.5, s.p[1] - 0.05, s.p[2] * 0.5 + s.at[2] * 0.5)];
    });
  for (const [n, x, y, c] of [
    ["Building A", -22, 30.6, "#4a4642"],
    ["Building B, half a storey higher", 23.5, 32.2, "#4a4642"],
    ["Homes", -19.8, 16.9, "#b0563f"],
    ["The one walk", 13.4, 15.4, "#a63d40"],
    ["Courtyard", 5.4, 1.1, "#4f7a3e"],
  ]) {
    const e = el("model-viewer__sign", n);
    e.style.background = c;
    tag.push([e, () => put(x, y, D, v)]);
  }
  return {
    hero: 0.6,
    plane: (t) => [...N, where(t)],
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
      const c = Math.cos(g),
        s = Math.sin(g);
      at.set(
        0.8 + (N[0] * c - N[2] * s) * r * Math.cos(up),
        y + Math.sin(up) * r,
        (N[0] * s + N[2] * c) * r * Math.cos(up),
      );
      return 24;
    },
    tags(t, cam) {
      const on = t >= 0 ? 1 : 0,
        near = on * Math.max(0, 1 - Math.abs(where(Math.max(0, t)) - D) / 1.2),
        small = box.clientWidth < 700;
      const place = (e, o) => {
        e.style.opacity = o;
        if (!o) return;
        v.project(cam);
        e.style.transform = `translate(${((v.x + 1) / 2) * box.clientWidth}px,${((1 - v.y) / 2) * box.clientHeight}px) translate(-50%,-50%)`;
      };
      const d = where(Math.max(0, t));
      for (const [e, x, y] of lv) {
        put(x, y, Math.min(d, 12), v);
        place(e, on && !small ? 0.85 : 0);
      }
      for (const [e, f] of tag) {
        f();
        place(e, small ? 0 : near);
      }
    },
  };
}
