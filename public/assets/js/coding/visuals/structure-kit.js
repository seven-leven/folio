import { clamp, COL, lerp, surface, text } from "../core.js";

// --- Nov 2026: a building's structure as a flat-packed kit ------------------------
// A made-up building, run through the real pipeline: structure-kit.json holds each part's outline where
// it stands in the model and where the nesting put it on the laser's sheets (mm at 1:200).
export const data = new URL("../../../data/structure-kit.json", import.meta.url);

const SHEET = { size: 164, y: 38, x: [10, 186] };
const PERIOD = 21;
const smooth = (k) => {
  const c = clamp(k, 0, 1);
  return c * c * (3 - 2 * c);
};
const TINTS = ["#e39a86", "#e0a78a", "#d8bd8c", "#b9bda4", "#9dbcc4", "#8fbde6", "#a9b4e0"];

export default function structureKit(canvas, kit) {
  const mm = SHEET.size / 376;
  const onSheet = (s, x, y) => [SHEET.x[s - 1] + x * mm, SHEET.y + SHEET.size - y * mm];
  const inModel = (x, y, z) => [180 + (x - y) * 0.74 - 26, 190 + (x + y) * 0.31 - z * 1.02 - 48];

  const parts = kit.parts
    .map((p) => {
      const [ax, ay, bx, by] = p.c;
      const [c, s] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ][p.q];
      const flat = p.r.map((ring) =>
        ring.map(([x, y]) => onSheet(p.s, bx + c * (x - ax) - s * (y - ay), by + s * (x - ax) + c * (y - ay))),
      );
      return { ...p, flat, ink: p.f ? TINTS[(p.f - 1) % TINTS.length] : COL.paper };
    })
    .sort((a, b) => a.z - b.z || a.s - b.s);
  const strips = [...kit.strips].sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  const levels = kit.floors.length;

  // How far each thing has left the model (0) for its sheet (1), at time t.
  const away = (t, order) => {
    const down = smooth((t - 2.4 - (1 - order) * 1.6) / 1.3);
    const up = smooth((t - 12.2 - order * 5) / 1.1);
    return down - up;
  };
  const orderOf = (p) => (p.f === 0 ? 0 : 0.16 + (0.84 * p.f) / levels);

  function outline(ctx, ring, upTo = 1) {
    ctx.beginPath();
    ctx.moveTo(ring[0][0], ring[0][1]);
    const n = Math.ceil(ring.length * upTo);
    for (let i = 1; i < n; i++) ctx.lineTo(ring[i][0], ring[i][1]);
    if (upTo >= 1) ctx.closePath();
  }

  return {
    still: 0.5,
    draw(time) {
      const t = time % PERIOD;
      const ctx = surface(canvas);
      ctx.lineJoin = "round";
      const sheets = smooth((t - 2.2) / 1) - smooth((t - 17.6) / 1);
      const cut = clamp((t - 5.9) / 5.6, 0, 1);

      if (sheets > 0) {
        ctx.globalAlpha = sheets;
        for (const x of SHEET.x) {
          ctx.fillStyle = COL.panel;
          ctx.fillRect(x, SHEET.y, SHEET.size, SHEET.size);
          ctx.strokeStyle = COL.faint;
          ctx.lineWidth = 1;
          ctx.strokeRect(x, SHEET.y, SHEET.size, SHEET.size);
        }
        ctx.strokeStyle = COL.faint;
        ctx.lineWidth = 0.5;
        for (const [s, x0, y0, x1, y1] of kit.gauges) {
          const [a, b] = onSheet(s, x0, y1);
          ctx.strokeRect(a, b, (x1 - x0) * mm, (y1 - y0) * mm);
        }
        ctx.globalAlpha = 1;
      }

      const drawStrip = (s) => {
        const k = away(t, 0.12);
        const [a, b] = [inModel(s[0], s[1], s[2]), inModel(s[0], s[1], s[3])];
        const [c, d] = [onSheet(s[4], s[5], s[6]), onSheet(s[4], s[7], s[8])];
        ctx.strokeStyle = k > 0.5 ? COL.dim : "rgba(246, 244, 239, 0.42)";
        ctx.lineWidth = lerp(1, 0.8, k);
        ctx.beginPath();
        ctx.moveTo(lerp(a[0], c[0], k), lerp(a[1], c[1], k));
        ctx.lineTo(lerp(b[0], d[0], k), lerp(b[1], d[1], k));
        ctx.stroke();
      };

      let drawn = false;
      for (const p of parts) {
        if (p.f > 0 && !drawn) {
          strips.forEach(drawStrip);
          drawn = true;
        }
        const k = away(t, orderOf(p));
        // A floor comes back from above, over the strips.
        const lift = t > 12 ? 34 * Math.sin(Math.PI * clamp(k, 0, 1)) : 0;
        ctx.beginPath();
        p.r.forEach((ring, r) => {
          ring.forEach(([x, y], i) => {
            const m = inModel(x, y, p.z);
            const f = p.flat[r][i];
            const X = lerp(m[0], f[0], k);
            const Y = lerp(m[1], f[1], k) - lift;
            if (i) ctx.lineTo(X, Y);
            else ctx.moveTo(X, Y);
          });
          ctx.closePath();
        });
        ctx.globalAlpha = lerp(p.f ? 0.92 : 0.3, 0.2, k);
        ctx.fillStyle = p.ink;
        ctx.fill("evenodd");
        ctx.globalAlpha = 1;
      }

      // The cut: each part's holes, then its outline, from the origin corner out.
      if (cut > 0 && t < 12.4) {
        const rings = parts.flatMap((p) => [...p.flat.slice(1), p.flat[0]].map((ring) => ({ ring, ink: p.ink })));
        const total = rings.reduce((n, r) => n + r.ring.length, 0);
        let left = cut * total;
        let head = null;
        ctx.lineWidth = 0.9;
        for (const { ring, ink } of rings) {
          if (left <= 0) break;
          const k = Math.min(1, left / ring.length);
          ctx.strokeStyle = ink;
          outline(ctx, ring, k);
          ctx.stroke();
          head = ring[Math.min(ring.length - 1, Math.floor(ring.length * k))];
          left -= ring.length;
        }
        if (head && cut < 1) {
          ctx.fillStyle = COL.red;
          ctx.beginPath();
          ctx.arc(head[0], head[1], 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const say =
        t < 2.4 || t > 18.8
          ? "columns and beams, from the 3D model"
          : t < 5.9
            ? "taken apart and nested on two sheets"
            : t < 12
              ? "cut: holes first, then outlines"
              : "stacked again, floor by floor";
      text(ctx, say, 180, 254, { size: 11, align: "center" });
    },
  };
}
