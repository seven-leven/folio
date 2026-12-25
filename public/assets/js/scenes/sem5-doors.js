/**
 * The balcony doors of the three upper rooms. The Rhino model leaves the openings empty, so these are new: two
 * glazed leaves on the curve of the wall, one fixed and one that slides behind it, each room in its own time.
 * Timber louvres fill the wall over each door, as in the student's detail 3.
 * A linen curtain hangs inside each; when the door slides back the breeze fills it and it billows into the room.
 */
import * as T from "three";

// the opening, measured from the model: the middle of its wall is an arc of radius R, centred OUT from the axis
const R = 1.015;
const OUT = 4.955;
const HALF = 0.755; // half the opening, in radians round the arc
const [SILL, HEAD] = [6.02, 7.9];
const LAP = 0.03;
const TOP = 8.72; // the louvres over the door run up to here, under the ceiling

/** For the plaster's shader: the wall over each door is left out, for the louvres. Distant houses keep theirs. */
export const OPENING = `if(mist<.01&&vL.y>${HEAD.toFixed(2)}&&vL.y<${TOP.toFixed(2)})for(int i=0;i<3;i++){float a=2.0944*float(i);vec2 e=vec2(sin(a),cos(a)),d=vL.xz-e*${OUT.toFixed(3)};if(length(d)>.93&&dot(d,e)>length(d)*${Math.cos(HALF).toFixed(4)})discard;}`;

// a curved bar or pane between two angles
function curve(r0, r1, a0, a1, y0, y1) {
  const s = new T.Shape();
  // the shape is laid flat afterwards, which turns its y into -z
  s.absarc(0, 0, r1, a0 - Math.PI / 2, a1 - Math.PI / 2, false);
  s.absarc(0, 0, r0, a1 - Math.PI / 2, a0 - Math.PI / 2, true);
  const g = new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 14 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

export function doors({ house, solid, timber, slats, steel, U }) {
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { un: U.n, ud: U.d, night: U.night },
    vertexShader:
      "varying vec3 w;varying vec2 q;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=uv;gl_Position=projectionMatrix*viewMatrix*p;}",
    // a cool wash, with the two slanting strokes a hand puts on glass
    fragmentShader: `varying vec3 w;varying vec2 q;uniform vec3 un;uniform float ud,night;void main(){
if(ud<dot(w,un))discard;float s=q.y*1.5-q.x*.75,e=.012;
float k=smoothstep(.36-e,.36+e,s)*(1.-smoothstep(.56-e,.56+e,s))+smoothstep(.63-e,.63+e,s)*(1.-smoothstep(.68-e,.68+e,s));
gl_FragColor=vec4(mix(vec3(.50,.70,.76),vec3(.93,.97,.96),k),mix(.34,.46,k)*(1.-.45*night));}`,
  });
  // the curtain hangs from a rail over the side that opens; `open` lets the wind in
  const linen = (open, seed) =>
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      uniforms: { un: U.n, ud: U.d, t: U.t, open, seed: { value: seed } },
      vertexShader: `uniform float t,open,seed;varying vec3 w;varying vec2 q;varying float fold;void main(){
q=uv;float drop=1.-uv.y,a=t+seed;
float gust=.62+.24*sin(a*.9)+.14*sin(a*2.3+1.);
float belly=sin(min(drop*1.25,1.)*2.2)*.42+drop*drop*.34; // full in the middle, hem trailing after
float side=.35+.65*sin(uv.x*3.1416);
float in_=open*gust*belly*side+open*.05*drop*sin(a*3.4-drop*5.+uv.x*4.)+.012*drop*sin(a*1.1+uv.x*5.);
float lay=uv.x*44.+open*drop*.8*sin(a*1.7);fold=cos(lay);
float r=length(position.xz);vec2 d=position.xz/r;r+=.022*fold*(.4+.6*drop)-in_;
vec4 p=modelMatrix*vec4(d.x*r,position.y+open*gust*drop*drop*.16*side,d.y*r,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 w;varying vec2 q;varying float fold;uniform vec3 un;uniform float ud;void main(){
if(ud<dot(w,un))discard;float s=.86+.14*fold-.10*smoothstep(.0,.03,.035-q.y);
gl_FragColor=vec4(vec3(.90,.86,.77)*s,.90);}`,
    });
  const leaves = [0, 1, 2].map((i) => {
    const room = new T.Group();
    room.rotation.y = (i * 2 * Math.PI) / 3;
    if (i === 0) room.scale.x = -1; // so its curtain is on the half the section keeps
    house.add(room);
    const leaf = (r, a0, a1) => {
      const g = new T.Group();
      g.position.z = OUT;
      room.add(g);
      const bar = (...at) => solid(curve(r - 0.02, r + 0.02, ...at), timber, g);
      const w = 0.05 / R;
      bar(a0, a0 + w, SILL, HEAD);
      bar(a1 - w, a1, SILL, HEAD);
      bar(a0 + w, a1 - w, SILL, SILL + 0.08);
      bar(a0 + w, a1 - w, HEAD - 0.06, HEAD);
      const pane = new T.CylinderGeometry(r, r, HEAD - SILL - 0.14, 14, 1, true, a0 + w, a1 - a0 - 2 * w);
      const m = new T.Mesh(pane.translate(0, (SILL + HEAD + 0.02) / 2, 0), glass);
      m.renderOrder = 4;
      g.add(m);
      return g;
    };
    leaf(R + 0.024, -HALF, LAP);
    // over the door, as in detail 3: flat timber louvres standing out past both faces of the wall, between the
    // steel over the door's head and the ring beam under the roof, on slim rods
    const over = new T.Group();
    over.position.z = OUT;
    room.add(over);
    solid(curve(0.96, 1.095, -HALF, HALF, HEAD, HEAD + 0.06), steel, over);
    solid(curve(0.96, 1.095, -HALF, HALF, TOP - 0.11, TOP), steel, over);
    for (const s of [-1, 1]) {
      const [a, b] = [s * HALF, s * (HALF - 0.04)];
      solid(curve(0.955, 1.1, Math.min(a, b), Math.max(a, b), HEAD + 0.06, TOP - 0.11), timber, over);
    }
    for (let y = HEAD + 0.125; y < TOP - 0.14; y += 0.083)
      solid(curve(0.9, 1.165, 0.045 - HALF, HALF - 0.045, y, y + 0.02), slats, over);
    for (const a of [-0.38, 0, 0.38]) {
      const rod = new T.CylinderGeometry(0.011, 0.011, TOP - HEAD - 0.17, 8);
      solid(rod.translate(Math.sin(a) * R, (TOP + HEAD - 0.05) / 2, Math.cos(a) * R), steel, over);
    }
    for (const m of over.children) m.layers.enable(1); // in the white outline, like the wall it replaces
    const open = { value: 0 };
    const drape = new T.CylinderGeometry(R - 0.13, R - 0.13, HEAD - SILL - 0.08, 72, 28, true, 0.02, HALF - 0.02);
    const cloth = new T.Mesh(drape.translate(0, (SILL + HEAD) / 2 + 0.02, 0), linen(open, i * 2.4));
    cloth.position.z = OUT; // the shader bends it round its own origin, the centre of the arc
    cloth.renderOrder = 3;
    cloth.frustumCulled = false;
    room.add(cloth);
    return { g: leaf(R - 0.024, -LAP, HALF), wind: open, at: [5, 16.5, 10][i] };
  });
  return (t) => {
    for (const { g, wind, at } of leaves) {
      // open for a while, then shut for a while; a door takes about two seconds
      const s = (t + at) % 19;
      const open = T.MathUtils.smootherstep(s, 0, 2.2) * (1 - T.MathUtils.smootherstep(s, 11, 13.2));
      g.rotation.y = -open * (HALF - 0.09);
      // the cloth fills a little after the door, and falls back as it shuts
      wind.value = T.MathUtils.smootherstep(s, 0.5, 4) * (1 - T.MathUtils.smootherstep(s, 11, 13.6));
    }
  };
}
