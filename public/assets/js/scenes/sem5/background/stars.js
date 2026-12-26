/**
 * The stars, as real constellations: every star is where the charts put it in its pattern (right ascension in
 * hours, declination in degrees) and as large as its magnitude makes it, with a faint line joining them. Where
 * each pattern hangs, its size and its lean are composed for the picture, not a sky for one date.
 */
import * as T from "three";

// name: [stars: [RA, dec, magnitude]], [lines: runs of star numbers]
const CHARTS = {
  orion: [
    [
      [5.919, 7.41, 0.5],
      [5.419, 6.35, 1.6],
      [5.533, -0.3, 2.2],
      [5.604, -1.2, 1.7],
      [5.679, -1.94, 1.8],
      [5.242, -8.2, 0.1],
      [5.796, -9.67, 2.1],
      [5.585, 9.93, 3.5],
    ],
    [
      [7, 0, 4, 6, 5, 2, 1, 7],
      [2, 3, 4],
      [0, 1],
    ],
  ],
  scorpius: [
    [
      [16.091, -19.81, 2.6],
      [16.005, -22.62, 2.3],
      [15.981, -26.11, 2.9],
      [16.353, -25.59, 2.9],
      [16.49, -26.43, 1],
      [16.598, -28.22, 2.8],
      [16.836, -34.29, 2.3],
      [16.864, -38.05, 3],
      [16.91, -42.36, 3.6],
      [17.203, -43.24, 3.3],
      [17.622, -43, 1.9],
      [17.793, -40.13, 3],
      [17.708, -39.03, 2.4],
      [17.56, -37.1, 1.6],
      [17.513, -37.3, 2.7],
    ],
    [
      [0, 1, 2],
      [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    ],
  ],
  // the Southern Cross and its two pointers
  crux: [
    [
      [12.443, -63.1, 0.8],
      [12.795, -59.69, 1.3],
      [12.519, -57.11, 1.6],
      [12.252, -58.75, 2.8],
      [12.356, -60.4, 3.6],
      [14.66, -60.83, -0.1],
      [14.064, -60.37, 0.6],
    ],
    [
      [0, 2],
      [1, 3],
      [5, 6],
    ],
  ],
  // the crane
  grus: [
    [
      [21.899, -37.36, 3],
      [22.102, -39.54, 4.4],
      [22.488, -43.5, 4],
      [22.711, -46.88, 2.1],
      [22.809, -51.32, 3.5],
      [23.015, -52.75, 4.1],
      [22.137, -46.96, 1.7],
      [23.173, -45.25, 3.9],
    ],
    [
      [0, 1, 2, 3, 4, 5],
      [6, 3, 7],
    ],
  ],
  cassiopeia: [
    [
      [0.153, 59.15, 2.3],
      [0.675, 56.54, 2.2],
      [0.945, 60.72, 2.2],
      [1.43, 60.24, 2.7],
      [1.907, 63.67, 3.4],
    ],
    [[0, 1, 2, 3, 4]],
  ],
  plough: [
    [
      [11.062, 61.75, 1.8],
      [11.031, 56.38, 2.4],
      [11.897, 53.69, 2.4],
      [12.257, 57.03, 3.3],
      [12.9, 55.96, 1.8],
      [13.399, 54.93, 2.2],
      [13.792, 49.31, 1.9],
    ],
    [[6, 5, 4, 3, 0, 1, 2, 3]],
  ],
  leo: [
    [
      [10.139, 11.97, 1.4],
      [10.122, 16.76, 3.5],
      [10.333, 19.84, 2],
      [10.278, 23.42, 3.4],
      [9.879, 26.01, 3.9],
      [9.764, 23.77, 3],
      [11.235, 20.52, 2.6],
      [11.237, 15.43, 3.3],
      [11.818, 14.57, 2.1],
    ],
    [
      [5, 4, 3, 2, 1, 0, 7, 8, 6, 2],
      [6, 7],
    ],
  ],
  taurus: [
    [
      [4.599, 16.51, 0.9],
      [4.478, 15.87, 3.4],
      [4.33, 15.63, 3.7],
      [4.382, 17.54, 3.8],
      [4.477, 19.18, 3.5],
      [5.438, 28.61, 1.7],
      [5.627, 21.14, 3],
      [4.011, 12.49, 3.4],
      [3.791, 24.1, 2.9],
    ],
    [
      [7, 2, 1, 0, 6],
      [2, 3, 4, 5],
    ],
  ],
  canis: [
    [
      [6.752, -16.72, -1.4],
      [6.378, -17.96, 2],
      [7.05, -23.83, 3],
      [7.14, -26.39, 1.8],
      [6.977, -28.97, 1.5],
      [7.402, -29.3, 2.4],
    ],
    [
      [1, 0, 2, 3, 5],
      [3, 4],
    ],
  ],
  cygnus: [
    [
      [20.69, 45.28, 1.3],
      [20.371, 40.26, 2.2],
      [20.77, 33.97, 2.5],
      [19.75, 45.13, 2.9],
      [19.938, 35.08, 3.9],
      [19.512, 27.96, 3.1],
    ],
    [
      [0, 1, 4, 5],
      [2, 1, 3],
    ],
  ],
};

// where each hangs, in degrees: round from the front view, up from the horizon, size against life, lean
const HUNG = [
  ["orion", -20.3, 10.2, 0.31, 14],
  ["crux", 2.6, 13.1, 0.3, -8],
  ["scorpius", 18.8, 9.8, 0.27, 6],
  ["cygnus", -12, 24, 0.6, 20],
  ["leo", 15, 25, 0.55, -6],
  ["grus", -42, 12, 0.7, 10],
  ["cassiopeia", 44, 13, 0.9, -12],
  ["plough", 75, 13, 0.6, 25],
  ["canis", 108, 11, 0.75, 0],
  ["taurus", 140, 13, 0.55, -10],
  ["crux", 178, 13, 0.9, 12],
  ["orion", -144, 13, 0.6, -18],
  ["scorpius", -108, 13, 0.55, -10],
  ["cygnus", -74, 14, 0.55, -24],
];
const FAR = 290;
const RAD = Math.PI / 180;

export function stars(scene, { t, night }) {
  const place = (az, el) =>
    new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(FAR);
  const [position, corner, kind, index] = [[], [], [], []];
  const quad = (at, x, y, bright, seed) => {
    const n = position.length / 3;
    for (const [i, j] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const p = at.clone().addScaledVector(x, i).addScaledVector(y, j);
      position.push(p.x, p.y, p.z);
      corner.push(i, j);
      kind.push(bright, seed);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  HUNG.forEach(([name, az, el, size, lean], k) => {
    const [list, runs] = CHARTS[name];
    const mean = (i) => list.reduce((sum, s) => sum + s[i], 0) / list.length;
    const [ra0, dec0] = [mean(0), mean(1)];
    const [c, s] = [Math.cos(lean * RAD), Math.sin(lean * RAD)];
    const at = list.map(([ra, dec]) => {
      // looking up, with north at the top, east is on the left
      const x = -(ra - ra0) * 15 * Math.cos(dec * RAD) * size;
      const y = (dec - dec0) * size;
      return place((az + (x * c - y * s) / Math.cos(el * RAD)) * RAD, (el + x * s + y * c) * RAD);
    });
    at.forEach((p, i) => {
      const r = FAR * RAD * 0.27 * 10 ** (-0.1 * list[i][2]);
      const x = new T.Vector3(-p.z, 0, p.x).normalize();
      quad(
        p,
        x.clone().multiplyScalar(r),
        x.cross(p).normalize().multiplyScalar(r),
        1.25 - 0.17 * list[i][2],
        k + i * 0.13,
      );
    });
    for (const run of runs)
      for (let i = 1; i < run.length; i++) {
        const [a, b] = [at[run[i - 1]], at[run[i]]];
        const x = b.clone().sub(a);
        const long = x.length();
        const gap = Math.min(0.2 * long, FAR * RAD * 0.2); // the line stops short of the star
        const y = x
          .clone()
          .cross(a)
          .normalize()
          .multiplyScalar(FAR * RAD * 0.032);
        quad(a.clone().add(b).multiplyScalar(0.5), x.multiplyScalar(0.5 - gap / long), y, -1, long);
      }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("corner", new T.Float32BufferAttribute(corner, 2));
  g.setAttribute("kind", new T.Float32BufferAttribute(kind, 2));
  g.setIndex(index);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { t, night },
      vertexShader:
        "attribute vec2 corner,kind;varying vec2 q,k;void main(){q=corner;k=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 q,k;uniform float t,night;void main(){
if(k.x<0.){float hand=.75+.25*sin(q.x*k.y*1.3+k.y*7.);gl_FragColor=vec4(1.9,2.3,3.1,.34*hand*night*(1.-smoothstep(.45,1.,abs(q.y))));return;}
float d=length(q);if(d>1.)discard;float w=fwidth(d),blink=.86+.14*sin(t*(1.1+fract(k.y*3.7))+k.y*40.);
float core=1.-smoothstep(.40-w,.40+w,d),halo=exp(-d*d*5.)*(1.-d)*.22;
gl_FragColor=vec4(vec3(7.,7.4,8.)*blink,clamp(core*min(1.,k.x)+halo*k.x,0.,1.)*night);}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -4;
  scene.add(m);
  return (dark) => {
    m.visible = dark > 0.01;
  };
}
