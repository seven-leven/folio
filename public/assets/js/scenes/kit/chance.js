/**
 * Chance that falls the same way every time: numbers from 0 to 1, always in the same order for the same seed.
 * Each part keeps its own, so changing one never moves the leaves or people of another.
 */
export const steady = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
