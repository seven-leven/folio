/** The homestay's inside: tiles, the charger, the section's rooms, and every lamp. */
import * as T from "three";
import { curtain, floorAndFootings, roots } from "../look/drawn.js";
import { CUT, SHEET, at19 } from "../measures.js";
import { power } from "./energy.js";
import { garland, leaves, planter, rooms, vine } from "./rooms.js";

/** The living room's tiles, and the buggy's charger by the stair */
export function tilesAndCharger({ scene, pen, blue, blueDark, flat }) {
  {
    const L = [];
    for (let x = -5.25; x <= -2.2; x += 0.6) L.push(x, 0.19, -7.2, x, 0.19, 1.6);
    for (let z = -7.2; z <= 1.6; z += 0.6) L.push(-5.25, 0.19, z, -2.25, 0.19, z);
    pen(L, blue, 0.6);
  }
  // the buggy's charger by the stair: its sign, cable and charging light
  const charging = flat(0x58c4b4, 1);
  {
    const [x, y, z] = [-0.62, 1.66, -6.12];
    const L = [];
    const stroke = (pts, at = z) =>
      pts.slice(1).forEach((p, i) => {
        L.push(...pts[i], at, ...p, at);
      });
    const oval = (u, v, a, b, from = 0, to = 6.2832) =>
      Array.from({ length: 25 }, (_, i) => {
        const t = from + ((to - from) * i) / 24;
        return [u + a * Math.cos(t), v + b * Math.sin(t)];
      });
    const disc = (radius, u, v, material, at) => {
      const m = new T.Mesh(new T.CircleGeometry(radius, 28), material);
      m.position.set(u, v, at);
      m.renderOrder = 3;
      scene.add(m);
    };
    disc(0.145, x, y, flat(0xfafafa, 1), z - 0.01);
    stroke(oval(x, y, 0.145, 0.145));
    stroke([
      [x + 0.03, y + 0.1],
      [x - 0.055, y - 0.012],
      [x + 0.005, y - 0.008],
      [x - 0.03, y - 0.1],
      [x + 0.055, y + 0.02],
      [x - 0.003, y + 0.016],
      [x + 0.03, y + 0.1],
    ]); // prettier-ignore
    stroke([
      [x + 0.145, y],
      [x + 0.24, y],
    ]); // prettier-ignore
    for (const k of [0, 0.022, 0.045]) stroke(oval(x + 0.02 + k * 0.4, 1.12 - k, 0.105 - k * 0.5, 0.2 - k));
    stroke([
      [x + 0.24, 1.34],
      [x + 0.1, 1.35],
      [x + 0.02, 1.32],
    ]); // prettier-ignore
    stroke([
      [x + 0.1, 0.98],
      [x + 0.13, 0.86],
      [x + 0.1, 0.78],
      [x + 0.13, 0.7],
      [x + 0.17, 0.78],
      [x + 0.13, 0.86],
    ]); // prettier-ignore
    pen(L, blueDark, 1.2);
    disc(0.05, -0.32, 1.66, charging, z + 0.02);
  }
  return { charging };
}

/** What only the section shows: rooms, fans, clock, footings, curtains */
export function sectionRooms({ scene, time, ink, teal, pen, over, flat, sharp }) {
  const sheet = new T.Group();
  scene.add(sheet);
  const shown = []; // materials that fade in with it, and how far
  const put = (mesh, z, order, op) => {
    mesh.position.z = z;
    mesh.renderOrder = order;
    shown.push([mesh.material, op]);
    sheet.add(mesh);
    return mesh;
  };
  // rooms: doors, beds, desk, wardrobe, lamps and the rest
  const onlyFlat = [];
  for (const [i, [g, map]] of rooms(sharp).entries()) {
    const m = put(new T.Mesh(g, flat(0xffffff, 1, { map, clippingPlanes: null, ...over })), -0.03, 5, 1);
    if (i === 2) onlyFlat.push(m); // the wall lanterns
  }
  // what turns in them: the ceiling fan, the exhaust, and a clock that tells the time
  const drawn = (points, width, z, x = 0, y = 0, parent = sheet) => {
    const line = pen(points, ink(teal, teal), width, { clipped: false, parent });
    line.position.set(x, y, z);
    line.renderOrder = 6;
    shown.push([line.material, 1]);
    return line;
  };
  const ring = (a, b, n = 28) =>
    Array.from({ length: n }, (_, i) => {
      const [p, q] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832];
      return [a * Math.cos(p), b * Math.sin(p), 0, a * Math.cos(q), b * Math.sin(q), 0];
    }).flat();
  const [hub, hubY] = at19(931, 375);
  drawn([...ring(0.25, 0.066), -0.03, 0.07, 0, -0.03, 0.66, 0, 0.03, 0.07, 0, 0.03, 0.66, 0], 1, -0.02, hub, hubY);
  const blade = [
    [0.24, 0.03],
    [0.7, 0.05],
    [1.08, 0.03],
    [1.08, -0.01],
    [0.7, -0.03],
    [0.24, -0.02],
  ]; // prettier-ignore
  const fan = drawn(
    [-1, 1].flatMap((s) =>
      blade.slice(1).flatMap((q, i) => [s * blade[i][0], blade[i][1] * s, 0, s * q[0], q[1] * s, 0]),
    ),
    1,
    -0.02,
    hub,
    hubY,
  );
  const exhaust = drawn(
    [0, 1, 2, 3].flatMap((n) => {
      const petal = [
        [0.02, 0],
        [0.07, 0.045],
        [0.125, 0.04],
        [0.125, -0.015],
        [0.02, 0],
      ]; // prettier-ignore
      const [c, d] = [Math.cos(n * 1.5708), Math.sin(n * 1.5708)];
      const at = ([x, y]) => [x * c - y * d, x * d + y * c, 0];
      return petal.slice(1).flatMap((q, i) => [...at(petal[i]), ...at(q)]);
    }),
    0.8,
    -0.02,
    -3.9,
    2.155,
  );
  exhaust.scale.setScalar(0.8);
  const hands = [
    [0.075, 2.2],
    [0.115, 1.5],
  ].map(([long, width]) => drawn([0, -0.02, 0, 0, long, 0], width, -0.02, -7.35, 2.05));
  {
    const line = pen(
      roots([
        [2.95, 1.1],
        [4.9, 0.6],
        [1.6, 0.5],
      ]),
      ink(teal, teal),
      0.9,
      { clipped: false, parent: sheet },
    ); // prettier-ignore
    line.renderOrder = 6;
    shown.push([line.material, 0.75]);
  }
  // the family house's floor and footings
  const footings = floorAndFootings(
    [-11.49, -2.14, 0.17],
    [
      [-11.49, -11.34],
      [-5.25, -5.1],
      [-3.65, -3.5],
    ],
    { opacity: { value: 0 } },
  );
  put(footings, -0.012, 4, 1);
  // curtains at the door and the window, on the ends of their rods
  for (const c of [
    { x: -2.33, y: 6.76, long: 2.14, wide: 0.36, blow: 0.42, phase: 0 },
    { x: 0.72, y: 6.76, long: 2.1, wide: 0.4, blow: 0.62, phase: 2.6 },
  ]) {
    put(curtain(c, { t: time, opacity: { value: 0 } }), 0.01, 7, 1);
    const L = [];
    for (let i = 0; i < 14; i++)
      for (const k of [i, i + 1])
        L.push(c.x + 0.032 * Math.cos(k * 0.4488), c.y + 0.035 + 0.032 * Math.sin(k * 0.4488), 0);
    const rod = pen(L, ink(teal, teal), 1.1, { clipped: false, parent: sheet });
    rod.position.z = 0.012;
    rod.renderOrder = 7;
    shown.push([rod.material, 1]);
  }
  return { sheet, shown, put, onlyFlat, drawn, hub, fan, exhaust, hands };
}

/** String lights, planters, the lamps, and the power behind them */
export function lamps({
  scene,
  time,
  night,
  cutZ,
  pens,
  screen,
  strip,
  over,
  flat,
  sheet,
  put,
  onlyFlat,
  drawn,
  PAIR,
  state,
}) {
  const string = garland(
    [
      [-3.16, -0.95, 0.42],
      [-2.32, -0.62, 0.24],
      [-0.95, 0.72, 0.27],
      [-0.5, 1.5, 0.4],
      [1.72, 2.12, 0.1],
    ],
    3.99,
  );
  const cord = drawn(string.cord(0, new Float32Array(string.cords)), 0.9, 1.04 - CUT);
  const bulbs = new T.BufferGeometry();
  bulbs.setAttribute("position", new T.BufferAttribute(string.bulbs(0, new Float32Array(string.count * 3)), 3));
  put(
    new T.Points(
      bulbs,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: time, screen, night, opacity: { value: 0 } },
        vertexShader:
          "uniform vec2 screen;uniform float t;varying float lit;void main(){lit=.5+.5*smoothstep(-.5,.8,sin(t*1.1-position.x*3.));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=.2*projectionMatrix[1][1]*screen.y*.5/gl_Position.w;}",
        fragmentShader: `uniform float opacity,night;varying float lit;void main(){vec2 q=(gl_PointCoord-.5)*2.;q.y=-q.y;float w=fwidth(q.x),d=length(q*vec2(1.18,1.)+vec2(0.,.06))-.32;float cap=max(abs(q.x)-.10,abs(q.y-.34)-.10);
vec4 c=vec4(.86,.97,.98,pow(max(0.,1.-length(q)),1.6)*.55*lit);c=mix(c,vec4(mix(vec3(.985),mix(vec3(.74,.91,.93),vec3(1.,.90,.66),night),lit),1.),1.-smoothstep(0.,w,d));
float line=max(1.-smoothstep(w*.5,w*1.5,abs(d)),1.-smoothstep(0.,w,cap));c=mix(c,vec4(.33,.43,.42,1.),line);gl_FragColor=vec4(c.rgb,c.a*opacity);}`,
      }),
    ),
    1.045 - CUT,
    7,
    1,
  ).frustumCulled = false;
  // planters on their cords, and the vine up the column
  const planters = [
    [-1.76, 3.99, 1.02, 5, 1.06],
    [-1.24, 3.99, 1.42, 9, 1.07],
    [2.31, 7.74, 0.86, 14, 0.72],
  ].map(([x, y, long, seed, z]) => {
    const { lines, shape: corners, list } = planter(long, seed);
    const at = new T.Group();
    at.position.set(x, y, z - CUT);
    sheet.add(at);
    const pot = new T.ShapeGeometry(new T.Shape(corners.map((c) => new T.Vector2(...c))));
    const body = put(new T.Mesh(pot, flat(0xe9c5b8, 1, { clippingPlanes: null, ...over })), 0, 6, 1);
    const line = drawn(lines, 0.65, 0, 0, 0, at);
    line.renderOrder = 6.5;
    const green = put(leaves(list, { t: time, opacity: { value: 0 } }), 0, 7, 1);
    at.add(body, green);
    return at;
  });
  {
    const { stems, list } = vine(1.7, 3.98);
    drawn(stems, 0.95, -1.73 - CUT);
    put(leaves(list, { t: time, opacity: { value: 0 } }), -1.72 - CUT, 7, 1);
  }
  // the lamps, lit the same way: by the bed, on the walls, and in the ceilings either side of the fans
  {
    const k = SHEET.w / 1400;
    const on = (x, y) => [SHEET.x + x * k, SHEET.y - y * k];
    for (const [i, [[x, y], w, h, cone]] of [
      [[-1.57, 5.72], 1.4, 1.4, 0],
      [[-0.2, 5.72], 1.4, 1.4, 0],
      [[-3.95, 6.82], 1.3, 1.6, 0],
      [[-2.77, 6.82], 1.3, 1.6, 0],
      [[-1.76, 7.37], 1.9, 2.9, 1],
      [[0.12, 7.37], 1.9, 2.9, 1],
      [[-10, 2.86], 1.7, 2.6, 1],
      [[-7.8, 2.86], 1.7, 2.6, 1],
      [[-6.9, 2.86], 1.7, 2.6, 1],
      [[-4.24, 2.22], 1.15, 2, 1],
      [[-8.82, 1.25], 1.2, 1.2, 0],
    ].entries()) {
      const g = new T.PlaneGeometry(w, h);
      g.translate(x, cone ? y - h / 2 : y, 0);
      const m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: time, opacity: { value: 0 } },
        vertexShader:
          "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 u;uniform float t,opacity;void main(){vec2 q=u*2.-1.;float a=${
          cone
            ? "(1.-smoothstep(.75,1.,abs(q.x)/(.17+.83*(1.-u.y))))*pow(u.y,1.3)*.46"
            : "pow(max(0.,1.-length(q)),1.5)*.7"
        };gl_FragColor=vec4(.90,.985,.99,a*(.86+.14*sin(t*.9+${(i * 1.7).toFixed(1)}))*opacity);}`,
      });
      const lamp = put(new T.Mesh(g, m), -0.02, 7, 1);
      if (i === 2 || i === 3) onlyFlat.push(lamp);
    }
    // steam off the coffee, and water from the can
    const g = new T.PlaneGeometry(0.42, 0.55);
    g.translate(on(873, 648)[0] - 0.2, on(873, 648)[1], 0);
    put(
      new T.Mesh(
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          ...over,
          uniforms: { t: time, opacity: { value: 0 } },
          vertexShader:
            "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `varying vec2 u;uniform float t,opacity;void main(){float a=0.;for(int i=0;i<3;i++){float f=float(i);float x=.3+.2*f+(.03+.10*u.y)*sin(u.y*8.-t*1.8+f*2.);a=max(a,1.-smoothstep(.012,.012+fwidth(u.x)*1.6,abs(u.x-x)));}a*=smoothstep(0.,.15,u.y)*(1.-smoothstep(.35,.95,u.y+.15*sin(t*.7)));gl_FragColor=vec4(.42,.55,.55,a*.6*opacity);}`,
        }),
      ),
      PAIR + 0.02,
      9,
      1,
    );
    const n = 14;
    const d = new T.BufferGeometry();
    d.setAttribute(
      "position",
      new T.Float32BufferAttribute(Array.from({ length: n }, () => [...on(1241, 795), 0]).flat(), 3),
    );
    d.setAttribute(
      "n",
      new T.Float32BufferAttribute(
        Array.from({ length: n }, (_, i) => i / n),
        1,
      ),
    ); // prettier-ignore
    state.drops = put(
      new T.Points(
        d,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { t: time, screen, opacity: { value: 0 } },
          vertexShader:
            "attribute float n;uniform float t;uniform vec2 screen;varying float f;void main(){f=fract(t*.95+n);vec3 p=position+vec3(-(.10+.16*fract(n*7.3))*(.3+f)*1.3,-.62*f*f-.06*f,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=.075*projectionMatrix[1][1]*screen.y*.5/gl_Position.w;}",
          fragmentShader:
            "varying float f;uniform float opacity;void main(){vec2 q=gl_PointCoord-.5;q.x*=2.;gl_FragColor=vec4(.45,.72,.84,(1.-smoothstep(.3,.5,length(q)))*(1.-smoothstep(.85,1.,f))*opacity);}",
        }),
      ),
      0.04,
      9,
      1,
    );
    state.drops.frustumCulled = false;
  }
  const supply = power({ scene, put, strip, screen, pens, cutZ, t: time, night });
  return { string, cord, bulbs, planters, supply };
}
