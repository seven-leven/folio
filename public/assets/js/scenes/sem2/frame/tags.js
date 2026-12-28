/** The labels beside what they name, each with a short leader. */
/** @import { Made } from "types/sem2.ts" */
/**
 * Puts each label where there is room
 * @param {Made} made
 */
export function labels({ camera, lifts, SAMPLE, eye, state }) {
  return () => {
    const taken = [];
    state.tags.forEach((tag) => {
      if (tag.k !== undefined) tag.p.set(SAMPLE[0] + 1.15, lifts[tag.k].position.y, SAMPLE[1] - 0.8);
      eye.copy(tag.p).project(camera);
      const x = (eye.x * 0.5 + 0.5) * state.width,
        y0 = (0.5 - eye.y * 0.5) * state.height,
        w = tag.b.offsetWidth,
        h = tag.b.offsetHeight,
        side = state.view === "floor" ? 1 : x < state.width / 2 ? -1 : 1,
        gap = Math.min(56, state.width * 0.05);
      let boxX = side > 0 ? x + gap : x - gap - w,
        boxY = y0 - h - 12;
      boxX = Math.max(6, Math.min(state.width - w - 6, boxX));
      for (
        let q = 0;
        q < 12 && taken.some((r) => boxX < r[2] + 6 && boxX + w > r[0] - 6 && boxY < r[3] + 5 && boxY + h > r[1] - 5);
        q++
      )
        boxY += h * 0.6;
      boxY = Math.max(6, Math.min(state.height - h - 6, boxY));
      taken.push([boxX, boxY, boxX + w, boxY + h]);
      tag.b.style.transform = `translate(${boxX}px,${boxY}px)`;
      const endX = side > 0 ? boxX : boxX + w,
        endY = boxY + h,
        long = Math.hypot(endX - x, endY - y0);
      tag.i.style.width = long + "px";
      tag.i.style.transform = `translate(${x}px,${y0}px) rotate(${Math.atan2(endY - y0, endX - x)}rad)`;
    });
  };
}
