/** What lives in it: people, the buggy, the hand-drawn figures. */
import * as T from "three";
import { buggy } from "./life/buggy.js";
import { bicycle, butterfly, scooter, washing } from "./look/drawn.js";
import { CUT, SHEET } from "./measures.js";

const FLOOR = 4.52; // the guests' floor
const DECK = 0.47;

/** The people the drawing shows */
export function people({ stand }) {
  stand("fish", 10.9, -3.1, 1.15);
  stand("cards", -0.6, -3.7, 1.4, { y: DECK });
  stand("lounge", 0.4, 4.1, 1.15, { y: DECK, lo: 0.5, hi: 0.77 });
  stand("balcony", 2.1, 0.1, 1.72, { y: FLOOR, lo: 0.5, hi: 0.77 });
}

/** Washing out, a bicycle by the gate, scooters, butterflies */
export function things({ stand }) {
  stand(washing(), 6.2, -5.9, 1.9, { sway: 0.02, low: true, lo: 0.45, hi: 0.9 });
  stand(bicycle(), 17.2, -2.2, 1.15, { lo: 0.45, hi: 0.9 });
  stand(scooter(), 5.6, -8.3, 1.15, { lo: 0.45, hi: 0.9 });
  stand(scooter(), 16.6, 6.4, 1.15, { lo: 0.45, hi: 0.9, flip: -1 });
  const wings = butterfly();
  for (const [i, [x, z]] of [
    [8.2, -2.6],
    [12.4, 4.6],
    [5.4, 4.8],
    [13.8, -4.2],
  ].entries()) {
    const m = stand(wings, x, z, 0.42, { y: 1.3, lo: 0.4, hi: 0.9 });
    m.userData.fly = i;
    m.userData.home = [x, z];
  }
}

/** The buggy, and the butterflies */
export function comingAndGoing({ scene, time, ink, pen, blue, over, flat }) {
  const [cart, drive] = buggy({ scene, flat, ink, over, pen, blue });
  const flutter = (m) => {
    const { fly, home } = m.userData;
    const t = time.value * 0.5 + fly * 5;
    m.position.set(
      home[0] + 1.3 * Math.sin(t) + 0.4 * Math.sin(t * 2.7),
      1.4 + 0.5 * Math.sin(t * 1.9),
      home[1] + 1.1 * Math.sin(t * 0.77 + 2),
    );
    m.scale.x *= 0.25 + 0.75 * Math.abs(Math.cos(time.value * 6 + fly));
  };
  return { cart, drive, flutter };
}

/** The hand-drawn figures, cut out one by one, and how each moves */
export function figures({ tex, time, over, put, drawn }) {
  // what the breeze moves on it, in 1/1400 of the sheet's width: [left, top, right, bottom], [hinge, reach,
  // how far, ripple], [speed, phase, 1 if held at both ends, lean]. The lines are the drawing's, only bent.
  const MOVES = [
    [
      [452, 193, 478, 226],
      [228, -34, 5, 1.5],
      [1.6, 0, 0, 0],
    ], // the cat's tail
  ];
  const BREEZE = `uniform float t;
vec2 breeze(vec2 q){vec2 d=vec2(0.);float gust=.72+.28*sin(t*.43+q.x*.004);vec4 b,m,w;
${MOVES.map(
  (row) =>
    `${row.map((v, i) => `${"bmw"[i]}=vec4(${v.map((n) => n.toFixed(2)).join()});`).join("")}
{float k=clamp((q.y-m.x)/m.y,0.,1.),s=smoothstep(b.x-13.,b.x,q.x)*(1.-smoothstep(b.z,b.z+13.,q.x))*smoothstep(b.y-10.,b.y,q.y)*(1.-smoothstep(b.w,b.w+10.,q.y));d.x+=s*gust*m.z*mix(k,sin(k*3.1416),w.z)*(sin(t*w.x+w.y-k*m.w)+w.w);}`,
).join("\n")}
return d;}`;
  const ON = SHEET.w / 1400;
  // the hand-drawn figures, cut out one by one from the sheet: [left, top, right, bottom], how deep, moved over
  const PAIR = -1.7 - CUT;
  const figures = [
    [[390, 186, 482, 276], 0.9 - CUT, 0.12], // the cat, on the railing behind
    [[522, 732, 608, 775], 0.02, 0], // the one asleep
    [[1025, 203, 1098, 399], 0.02, 0], // on the balcony
    [[783, 644, 1004, 818], PAIR, -0.2], // the two at the table, on the far deck
    [[1036, 664, 1236, 868], 0.02, 0], // hedge
    [[1236, 652, 1356, 868], 0.03, 0], // watering
  ].map(([[x0, y0, x1, y1], z, over_]) => {
    const g = new T.PlaneGeometry((x1 - x0) * ON, (y1 - y0) * ON);
    const tall = (1400 * SHEET.h) / SHEET.w;
    const uv = g.attributes.uv;
    for (let i = 0; i < 4; i++)
      uv.setXY(i, (x0 + (x1 - x0) * uv.getX(i)) / 1400, 1 - (y0 + (y1 - y0) * (1 - uv.getY(i))) / tall);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      ...over,
      uniforms: {
        t: time,
        map: { value: tex("section") },
        opacity: { value: 0 },
        line: { value: new T.Color(0x5b7371) },
      },
      vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform vec3 line;uniform float opacity;${BREEZE}
void main(){vec2 S=vec2(1400.,1400.*${(SHEET.h / SHEET.w).toFixed(5)}),q=vec2(u.x,1.-u.y)*S,p=q-breeze(q);
vec4 c=texture2D(map,vec2(p.x,S.y-p.y)/S);gl_FragColor=vec4(mix(line,vec3(.995),smoothstep(.2,.9,c.r)),c.a*opacity);}`,
    });
    const mesh = put(new T.Mesh(g, m), z, z < 0 ? 3.5 : 8, 1);
    mesh.userData.flat = y0 > 700; // asleep on its boxes
    mesh.position.x = SHEET.x + ((x0 + x1) / 2) * ON + over_;
    mesh.position.y = SHEET.y - ((y0 + y1) / 2) * ON;
    return mesh;
  });
  // and its z's, drifting off
  const dozing = [0, 1, 2].map(() =>
    drawn([-0.5, 0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], 1.5, 0.05),
  ); // prettier-ignore
  return { ON, PAIR, figures, dozing };
}
