/** Around the design: ground, garden, next door, the street. */
import * as T from "three";
import { courtyard } from "./context/garden.js";
import { planting } from "./context/hedge.js";
import { neighbours, street } from "./context/street.js";
import { palm, plotOutline, plotSides, soil } from "./look/drawn.js";

/** The ground: the garden's stipple, the earth below, and where the block ends */
export function ground({ scene, clip, sliced, time, cutZ, paper, NOISE, pen, red }) {
  // ---- the ground: the garden's stipple inside the coral wall, plain paper beyond it
  const garden = new T.MeshLambertMaterial({ color: 0xffffff, clippingPlanes: clip, transparent: true });
  garden.onBeforeCompile = (o) => {
    Object.assign(o.uniforms, { e: sliced, t: time, bg: { value: paper } });
    o.vertexShader = o.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
    o.fragmentShader = o.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vW;uniform float e,t;uniform vec3 bg;${NOISE}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`,
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
float l=clamp(dot(gl_FragColor.rgb,vec3(.3333)),0.,1.);vec3 c=bg;vec2 p=vW.xz;
vec2 k=p-vec2(12.3,-3.9);bool in_=p.x>-4.2&&p.x<15.8&&p.y>-7.4&&p.y<7.65&&!(k.x>0.&&k.y<0.&&length(k)>3.5);
if(in_){vec2 g=p*5.5,i=floor(g);float d=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(a,b);float t=hash(i+o)*6.283;vec2 h=i+o+.5+.35*(vec2(hash(i+o+2.),hash(i+o+5.))-.5)-g,u=vec2(cos(t),sin(t));float s=clamp(-dot(h,u),-.34,.34);d=min(d,length(h+u*s));}
float w=fwidth(g.x)+fwidth(g.y);c=mix(c*vec3(.985,.975,.95),vec3(.64,.60,.52),smoothstep(.075+w*.5,.075-w*.2,d)*.62*(1.-.8*e));}
float sh=smoothstep(.55,1.,l);if(in_){float cl=.65*soft(p*.16+vec2(t*.035,t*.012))+.35*soft(p*.41+vec2(t*.05,7.));c*=1.-vec3(.10,.085,.06)*smoothstep(.52,.68,cl)*(1.-e);c=mix(c*vec3(.87,.88,.875),c,sh);gl_FragColor=vec4(c,1.);}else{
vec2 b=vec2(p.x-12.35,-4.-p.y);float dp=length(max(b,0.))+min(max(b.x,b.y),0.)-3.5,w=fwidth(p.x)+fwidth(p.y);vec3 inkc=vec3(.52,.58,.60);
bool far=p.y<-12.05,yard=dp<0.||p.y<-12.95,walk=!yard&&(dp<1.25||far);
if(yard){if(p.y>7.75||p.y<-12.95){c=vec3(.905,.93,.875)-.03*soft(p*1.3);vec2 g=p*2.2,i=floor(g);vec2 h=g-i-.5-.5*(vec2(hash(i),hash(i+3.))-.5);float n=step(.55,hash(i+9.));float tk=min(abs(h.x-.25*h.y)+max(abs(h.y)-.16,0.)*3.,abs(h.x+.5*h.y+.06)+max(abs(h.y)-.12,0.)*3.);c=mix(c,vec3(.45,.60,.50),n*.7*(1.-smoothstep(.02,.02+w*2.,tk)));}else c*=.985;}
else if(walk){c=vec3(.965,.935,.90)-.035*hash(floor(p*vec2(2.5,2.5)));vec2 g=p*2.5;g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);c=mix(c,inkc,.42*max(smoothstep(.5-w*2.,.5,f.x),smoothstep(.5-w*2.,.5,f.y)));}
else{c=vec3(.795,.835,.865)+.045*(soft(p*.9)-.5)+.03*(soft(p*4.)-.5);float s=b.x<0.?p.x:p.y,mid=abs(dp-2.9+.03*sin(s*3.));
float dash=(1.-smoothstep(.06,.06+w,mid))*smoothstep(.0,.03,fract(s*.42))*(1.-smoothstep(.52,.55,fract(s*.42)));
float zebra=b.x<0.&&abs(p.x-10.4)<1.15&&dp>1.5&&dp<4.3?smoothstep(.06,.06+w,abs(fract(p.y*1.45)-.5)-.18):0.;if(abs(p.x-10.4)<1.6&&b.x<0.)dash=0.;
c=mix(c,vec3(.985),max(dash,zebra)*.92);vec2 i=floor(p*3.);float r=length(fract(p*3.)-vec2(hash(i),hash(i+5.)));c=mix(c,inkc,.45*step(.72,hash(i+2.))*(1.-smoothstep(.05,.05+w*3.,r)));}
float kerb=min(min(abs(dp-1.25),abs(dp-1.38)),min(abs(p.y+12.05),abs(p.y+11.92)));if(dp>0.&&!yard)c=mix(c,inkc*.85,.85*(1.-smoothstep(.012,.012+w,kerb)));
float cl=.65*soft(p*.16+vec2(t*.035,t*.012))+.35*soft(p*.41+vec2(t*.05,7.));c*=1.-vec3(.10,.085,.06)*smoothstep(.52,.68,cl);
c=mix(c,bg,e*.8);c=mix(c*vec3(.84,.855,.86),c,sh);gl_FragColor=vec4(c,1.);}`,
      );
  };
  const outline = plotOutline([-14, 21, -19, 11.5], 3);
  const lid = new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2);
  const ground = new T.Mesh(lid, garden);
  ground.position.y = -0.005;
  ground.receiveShadow = true;
  ground.renderOrder = -1;
  scene.add(ground);
  const under = new T.Mesh(ground.geometry, new T.MeshBasicMaterial({ colorWrite: false, clippingPlanes: clip }));
  under.position.y = -0.012;
  under.layers.enable(1);
  under.renderOrder = -2;
  scene.add(under);
  const range = { value: new T.Vector2(-14, 21) };
  const grow = { value: 0 };
  const earth = soil({ e: sliced, cutZ, range, grow });
  earth.renderOrder = -1;
  scene.add(earth);
  const flanks = soil({ e: sliced, cutZ, range, grow }, plotSides(outline));
  flanks.position.y = -0.005;
  flanks.material.side = T.BackSide; // only the sides that face the reader
  flanks.renderOrder = -1.5; // before the cut face, which covers the sides behind it
  scene.add(flanks);
  const rim = pen(
    outline.flatMap(([x, z], i) => [
      x,
      0,
      z,
      outline[(i + 1) % outline.length][0],
      0,
      outline[(i + 1) % outline.length][1],
    ]),
    red,
    2.2,
  );
  /** Where the block starts and ends, along a cut at z. */
  const across = (z) => {
    const at = [];
    outline.forEach(([x, a], i) => {
      const [u, b] = outline[(i + 1) % outline.length];
      if (a > z !== b > z) at.push(x + ((u - x) * (z - a)) / (b - a));
    });
    return at.length > 1 ? [Math.min(...at), Math.max(...at)] : null;
  };
  return { ground, under, range, grow, earth, flanks, rim, across };
}

/** The neighbour, dashed */
export function nextDoor({ pen, green }) {
  const next = (() => {
    const [x0, x1, z0, z1] = [-2.8, 15.7, 8.9, 11.45];
    const [hip, high_] = [2.4, 3.95]; // the roof, where the block is cut through it
    const L = [];
    const run = (...p) => p.slice(1).forEach((q, i) => L.push(...p[i], ...q));
    for (const y of [0, 3]) run([x0, y, z1], [x0, y, z0], [x1, y, z0], [x1, y, z1]);
    run([x0, 0, z0], [x0, 3, z0], [x0 + hip, high_, z1]);
    run([x1, 0, z0], [x1, 3, z0], [x1 - hip, high_, z1]);
    run([x0, 0, z1], [x0, 3, z1], [x0 + hip, high_, z1], [x1 - hip, high_, z1], [x1, 3, z1], [x1, 0, z1]);
    return pen(L, green, 0.8, { dash: 0.3, clipped: false });
  })();
  return { next };
}

/** The trees, where the plan has them, and the hedge */
export function trees({ plant, stand }) {
  const plan = (px, py) => [15.9 - (1560 - px) / 48.5, -7.5 + (py - 650) / 48.5];
  [
    [997, 790, 2.9, 1],
    [1185, 787, 2.5, 3],
    [1300, 787, 2.1, 2],
    [980, 955, 2.0, 2],
    [1120, 958, 2.7, 1],
    [1000, 1113, 2.1, 3],
    [1120, 1270, 2.9, 1],
    [1257, 1252, 2.2, 2],
  ].forEach(([px, py, h, n], i) => {
    stand(`tree${n}`, ...plan(px, py), h, { ...plant, op: 0.86, sway: 0.012, flip: i % 2 ? -1 : 1 });
  });
  stand("hedge", 12.2, 1.6, 1.8, { lo: 0.42, hi: 0.86 });
}

/** Palms behind the wall */
export function palms({ plant, stand }) {
  // beyond the drawing: palms behind the wall, washing out, a bicycle by the gate, butterflies
  const palms = [palm(0), palm(1)];
  [
    [-12.6, -12.4, 6.8, 0],
    [-9, -12.4, 7.8, 1],
    [4.2, -12.4, 6.4, 1],
    [7.3, -12.4, 7.6, 0],
    [13.4, -12.4, 6.2, 1],
    [16.5, -4.9, 5.6, 0],
  ].forEach(([x, z, h, n], i) => {
    stand(palms[n], x, z, h, { ...plant, op: 0.9, sway: 0.03, keep: 0.62, flip: i % 3 ? 1 : -1 });
  });
}

/** The hedge, the beds and the courtyard */
export function gardenBeds({ scene, sliced, time, cutZ, skin, pen, red, redSoft, green, blue, over, life, stand }) {
  planting({ scene, over, time, cutZ, sliced });
  const lively = courtyard({ scene, skin, pen, stand, over, time, life, red, soft: redSoft, blue, green });
  return { lively };
}

/** The houses across the road, the street and its lamp posts */
export function acrossTheRoad({ stage, scene, sliced, pen, green, blueDark, over, flat, grow }) {
  // ---- across the road: the same houses the section shows behind the wall, with some depth
  const sharp = stage.clientWidth < 700 ? 230 : 300;
  const [fronts, roofs] = neighbours(sharp * 0.55);
  for (const [g, map] of [...fronts, ...roofs]) {
    const above = roofs.some(([o]) => o === g);
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        ...over,
        uniforms: {
          map: { value: map },
          e: sliced,
          grow,
          above: { value: above ? 1 : 0 },
          line: { value: new T.Color(0x3f7359) },
        },
        vertexShader:
          "varying vec2 u;varying float x;void main(){u=uv;x=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 u;varying float x;uniform sampler2D map;uniform float e,grow,above;uniform vec3 line;void main(){vec4 c=texture2D(map,u);if(c.a<.25||(above>.5&&grow<.02)||((x<-13.35||x>20.6)&&grow<.3))discard;
float l=dot(c.rgb,vec3(.3,.59,.11));vec3 o=mix(line,mix(vec3(.995,.985,.96),c.rgb,.8),smoothstep(.46,.76,l));gl_FragColor=vec4(mix(o,c.rgb,e),c.a*mix(1.,.62,grow)*(above>.5?smoothstep(0.,.6,grow):1.));}`,
      }),
    );
    m.position.z = above ? -12.89 : -12.9;
    m.renderOrder = above ? 1.1 : 1;
    scene.add(m);
  }
  const outdoors = []; // what the section leaves out: [material, how strong]
  {
    outdoors.push(...street({ scene, flat, pen, green, blue: blueDark }));
    // lamp posts along the far pavement, and the cable slung between them
    const C = [];
    const posts = [-11.2, -4.4, 2.6, 9.7, 16.2];
    for (const [i, x] of posts.entries()) {
      C.push(x, 0, -12.35, x, 5, -12.35, x + 0.05, 0, -12.35, x + 0.05, 5, -12.35);
      C.push(x, 4.75, -12.35, x + 0.1, 4.95, -11.6, x + 0.1, 4.95, -11.6, x + 0.1, 4.88, -11.2);
      C.push(x - 0.3, 4.55, -12.35, x + 0.35, 4.55, -12.35);
      const to = posts[i + 1];
      if (to === undefined) continue;
      for (const [o, sag] of [
        [-0.28, 0.5],
        [0.3, 0.62],
      ]) // prettier-ignore
        for (let n = 0; n < 12; n++)
          for (const k of [n / 12, (n + 1) / 12]) C.push(x + o + (to - x) * k, 4.55 - sag * 4 * k * (1 - k), -12.35);
    }
    const wires = pen(C, blueDark, 0.9);
    outdoors.push([wires.material, 0.85]);
  }
  return { sharp, outdoors };
}
