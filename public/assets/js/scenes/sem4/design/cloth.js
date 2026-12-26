/** Curtains and the screen door. */
import * as T from "three";
import { curtainVertex, curtainFragment, screenDoorVertex, screenDoorFragment } from "../shaders/cloth.js";

/** A sheer curtain seen from its side, hung at (x, y) and blown to the left; the wave runs down the cloth. */
export function curtain({ x, y, long, wide, blow, phase }, uniforms) {
  const mesh = new T.Mesh(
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
      vertexShader: curtainVertex,
      fragmentShader: curtainFragment,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * The perforated screen between the guests' side and the family's: four leaves on one track, stacked by
 * the house until it is wanted. slide(0) is open, slide(1) closed. Metres.
 */
export function screenDoor({ x, to, y, z, wide = 1.09, high = 2.1 }, uniforms) {
  const group = new T.Group();
  const reach = (to - x - wide) / 3;
  const leaves = [0, 1, 2, 3].map((i) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(wide, high).translate(wide / 2, high / 2, 0),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        blending: T.CustomBlending,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneMinusSrcAlphaFactor,
        transparent: true,
        uniforms: { ...uniforms, leaf: { value: i }, size: { value: new T.Vector2(wide, high) } },
        vertexShader: screenDoorVertex,
        fragmentShader: screenDoorFragment,
      }),
    );
    mesh.renderOrder = 2.5;
    mesh.position.set(x, y, z - i * 0.05);
    group.add(mesh);
    return mesh;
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
