/**
 * What the floating house runs on, from the pamphlet's diagrams: six water chambers round the hull (three of
 * ballast, then rain, grey and black water), the pump, the battery at hull level, and the pipes and wires that
 * climb the planted core. Everything moves the way it flows. Plan metres: x right, y up, z towards you.
 */
import * as T from "three";

const RAIN = 0x5fb4d8;
const GREY = 0x8fb8a6;
const LIVE = 0x8dbb4e;
const POWER = 0xf2a53c;
const SEA = 0x3f7fae;
// round the hull from the right, going behind: a chamber every sixty degrees
const ROUND = [
  ["BALLAST", 0x2f5f86],
  ["GREY", 0x6f9586],
  ["BALLAST", 0x2f5f86],
  ["RAIN", 0x4a9cc4],
  ["BALLAST", 0x2f5f86],
  ["BLACK", 0x5a4256],
];
const lit = (hex) => new T.Color(hex);

/** A stencilled plate for a chamber's wall. */
function plate(text, colour) {
  const c = document.createElement("canvas");
  const W = text.length > 5 ? 1024 : 668;
  [c.width, c.height] = [W, 176];
  const g = c.getContext("2d");
  g.fillStyle = `#${colour.toString(16).padStart(6, "0")}`;
  g.fillRect(0, 0, W, 176);
  g.fillStyle = "rgba(255,250,236,.92)";
  g.fillRect(0, 12, W, 7);
  g.fillRect(0, 157, W, 7);
  g.font = "700 104px 'Source Sans 3', 'Segoe UI', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.letterSpacing = "14px";
  g.fillText(text, W / 2, 92);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function systems({ house, card, room, pic, U, night, look }) {
  const at = new T.Group();
  at.rotation.y = Math.PI / 2; // the plans' own axes
  house.add(at);
  const show = { value: 0 }; // only in the section
  const pipes = { value: 0 };
  const clipped = `if(dot(vW,un)>ud+.02)discard;`;
  const world = "varying vec3 vW;varying vec2 vU;";
  const vertexShader = `${world}void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

  // ---- pipes and wires: a paper edge, the colour, and what moves along it
  const flows = [];
  function run(points, colour, { way = { value: 1 }, r = 0.034, wire = false } = {}) {
    const path = new T.CurvePath();
    const v = points.map((p) => new T.Vector3(...p));
    let from = v[0];
    for (let i = 1; i < v.length; i++) {
      const last = i === v.length - 1;
      const bend = last ? 0 : Math.min(0.14, v[i].distanceTo(v[i - 1]) / 2, v[i].distanceTo(v[i + 1]) / 2);
      const to = v[i].clone().add(
        v[i - 1]
          .clone()
          .sub(v[i])
          .setLength(bend || 1e-6),
      );
      path.add(new T.LineCurve3(from, to));
      if (last) break;
      from = v[i].clone().add(
        v[i + 1]
          .clone()
          .sub(v[i])
          .setLength(bend || 1e-6),
      );
      path.add(new T.QuadraticBezierCurve3(to, v[i], from));
    }
    const long = path.getLength();
    const steps = Math.ceil(long * 7);
    for (const edge of [true, false]) {
      const m = new T.Mesh(
        new T.TubeGeometry(path, steps, edge ? r + 0.016 : r, 6),
        new T.ShaderMaterial({
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            un: U.n,
            ud: U.d,
            t: U.t,
            show: pipes,
            night,
            way,
            c: { value: lit(colour) },
            len: { value: long },
          },
          vertexShader,
          fragmentShader: `${world}uniform vec3 un,c;uniform float ud,t,show,night,way,len;void main(){${clipped}${
            edge
              ? "gl_FragColor=vec4(mix(vec3(.93,.88,.78),vec3(.16,.18,.22),night),show*.95);"
              : `float on=smoothstep(.05,.4,abs(way)),p=fract(vU.x*len/${wire ? ".42" : ".62"}-sign(way)*t*${wire ? "1.6" : ".75"});float d=${
                  wire
                    ? "smoothstep(0.,.08,p)*(1.-smoothstep(.5,.58,p))"
                    : "smoothstep(0.,.5,p)*(1.-smoothstep(.72,.95,p))"
                }*on;vec3 k=mix(c*${wire ? ".16" : ".42"},c*1.25+${wire ? ".05" : ".10"},d);gl_FragColor=vec4(k*(1.+night*${wire ? "5.5*d" : ".8"}),show);`
          }}`,
        }),
      );
      m.renderOrder = edge ? 20 : 21;
      m.frustumCulled = false;
      m.castShadow = false;
      at.add(m);
      flows.push(m);
    }
  }
  const [sun, store] = [{ value: 1 }, { value: 1 }]; // the roof's supply, and the battery's: +1 filling, -1 giving
  const [Z, under] = [-0.16, -0.44];
  const lean = { value: 0 }; // ballast, moved by the house's own tilt
  // rain: off the roof's low middle, down the core, into its chamber
  run(
    [
      [-1.5, 8.62, -0.5],
      [-0.36, 8.36, Z],
      [-0.36, under, Z],
      [-4.95, under, Z],
      [-4.95, -1.9, -0.3],
    ],
    RAIN,
  ); // prettier-ignore
  run(
    [
      [1.3, 8.6, -0.6],
      [0.2, 8.42, Z],
      [-0.36, 8.3, Z],
    ],
    RAIN,
  ); // prettier-ignore
  // clean water: pumped up to the kitchen and the baths
  run(
    [
      [-4.5, -1.55, -0.75],
      [-3.72, -1.55, -0.7],
      [-3.72, -0.64, -0.5],
      [-0.2, -0.64, Z],
      [-0.2, 2.6, Z],
      [2.62, 2.6, -0.3],
      [2.62, 3.76, -0.45],
    ],
    RAIN,
  ); // prettier-ignore
  run(
    [
      [-0.2, 2.5, Z],
      [-0.2, 5.68, Z],
      [-2.3, 5.68, Z],
      [-2.3, 6.72, Z],
    ],
    RAIN,
  ); // prettier-ignore
  // grey water: down to be cleaned, then up again to the plants
  run(
    [
      [2.28, 3.72, -0.4],
      [2.28, 2.44, -0.35],
      [0.34, 2.44, Z],
      [0.34, -0.56, Z],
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
      [0.19, -0.6, Z],
      [0.19, 3.35, Z],
    ],
    LIVE,
  ); // prettier-ignore
  run(
    [
      [0.19, 3.2, Z],
      [0.19, 6.45, Z],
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
      [0.52, 8.34, Z],
      [0.52, 5.5, Z],
    ],
    POWER,
    { ...wire, way: sun },
  ); // prettier-ignore
  run(
    [
      [0.52, 5.5, Z],
      [0.52, -0.52, Z],
      [2.62, -0.52, -0.9],
      [2.62, -1.56, -0.95],
    ],
    POWER,
    { ...wire, way: store },
  ); // prettier-ignore
  run(
    [
      [0.52, 5.8, Z],
      [-4.12, 5.8, -0.45],
      [-4.12, 6.42, -0.5],
    ],
    POWER,
    wire,
  ); // prettier-ignore
  run(
    [
      [0.52, 5.62, Z],
      [-0.12, 5.62, -1.9],
      [-0.12, 5.05, -1.9],
    ],
    POWER,
    wire,
  ); // prettier-ignore
  run(
    [
      [0.52, 2.72, Z],
      [-1.75, 2.72, -0.9],
      [-1.75, 2.2, -0.9],
    ],
    POWER,
    wire,
  ); // prettier-ignore
  run(
    [
      [0.52, -0.74, Z],
      [-4.45, -0.74, -1.05],
      [-4.45, -1.35, -1.05],
    ],
    POWER,
    wire,
  ); // prettier-ignore

  // ---- what the chambers hold where they are cut, level while the house leans
  const inner = U.prof.value.map((_, i, all) => {
    const f = Math.max(0, i - 1.7);
    const a = all[Math.floor(f)];
    return a + (all[Math.min(28, Math.floor(f) + 1)] - a) * (f % 1) - 0.13;
  });
  const [turn, slope] = [{ value: 0 }, { value: 0 }];
  const water = new T.Mesh(
    new T.PlaneGeometry(12.4, 1.5).translate(0, -2.2, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        t: U.t,
        show,
        turn,
        slope,
        night,
        inner: { value: inner },
        c: { value: ROUND.map(([, c]) => lit(c)) },
        full: { value: [-1.92, -2.05, -1.92, -1.86, -1.92, -2.12] },
      },
      vertexShader:
        "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 p;uniform float t,show,turn,slope,night,inner[31],full[6];uniform vec3 c[6];
void main(){float r=abs(p.x);if(r<4.02+.28*clamp((-2.2-p.y)/.22,0.,1.)||p.y<-2.86)discard;float f=clamp((p.y+3.)*10.,0.,27.);int i=int(f);if(r>mix(inner[i],inner[i+1],fract(f)))discard;
float a=turn+(p.x<0.?3.14159:0.);int k=int(mod(floor(a/1.0472+.5),6.));bool ballast=k==0||k==2||k==4;
float y=full[k]-p.x*slope+(ballast?-sign(p.x)*slope*2.2:0.)+.012*sin(r*7.+t*2.1)+.008*sin(r*13.-t*3.);if(p.y>y)discard;
vec3 q=c[k]*(.78+.35*smoothstep(-2.8,-1.8,p.y));q+=.22*smoothstep(.035,.0,y-p.y);q+=.05*sin(r*9.+t)*sin(p.y*14.-t*.7);gl_FragColor=vec4(q*(1.+.5*night),show*.93);}`,
    }),
  );
  water.position.z = -0.035;
  water.renderOrder = 6;
  card.add(water);

  // ---- names on the chamber walls, seen from inside the hull
  const names = new Map();
  ROUND.forEach(([text, colour], i) => {
    if (!names.has(text)) names.set(text, plate(text, colour));
    const [P, W, I] = [[], [], []];
    const n = 24;
    for (let j = 0; j <= n; j++) {
      const wide = text.length > 5 ? 23 : 15;
      const a = (i * 60 + (i === 1 ? 10 : 0) + wide - (2 * wide * j) / n) * (Math.PI / 180);
      for (const [y, v] of [
        [-2.27, 0],
        [-1.72, 1],
      ]) {
        // prettier-ignore
        P.push(Math.cos(a) * 3.8, y, -Math.sin(a) * 3.8);
        W.push(j / n, v);
      }
      if (j < n) I.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(W, 2));
    g.setIndex(I);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { un: U.n, ud: U.d, map: { value: names.get(text) } },
        vertexShader,
        fragmentShader: `${world}uniform vec3 un;uniform float ud;uniform sampler2D map;void main(){${clipped}gl_FragColor=vec4(texture2D(map,vU).rgb*.92,1.);}`,
      }),
    );
    at.add(m);
  });

  // ---- machines: the pump on the rain chamber, the filter on the grey, the digester on the black, the battery
  Object.assign(look, {
    drum: ["paper", 0.8, 0xdfe6df, 0xb9c4ba],
    case: ["paper", 0.6, 0xf6f3ea, 0xd8d3c6],
  });
  const r = room(0, Math.PI / 2);
  const top = -1.64;
  const pump = pic("pump", 0.78, 0.69, at);
  pump.position.set(-4.5, top + 0.33, -0.95);
  r.box("iron", -4.5, top, -0.98, 0.7, 0.05, 0.4);
  for (const [x, z] of [
    [2.05, -4.05],
    [2.62, -3.72],
  ]) {
    // prettier-ignore
    r.cyl("drum", x, top, z, 0.23, 0.72);
    r.cyl("moss", x, top + 0.72, z, 0.21, 0.1, 0.12);
    r.cyl("iron", x, top + 0.3, z, 0.24, 0.03);
  }
  r.cyl("drum", 2.3, top, 4.1, 0.55, 0.45);
  r.put(new T.SphereGeometry(0.55, 24, 12, 0, 6.3, 0, 1.57), "moss", 2.3, top + 0.45, 4.1);
  for (let i = 0; i < 3; i++) {
    const x = 2.12 + i * 0.5;
    r.box("case", x, -2.78, -1, 0.44, 1.2, 0.42);
    r.box("iron", x, -2.8, -1, 0.46, 0.06, 0.44);
  }
  // lamps to match the ones in the rooms
  for (const [x, y, z, w] of [
    [-0.12, 4.86, -1.9, 0.3],
    [-1.75, 2.02, -0.9, 0.24],
    [-2.1, -1.02, -1, 0.2],
  ]) {
    // prettier-ignore
    r.cyl("iron", x, y, z, w, 0.18, w * 0.3);
  }
  r.done();
  const bulbs = new T.ShaderMaterial({
    uniforms: { un: U.n, ud: U.d, night },
    vertexShader,
    fragmentShader: `${world}uniform vec3 un;uniform float ud,night;void main(){${clipped}gl_FragColor=vec4(mix(vec3(.93,.90,.82),vec3(7.,5.2,3.),night),1.);}`,
  });
  for (const [x, y, z, w] of [
    [-0.12, 4.85, -1.9, 0.26],
    [-1.75, 2.01, -0.9, 0.2],
    [-2.1, -1.03, -1, 0.17],
  ]) {
    // prettier-ignore
    const m = new T.Mesh(new T.SphereGeometry(w * 0.55, 16, 10), bulbs);
    m.position.set(x, y + 0.02, z);
    at.add(m);
  }
  const level = { value: 0.45 };
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(
      new T.PlaneGeometry(0.28, 0.86),
      new T.ShaderMaterial({
        uniforms: { un: U.n, ud: U.d, t: U.t, night, level, store, i: { value: i } },
        vertexShader,
        fragmentShader: `${world}uniform vec3 un;uniform float ud,t,night,level,store,i;void main(){${clipped}
float row=floor(vU.y*7.),y=fract(vU.y*7.),x=vU.x;float bar=step(.12,x)*step(x,.88)*step(.2,y)*step(y,.86);float full=clamp(level*7.-row,0.,1.);
float wave=.5+.5*sin(t*3.-(store>0.?1.:-1.)*row*1.1-i*.6);vec3 k=mix(vec3(.17,.20,.22),vec3(.95,.62,.20)*(.8+.3*wave)*(1.+night*3.2),bar*full);k=mix(k,vec3(.30,.34,.36),bar*(1.-full));gl_FragColor=vec4(k,1.);}`,
      }),
    );
    m.position.set(2.12 + i * 0.5, -2.17, -0.783);
    at.add(m);
  }

  /** Once a frame: how much of the section shows, how square on it is, which way it is seen, the house's lean, seconds since the last. */
  return ({ shown, square, yaw, tilt, dt }) => {
    show.value = shown;
    pipes.value = shown * square; // from the side they only tangle
    for (const m of flows) m.visible = pipes.value > 0.01;
    turn.value = yaw;
    slope.value = Math.tan(tilt);
    lean.value = Math.max(-1, Math.min(1, tilt * 40));
    const dark = night.value;
    sun.value = dark > 0.5 ? 0 : 1;
    store.value = dark > 0.5 ? -1 : 1;
    const step = dt * (dark > 0.5 ? -0.03 : 0.05);
    level.value = Math.max(0.22, Math.min(1, level.value + step));
  };
}
