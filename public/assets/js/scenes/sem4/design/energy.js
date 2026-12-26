/**
 * Semester 4's power. By day the panels feed the inverter, and it runs the house and fills the battery;
 * after dark the battery runs the house. Wires are drawn thin, with dashes moving the way the power goes.
 */
import { CEILING } from "./roof.js";
import * as T from "three";
import { panelSunlight, wireVertex, wireFragment, batteryVertex, batteryFragment } from "../shaders/energy.js";

export const TURN = Math.atan(0.31); // the new roof's slant on plan
/** A point on the new roof: across it, along it, and its height. */
export const onRoof = (u, v, h) => [
  -4.72 + u * Math.cos(TURN) + v * Math.sin(TURN),
  h,
  -4 - u * Math.sin(TURN) + v * Math.cos(TURN),
];
export const PANELS = Array.from({ length: 10 }, (_, n) => {
  const [i, j] = [n >> 1, n % 2];
  return { u: j * 2.45, v: i * 2.3 + j * 0.35, w: 1.95, d: 1.7, right: j };
});

/** A panel's cells catch the sun one after another. Goes on a MeshBasicMaterial. */
export function sunlit(material, n, { t, night }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { t, night, which: { value: n } });
    shader.vertexShader = `varying vec2 vC;varying float vTop;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvC=uv;vTop=normal.y;",
    );
    shader.fragmentShader =
      `varying vec2 vC;varying float vTop;uniform float t,night,which;\n${shader.fragmentShader}`.replace(
        "#include <color_fragment>",
        panelSunlight,
      );
  };
  return material;
}

/** Wires with power moving along them. `lines` are lists of points; `way` is +1 to run from first to last. */
function wire(lines, way, width, { strip, uniforms, pens, clip }) {
  const from = [];
  const runs = [];
  for (const line of lines) {
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      from.push(...a, ...b);
      runs.push(run, run + long);
      run += long;
    }
  }
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(strip.index);
  geometry.setAttribute("position", strip.attributes.position);
  const both = new T.InstancedInterleavedBuffer(new Float32Array(from), 6);
  geometry.setAttribute("from", new T.InterleavedBufferAttribute(both, 3, 0));
  geometry.setAttribute("to", new T.InterleavedBufferAttribute(both, 3, 3));
  geometry.setAttribute("run", new T.InstancedBufferAttribute(new Float32Array(runs), 2));
  geometry.instanceCount = runs.length / 2;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      ...uniforms,
      way,
      opacity: { value: 1 },
      wide: { value: width },
      dash: { value: new T.Vector2() },
      cutZ: clip,
    },
    vertexShader: wireVertex,
    fragmentShader: wireFragment,
  });
  pens.push({ m: material, width, dash: 0 });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

/** Draws it all; returns what to call once a frame with the seconds since the last. */
export function power({ scene, put, strip, screen, pens, cutZ, t: time, night }) {
  const uniforms = { screen, t: time };
  const [sun, store, house] = [{ value: 1 }, { value: 1 }, { value: 1 }]; // which way each part runs
  const wires = (lines, way, width, clip) => wire(lines, way, width, { strip, uniforms, pens, clip });

  // on the roof: each panel to the run between the rows, then across and in under the edge
  const y = 8.09;
  const MID = 2.2;
  const INVERTER_IN = 6.6;
  const roof = PANELS.map(({ u, v, w, d, right }) =>
    [
      [right ? u : u + w, v + d / 2],
      [MID, v + d / 2],
      [MID, INVERTER_IN],
      [-0.32, INVERTER_IN],
      [-0.32, INVERTER_IN, 7.75],
    ] // prettier-ignore
      .map(([a, b, h]) => onRoof(a, b, h ?? y)),
  );
  // taps are drawn whole, the shared run only once
  const longest = [roof[0], roof[9]];
  const taps = roof.slice(1, 9).map((line) => line.slice(0, 2));
  const top = wires([...longest, ...taps], sun, 5, cutZ);
  top.renderOrder = 3.2;
  scene.add(top);

  // in the section, in metres on the cut
  const [boxX, boxY] = [-3.12, 7.08]; // the inverter over the battery, on the wall under the roof
  const OUT = -0.5; // the box hangs on the balcony wall, a little behind the cut
  const flat = (...pts) => pts.map(([a, b, c = 0]) => [a, b, c]);
  const open = { value: 400 };
  const inn = [boxX, boxY + 0.41, OUT];
  const down = [0.35, -0.65, -1.95].map((x) => flat([x, 8.02], [x, 7.66], [-2.6, 7.66], [boxX, 7.66, OUT], inn));
  put(wires([down[0], ...down.slice(1).map((l) => l.slice(0, 2))], sun, 5, open), 0.035, 8, 1);
  put(wires([flat([boxX, boxY + 0.19, OUT], [boxX, boxY + 0.13, OUT])], store, 5, open), 0.036, 8, 1);
  const out = [boxX + 0.15, boxY + 0.3, OUT];
  const side = [boxX - 0.15, boxY + 0.3, OUT];
  const RAIL = 7.55;
  const HALL = 2.985;
  put(
    wires(
      [
        // the guest room: two lamps and the fan
        flat(out, [boxX + 0.24, boxY + 0.3, OUT], [boxX + 0.24, RAIL, OUT], [-2.55, RAIL], [0.12, RAIL], [0.12, 7.5]),
        flat([-0.82, RAIL], [-0.82, 7.46]),
        flat([-1.75, RAIL], [-1.75, 7.5]),
        // down the outside to the family's house, and its lamps
        flat(
          side,
          [-3.46, boxY + 0.3, OUT],
          [-3.46, 3.9, OUT],
          [-3.46, 3.9],
          [-3.46, HALL],
          [-10, HALL],
          [-10, HALL - 0.05],
        ),
        ...[-6.9, -7.8].map((x) => flat([x, HALL], [x, HALL - 0.05])),
        flat([-4.24, HALL], [-4.24, CEILING - 0.02]), // down through the toilet's ceiling
      ],
      house,
      5,
      open,
    ),
    0.035,
    8,
    1,
  );
  const level = { value: 0.35 };
  const box = put(
    new T.Mesh(
      new T.PlaneGeometry(0.5, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: time, level, store, opacity: { value: 0 } },
        vertexShader: batteryVertex,
        fragmentShader: batteryFragment,
      }),
    ),
    OUT - 0.002,
    7.5,
    1,
  );
  box.position.x = boxX;
  box.position.y = boxY;
  let set = false;
  return (dt) => {
    const dark = night.value;
    if (!set) level.value = dark > 0.5 ? 0.92 : 0.35;
    set = true;
    sun.value = 1 - T.MathUtils.smoothstep(dark, 0.1, 0.6);
    store.value = 1 - 2 * T.MathUtils.smoothstep(dark, 0.2, 0.8);
    level.value = T.MathUtils.clamp(level.value + dt * (dark > 0.5 ? -0.018 : 0.035), 0.15, 0.97);
  };
}
