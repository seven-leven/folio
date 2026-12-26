/**
 * Boids, for the schools of fish and the flock of birds. Everyone follows the same three rules with the few
 * nearest: keep your own space, match their heading, stay with them. The flock as a whole follows a slow round,
 * and scatters from whatever hunts it, then closes up again.
 */

/**
 * `groups`: n, gap (space each one keeps), cruise (m/s), round { x, y, z, a, b, rise, from }: centre, half width,
 * half depth, how much it climbs and falls, where it starts. `keep(p)` holds one inside its world.
 */
export function flock(groups, rnd, keep) {
  const all = groups.map((g) => {
    const { round: o, n, gap } = g;
    const goal = { x: 0, y: 0, z: 0 };
    const lead = (t) => {
      const u = o.from + (t * g.cruise * (g.way ?? 1)) / ((o.a + o.b) / 2);
      goal.x = o.x + o.a * Math.cos(u);
      goal.z = o.z + o.b * Math.sin(u);
      goal.y = o.y + o.rise * Math.sin(u * 2 + o.from) + 0.35 * o.rise * Math.sin(u * 5);
    };
    lead(0);
    const p = Array.from({ length: n }, () => ({
      x: goal.x + (rnd() - 0.5) * gap * Math.sqrt(n) * 1.6,
      y: goal.y + (rnd() - 0.5) * gap * Math.sqrt(n) * 0.6,
      z: goal.z + (rnd() - 0.5) * gap * 3,
      vx: 0.01,
      vy: 0,
      vz: 0,
      ax: 0,
      ay: 0,
      az: 0,
      pace: 0.94 + 0.12 * rnd(),
    }));
    return { g, goal, lead, p, far: gap * Math.sqrt(n) * 0.6 };
  });

  function step(t, dt, hunter) {
    for (const { g, goal, lead, p, far } of all) {
      const { gap, cruise } = g;
      const see = (gap * 3.1) ** 2;
      lead(t);
      for (const q of p) {
        const speed = Math.hypot(q.vx, q.vy, q.vz) + 1e-6;
        const [hx, hy, hz] = [q.vx / speed, q.vy / speed, q.vz / speed];
        let [n, sx, sy, sz, mx, my, mz, cx, cy, cz] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (const o of p) {
          if (o === q) continue;
          const [dx, dy, dz] = [o.x - q.x, o.y - q.y, (o.z - q.z) * 0.35]; // spread across the picture, not behind each other
          const along = dx * hx + dy * hy + dz * hz;
          // longer than they are tall, so they rank up nose to tail with rows close above each other
          const d2 = (dx * dx + dy * dy + dz * dz - along * along) * 1.5 + along * along * 0.5;
          if (d2 > see || along < -gap * 2.2) continue;
          const d = Math.sqrt(d2) + 1e-4;
          if (d < gap) {
            const push = (gap / d - 1) / (d + gap * 0.3);
            sx -= dx * push;
            sy -= dy * push;
            sz -= dz * push;
          }
          const w = 1 - d2 / see;
          n += w;
          mx += o.vx * w;
          my += o.vy * w;
          mz += o.vz * w;
          cx += dx * w;
          cy += dy * w;
          cz += dz * w;
        }
        let [ax, ay, az] = [sx * cruise * 5, sy * cruise * 5, sz * cruise * 5];
        if (n) {
          ax += (mx / n - q.vx) * 3.4 + (cx / n) * cruise * 0.45;
          ay += (my / n - q.vy) * 3.4 + (cy / n) * cruise * 0.45;
          az += (mz / n - q.vz) * 3.4 + (cz / n) * cruise * 0.45;
        }
        // towards the round, harder the further off
        const [gx, gy, gz] = [goal.x - q.x, goal.y - q.y, goal.z - q.z];
        const off = Math.hypot(gx, gy * 1.8, gz) + 1e-4;
        const pull = (cruise * 1.1 * Math.min(2.2, Math.max(0.12, off / far - 0.75))) / off;
        ax += gx * pull;
        ay += gy * pull * 2.2 - q.vy * 0.9; // mostly level
        az += gz * pull;
        // away from the hunter, aside more than ahead of it
        let hurry = off > far * 2 ? 1.35 : 1;
        if (hunter) {
          const [dx, dy, dz] = [q.x - hunter.x, q.y - hunter.y, q.z - hunter.z];
          const d = Math.hypot(dx * 0.62, dy, dz * 0.8) + 0.05;
          const fear = Math.max(0, 1 - d / 2) ** 1.3;
          ax += ((dx * 0.7) / d) * fear * 20;
          ay += (dy / d) * fear * 20;
          az += (dz / d) * fear * 12;
          hurry += fear * 2.6;
        }
        const want = (cruise * q.pace * hurry - speed) * 2.6;
        q.ax = ax + hx * want;
        q.ay = ay + hy * want;
        q.az = az + hz * want;
      }
      for (const q of p) {
        q.vx += q.ax * dt;
        q.vy += q.ay * dt;
        q.vz += q.az * dt;
        const over = Math.hypot(q.vx, q.vy, q.vz) / (cruise * 4);
        if (over > 1) {
          q.vx /= over;
          q.vy /= over;
          q.vz /= over;
        }
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.z += q.vz * dt;
        keep?.(q, dt);
      }
    }
  }
  // already in formation when the scene opens
  const EARLY = 12;
  for (let i = 0; i < EARLY * 20; i++) step(i / 20 - EARLY, 0.05);

  const list = all.flatMap((a) => a.p);
  /** Moves everyone on and writes places (`at`, 4 apart) and headings (`way`, 3 apart). */
  return (t, dt, at, way, hunter) => {
    const n = Math.min(3, Math.ceil(dt / 0.034));
    for (let i = 0; i < n; i++) step(t - (dt * (n - 1 - i)) / n, Math.min(0.034, dt / n), hunter);
    list.forEach((q, i) => {
      at.array[i * 4] = q.x;
      at.array[i * 4 + 1] = q.y;
      at.array[i * 4 + 2] = q.z;
      way.array[i * 3] = q.vx;
      way.array[i * 3 + 1] = q.vy;
      way.array[i * 3 + 2] = q.vz;
    });
    at.needsUpdate = way.needsUpdate = true;
  };
}
