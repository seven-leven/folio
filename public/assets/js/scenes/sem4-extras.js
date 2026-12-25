/** Semester 4's additions, drawn here in the project's inks: palms, a bicycle, a washing line, butterflies. */
import * as T from "three";

export const sheet = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = "#222";
  g.fillStyle = "#fff";
  g.lineWidth = 4;
  draw(g);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.NoColorSpace;
  t.anisotropy = 8;
  return t;
};
const path = (g, pts, { close = false, fill = false } = {}) => {
  g.beginPath();
  pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p));
  if (close) g.closePath();
  if (fill) g.fill();
  g.stroke();
};

export function palm(seed = 0) {
  return sheet(720, 1100, (g) => {
    const bend = seed % 2 ? -70 : 80;
    const trunk = (k) => [360 - bend + bend * k * k * 1.2, 1090 - 760 * k];
    const wide = (k) => 24 - 11 * k + 12 * Math.max(0, 0.08 - k) * 10;
    const N = 26;
    const side = (s) => Array.from({ length: N + 1 }, (_, i) => [trunk(i / N)[0] + s * wide(i / N), trunk(i / N)[1]]);
    path(g, [...side(-1), ...side(1).reverse()], { close: true, fill: true });
    g.lineWidth = 2.5;
    for (let i = 1; i < N; i++) {
      const [x, y] = trunk(i / N);
      const w = wide(i / N);
      path(g, [
        [x - w, y],
        [x, y + 6],
        [x + w, y],
      ]);
    }
    const [cx, cy] = trunk(1);
    const fronds = [-2.95, -0.2, -2.55, -0.6, 0.12, 3.02, -2.15, -1.0, -1.6];
    fronds.forEach((a, n) => {
      const long = 285 + 35 * Math.sin(n * 2.3 + seed);
      const drop = 150 + 50 * Math.cos(n * 1.7 + seed);
      const at = (k) => [cx + Math.cos(a) * long * k, cy + Math.sin(a) * long * 0.75 * k + drop * k * k];
      const M = 17;
      const edge = [];
      const back = [];
      for (let i = 0; i < M; i++) {
        const k = i / M;
        const [x, y] = at(k);
        const [u, v] = at(k + 0.01);
        const d = Math.hypot(u - x, v - y);
        const [tx, ty] = [(u - x) / d, (v - y) / d];
        const len = 20 + 52 * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.12));
        const tip = (s) => [
          x + tx * len * 0.75 - ty * s * len * 0.8,
          y + ty * len * 0.75 + tx * s * len * 0.8 + len * 0.25,
        ];
        edge.push([x, y], tip(1));
        back.unshift(tip(-1), [x, y]);
      }
      g.lineWidth = 3;
      path(g, [...edge, at(1.03), ...back], { close: true, fill: true });
      path(
        g,
        Array.from({ length: 12 }, (_, i) => at(i / 11)),
      );
    });
    g.lineWidth = 4;
    for (const [x, y] of [
      [-20, 18],
      [16, 24],
      [-2, 40],
    ]) {
      g.beginPath();
      g.ellipse(cx + x, cy + y, 17, 20, 0, 0, 7);
      g.fill();
      g.stroke();
    }
  });
}

export function bicycle() {
  return sheet(560, 370, (g) => {
    const [a, b] = [
      [125, 245],
      [435, 245],
    ];
    for (const [x, y] of [a, b]) {
      g.lineWidth = 7;
      g.beginPath();
      g.arc(x, y, 108, 0, 7);
      g.stroke();
      g.lineWidth = 1.5;
      for (let i = 0; i < 18; i++)
        path(g, [
          [x, y],
          [x + 104 * Math.cos(i * 0.349), y + 104 * Math.sin(i * 0.349)],
        ]);
    }
    g.lineWidth = 8;
    path(g, [a, [205, 105], [385, 95], [262, 250], a]); // prettier-ignore
    path(g, [
      [190, 65],
      [262, 250],
    ]); // prettier-ignore
    path(g, [b, [380, 60], [335, 48]]); // prettier-ignore
    g.lineWidth = 14;
    path(g, [
      [160, 62],
      [218, 60],
    ]); // prettier-ignore
    g.lineWidth = 5;
    path(
      g,
      [
        [392, 62],
        [505, 62],
        [488, 135],
        [406, 135],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    for (let i = 1; i < 6; i++)
      path(g, [
        [392 + i * 19, 62],
        [404 + i * 14, 135],
      ]); // prettier-ignore
    g.beginPath();
    g.arc(262, 250, 24, 0, 7);
    g.stroke();
  });
}

export function washing() {
  return sheet(900, 460, (g) => {
    g.lineWidth = 9;
    path(g, [
      [30, 455],
      [30, 20],
    ]); // prettier-ignore
    path(g, [
      [870, 455],
      [870, 20],
    ]); // prettier-ignore
    g.lineWidth = 3;
    const rope = (x) => 40 + 42 * (1 - ((x - 450) / 420) ** 2);
    path(
      g,
      Array.from({ length: 30 }, (_, i) => [30 + i * 28.97, rope(30 + i * 28.97)]),
    );
    g.lineWidth = 5;
    const hang = (x, shape) => {
      const y = rope(x);
      path(
        g,
        shape.map(([u, v]) => [x + u, y + v]),
        { close: true, fill: true },
      );
    };
    hang(95, [
      [0, 0],
      [130, 18],
      [126, 235],
      [62, 226],
      [-4, 232],
    ]); // prettier-ignore
    path(g, [
      [94, rope(95) + 196],
      [222, rope(95) + 200],
    ]); // prettier-ignore
    path(g, [
      [94, rope(95) + 180],
      [222, rope(95) + 184],
    ]); // prettier-ignore
    hang(265, [
      [0, 0],
      [40, 0],
      [58, 16],
      [76, 0],
      [116, 2],
      [160, 70],
      [128, 92],
      [112, 70],
      [112, 190],
      [6, 188],
      [6, 68],
      [-12, 90],
      [-44, 66],
    ]); // prettier-ignore
    hang(470, [
      [0, 0],
      [92, 0],
      [102, 226],
      [62, 226],
      [47, 74],
      [32, 226],
      [-8, 224],
    ]); // prettier-ignore
    hang(620, [
      [0, 0],
      [190, -14],
      [184, 170],
      [100, 180],
      [4, 176],
    ]); // prettier-ignore
    for (let i = 1; i < 6; i++)
      path(g, [
        [620 + i * 31, rope(620) - i * 2 + 6],
        [620 + i * 31, rope(620) + 168],
      ]); // prettier-ignore
  });
}

export function butterfly() {
  return sheet(200, 170, (g) => {
    g.lineWidth = 7;
    for (const s of [-1, 1]) {
      for (const [x, y, a, b, r] of [
        [46, 58, 44, 34, -0.7],
        [36, 112, 30, 24, 0.6],
      ]) {
        g.beginPath();
        g.ellipse(100 + s * x, y, a, b, s * r, 0, 7);
        g.fill();
        g.stroke();
      }
    }
    path(g, [
      [100, 50],
      [100, 130],
    ]); // prettier-ignore
  });
}

/** The sky behind the page: a watercolour wash with a sun, clouds and birds in the drawing's ink. */
export function sky(uniforms) {
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: "varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,.99999,1.);}",
      // p is metres on a page standing at the house, so the sky keeps its place as the view turns
      fragmentShader: `varying vec2 n;uniform vec2 half_,mid;uniform float t,e,dot_,night;uniform vec3 paper,ink;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float wash(vec2 p){return .5*v(p)+.3*v(p*2.1+4.)+.2*v(p*4.7+9.);}
float line(float d,float w){return 1.-smoothstep(w,w+dot_*1.2,abs(d));}
void main(){vec2 p=mid+n*half_;float w=wash(p*.22+vec2(t*.006,0.)),g=wash(p*1.3);
vec3 c=paper;float up=p.y+(w-.5)*7.;
vec3 blue=mix(vec3(.80,.885,.935),vec3(.745,.865,.915),e);
c=mix(c,vec3(.985,.895,.855),e*smoothstep(-4.,-1.,up)*(1.-smoothstep(3.,7.,up))*.62);
c=mix(c,vec3(.985,.915,.87),(1.-e)*smoothstep(1.,-12.,up)*.75);c=mix(c,blue,mix(.30+.62*smoothstep(-9.,9.,up),smoothstep(2.5,8.5,up)*.95,e)*(.78+.44*(g-.3)));
vec2 s=mix(vec2(-13.2,8.6),vec2(-6.2,7.35),e);float d=length(p-s),r=mix(1.05,.72,e);
c=mix(c,vec3(.99,.90,.85),exp(-max(d-r,0.)*.9)*.55);
c=mix(c,vec3(.955,.70,.62)+(g-.5)*.12,(1.-smoothstep(r-.03,r+.02,d+(g-.5)*.10))*.9);c=mix(c,ink,line(length(p-s-vec2(.05,-.04))-r,dot_*.5)*.55);
if(night>.001){vec3 o=mix(c*.5,vec3(.33,.39,.50)+.10*(w-.5)-.012*up,.72);
vec2 q=p*1.15,i=floor(q);float a=h(i+3.);vec2 m=abs(q-i-.2-.6*vec2(h(i),h(i+7.)))/1.15;float sz=(.35+.65*h(i+5.))*(.75+.25*sin(t*1.4+a*40.));
float star=step(.80,a)*max(1.-smoothstep(dot_*1.1*sz,dot_*2.2*sz,length(m)),(1.-smoothstep(dot_*.3,dot_*.9,min(m.x,m.y)))*(1.-smoothstep(0.,.13*sz,max(m.x,m.y)))*step(.93,a));o=mix(o,vec3(1.),star);
o=mix(o,vec3(.52,.58,.68),exp(-max(d-r,0.)*1.5)*.5);float moon=1.-smoothstep(r-.02,r+.01,d);
float sea=smoothstep(.50,.60,v((p-s)*2.6/r+3.))*.5+smoothstep(.62,.68,v((p-s)*5.+8.))*.35;o=mix(o,mix(vec3(1.),vec3(.80,.83,.88),sea),moon);o=mix(o,vec3(.45,.5,.6),line(length(p-s-vec2(.05,-.04))-r,dot_*.5)*.6);
c=mix(c,o,night);}
for(int i=0;i<9;i++){float f=float(i),z=(.75+.55*h(vec2(f,3.)))*mix(1.35,1.,e);if(f>5.5&&e>.6)continue;vec2 o=vec2(mod(f*7.3-t*(.10+.05*z)+30.,42.)-21.,mix(f>3.5?-3.2-mod(f*2.9,8.4):7.6+mod(f*2.37,4.4),5.9+mod(f*2.37,5.4),e));vec2 q=(p-o)/z;if(abs(q.x)>2.4||abs(q.y)>1.3)continue;
float k=9.;for(int j=0;j<5;j++){float a=float(j);k=min(k,length(q-vec2((a-2.)*.62,.12+.30*sin(a*1.57)*step(.5,a)*step(a,3.5)))-(.36+.16*h(vec2(f,a))));}
k=max(k,-(q.y+.12))*z;float in_=1.-smoothstep(0.,dot_*1.5,k);c=mix(c,mix(vec3(.995),vec3(.60,.65,.74),night),in_*.88);
float hatch=line(abs(fract(q.y*9.+q.x*.8)-.5)*.11*z,dot_*.35)*step(q.y,.16)*step(.35,h(vec2(floor(q.y*9.+q.x*.8),f)+floor(q.x*1.6)));c=mix(c,ink,in_*hatch*.22);c=mix(c,ink,line(k,dot_*.55)*.62);}
for(int i=0;i<7;i++){float f=float(i);vec2 o=vec2(mod(26.-t*.75+f*.95*(mod(f,2.)*2.-1.)*.8,46.)-23.,mix(10.6,7.5,e)+.42*f*.6+.25*sin(t*.6+f));vec2 q=(p-o)/(.30+.05*mod(f,3.));float x=abs(q.x);if(x>1.||abs(q.y)>1.)continue;float y=(.75+.55*sin(t*5.+f*1.9))*x*(1.15-x)-.18*x;c=mix(c,ink,line((q.y-y)*.3,dot_*.7)*.9*(1.-night));}
gl_FragColor=vec4(c,1.);}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -5;
  return m;
}

// The soil's three boundaries, as marked up by hand on a picture of the section: [x, depth] in metres
const SOIL = [
  "60,167 250,165 340,165 440,172 500,172 620,158 720,150 830,160 950,152 1270,150",
  "70,224 160,203 250,182 340,205 430,222 543,262 640,253 715,238 773,215 855,257 950,228 1030,208 1090,205 1120,240 1170,262 1230,245 1275,222",
  "35,423 140,399 210,396 295,420 312,390 340,383 430,413 515,425 540,390 610,420 760,467 810,465 885,421 950,440 1020,475 1190,528 1275,548",
].map((line) =>
  line.split(" ").map((p) => {
    const [x, y] = p.split(",").map(Number);
    return [(x - 282) / 79 - 6.41, (y - 137) / 79];
  }),
);
const FROM = -9.5;
const SPAN = 15.6;

/** What the cut shows of the ground: topsoil, sand, coral rubble and coral rock, loosely drawn. */
export function soil(uniforms, side = null) {
  const n = 512;
  const depth = (line, x) => {
    const i = Math.max(
      1,
      Math.min(
        line.length - 1,
        line.findIndex(([u]) => u > x),
      ),
    );
    const [[a, b], [c, d]] = [line[i - 1], line[i]];
    return b + (d - b) * Math.max(0, Math.min(1, (x - a) / (c - a)));
  };
  const data = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++)
    SOIL.forEach((line, k) => {
      let sum = 0; // a few steps to either side, so corners are rounded as a pen rounds them
      for (let j = -4; j <= 4; j++) sum += depth(line, FROM + ((i + j) / n) * SPAN);
      data[i * 4 + k] = T.DataUtils.toHalfFloat(sum / 9);
    });
  const strata = new T.DataTexture(data, n, 1, T.RGBAFormat, T.HalfFloatType);
  strata.wrapS = T.MirroredRepeatWrapping;
  strata.magFilter = strata.minFilter = T.LinearFilter;
  strata.needsUpdate = true;
  return new T.Mesh(
    side ?? new T.PlaneGeometry(400, 30),
    new T.ShaderMaterial({
      depthWrite: Boolean(side),
      side: T.DoubleSide,
      defines: side ? { SIDE: 1 } : {},
      uniforms: { ...uniforms, strata: { value: strata } },
      vertexShader: `varying vec2 p;varying float wz,lit;
#ifdef SIDE
attribute vec2 along;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xy;wz=w.z;lit=1.;
#ifdef SIDE
p=vec2(along.x,w.y);lit=along.y;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 p;varying float wz,lit;uniform float e,cutZ,grow;uniform vec2 range;uniform sampler2D strata;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
vec2 h2(vec2 a){return vec2(h(a),h(a+17.3));}
float v(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float px;
float dots(vec2 a,float s,float keep){a*=s;vec2 i=floor(a);float m=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 c=i+vec2(x,y);if(h(c+5.)>keep)continue;float r=.07+.13*h(c+9.);m=max(m,1.-smoothstep(r,r+px*s*1.3,length(a-c-h2(c))));}return m;}
float ticks(vec2 a,float s,float keep){a*=s;vec2 i=floor(a);float m=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 c=i+vec2(x,y);if(h(c+3.)>keep)continue;float t=h(c)*3.1416;vec2 u=vec2(cos(t),sin(t)),d=a-c-h2(c+2.);d+=.10*vec2(-u.y,u.x)*sin(dot(d,u)*7.);d-=u*clamp(dot(d,u),-.38,.38);m=max(m,1.-smoothstep(.05,.05+px*s*1.3,length(d)));}return m;}
void main(){px=fwidth(p.x);
vec2 q=p+.10*(vec2(v(p*2.1),v(p*2.1+31.))-.5)+.03*(vec2(v(p*9.),v(p*9.+13.))-.5);float d=-q.y;
vec3 L=texture2D(strata,vec2((q.x-(${FROM.toFixed(1)}))/${SPAN.toFixed(1)},.5)).rgb;
vec3 ink=vec3(.33,.43,.42);float w=v(p*.8)*.6+v(p*3.1)*.4;vec3 c;
if(d<L.x){c=vec3(.655,.615,.60)-.09*w;c=mix(c,ink*.8,.6*ticks(p,9.,.75));c=mix(c,vec3(.90,.87,.83),.6*dots(p+3.,8.,.22));}
else if(d<L.y){c=mix(vec3(.945,.885,.835),vec3(.90,.82,.77),w);float deep=clamp((d-L.x)/max(L.y-L.x,.05),0.,1.);c=mix(c,vec3(.55,.47,.44),.62*dots(p,13.,.22+.45*deep*v(p*1.4)));c=mix(c,ink,.45*ticks(p+8.,3.2,.10));}
else if(d<L.z){c=mix(vec3(.80,.785,.785),vec3(.74,.745,.75),w);
vec2 a=q*vec2(2.7,3.5),i=floor(a);float f1=9.,f2=9.;vec2 id=vec2(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=i+vec2(x,y);float r=length(a-g-.12-.76*h2(g))*(.8+.5*h(g+4.));if(r<f1){f2=f1;f1=r;id=g;}else f2=min(f2,r);}
float gap=f2-f1-.10-.10*v(p*4.),r=h(id+6.);float in_=smoothstep(0.,px*4.,gap)*step(.24,r);
c=mix(c,mix(vec3(.915,.905,.89),vec3(.955,.86,.82),step(.80,r)),in_*.85);c=mix(c,ink,.72*(1.-smoothstep(.02,.02+px*5.,abs(gap)))*step(.24,r)*step(.18,v(p*6.)));c=mix(c,ink,.5*in_*dots(p+1.,17.,.30*step(.5,h(id))));c=mix(c,ink,.5*(1.-in_)*dots(p+6.,11.,.55));}
else{c=mix(vec3(.665,.715,.735),vec3(.60,.665,.70),w);vec2 a=mat2(.7071,.7071,-.7071,.7071)*(p+.34*(vec2(v(p*.9),v(p*.9+7.))-.5))*1.5,i=floor(a);float j=h(i),u=mod(i.x+i.y,2.)<.5?a.x:a.y;u+=.10*sin((a.x+a.y)*3.+j*6.);float s=fract(u*3.+j)-.5,wd=.05+.07*v(p*5.);c=mix(c,ink,.62*(1.-smoothstep(wd,wd+px*7.,abs(s)))*smoothstep(.30,.42,v(p*3.3+j*9.)));c=mix(c,ink,.4*dots(p,7.,.25));}
for(int k=0;k<3;k++){float l=k==0?L.x:k==1?L.y:L.z;float wide=.008+.026*v(vec2(p.x*2.2,float(k)*9.));float a=1.-smoothstep(wide,wide+px*1.5,abs(d-l));float b=1.-smoothstep(.006,.006+px*1.5,abs(d-l-.05-.06*v(vec2(p.x*1.7,float(k)+4.))));c=mix(c,ink*.85,max(a*(.55+.4*v(vec2(p.x*7.,2.))),b*.5*step(.52,v(vec2(p.x*2.7,float(k)*3.)))));}
// where the block of ground ends: ragged below, and square at its sides until the section takes over
float low=2.35+.75*v(vec2(p.x*.45,3.))+.30*v(vec2(p.x*2.1,8.)),more=0.;
#ifdef SIDE
if(wz>cutZ)discard;
#else
more=70.*grow;if(p.x<range.x-more||p.x>range.y+more)discard;
#endif
low+=more;if(-p.y>low)discard;
c=mix(c,mix(c,vec3(1.,.965,.92),.30),1.-e)*mix(1.,lit,1.-e);c=mix(c,mix(vec3(.62,.20,.15),ink,e),1.-smoothstep(.035,.035+px*1.5,low+p.y));
gl_FragColor=vec4(c,1.);}`,
    }),
  );
}

/** Roots wandering down from the surface at x: points for a pen, in metres. */
export function roots(at) {
  const out = [];
  let n = 11;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const grow = (x, y, a, long) => {
    let k = 0;
    while (k < long) {
      const s = 0.06 + 0.05 * rnd();
      a += (rnd() - 0.5) * 0.9 + (-1.57 - a) * 0.08;
      const [u, v] = [x + Math.cos(a) * s, y + Math.sin(a) * s];
      out.push(x, y, 0, u, v, 0);
      [x, y] = [u, v];
      k += s;
      if (long > 0.35 && rnd() < 0.22) grow(x, y, a + (rnd() < 0.5 ? -0.8 : 0.8), (long - k) * 0.55);
    }
  };
  for (const [x, long] of at)
    for (const a of [-2.7, -2.1, -1.6, -1.1, -0.5]) grow(x + 0.1 * Math.cos(a), 0, a, long * (0.7 + 0.5 * rnd()));
  return out;
}

/**
 * The family house's floor and footings, cut: 5 mm finish, 100 mm screed, 100 mm compacted sand, and each
 * wall carried down to a 200 x 200 beam. floor: [from, to, top]; walls: [from, to, beam's middle]. Metres.
 */
export function floorAndFootings([from, to, top], walls, uniforms) {
  const low = -0.65; // underside of the beams
  const f = (v) => v.toFixed(3);
  const [x0, x1, y0, y1] = [from - 0.3, to + 0.3, low - 0.1, top + 0.03];
  const g = new T.PlaneGeometry(x1 - x0, y1 - y0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
  return new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader:
        "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 p;uniform float opacity;float px;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
float v(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float dots(vec2 a,float s,float keep){a*=s;vec2 i=floor(a);float m=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 c=i+vec2(x,y);if(h(c+5.)>keep)continue;float r=.10+.16*h(c+9.);m=max(m,1.-smoothstep(r,r+px*s,length(a-c-vec2(h(c),h(c+17.3)))));}return m;}
float box(vec2 q,vec4 b){vec2 d=max(b.xy-q,q-b.zw);return max(d.x,d.y);} // b: left, bottom, right, top; negative inside
vec4 k=vec4(0.);
void lay(float d,vec3 c,float pen){float in_=1.-smoothstep(-px*.5,px*.5,d);k=mix(k,vec4(c,1.),in_);float l=1.-smoothstep(pen,pen+px,abs(d));k=mix(k,vec4(.27,.37,.36,1.),l*.95);}
void main(){px=fwidth(p.x);vec2 q=p+.012*(vec2(v(p*5.),v(p*5.+9.))-.5);float n=v(p*3.);
vec3 sand=mix(vec3(.925,.80,.70),vec3(.89,.75,.65),n);sand=mix(sand,vec3(.42,.36,.34),.75*dots(p,34.,.55));
lay(box(q,vec4(${f(from)},${f(top - 0.205)},${f(to)},${f(top - 0.105)})),sand,.004);
vec3 screed=mix(vec3(.86,.865,.87),vec3(.80,.81,.815),n);screed=mix(screed,vec3(.50,.54,.54),.55*dots(p+3.,19.,.28));
lay(box(q,vec4(${f(from)},${f(top - 0.105)},${f(to)},${f(top - 0.005)})),screed,.004);
${walls
  .map(([a, b, mid = (a + b) / 2]) => {
    return `{float s=fract((p.x+p.y)*9.);vec3 w=mix(vec3(.31,.404,.396),vec3(.93),smoothstep(.36,.42,s)*(1.-smoothstep(.58,.64,s))*.75);lay(box(q,vec4(${f(a)},${f(low + 0.2)},${f(b)},${f(top)})),w,.005);
vec3 c=mix(vec3(.72,.715,.725),vec3(.66,.66,.67),n);c=mix(c,vec3(.42,.44,.45),.7*dots(p+7.,15.,.42));lay(box(q,vec4(${f(mid - 0.1)},${f(low)},${f(mid + 0.1)},${f(low + 0.2)})),c,.009);
vec2 r=abs(p-vec2(${f(mid)},${f(low + 0.1)}));float bar=min(length(r-.058)-.011,abs(max(r.x,r.y)-.072)-.0025);k=mix(k,vec4(.22,.31,.30,1.),1.-smoothstep(0.,px,bar));}`;
  })
  .join("\n")}
float fin=max(0.,${f(top)}-p.y);if(p.x>${f(from)}&&p.x<${f(to)}&&p.y<${f(top)}&&fin<max(.005,px*1.6))k=vec4(.80,.47,.40,1.);
gl_FragColor=vec4(k.rgb,k.a*opacity);}`,
    }),
  );
}

/** A sheer curtain seen from its side, hung at (x, y) and blown to the left; the wave runs down the cloth. */
export function curtain({ x, y, long, wide, blow, phase }, uniforms) {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1, 30, 70),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        ...uniforms,
        at: { value: new T.Vector4(x, y, long, wide) },
        how: { value: new T.Vector2(blow, phase) },
      },
      vertexShader: `uniform float t;uniform vec4 at;uniform vec2 how;varying vec2 u;varying float air;
void main(){float s=uv.x,k=1.-uv.y,T=t+how.y;u=vec2(s,k);
float late=T-k*1.1; // lower down, the cloth follows a moment later
air=clamp(.50+.34*sin(late*.62)+.20*sin(late*1.37+1.)+.10*sin(late*2.9),.04,1.1);
float w=at.w*mix(.42,1.,smoothstep(0.,.9,k))*(1.+.35*air*k);
float push=air*how.x*pow(k,1.35)*(1.-.18*k*k);
float ripple=k*(.050*sin(T*2.3-k*6.5+s*1.6)+.022*sin(T*4.1-k*12.+s*4.2));
vec3 p=vec3(at.x+(s-.5)*w-push*(1.+.28*(.5-s))+ripple,at.y-k*at.z,0.);
p.y+=.30*push*push+k*k*k*(.018*sin(s*15.7+T*1.6)+.05*air*(1.-s));
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float t,opacity;varying vec2 u;varying float air;
void main(){float s=u.x,k=u.y;float f=s*5.+.22*sin(k*4.2-t*1.1)*k+.10*sin(k*9.+t*.8);
float fold=.5+.5*cos(f*6.2832),w=fwidth(f),a=abs(fract(f)-.5);
vec3 ink=vec3(.35,.45,.44),c=mix(vec3(.775,.865,.875),vec3(.99),smoothstep(.05,.85,fold));
c=mix(c,vec3(.965,.90,.875),.35*smoothstep(.4,1.,air)*k);
float pleat=(1.-smoothstep(w*.45,w*1.5,.5-a))*(1.-smoothstep(.55,1.02,k+.25*sin(floor(f+.5)*2.4)));
c=mix(c,ink,pleat*.6);
float es=fwidth(s),ek=fwidth(k),edge=1.-smoothstep(es*1.,es*2.2,min(s,1.-s));edge=max(edge,1.-smoothstep(ek*1.,ek*2.2,min(k,1.-k)));
edge=max(edge,.6*(1.-smoothstep(ek*.5,ek*1.6,abs(k-.955))));edge=max(edge,.6*(1.-smoothstep(ek*.5,ek*1.6,abs(k-.035))));
c=mix(c,ink,edge*.9);gl_FragColor=vec4(c,max(mix(.70,.88,fold),max(edge,pleat*.8))*opacity);}`,
    }),
  );
  m.frustumCulled = false;
  return m;
}

/**
 * The perforated screen between the guests' side and the family's: four leaves on one track, stacked by
 * the house until it is wanted. slide(0) is open, slide(1) closed. Metres.
 */
export function screenDoor({ x, to, y, z, wide = 1.09, high = 2.1 }, uniforms) {
  const group = new T.Group();
  const reach = (to - x - wide) / 3;
  const leaves = [0, 1, 2, 3].map((i) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(wide, high).translate(wide / 2, high / 2, 0),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneMinusSrcAlphaFactor,
        transparent: true,
        uniforms: { ...uniforms, leaf: { value: i }, size: { value: new T.Vector2(wide, high) } },
        vertexShader:
          "varying vec2 p;uniform vec2 size;void main(){p=uv*size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 p;uniform vec2 size;uniform float e,leaf;uniform vec3 line;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
void main(){float w=max(fwidth(p.x),fwidth(p.y));vec2 q=min(p,size-p);float edge=min(q.x,q.y);
float mid=abs(p.y-.78),frame=min(edge-.07,mid-.035); // a frame round it and a rail across
vec2 g=p/vec2(.086,.074);float row=floor(g.y);g.x+=.5*mod(row,2.);vec2 id=floor(g),f=(fract(g)-.5)*vec2(.086,.074);
f+=.006*(vec2(h(id),h(id+9.))-.5);
float wave=.5+.5*sin(p.x*5.2+1.1*sin(p.y*3.1+.6)+p.y*2.4); // bigger and smaller holes, in drifts
float r=mix(.014,.030,wave)*(.93+.14*h(id+4.));float hole=length(f)-r;
float in_=smoothstep(.012,.012+w,frame);float open=in_*(1.-smoothstep(-w*.6,w*.6,hole));
vec3 c=mix(mix(vec3(.975,.955,.91),vec3(.62,.755,.815),e),mix(vec3(.93,.90,.85),vec3(.55,.69,.755),e),leaf/3.);
c+=.03*(h(floor(p*vec2(3.,40.)))-.5);
float pen=max(1.-smoothstep(.006,.006+w,edge),1.-smoothstep(.003,.003+w,abs(frame)));
pen=max(pen,.8*in_*(1.-smoothstep(.0025,.0025+w,abs(hole)))*(1.-smoothstep(.008,.02,w)));
vec2 k=abs(p-vec2(size.x-.035,1.02));pen=max(pen,1.-smoothstep(0.,w,max(k.x-.010,k.y-.09))); // its pull
c=mix(c,line,pen);if(open>.5)discard;gl_FragColor=vec4(c,1.-open);}`,
      }),
    );
    m.renderOrder = 2.5;
    m.position.set(x, y, z - i * 0.05);
    group.add(m);
    return m;
  });
  // stacked, each leaf shows a little past the one in front, as the section draws them
  const rest = [0, 0.05, 0.13, 0.26];
  return {
    group,
    slide: (k) => {
      leaves.forEach((m, i) => {
        m.position.x = x + rest[i] + (reach * i - rest[i]) * k;
      });
    },
  };
}

/** A fish for a weathervane. */
export function vane() {
  return sheet(330, 330, (g) => {
    g.lineWidth = 7;
    path(g, [
      [165, 325],
      [165, 150],
    ]); // prettier-ignore
    path(g, [
      [105, 215],
      [225, 215],
    ]); // prettier-ignore
    g.lineWidth = 5;
    path(
      g,
      [
        [30, 100],
        [80, 58],
        [150, 46],
        [220, 74],
        [258, 98],
        [310, 50],
        [298, 104],
        [312, 158],
        [256, 116],
        [214, 140],
        [146, 154],
        [76, 140],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    g.lineWidth = 3;
    for (const x of [118, 146, 174, 200])
      path(g, [
        [x, 70],
        [x + 13, 100],
        [x, 130],
      ]); // prettier-ignore
    g.beginPath();
    g.arc(72, 92, 6, 0, 7);
    g.stroke();
  });
}

/** A kite with a paper tail. */
export function kite() {
  return sheet(300, 430, (g) => {
    g.lineWidth = 6;
    path(
      g,
      [
        [150, 12],
        [262, 122],
        [150, 262],
        [38, 122],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    g.lineWidth = 4;
    path(g, [
      [150, 12],
      [150, 262],
    ]); // prettier-ignore
    path(g, [
      [38, 122],
      [262, 122],
    ]); // prettier-ignore
    path(g, [
      [150, 262],
      [172, 300],
      [138, 338],
      [168, 376],
      [146, 420],
    ]); // prettier-ignore
    for (const [x, y] of [
      [166, 300],
      [144, 338],
      [162, 376],
    ])
      path(
        g,
        [
          [x - 20, y - 12],
          [x + 20, y + 12],
          [x + 20, y - 12],
          [x - 20, y + 12],
        ],
        { close: true, fill: true },
      ); // prettier-ignore
  });
}

/** Paper flags on a line from a to b, each flapping on its own. */
export function bunting(a, b, n, sag, uniforms) {
  const P = [];
  const V = [];
  const rope = [];
  const at = (k) => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k),
    a[2] + (b[2] - a[2]) * k,
  ];
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)];
    rope.push(...p, ...q);
    const [u, v] = [at((i + 0.12) / n), at((i + 0.88) / n)];
    P.push(...u, ...v, (u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.27, (u[2] + v[2]) / 2);
    V.push(0, 0, i, 1, 0, i, 0.5, 1, i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("f", new T.Float32BufferAttribute(V, 3));
  const flags = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      blending: T.CustomBlending,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneMinusSrcAlphaFactor,
      uniforms,
      vertexShader:
        "attribute vec3 f;varying vec3 v;uniform float t;void main(){v=f;vec3 p=position;float w=sin(t*3.1-f.z*.9)+.5*sin(t*5.3+f.z*2.1);p.x-=f.y*(.07+.05*w);p.z+=f.y*.10*w;p.y+=f.y*.03*abs(w);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
      fragmentShader: `varying vec3 v;uniform float e;uniform vec3 line;void main(){float i=mod(floor(v.z+.5),3.);
vec3 c=i<.5?mix(vec3(.87,.42,.36),vec3(.90,.74,.68),e):i<1.5?vec3(.98):mix(vec3(.42,.54,.86),vec3(.77,.895,.905),e);
float d=min(v.y,min(v.x-v.y*.5,1.-v.y*.5-v.x)),w=fwidth(v.x)+fwidth(v.y)*.5;c=mix(c,line,1.-smoothstep(w*.6,w*1.5,d));gl_FragColor=vec4(c,1.);}`,
    }),
  );
  flags.renderOrder = 4;
  flags.frustumCulled = false;
  return { flags, rope };
}

/** The outline of the block of ground the house stands on, cut by hand: [x, z] in metres. */
export function plotOutline([x0, x1, z0, z1], r) {
  const out = [];
  const edge = (a, b) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
    for (let i = 0; i < n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  };
  const turn = (cx, cz, from) => {
    for (let i = 0; i < 8; i++) {
      const a = from + (i / 8) * 1.5708;
      out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  };
  turn(x0 + r, z0 + r, Math.PI);
  edge([x0 + r, z0], [x1 - r, z0]);
  turn(x1 - r, z0 + r, 4.7124);
  edge([x1, z0 + r], [x1, z1 - r]);
  turn(x1 - r, z1 - r, 0);
  edge([x1 - r, z1], [x0 + r, z1]);
  turn(x0 + r, z1 - r, 1.5708);
  edge([x0, z1 - r], [x0, z0 + r]);
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  return out.map(([x, z], i) => {
    const k = 0.1 * Math.sin(i * 0.9) + 0.09 * Math.sin(i * 2.3 + 1) + 0.12 * Math.sin(i * 0.31);
    const l = Math.hypot(x - cx, z - cz);
    return [x + ((x - cx) / l) * k, z + ((z - cz) / l) * k];
  });
}

/** Its sides, for soil(): each corner knows how far round it is, and how the light falls. */
export function plotSides(outline) {
  const P = [];
  const A = [];
  let s = 0;
  outline.forEach(([x, z], i) => {
    const [u, w] = outline[(i + 1) % outline.length];
    const l = Math.hypot(u - x, w - z);
    const lit = 0.9 + 0.1 * ((w - z) / l) * 0.6 - 0.09 * Math.max(0, -(u - x) / l);
    for (const [a, b, c, d] of [
      [x, 0, z, s],
      [x, -4, z, s],
      [u, -4, w, s + l],
      [x, 0, z, s],
      [u, -4, w, s + l],
      [u, 0, w, s + l],
    ]) {
      P.push(a, b, c);
      A.push(d, lit);
    }
    s += l;
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.setAttribute("along", new T.Float32BufferAttribute(A, 2));
  return g;
}

/** A scooter on its stand. */
export function scooter() {
  return sheet(460, 330, (g) => {
    for (const x of [92, 360]) {
      g.lineWidth = 11;
      g.beginPath();
      g.arc(x, 262, 50, 0, 7);
      g.fill();
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x, 262, 22, 0, 7);
      g.stroke();
    }
    g.lineWidth = 6;
    path(
      g,
      [
        [62, 206],
        [96, 190],
        [132, 214],
        [154, 252],
        [268, 254],
        [290, 214],
        [340, 196],
        [412, 206],
        [424, 170],
        [392, 146],
        [268, 146],
        [236, 172],
        [214, 216],
        [172, 216],
        [140, 92],
        [112, 100],
        [112, 176],
        [62, 206],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(
      g,
      [
        [256, 146],
        [268, 122],
        [392, 118],
        [418, 142],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(g, [
      [142, 92],
      [128, 58],
      [92, 44],
    ]); // prettier-ignore
    path(g, [
      [128, 58],
      [166, 50],
    ]); // prettier-ignore
    g.beginPath();
    g.arc(104, 104, 17, 0, 7);
    g.fill();
    g.stroke();
    path(
      g,
      [
        [92, 44],
        [84, 14],
        [108, 12],
        [110, 40],
      ],
      { close: true, fill: true },
    ); // prettier-ignore
    path(g, [
      [240, 254],
      [222, 312],
    ]); // prettier-ignore
  });
}

/** A flat outline given a thickness: corners [x, y, z] in order round it, and the way it is thickened. */
export function prism(corners, by) {
  const back = corners.map((c) => c.map((v, i) => v + by[i]));
  const all = [...corners, ...back];
  const mid = [0, 1, 2].map((i) => all.reduce((a, c) => a + c[i], 0) / all.length);
  const P = [];
  const face = (list) => {
    for (let i = 1; i < list.length - 1; i++) {
      const [a, b, c] = [list[0], list[i], list[i + 1]];
      const [u, v] = [b.map((n, k) => n - a[k]), c.map((n, k) => n - a[k])];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = n.reduce((q, w, k) => q + w * (a[k] - mid[k]), 0) > 0;
      P.push(...a, ...(out ? b : c), ...(out ? c : b));
    }
  };
  face(corners);
  face(back);
  corners.forEach((c, i) => {
    const j = (i + 1) % corners.length;
    face([c, corners[j], back[j], back[i]]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}

/** A round pipe or rail through points, with elbows. */
export function pipe(points, r) {
  const path = new T.CurvePath();
  const v = points.map((p) => new T.Vector3(...p));
  for (let i = 1; i < v.length; i++) path.add(new T.LineCurve3(v[i - 1], v[i]));
  return new T.TubeGeometry(path, Math.max(12, points.length * 14), r, 10, false);
}
