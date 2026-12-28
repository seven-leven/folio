/** Everyone and everything that moves by itself: people, trees, clouds, paper birds and the drawings being made. */
/** @import { Made } from "types/sem2.ts" */
import { PATH } from "../design/rooms.js";
import { FRAMES } from "../life/drawings.js";
import { KIDS } from "../life/poses.js";

/**
 * Everyone's loop, and the kite; clock stands still for visitors who asked for less movement
 * @param {Made} made
 */
export function people({ men, camera, ROW_SHARE, kite, string, pos, tan, right }) {
  return (clock, pitch) => {
    for (const person of men) {
      const frameNo = Math.floor((((clock * person.tempo * 0.55 + person.off) % 1) + 1) * FRAMES) % FRAMES;
      pos.copy(person.at);
      let facing = person.face;
      if (person.path !== undefined) {
        let u = ((clock / 42) * (person.quick ?? 1) + person.path) % 1;
        if (person.back) u = 1 - u;
        PATH.getPointAt(u, pos);
        PATH.getTangentAt(u, tan);
        if (person.back) {
          tan.negate();
          pos.z += 0.45;
        }
        facing = tan;
      }
      if (person.round) {
        const [cx, cz, r1, r2, o] = person.round,
          a = clock * 1.05 - o;
        pos.set(cx + Math.cos(a) * r1, 0, cz + Math.sin(a) * r2 + Math.sin(a * 2) * 0.3);
        facing = tan.set(-Math.sin(a), 0, Math.cos(a) * 0.6);
      }
      if (person.hall) {
        const g = clock * 0.11 + person.start,
          a = Math.sin(g) * 1.95 + 1.75,
          r = 4.72 + 0.16 * Math.cos(g);
        pos.set(Math.cos(a) * r, 3.15, Math.sin(a) * r);
        facing = tan.set(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(Math.cos(g));
      }
      person.o.position.copy(pos);
      person.o.rotation.set(
        -Math.max(0, pitch - 0.35) * 0.75,
        Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z),
        0,
        "YXZ",
      );
      const cell = person.mat.uniforms.uCell.value,
        side = facing.dot(right);
      if (Math.abs(side) > 0.12 * facing.length() || !person.sgn) person.sgn = side < 0 ? -1 : 1;
      cell.set(frameNo, KIDS * 2 - 1 - person.row, 1 / FRAMES, ROW_SHARE * person.sgn);
      if (person.kite) {
        const hx = pos.x + right.x * 0.2 * person.sgn,
          hz = pos.z + right.z * 0.2 * person.sgn,
          hy = 1.0;
        kite.position.set(
          pos.x + 3.6 + Math.sin(clock * 0.7) * 0.8,
          7.1 + Math.sin(clock * 1.1) * 0.5,
          pos.z - 2.5 + Math.cos(clock * 0.5) * 0.6,
        );
        kite.rotation.set(0, person.o.rotation.y, 0.35 + Math.sin(clock * 1.6) * 0.22);
        const L = kite.position.distanceTo(pos.set(hx, hy, hz));
        string.position.copy(kite.position).add(pos).multiplyScalar(0.5);
        string.lookAt(kite.position);
        string.scale.set(0.012, 0.012, L);
      }
    }
  };
}

/**
 * Trees and plants turn to the camera, clouds drift, birds fly, drawings are drawn
 * @param {Made} made
 */
export function surroundings({ camera, plants, trees, clouds, mobile, mob, live, artRows, floorArt }) {
  return (clock) => {
    for (const o of plants)
      o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
    for (const { o, i } of trees) {
      o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
      o.rotation.z = Math.sin(clock * 0.7 + i) * 0.012;
      o.visible = o.position.distanceTo(camera.position) > 15;
    }
    clouds.forEach(({ o, a, y }, i) => {
      const b = a + clock * 0.006 * (1 + (i % 3) * 0.3);
      o.position.set(Math.sin(b) * 120, y, -Math.cos(b) * 120);
      o.rotation.y = Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z);
    });
    for (const { g, leftWing, rightWing, i } of mobile) {
      g.rotation.y = clock * 0.35 + i;
      const f = Math.sin(clock * 3.2 + i * 1.3) * 0.45 + 0.25;
      leftWing.rotation.z = f;
      rightWing.rotation.z = -f;
      g.position.y += 3.3 + ((i * 0.53) % 1.9) + Math.sin(clock + i) * 0.03 - g.position.y;
    }
    mob.rotation.y = Math.sin(clock * 0.12) * 0.5;
    for (const l of live)
      l.m.uniforms.uCell.value.set(
        Math.min(FRAMES - 1, Math.floor(((clock * l.tempo + l.off) % 1) * FRAMES * 1.15)),
        artRows - 1 - l.k,
        1 / FRAMES,
        1 / artRows,
      );
    {
      const f = Math.min(FRAMES - 1, Math.floor(((clock * 0.045 + 0.3) % 1) * FRAMES * 1.2));
      floorArt.uniforms.uCell.value.set(0, FRAMES - 1 - f, 1, 1 / FRAMES);
    }
  };
}
