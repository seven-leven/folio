/**
 * The two cranes. The one in the air was a still cut-out with its wings up; here the same drawing beats them:
 * slow strokes with a glide between, tips trailing the arm, and the body lifting as the wings push down. The one
 * on the mooring post shifts its weight and now and then dips to look at the water.
 */
import * as T from "three";

const bend = (m, uniforms, code) => {
  m.geometry = new T.PlaneGeometry(m.geometry.parameters.width, m.geometry.parameters.height, 32, 24);
  const { width, height } = m.geometry.parameters;
  const { onBeforeCompile, customProgramCacheKey } = m.material;
  m.material.onBeforeCompile = (o) => {
    onBeforeCompile.call(m.material, o);
    Object.assign(o.uniforms, uniforms, { full: { value: new T.Vector2(width, height) } });
    o.vertexShader = `uniform float beat,late,power;uniform vec2 full;\n${o.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\n{${code}}`,
    );
  };
  m.material.customProgramCacheKey = () => code + customProgramCacheKey.call(m.material);
};

export function cranes(flying, standing) {
  const u = { beat: { value: 1 }, late: { value: 1 }, power: { value: 0 } };
  // in the drawing the beak is on the left, the legs trail right, and both wings rise from the back
  bend(
    flying,
    u,
    `float root=.31,up=max(uv.y-root,0.)*smoothstep(.31,.37,uv.x),tip=clamp(up/.62,0.,1.);
float f=mix(beat,late,tip*tip);transformed.y+=up*full.y*(f-1.);
transformed.x+=up*full.x*(1.-abs(f))*.55; // level wings sweep back
float legs=smoothstep(.72,1.,uv.x)*(1.-smoothstep(.2,.34,uv.y));transformed.y+=legs*full.y*.05*late;
float neck=1.-smoothstep(.05,.40,uv.x);transformed.y-=neck*full.y*.045*power;`,
  );
  const w = { beat: { value: 0 }, late: { value: 0 }, power: { value: 0 } };
  const lean = `float k=smoothstep(.25,1.,uv.y);transformed.x+=k*k*full.x*beat;transformed.y-=k*k*full.y*late;`;
  for (const m of standing) bend(m, w, lean);
  // down faster than up, like a real stroke
  const stroke = (a) => Math.cos(a + 0.35 * Math.sin(a));

  return (t) => {
    // a run of beats, then a glide on wings held just above level
    const glide = T.MathUtils.smoothstep(Math.sin(t * 0.42 + 3.4), 0.55, 0.9);
    const a = t * 5.6;
    const pose = (v) => T.MathUtils.lerp(0.18 + 0.8 * v, 0.5 + 0.03 * Math.sin(t * 2.1), glide);
    u.beat.value = pose(stroke(a));
    u.late.value = pose(stroke(a - 0.75));
    const push = Math.sin(a) * (1 - glide);
    u.power.value = push;
    const run = t * 1.15 + 14;
    flying.position.x = (run % 60) - 30;
    flying.position.y = 9.5 + 0.7 * Math.sin(t * 0.23) + 0.13 * push - 0.35 * glide;
    flying.rotation.z = 0.1 * Math.cos(t * 0.23) - 0.05 * glide + 0.02 * push;

    const dip = T.MathUtils.smoothstep(Math.sin(t * 0.33), 0.86, 0.97);
    w.beat.value = 0.035 * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 1.9) - 0.1 * dip;
    w.late.value = 0.012 * Math.sin(t * 1.4) + 0.1 * dip;
  };
}
