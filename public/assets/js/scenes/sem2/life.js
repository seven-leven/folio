/** What lives in it: people and the kite (drawn in life/drawings.js, poses in life/poses.js). */
/** @import { Made } from "types/sem2.ts" */
import * as T from "three";
import { box, dress } from "./design/parts.js";
import { folk } from "./life/crowd.js";
import { KIDS, ROW } from "./life/poses.js";
import { people } from "./life/drawings.js";
import { MARK, mark, handFrom } from "./look/pen.js";
import { CRAYON } from "./palette.js";

/**
 * The people: flat drawings that turn to face you
 * @param {Made} made
 */
export function visitors({ groups, group, tex, furniture }) {
  handFrom(109, 9234);
  const manT = tex(people()),
    quad = dress(new T.PlaneGeometry(1, 1).translate(0, 0.465, 0)),
    ROW_SHARE = 1 / (KIDS * 2),
    men = folk(furniture.benches);
  group("men");
  for (const p of men) {
    p.mat = mark(MARK.sprite, { pic: manT });
    groups.men.userData.m.push(p.mat);
    p.o = new T.Mesh(quad, p.mat);
    p.o.scale.setScalar(p.h * 1.22);
    p.o.frustumCulled = false;
    groups.men.add(p.o);
    p.row = ROW[p.pose] + (p.kid ? KIDS : 0);
    p.at = new T.Vector3(p.x, p.y, p.z);
    p.face = new T.Vector3(p.x, 0, p.z).multiplyScalar(
      ["wave", "phone", "bench", "clap", "prone", "jump"].includes(p.pose) && p.y < 1 ? -1 : 1,
    );
    if (p.to) p.face.set(p.to[0] - p.x, 0, p.to[1] - p.z);
  }
  return { ROW_SHARE, men };
}

/**
 * The kite, and its string
 * @param {Made} made
 */
export function kite({ groups }) {
  handFrom(215, 9236);
  const kite = new T.Group();
  groups.men.add(kite);
  {
    const kiteMarks = [
      mark(MARK.plaster, { col: CRAYON.red, warm: 0.92 }),
      mark(MARK.plaster, { col: CRAYON.yellow, warm: 0.92 }),
    ];
    [
      [
        [0, 0.7],
        [0.45, 0],
        [0, 0],
      ],
      [
        [0, 0.7],
        [-0.45, 0],
        [0, 0],
      ],
      [
        [0, 0],
        [0.45, 0],
        [0, -0.8],
      ],
      [
        [0, 0],
        [-0.45, 0],
        [0, -0.8],
      ],
    ].forEach((p, i) => {
      const geometry = new T.BufferGeometry().setFromPoints(p.map(([a, b]) => new T.Vector3(a, b, 0)));
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(dress(geometry), kiteMarks[i === 0 || i === 3 ? 0 : 1]);
      mesh.frustumCulled = false;
      kite.add(mesh);
    });
    groups.men.userData.m.push(...kiteMarks);
  }
  const lineM = mark(MARK.membrane, { edge: 0.3 });
  groups.men.userData.m.push(lineM);
  const string = new T.Mesh(box(1, 1, 1), lineM);
  string.frustumCulled = false;
  groups.men.add(string);
  return { kite, string };
}
