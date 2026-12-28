/** Colours, written the way a shader needs them. */

/** "#e8553e" as the shader's vec3(0.91,0.33,0.24) */
export const glsl = (hex) =>
  `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(2)).join(",")})`;
