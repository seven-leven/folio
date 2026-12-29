/**
 * What the floating house runs on, from the pamphlet's diagrams: six water chambers round the hull (three of
 * ballast, then rain, grey and black water), the pump, the battery at hull level, and the pipes and wires that
 * climb the planted core. Everything moves the way it flows. Plan metres: x right, y up, z towards you.
 */
import * as T from "three";
import {
  pipeVertex,
  pipeFragment,
  waterVertex,
  waterFragment,
  labelFragment,
  bulbFragment,
  batteryFragment,
} from "../shaders/systems.js";
import { GREY, KEPT, LIVE, POWER, RAIN, SEA, TINT } from "../palette.js";

// round the hull from the right, going behind: a chamber every sixty degrees
const ROUND = /** @type {[name: string, colour: number][]} */ ([
  ["BALLAST", KEPT.ballast],
  ["GREY", KEPT.grey],
  ["BALLAST", KEPT.ballast],
  ["RAIN", KEPT.rain],
  ["BALLAST", KEPT.ballast],
  ["BLACK", KEPT.black],
]);
const lit = (hex) => new T.Color(hex);

/** A stencilled plate for a chamber's wall. */
function plate(text, colour) {
  const canvas = document.createElement("canvas");
  const WIDE = text.length > 5 ? 1024 : 668;
  [canvas.width, canvas.height] = [WIDE, 176];
  const pen = canvas.getContext("2d");
  pen.fillStyle = `#${colour.toString(16).padStart(6, "0")}`;
  pen.fillRect(0, 0, WIDE, 176);
  pen.fillStyle = "rgba(255,250,236,.92)";
  pen.fillRect(0, 12, WIDE, 7);
  pen.fillRect(0, 157, WIDE, 7);
  pen.font = "700 104px 'Source Sans 3', 'Segoe UI', sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.letterSpacing = "14px";
  pen.fillText(text, WIDE / 2, 92);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function systems({ house, card, room, pic, SHARED, night, look }) {
  const group = new T.Group();
  group.rotation.y = Math.PI / 2; // the plans' own axes
  house.add(group);
  const show = { value: 0 }; // only in the section
  const pipes = { value: 0 };
  const clipped = `if(dot(vW,un)>ud+.02)discard;`;
  const world = "varying vec3 vW;varying vec2 vU;";
  const vertexShader = pipeVertex({ world });

  // ---- pipes and wires: a paper edge, the colour, and what moves along it
  const flows = [];
  function run(points, colour, { way = { value: 1 }, r: radius = 0.034, wire = false } = {}) {
    const path = /** @type {T.CurvePath<T.Vector3>} */ (new T.CurvePath());
    const corners = points.map((p) => new T.Vector3(...p));
    let from = corners[0];
    for (let i = 1; i < corners.length; i++) {
      const last = i === corners.length - 1;
      const bend = last
        ? 0
        : Math.min(0.14, corners[i].distanceTo(corners[i - 1]) / 2, corners[i].distanceTo(corners[i + 1]) / 2);
      const to = corners[i].clone().add(
        corners[i - 1]
          .clone()
          .sub(corners[i])
          .setLength(bend || 1e-6),
      );
      path.add(new T.LineCurve3(from, to));
      if (last) break;
      from = corners[i].clone().add(
        corners[i + 1]
          .clone()
          .sub(corners[i])
          .setLength(bend || 1e-6),
      );
      path.add(new T.QuadraticBezierCurve3(to, corners[i], from));
    }
    const long = path.getLength();
    const steps = Math.ceil(long * 7);
    for (const edge of [true, false]) {
      const mesh = new T.Mesh(
        new T.TubeGeometry(path, steps, edge ? radius + 0.016 : radius, 6),
        new T.ShaderMaterial({
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            un: SHARED.n,
            ud: SHARED.d,
            t: SHARED.t,
            show: pipes,
            night,
            way,
            c: { value: lit(colour) },
            len: { value: long },
          },
          vertexShader,
          fragmentShader: pipeFragment({ world, clipped, edge, wire }),
        }),
      );
      mesh.renderOrder = edge ? 20 : 21;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      group.add(mesh);
      flows.push(mesh);
    }
  }
  const [sun, store] = [{ value: 1 }, { value: 1 }]; // the roof's supply, and the battery's: +1 filling, -1 giving
  const [wallZ, under] = [-0.16, -0.44];
  const lean = { value: 0 }; // ballast, moved by the house's own tilt
  // rain: off the roof's low middle, down the core, into its chamber
  run(
    [
      [-1.5, 8.62, -0.5],
      [-0.36, 8.36, wallZ],
      [-0.36, under, wallZ],
      [-4.95, under, wallZ],
      [-4.95, -1.9, -0.3],
    ],
    RAIN,
  ); // prettier-ignore
  run(
    [
      [1.3, 8.6, -0.6],
      [0.2, 8.42, wallZ],
      [-0.36, 8.3, wallZ],
    ],
    RAIN,
  ); // prettier-ignore
  // clean water: pumped up to the kitchen and the baths
  run(
    [
      [-4.5, -1.55, -0.75],
      [-3.72, -1.55, -0.7],
      [-3.72, -0.64, -0.5],
      [-0.2, -0.64, wallZ],
      [-0.2, 2.6, wallZ],
      [2.62, 2.6, -0.3],
      [2.62, 3.76, -0.45],
    ],
    RAIN,
  ); // prettier-ignore
  run(
    [
      [-0.2, 2.5, wallZ],
      [-0.2, 5.68, wallZ],
      [-2.3, 5.68, wallZ],
      [-2.3, 6.72, wallZ],
    ],
    RAIN,
  ); // prettier-ignore
  // grey water: down to be cleaned, then up again to the plants
  run(
    [
      [2.28, 3.72, -0.4],
      [2.28, 2.44, -0.35],
      [0.34, 2.44, wallZ],
      [0.34, -0.56, wallZ],
      [1.55, -0.7, -2.6],
      [2.3, -1.0, -3.95],
      [2.3, -1.2, -3.95],
    ],
    GREY,
  ); // prettier-ignore
  run(
    [
      [1.75, -1.35, -3.9],
      [1.1, -0.9, -2.9],
      [0.19, -0.8, -0.5],
      [0.19, -0.6, wallZ],
      [0.19, 3.35, wallZ],
    ],
    LIVE,
  ); // prettier-ignore
  run(
    [
      [0.19, 3.2, wallZ],
      [0.19, 6.45, wallZ],
    ],
    LIVE,
  ); // prettier-ignore
  // ballast: in and out through the hull as the house leans
  run(
    [
      [4.95, -1.9, -0.25],
      [4.95, -1.28, -0.25],
      [6.75, -1.28, -0.25],
    ],
    SEA,
    { way: lean },
  ); // prettier-ignore
  // power: from the panels down the core to the battery, and out to each floor
  const wire = { wire: true, r: 0.024 };
  run(
    [
      [3.3, 8.62, -0.4],
      [0.52, 8.34, wallZ],
      [0.52, 5.5, wallZ],
    ],
    POWER,
    { ...wire, way: sun },
  ); // prettier-ignore
  run(
    [
      [0.52, 5.5, wallZ],
      [0.52, -0.52, wallZ],
      [2.62, -0.52, -0.9],
      [2.62, -1.56, -0.95],
    ],
    POWER,
    { ...wire, way: store },
  ); // prettier-ignore
  run(
    [
      [0.52, 5.8, wallZ],
      [-4.12, 5.8, -0.45],
      [-4.12, 6.42, -0.5],
    ],
    POWER,
    wire,
  ); // prettier-ignore
  run(
    [
      [0.52, 5.62, wallZ],
      [-0.12, 5.62, -1.9],
      [-0.12, 5.05, -1.9],
    ],
    POWER,
    wire,
  ); // prettier-ignore
  run(
    [
      [0.52, 2.72, wallZ],
      [-1.75, 2.72, -0.9],
      [-1.75, 2.2, -0.9],
    ],
    POWER,
    wire,
  ); // prettier-ignore
  run(
    [
      [0.52, -0.74, wallZ],
      [-4.45, -0.74, -1.05],
      [-4.45, -1.35, -1.05],
    ],
    POWER,
    wire,
  ); // prettier-ignore

  // ---- what the chambers hold where they are cut, level while the house leans
  const inner = SHARED.prof.value.map((_, i, all) => {
    const f = Math.max(0, i - 1.7);
    const a = all[Math.floor(f)];
    return a + (all[Math.min(28, Math.floor(f) + 1)] - a) * (f % 1) - 0.13;
  });
  const [turn, slope, trim] = [{ value: 0 }, { value: 0 }, { value: 0 }];
  const water = new T.Mesh(
    new T.PlaneGeometry(12.4, 1.5).translate(0, -2.2, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        t: SHARED.t,
        show,
        turn,
        slope,
        night,
        inner: { value: inner },
        c: { value: ROUND.map(([, c]) => lit(c)) },
        trim,
        // the ballast is shared out so that the house, heavier on one side, sits level
        full: { value: [-1.79, -2.05, -2.04, -1.86, -1.94, -2.12] },
      },
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
    }),
  );
  water.position.z = -0.035;
  water.renderOrder = 6;
  card.add(water);

  // ---- names on the chamber walls, seen from inside the hull
  const names = new Map();
  ROUND.forEach(([text, colour], i) => {
    if (!names.has(text)) names.set(text, plate(text, colour));
    const [points, uvs, faces] = [[], [], []];
    const STEPS = 24;
    for (let j = 0; j <= STEPS; j++) {
      const wide = text.length > 5 ? 23 : 15;
      const a = (i * 60 + (i === 1 ? 10 : 0) + wide - (2 * wide * j) / STEPS) * (Math.PI / 180);
      for (const [y, v] of [
        [-2.27, 0],
        [-1.72, 1],
      ]) {
        // prettier-ignore
        points.push(Math.cos(a) * 3.8, y, -Math.sin(a) * 3.8);
        uvs.push(j / STEPS, v);
      }
      if (j < STEPS) faces.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(faces);
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { un: SHARED.n, ud: SHARED.d, map: { value: names.get(text) } },
        vertexShader,
        fragmentShader: labelFragment({ world, clipped }),
      }),
    );
    group.add(mesh);
  });

  // ---- machines: the pump on the rain chamber, the filter on the grey, the digester on the black, the battery
  Object.assign(look, {
    drum: ["paper", 0.8, ...TINT.drum],
    case: ["paper", 0.6, ...TINT.case],
  });
  const tanks = room(0, Math.PI / 2);
  const top = -1.64;
  const pump = pic("pump", 0.78, 0.69, group);
  pump.position.set(-4.5, top + 0.33, -0.95);
  tanks.box("iron", -4.5, top, -0.98, 0.7, 0.05, 0.4);
  for (const [x, z] of [
    [2.05, -4.05],
    [2.62, -3.72],
  ]) {
    // prettier-ignore
    tanks.cyl("drum", x, top, z, 0.23, 0.72);
    tanks.cyl("moss", x, top + 0.72, z, 0.21, 0.1, 0.12);
    tanks.cyl("iron", x, top + 0.3, z, 0.24, 0.03);
  }
  tanks.cyl("drum", 2.3, top, 4.1, 0.55, 0.45);
  tanks.put(new T.SphereGeometry(0.55, 24, 12, 0, 6.3, 0, 1.57), "moss", 2.3, top + 0.45, 4.1);
  for (let i = 0; i < 3; i++) {
    const x = 2.12 + i * 0.5;
    tanks.box("case", x, -2.78, -1, 0.44, 1.2, 0.42);
    tanks.box("iron", x, -2.8, -1, 0.46, 0.06, 0.44);
  }
  // lamps to match the ones in the rooms
  for (const [x, y, z, w] of [
    [-0.12, 4.86, -1.9, 0.3],
    [-1.75, 2.02, -0.9, 0.24],
    [-2.1, -1.02, -1, 0.2],
  ]) {
    // prettier-ignore
    tanks.cyl("iron", x, y, z, w, 0.18, w * 0.3);
  }
  tanks.done();
  const bulbs = new T.ShaderMaterial({
    uniforms: { un: SHARED.n, ud: SHARED.d, night },
    vertexShader,
    fragmentShader: bulbFragment({ world, clipped }),
  });
  for (const [x, y, z, w] of [
    [-0.12, 4.85, -1.9, 0.26],
    [-1.75, 2.01, -0.9, 0.2],
    [-2.1, -1.03, -1, 0.17],
  ]) {
    // prettier-ignore
    const mesh = new T.Mesh(new T.SphereGeometry(w * 0.55, 16, 10), bulbs);
    mesh.position.set(x, y + 0.02, z);
    group.add(mesh);
  }
  const level = { value: 0.45 };
  for (let i = 0; i < 3; i++) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(0.28, 0.86),
      new T.ShaderMaterial({
        uniforms: { un: SHARED.n, ud: SHARED.d, t: SHARED.t, night, level, store, i: { value: i } },
        vertexShader,
        fragmentShader: batteryFragment({ world, clipped }),
      }),
    );
    mesh.position.set(2.12 + i * 0.5, -2.17, -0.783);
    group.add(mesh);
  }

  /** Once a frame: how much of the section shows, how square on it is, which way it is seen, the house's lean, seconds since the last. */
  return ({ shown, square, yaw, tilt, dt }) => {
    show.value = shown;
    pipes.value = shown * square; // from the side they only tangle
    for (const m of flows) m.visible = pipes.value > 0.01;
    turn.value = yaw;
    slope.value = Math.tan(tilt);
    // pumps are too slow for a wave: they answer a lean that lasts
    trim.value += (tilt - trim.value) * (1 - Math.exp(-dt / 5));
    lean.value = Math.max(-1, Math.min(1, trim.value * 80));
    const dark = night.value;
    sun.value = dark > 0.5 ? 0 : 1;
    store.value = dark > 0.5 ? -1 : 1;
    const step = dt * (dark > 0.5 ? -0.03 : 0.05);
    level.value = Math.max(0.22, Math.min(1, level.value + step));
  };
}
