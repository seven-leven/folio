// The sky, day and night. Shut in by cloud while the city is under stress; it clears with the release.
// Star charts are Sem 5's (right ascension in hours, declination in degrees, magnitude); where each pattern hangs is composed.
import * as T from "three";
import {
  domeVertex,
  domeFragment,
  starVertex,
  starFragment,
  constellationVertex,
  constellationFragment,
} from "../shaders/sky.js";
/** @type {Record<string, [stars: [ascension: number, declination: number, magnitude: number][], lines: number[][]]>} */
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
};
export const PIXEL = { value: 1 }; // dots to a pixel
export function sky(scene, DAY) {
  const uniforms = {
    uDay: DAY,
    uClear: { value: 0 },
    uT: { value: 0 },
    uHor: { value: scene.fog.color },
    uMoon: { value: new T.Vector2(0.2, 0.115) },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(170, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: uniforms,
      vertexShader: domeVertex,
      fragmentShader: domeFragment,
    }),
  );
  dome.renderOrder = 10; // last of the solid things, so only the sky that shows is painted
  dome.frustumCulled = false;
  scene.add(dome);
  const starPoints = [],
    size = [],
    linePoints = [];
  for (const [name, azimuth, elevation, scale, lean] of /** @type {[string, number, number, number, number][]} */ ([
    ["crux", 0.57, 0.1, 0.42, 0.1],
    ["scorpius", 0.93, 0.105, 0.26, 0.5],
    ["orion", 1.545, 0.095, 0.42, -0.25],
  ])) {
    const [stars, lines] = CHARTS[name],
      mid = stars.reduce((s, [r, d]) => [s[0] + r / stars.length, s[1] + d / stars.length], [0, 0]);
    const at = stars.map(([r, d]) => {
      const x = -(r - mid[0]) * 15 * Math.cos((mid[1] * Math.PI) / 180) * scale,
        y = (d - mid[1]) * scale,
        a = azimuth + ((x * Math.cos(lean) - y * Math.sin(lean)) * Math.PI) / 180,
        e = elevation + ((x * Math.sin(lean) + y * Math.cos(lean)) * Math.PI) / 180;
      return [Math.sin(a) * Math.cos(e) * 165, Math.sin(e) * 165 + 9, -Math.cos(a) * Math.cos(e) * 165];
    });
    at.forEach((p, i) => {
      starPoints.push(...p);
      size.push(Math.max(1.6, 5 - stars[i][2] * 0.9));
    });
    for (const run of lines) for (let i = 1; i < run.length; i++) linePoints.push(...at[run[i - 1]], ...at[run[i]]);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(starPoints, 3));
  geometry.setAttribute("size", new T.Float32BufferAttribute(size, 1));
  const look = { transparent: true, depthWrite: false, uniforms: { ...uniforms, uPx: PIXEL } };
  const pts = new T.Points(
    geometry,
    new T.ShaderMaterial({
      ...look,
      vertexShader: starVertex,
      fragmentShader: starFragment,
    }),
  );
  const lin = new T.LineSegments(
    new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(linePoints, 3)),
    new T.ShaderMaterial({
      ...look,
      vertexShader: constellationVertex,
      fragmentShader: constellationFragment,
    }),
  );
  for (const m of [pts, lin]) {
    m.frustumCulled = false;
    m.renderOrder = 11;
    scene.add(m);
  }
  return (clear, t) => {
    uniforms.uClear.value = clear;
    uniforms.uT.value = t;
    pts.visible = lin.visible = clear > 0.01 && DAY.value < 0.99;
  };
}
