/**
 * Semester 4 after dark. The drawing stays as it is: the print darkens it, and each lamp gives back the
 * colours of what it reaches. A lamp is a place, a reach, and a box its light stays inside (a room's walls).
 */
import * as T from "three";
import { LIT } from "../context/street.js";

const TURNED = Math.atan(0.31); // the new building stands at an angle; its rooms are boxes in its own plan
const POSTS = [-11.2, -4.4, 2.6, 9.7, 16.2];

// at, low corner, high corner, { reach, strength, warm: 0 white to 1 ember, turned, sheet: also lights the drawn section, fading over this many metres at the box's edge }
const LAMPS = [
  // the family's rooms
  [[-8.4, 2.5, 0.6], [-11.6, -0.1, -7.55], [-5.2, 3.02, 7.7], { reach: 5.2, strength: 0.95, sheet: 0.05 }],
  [[-4.24, 2.1, 0.8], [-5.2, -0.1, -4.4], [-3.55, 2.345, 7.7], { reach: 3.2, strength: 0.85, sheet: 0.05 }],
  // the guests' rooms, one after another along the building
  [[2.6, 6.9, 1.2], [0.05, 4.42, -0.8], [5.32, 7.75, 3.4], { reach: 3.4, strength: 0.95, turned: 1 }],
  [[2.6, 6.9, 5.4], [0.05, 4.42, 3.4], [5.32, 7.75, 7.25], { reach: 3.6, strength: 1, turned: 1, sheet: 0.05 }],
  [[2.6, 6.9, 10], [0.05, 4.42, 7.4], [5.32, 7.75, 11.4], { reach: 4, strength: 0.9, turned: 1 }],
  [[-3.3, 6.8, 1.3], [-5.2, 4.4, -1.4], [-2.0, 7.7, 2.2], { reach: 1.7, strength: 0.95, sheet: 0.05 }], // wall lanterns
  // string lights over the decks, and the stair
  [[-0.4, 3.2, 1], [-5, -0.8, -3], [5, 4.7, 6.5], { reach: 2.9, strength: 0.9, sheet: 0.9 }],
  [[-0.8, 3.2, -3.6], [-3.8, -0.3, -7.3], [3.4, 4.6, -1.4], { reach: 2.7, strength: 0.7 }],
  // embers, and a lamp in the shower
  [[12.1, 1.1, -4.3], [8, -0.3, -7.6], [15.8, 3, -1], { reach: 1.9, strength: 0.95, warm: 1 }],
  [[12.6, 2.5, 5.2], [11, -0.3, 3.4], [14.6, 3, 7.4], { reach: 1.5, strength: 0.75 }],
  // along the stepping stones
  ...[5.4, 8.2, 11, 14].map((x, i) => [
    [x, 0.3, i % 2 ? 0.05 : 0.95],
    [x - 2, -0.3, -2],
    [x + 2, 1.4, 3],
    { reach: 0.8, strength: 0.34 },
  ]), // prettier-ignore
  // the street's lamp posts
  ...POSTS.map((x) => [[x + 0.1, 3, -11.1], [x - 4, -0.3, -13], [x + 4, 5.2, -7.7], { reach: 2.3, strength: 0.72 }]),
];
const EMBER = LAMPS.findIndex((l) => l[3].warm);

/** Uniforms and shader text for the print: paint(k) is its last step. */
export function afterDark() {
  const v = (i) => LAMPS.map((l) => new T.Vector3(...l[i]));
  const uniforms = {
    night: { value: 0 },
    back: { value: new T.Matrix4() }, // from the screen to metres
    eye: { value: new T.Vector3() },
    slice: { value: 0 },
    face: { value: 0 }, // where the ground is cut
    beam: { value: new T.Vector4(0, 0, 1, 0) }, // the buggy: where its lamps are, which way they point
    place: { value: v(0) },
    home: { value: LIT.map((l) => new T.Vector4(...l)) }, // windows across the road
    low: { value: v(1) },
    high: { value: v(2) },
    kind: { value: LAMPS.map(([, , , o]) => new T.Vector4(o.reach, o.strength, o.turned ?? 0, o.sheet ?? 0)) },
  };
  const glsl = `uniform float night,slice,face;uniform mat4 back;uniform vec3 eye,place[${LAMPS.length}],low[${LAMPS.length}],high[${LAMPS.length}];uniform vec4 home[${LIT.length}],beam,kind[${LAMPS.length}];
vec3 lamps(vec3 w,bool sheet){vec3 sum=vec3(0.);vec2 g=w.xz-vec2(-4.72,-4.);
vec3 own=vec3(g.x*${Math.cos(TURNED).toFixed(5)}-g.y*${Math.sin(TURNED).toFixed(5)},w.y,g.x*${Math.sin(TURNED).toFixed(5)}+g.y*${Math.cos(TURNED).toFixed(5)});
for(int i=0;i<${LAMPS.length};i++){vec4 o=kind[i];if(sheet&&o.w<.01)continue;vec3 q=o.z>.5?own:w;
if(any(lessThan(q,low[i]))||any(greaterThan(q,high[i])))continue;
vec3 rim=min(q-low[i],high[i]-q);float d=length(q-place[i])/o.x;
sum+=o.y*exp(-d*d*.9)*smoothstep(0.,sheet?o.w:.05,min(rim.x,min(rim.y,rim.z)))*(i==${EMBER}?vec3(1.18,.66,.40):vec3(1.06,.90,.68));}
return sum;}
vec3 paint(vec3 k,float raw,float plain,vec2 u){
vec4 h=back*vec4(vec3(u,raw)*2.-1.,1.);vec3 w=h.xyz/h.w,lit=vec3(0.);bool sky=raw>.99999;
if(!sky){lit=lamps(w,false);vec2 d=w.xz-beam.xy;float f=dot(d,beam.zw),s=abs(d.x*beam.w-d.y*beam.z);
lit+=vec3(1.,.93,.74)*.8*smoothstep(0.,.5,f)*(1.-smoothstep(1.5,6.5,f))*(1.-smoothstep(.2+.16*f,.5+.34*f,s))*step(w.y,1.7);
if(abs(w.z+12.9)<.12)for(int i=0;i<${LIT.length};i++){vec4 b=home[i];if(w.x>b.x&&w.x<b.y&&w.y>b.z&&w.y<b.w)lit+=vec3(2.6,1.7,.75);}}
if(slice>.01&&w.z<slice-.6&&!(sky&&plain>.5)){vec3 on=eye+(w-eye)*((slice-.6-eye.z)/(w.z-eye.z));lit=max(lit,lamps(on,true)*.92);}
vec3 dark=k*mix(vec3(.33,.39,.55),vec3(1.,.95,.86),1.-exp(-lit*1.7));
vec3 at=eye+(w-eye)*((face-eye.z)/(w.z-eye.z));float up=face<.01?1.:smoothstep(-.05,.05,at.y),pale=min(k.r,min(k.g,k.b));
float own=sky?mix(smoothstep(.985,1.,pale),smoothstep(.70,.98,pale),up)*plain:0.; // stars and the moon, not pale stones in the cut ground
own=max(own,smoothstep(.56,.70,k.r-k.b)); // the wires carrying power
return mix(k,mix(min(dark,vec3(1.)),k,own),night);}`;
  const turn = new T.Matrix4();
  return {
    uniforms,
    glsl,
    /** Once a frame, before the print: how dark, the camera, the cut for the section's lamps and for the ground (0 for none), the buggy, the seconds. */
    set(dark, cam, slice, face, cart, t) {
      uniforms.night.value = dark;
      if (dark < 0.001) return;
      cam.updateMatrixWorld();
      uniforms.back.value.copy(turn.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).invert();
      uniforms.eye.value.copy(cam.position);
      uniforms.slice.value = slice;
      uniforms.face.value = face;
      const a = cart.rotation.y;
      uniforms.beam.value.set(
        cart.position.x + 1.1 * Math.cos(a),
        cart.position.z - 1.1 * Math.sin(a),
        Math.cos(a),
        -Math.sin(a),
      ); // prettier-ignore
      uniforms.kind.value[EMBER].y = 0.9 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 4.1 + 1);
    },
  };
}
