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
  const all = groups.map((school) => {
    const { round: route, n: count, gap } = school;
    const goal = { x: 0, y: 0, z: 0 };
    const lead = (t) => {
      const u = route.from + (t * school.cruise * (school.way ?? 1)) / ((route.a + route.b) / 2);
      goal.x = route.x + route.a * Math.cos(u);
      goal.z = route.z + route.b * Math.sin(u);
      goal.y = route.y + route.rise * Math.sin(u * 2 + route.from) + 0.35 * route.rise * Math.sin(u * 5);
    };
    lead(0);
    const members = Array.from({ length: count }, () => ({
      x: goal.x + (rnd() - 0.5) * gap * Math.sqrt(count) * 1.6,
      y: goal.y + (rnd() - 0.5) * gap * Math.sqrt(count) * 0.6,
      z: goal.z + (rnd() - 0.5) * gap * 3,
      vx: 0.01,
      vy: 0,
      vz: 0,
      ax: 0,
      ay: 0,
      az: 0,
      pace: 0.94 + 0.12 * rnd(),
    }));
    return { g: school, goal, lead, p: members, far: gap * Math.sqrt(count) * 0.6 };
  });

  function step(time, dt, hunter) {
    for (const { g: school, goal, lead, p: members, far } of all) {
      const { gap, cruise } = school;
      const see = (gap * 3.1) ** 2;
      lead(time);
      for (const fish of members) {
        const speed = Math.hypot(fish.vx, fish.vy, fish.vz) + 1e-6;
        const [headX, headY, headZ] = [fish.vx / speed, fish.vy / speed, fish.vz / speed];
        let [weight, apartX, apartY, apartZ, matchX, matchY, matchZ, nearX, nearY, nearZ] = [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ];
        for (const other of members) {
          if (other === fish) continue;
          // spread across the picture, not behind each other
          const dx = other.x - fish.x;
          const dy = other.y - fish.y;
          const dz = (other.z - fish.z) * 0.35;
          const apartSq = dx * dx + dy * dy + dz * dz;
          if (apartSq * 0.5 > see) continue; // never nearer than this, whichever way it heads
          const along = dx * headX + dy * headY + dz * headZ;
          // longer than they are tall, so they rank up nose to tail with rows close above each other
          const distanceSq = (apartSq - along * along) * 1.5 + along * along * 0.5;
          if (distanceSq > see || along < -gap * 2.2) continue;
          const distance = Math.sqrt(distanceSq) + 1e-4;
          if (distance < gap) {
            const push = (gap / distance - 1) / (distance + gap * 0.3);
            apartX -= dx * push;
            apartY -= dy * push;
            apartZ -= dz * push;
          }
          const w = 1 - distanceSq / see;
          weight += w;
          matchX += other.vx * w;
          matchY += other.vy * w;
          matchZ += other.vz * w;
          nearX += dx * w;
          nearY += dy * w;
          nearZ += dz * w;
        }
        let [pushX, pushY, pushZ] = [apartX * cruise * 5, apartY * cruise * 5, apartZ * cruise * 5];
        if (weight) {
          pushX += (matchX / weight - fish.vx) * 3.4 + (nearX / weight) * cruise * 0.45;
          pushY += (matchY / weight - fish.vy) * 3.4 + (nearY / weight) * cruise * 0.45;
          pushZ += (matchZ / weight - fish.vz) * 3.4 + (nearZ / weight) * cruise * 0.45;
        }
        // towards the round, harder the further off
        const [goalX, goalY, goalZ] = [goal.x - fish.x, goal.y - fish.y, goal.z - fish.z];
        const off = Math.hypot(goalX, goalY * 1.8, goalZ) + 1e-4;
        const pull = (cruise * 1.1 * Math.min(2.2, Math.max(0.12, off / far - 0.75))) / off;
        pushX += goalX * pull;
        pushY += goalY * pull * 2.2 - fish.vy * 0.9; // mostly level
        pushZ += goalZ * pull;
        // away from the hunter, aside more than ahead of it
        let hurry = off > far * 2 ? 1.35 : 1;
        if (hunter) {
          const [dx, dy, dz] = [fish.x - hunter.x, fish.y - hunter.y, fish.z - hunter.z];
          const d = Math.hypot(dx * 0.62, dy, dz * 0.8) + 0.05;
          const fear = Math.max(0, 1 - d / 2) ** 1.3;
          pushX += ((dx * 0.7) / d) * fear * 20;
          pushY += (dy / d) * fear * 20;
          pushZ += (dz / d) * fear * 12;
          hurry += fear * 2.6;
        }
        const want = (cruise * fish.pace * hurry - speed) * 2.6;
        fish.ax = pushX + headX * want;
        fish.ay = pushY + headY * want;
        fish.az = pushZ + headZ * want;
      }
      for (const q of members) {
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
