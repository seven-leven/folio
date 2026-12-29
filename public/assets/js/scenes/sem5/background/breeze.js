/**
 * The sea breeze, left to right across the picture: dry brush strokes of wind over the lagoon, gusts that ruffle
 * the leaves, and the draught that comes in through the louvres and rises up the planted core.
 */
import * as T from "three";
import { GUST, swayInWind, windStrokeVertex, windStrokeFragment, gustPath, draughtPath } from "../shaders/breeze.js";

/** Leaves that give in it. Goes inside a material's onBeforeCompile; `much` in metres. */
/** The same gusts as the shaders': how hard it blows at a place, 0 to 1. */
export const gustAt = (x, z, t) =>
  0.5 + 0.28 * Math.sin(x * 0.16 - t * 0.95 + z * 0.07) + 0.22 * Math.sin(x * 0.37 - t * 1.7 - z * 0.11);

export function sway(o, t, much, from = 0) {
  Object.assign(o.uniforms, { windT: t, windBy: { value: new T.Vector2(much, from) } });
  o.vertexShader = `uniform float windT;uniform vec2 windBy;${GUST}\n${o.vertexShader}`.replace(
    "#include <begin_vertex>",
    swayInWind,
  );
}

export function breeze({ far, card, SHARED, rnd }) {
  const strip = new T.PlaneGeometry(1, 1, 90, 1);
  function strokes(list, group, { path, order, fade }) {
    const geometry = new T.InstancedBufferGeometry();
    geometry.setIndex(strip.index);
    geometry.setAttribute("position", strip.attributes.position);
    geometry.setAttribute("a", new T.InstancedBufferAttribute(new Float32Array(list.flat()), 4));
    geometry.instanceCount = list.length;
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: { t: SHARED.t, fade },
        vertexShader: windStrokeVertex({ path }),
        fragmentShader: windStrokeFragment,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  }
  // over the water and the roofs: height, depth, speed, own number
  const over = Array.from({ length: 40 }, (_, i) => {
    const low = i % 3 === 0;
    return [
      low ? 0.2 + 1.7 * rnd() : 3 + 9.5 * rnd(),
      i % 5 === 1 ? 7.2 : -7.5 - 14 * rnd(),
      2.2 + 1.8 * rnd(),
      i + rnd(),
    ];
  });
  strokes(over, far, {
    order: 12,
    fade: { value: 1 },
    path: gustPath,
  });
  // through the living floor and up the core, in the section
  const inside = { value: 0 };
  const through = Array.from({ length: 9 }, (_, i) => [
    3.75 + 0.2 * (i % 5) + 0.12 * rnd(),
    0.05,
    0.075 + 0.02 * rnd(),
    i + rnd(),
  ]);
  const draught = strokes(through, card, {
    order: 19,
    fade: inside,
    path: draughtPath,
  });
  return (shown) => {
    inside.value = shown;
    draught.visible = shown > 0.01;
  };
}
