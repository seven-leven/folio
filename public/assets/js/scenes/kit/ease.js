/** From 0 to 1 as v goes from a to b, starting and stopping gently; 0 before a, 1 after b. */
export const ease = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
