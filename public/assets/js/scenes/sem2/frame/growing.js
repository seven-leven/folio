/** How far the building has got: the form grows along the story, and what is lifted off, taken away or carried. */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { ease } from "../../kit/ease.js";
import { LAYERS } from "../design/parts.js";
import { PEN, SHEET } from "../look/pen.js";

/**
 * The story, from one block to the finished building; told goes from 0 to 1
 * @param {Made} made
 */
export function growing({ mass, show, cur }) {
  return (told) => {
    const up = ease(0.06, 0.16, told),
      split = ease(0.17, 0.24, told) * (1 - ease(0.36, 0.44, told)),
      twist = ease(0.24, 0.34, told),
      gone = ease(0.35, 0.44, told);
    mass.forEach((g, i) => {
      const y0 = g.userData.y;
      g.position.y = y0 * Math.max(up, 0.002) + split * i * 0.42 * (1 - gone);
      g.scale.set(1, Math.max(0.004, up), 1);
      g.rotation.y = i === 1 ? twist * (Math.PI / 6) : 0;
      if (i === 1) {
        const r = 1 + twist * 0.153;
        g.scale.set(r, Math.max(0.004, up * (1 - gone * 0.95)), r);
      }
    });
    if (told < 0.165) mass[0].scale.y = Math.max(0.004, up) * (9.4 / 3); // one block until it is divided
    show("mass0", told < 0.45 ? 1 : 1 - ease(0.45, 0.53, told) * 1.1);
    show("mass1", told >= 0.165 && told < 0.43 ? 1 : 0);
    show("mass2", told < 0.165 ? 0 : told < 0.7 ? 1 : 1 - ease(0.7, 0.77, told) * 1.1);
    mass[0].userData.m[0].uniforms.uHi.value = 3;
    show("floors", told > 0.43 ? 1 : 0);
    show("pier", ease(0.44, 0.52, told));
    show("frame", ease(0.54, 0.7, told));
    show("upper", ease(0.69, 0.76, told));
    show("roof", told > 0.69 ? 1 : 0);
    show("sky", ease(0.74, 0.8, told));
    show("pane", ease(0.78, 0.82, told));
    show("solar", ease(0.8, 0.88, told));
    show("stair", ease(0.72, 0.8, told));
    show("rail", ease(0.73, 0.81, told));
    show("pod", ease(0.75, 0.83, told));
    show("things", ease(0.8, 0.88, told));
    show("park", ease(0.8, 0.92, told));
    show("clouds", told > 0.93 ? 1 : 0);
    show("men", told > 0.84 ? 1 : 0);
    show("beams", ease(0.6, 0.72, told));
    show("ties", told > 0.72 ? 1 : 0);
    show("node", ease(0.56, 0.72, told));
    show("node0", cur.open > 0.03 ? 0 : ease(0.56, 0.72, told));
    PEN.uHatch.value = ease(0.68, 0.84, told);
    SHEET.uSky.value = ease(0.84, 1, told);
  };
}

/**
 * The floor lifted apart into its layers, and the bare structure with its loads
 * @param {Made} made
 */
export function opening({ groups, show, lifts, starM, spokeM, ringM, loads, cur, calm, pos, tan }) {
  return (time) => {
    let y = 0.12;
    for (let i = LAYERS.length - 1; i >= 0; i--) {
      const h = LAYERS[i][1];
      lifts[i].position.y = T.MathUtils.lerp(
        -0.6 + i * -0.02,
        y + h / 2,
        ease((4 - i) * 0.04, 0.6 + (4 - i) * 0.1, cur.lift),
      );
      y += h + 0.3;
    }
    // the bare structure
    {
      const bare = cur.bare,
        off = 1 - ease(0.05, 0.75, bare);
      PEN.uBot.value = cur.low;
      PEN.uStep.value = groups.under.position.z = cur.step;
      groups.sky.position.y = groups.pane.position.y = cur.raise;
      PEN.uBare.value = ease(0.2, 0.9, bare) * (1 + cur.peel * 1.1);
      starM.uniforms.uWarm.value = ringM.uniforms.uWarm.value = bare * 0.8;
      spokeM.uniforms.uWarm.value = bare * 0.8;
      if (bare > 0.02)
        for (const g of ["things", "men", "park", "pod", "rail", "upper", "stair", "solar"]) show(g, off);
      if (bare > 0.98 && !cur.raise) groups.pane.visible = false;
      groups.ground.visible = groups.soil.visible = bare < 0.45;
      groups.loads.visible = bare > 0.8 && cur.peel < 0.1;
      if (groups.loads.visible)
        for (const { o, r, len, off: f } of loads) {
          const d = ((time * (calm ? 0 : 0.045) + f) % 1) * len.at(-1);
          let i = 1;
          while (len[i] < d) i++;
          o.position.lerpVectors(r[i - 1], r[i], (d - len[i - 1]) / (len[i] - len[i - 1]));
          tan.subVectors(r[i], r[i - 1]).normalize();
          o.quaternion.setFromUnitVectors(pos.set(0, 1, 0), tan);
        }
    }
  };
}
