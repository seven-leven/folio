/** Semester 4's planting: the hedge inside the boundary wall, and what the household grows in the raised beds. */
import * as T from "three";
import { random } from "../design/rooms.js";

const CELL = 256;
const LINE = "#3f7359";
const LEAVES = ["#dcebd6", "#cfe3cb", "#c0d9c0"];

/** One leaf, from its stalk outwards. */
function leaf(g, x, y, angle, long, wide, fill) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(long * 0.45, -wide, long, 0);
  g.quadraticCurveTo(long * 0.45, wide, 0, 0);
  g.fillStyle = fill;
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(long * 0.1, 0);
  g.lineTo(long * 0.75, 0);
  g.stroke();
  g.restore();
}

function bush(g, rnd) {
  // a loose mound, then leaves over it from the back down to the front
  g.fillStyle = LEAVES[2];
  g.beginPath();
  g.moveTo(14, 252);
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (1 - i / 12);
    g.lineTo(128 + 108 * Math.cos(a), 236 - (165 + 18 * rnd()) * Math.sin(a) ** 0.7);
  }
  g.lineTo(242, 252);
  g.fill();
  for (let i = 0; i < 74; i++) {
    const y = 60 + (i / 74) * 176;
    const reach = 108 * Math.sqrt(Math.max(0, 1 - ((236 - y) / 190) ** 2)) + 6;
    const x = 128 + (rnd() * 2 - 1) * reach;
    const out = Math.atan2(y - 250, x - 128) + (rnd() - 0.5) * 1.3;
    leaf(g, x, y, out, 26 + 12 * rnd(), 9 + 4 * rnd(), LEAVES[Math.floor(rnd() * 3)]);
  }
}

const stalk = (g, ...pts) => {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.stroke();
};
const fruit = (g, x, y, a, b, fill, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, a, b, turn, 0, 7);
  g.fillStyle = fill;
  g.fill();
  g.stroke();
};

const PLANTS = [
  bush,
  bush,
  // kopee: broad leaves on upright stalks
  (g) => {
    for (const [a, l] of [
      [-2.7, 96],
      [-0.45, 96],
      [-2.25, 138],
      [-0.9, 138],
      [-1.57, 168],
    ]) {
      // prettier-ignore
      const [x, y] = [128 + l * Math.cos(a), 250 + l * Math.sin(a)];
      stalk(g, [128, 250], [x, y]);
      leaf(g, x - 14 * Math.cos(a), y - 14 * Math.sin(a), a, 84, 44, LEAVES[2]);
    }
  },
  // chilli
  (g, rnd) => {
    stalk(g, [128, 250], [128, 120], [96, 66]);
    stalk(g, [128, 170], [186, 104]);
    stalk(g, [128, 190], [72, 134]);
    for (let i = 0; i < 20; i++) leaf(g, 62 + 130 * rnd(), 60 + 110 * rnd(), rnd() * 6.3, 38, 11, LEAVES[i % 3]);
    for (const [x, y] of [
      [82, 150],
      [118, 128],
      [150, 158],
      [184, 132],
      [104, 184],
      [168, 188],
    ])
      fruit(g, x, y, 7, 22, "#dc6a55", 0.25); // prettier-ignore
  },
  // aubergine
  (g, rnd) => {
    stalk(g, [128, 250], [128, 90]);
    stalk(g, [128, 180], [66, 110]);
    stalk(g, [128, 160], [192, 100]);
    for (let i = 0; i < 12; i++)
      leaf(g, 128, 190 - i * 11, (i % 2 ? -0.5 : -2.6) + (rnd() - 0.5), 78, 24, LEAVES[i % 3]);
    for (const [x, y] of [
      [76, 186],
      [150, 200],
      [196, 160],
    ])
      fruit(g, x, y, 15, 27, "#a58bb8"); // prettier-ignore
  },
  // pumpkin, trailing
  (g, rnd) => {
    g.beginPath();
    g.moveTo(16, 238);
    g.bezierCurveTo(70, 150, 150, 260, 240, 190);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const [x, y] = [30 + i * 28, 196 - 22 * rnd()];
      fruit(g, x, y, 27, 23, LEAVES[i % 3], rnd());
      stalk(g, [x, y + 20], [x, y - 14]);
    }
    for (const [x, y, r] of [
      [92, 222, 32],
      [184, 228, 25],
    ]) // prettier-ignore
      for (const k of [1, 0.62, 0.22]) fruit(g, x, y, r * k, r * 0.76, "#ebad72");
  },
];

function atlas() {
  const c = document.createElement("canvas");
  c.width = CELL * PLANTS.length;
  c.height = CELL;
  const g = c.getContext("2d");
  g.lineJoin = g.lineCap = "round";
  PLANTS.forEach((draw, i) => {
    g.save();
    g.beginPath();
    g.rect(i * CELL + 3, 0, CELL - 6, CELL);
    g.clip();
    g.translate(i * CELL, 0);
    g.strokeStyle = LINE;
    g.lineWidth = 2.1;
    draw(g, random(70 + i * 13));
    g.restore();
  });
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}

// where the hedge runs, a little in from the wall: it stops for the gate, the stair, the tank and the beds
const RUNS = [
  [
    [3.6, -7],
    [12.3, -7],
  ], // prettier-ignore
  Array.from({ length: 9 }, (_, i) => [
    12.3 + 3.08 * Math.sin((i / 8) * 1.5708),
    -3.9 - 3.08 * Math.cos((i / 8) * 1.5708),
  ]), // prettier-ignore
  [
    [15.38, -3.9],
    [15.38, -0.5],
  ], // prettier-ignore
  [
    [15.38, 2.2],
    [15.38, 7.1],
  ], // prettier-ignore
  [
    [14.9, 7.2],
    [10.35, 7.2],
  ], // prettier-ignore
];
export const BEDS = [4.3, 6.6, 8.9];

/** Adds the lot as one mesh of cut-outs that turn to face the reader. */
export function planting({ scene, over, time, cutZ, sliced }) {
  const rnd = random(311);
  const at = [];
  const kind = []; // which drawing, width, height, which way round
  for (const run of RUNS) {
    let left = 0;
    for (let i = 1; i < run.length; i++) {
      const [[a, b], [c, d]] = [run[i - 1], run[i]];
      const long = Math.hypot(c - a, d - b);
      for (; left <= long; left += 0.46) {
        const k = left / long;
        at.push(a + (c - a) * k + 0.1 * (rnd() - 0.5), 0, b + (d - b) * k + 0.1 * (rnd() - 0.5));
        const size = 0.86 + 0.2 * rnd();
        kind.push(rnd() < 0.5 ? 0 : 1, size, size * 0.98, rnd() < 0.5 ? -1 : 1);
      }
      left -= long;
    }
  }
  // each bed its own crop, the last shared by aubergines and a pumpkin vine
  BEDS.forEach((x, n) => {
    for (let i = 0; i < 6; i++) {
      const what = n < 2 ? 2 + n : i < 3 ? 4 : 5;
      at.push(x - 0.75 + i * 0.3, 0.28, 6.95 + (i % 2 ? 0.14 : -0.14));
      const size = [0.82, 0.74, 0.74, 0.64][what - 2];
      kind.push(what, size, size, i % 2 ? -1 : 1);
    }
  });
  const g = new T.InstancedBufferGeometry();
  const card = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  g.setIndex(card.index);
  g.setAttribute("position", card.attributes.position);
  g.setAttribute("uv", card.attributes.uv);
  g.setAttribute("at", new T.InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute("kind", new T.InstancedBufferAttribute(new Float32Array(kind), 4));
  g.instanceCount = at.length / 3;
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      ...over,
      depthWrite: true,
      uniforms: { map: { value: atlas() }, t: time, cutZ, e: sliced },
      vertexShader: `attribute vec3 at;attribute vec4 kind;uniform float t;varying vec2 u;varying float z;
void main(){u=vec2((kind.x+(kind.w>0.?uv.x:1.-uv.x))/${PLANTS.length}.,uv.y);z=at.z;vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
float x=position.x*kind.y+.022*uv.y*uv.y*sin(t*1.2+at.x*1.7+at.z);gl_Position=projectionMatrix*viewMatrix*vec4(at+right*x+vec3(0.,position.y*kind.z,0.),1.);}`,
      fragmentShader: `uniform sampler2D map;uniform float cutZ,e;varying vec2 u;varying float z;
void main(){if(z>cutZ)discard;vec4 c=texture2D(map,u,-.8);if(c.a<.45)discard;float l=dot(c.rgb,vec3(.3,.59,.11));
gl_FragColor=vec4(mix(c.rgb,mix(vec3(l),c.rgb,.7)*.82+.17,e),1.);}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 2.5;
  scene.add(m);
}
