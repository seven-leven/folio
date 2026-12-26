// The sky, day and night. Shut in by cloud while the city is under stress; it clears with the release.
// Star charts are Sem 5's (right ascension in hours, declination in degrees, magnitude); where each pattern hangs is composed.
import * as T from "three";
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
export const PX = { value: 1 }; // dots to a pixel
export function sky(S, DAY) {
  const U = {
    uDay: DAY,
    uClear: { value: 0 },
    uT: { value: 0 },
    uHor: { value: S.fog.color },
    uMoon: { value: new T.Vector2(0.2, 0.115) },
  };
  const dome = new T.Mesh(
    new T.SphereGeometry(170, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: U,
      vertexShader:
        "varying vec3 vD; void main(){vD=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.);}",
      fragmentShader: `varying vec3 vD; uniform float uDay,uClear,uT; uniform vec3 uHor; uniform vec2 uMoon;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
vec3 L(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}
void main(){ vec3 d=normalize(vD-cameraPosition); float az=atan(d.x,-d.z), el=asin(d.y), up=clamp(el/.24,0.,1.); vec2 q=vec2(az,el);
  // open sky: lagoon blue thinning to the paper's pink by day, deep blue over the city's haze by night
  vec3 day=mix(uHor,mix(L(.80,.87,.91),L(.45,.66,.82),smoothstep(.25,1.,up)),smoothstep(.0,.3,up)); vec3 night=mix(uHor,mix(L(.115,.16,.31),L(.035,.05,.13),smoothstep(.3,1.,up)),smoothstep(0.,.3,up));
  vec2 cell=q*vec2(150.,150.), id=floor(cell), o=vec2(h(id+3.),h(id+9.))*.7+.15; float m=h(id); float star=step(.86,m)*smoothstep(.13,.0,length(fract(cell)-o))*(.25+.75*h(id+5.))*(.75+.25*sin(uT*1.7+m*400.));
  night+=vec3(.75,.82,1.)*star*.55*uClear*smoothstep(.04,.35,up);
  // the moon, a few days off full
  vec2 k=(q-uMoon)/.0125; float r=length(k), disc=smoothstep(1.04,.96,r), shade=smoothstep(-.15,.5,.72+k.x*.9-k.y*.25-.55*r*r); vec3 moon=vec3(.86,.87,.84)*(.72+.35*fb(k*1.7+3.))*mix(.05,1.,shade);
  night=mix(night,moon,disc*uClear); night+=vec3(.10,.13,.22)*exp(-r*.32)*.5*uClear;
  // clouds: piled and drifting; a lid before, a few banks after
  vec2 c=vec2(az*6.+uT*.006,el*24.); float warp=fb(c*.7+3.), f=fb(c+warp*1.3), g=fb(c+warp*1.3+vec2(-.12,.42)); float cover=mix(.02,.53,uClear);
  float a=smoothstep(cover,cover+mix(.3,.17,uClear),f), body=clamp((f-g)*2.6+.55,0.,1.); a*=smoothstep(-.01,.05,el)*mix(1.,.92,uClear);
  vec3 cd=mix(mix(L(.70,.71,.74),L(.80,.80,.82),body),mix(L(.80,.80,.87),L(.985,.965,.96),body),uClear); vec3 cn=mix(mix(L(.12,.13,.18),L(.21,.225,.29),body),mix(L(.085,.11,.21),L(.23,.27,.41),body),uClear);
  cn+=vec3(.16,.19,.27)*exp(-r*.2)*uClear*(.3+body);
  gl_FragColor=vec4(mix(mix(night,cn,a*mix(1.,.8,uClear)),mix(day,cd,a),uDay),1.);
  #include <colorspace_fragment>
}`,
    }),
  );
  dome.renderOrder = 10; // last of the solid things, so only the sky that shows is painted
  dome.frustumCulled = false;
  S.add(dome);
  const P = [],
    size = [],
    Lp = [];
  for (const [name, az, el, scale, lean] of [
    ["crux", 0.57, 0.1, 0.42, 0.1],
    ["scorpius", 0.93, 0.105, 0.26, 0.5],
    ["orion", 1.545, 0.095, 0.42, -0.25],
  ]) {
    const [stars, lines] = CHARTS[name],
      mid = stars.reduce((s, [r, d]) => [s[0] + r / stars.length, s[1] + d / stars.length], [0, 0]);
    const at = stars.map(([r, d]) => {
      const x = -(r - mid[0]) * 15 * Math.cos((mid[1] * Math.PI) / 180) * scale,
        y = (d - mid[1]) * scale,
        a = az + ((x * Math.cos(lean) - y * Math.sin(lean)) * Math.PI) / 180,
        e = el + ((x * Math.sin(lean) + y * Math.cos(lean)) * Math.PI) / 180;
      return [Math.sin(a) * Math.cos(e) * 165, Math.sin(e) * 165 + 9, -Math.cos(a) * Math.cos(e) * 165];
    });
    at.forEach((p, i) => {
      P.push(...p);
      size.push(Math.max(1.6, 5 - stars[i][2] * 0.9));
    });
    for (const run of lines) for (let i = 1; i < run.length; i++) Lp.push(...at[run[i - 1]], ...at[run[i]]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("size", new T.Float32BufferAttribute(size, 1));
  const look = { transparent: true, depthWrite: false, uniforms: { ...U, uPx: PX } };
  const pts = new T.Points(
    g,
    new T.ShaderMaterial({
      ...look,
      vertexShader:
        "attribute float size; uniform float uPx; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size*uPx*1.5;}",
      fragmentShader:
        "uniform float uDay,uClear; void main(){float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.86,.91,1.,(smoothstep(.6,.2,r)+.3*smoothstep(1.,.2,r))*uClear*(1.-uDay));}",
    }),
  );
  const lin = new T.LineSegments(
    new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(Lp, 3)),
    new T.ShaderMaterial({
      ...look,
      vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform float uDay,uClear; void main(){gl_FragColor=vec4(.62,.7,.95,.3*uClear*(1.-uDay));}",
    }),
  );
  for (const m of [pts, lin]) {
    m.frustumCulled = false;
    m.renderOrder = 11;
    S.add(m);
  }
  return (clear, t) => {
    U.uClear.value = clear;
    U.uT.value = t;
    pts.visible = lin.visible = clear > 0.01 && DAY.value < 0.99;
  };
}
