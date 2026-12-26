/** Semester 6's building, ground, solar panels and sea, in the colours of the final board. */
import * as T from "three";
import { col, mat } from "../look/paint.js";
import { FACE, FLAT } from "../shaders/paint.js";
import { studioGrey, wallDeclare, wallFragment, floorFragment } from "../shaders/building.js";

export function building(scene, head, way, part) {
  // ---- the building, in the board's colours
  const COLOURS = {
    M01_concrete: "#e9dfcf",
    M02_render: "#efe8dc",
    M02_stone: "#e2d8c8",
    M03_ola: "#dcd5ca",
    M04_joali: "#c4955f",
    M04_jaali: "#c08a55",
    M04_screen: "#c4955f",
    RAFT: "#e9dfcf",
    M06_aluminium: "#f6f2ea",
    M07_glass_soft: "#bcd3d3",
    M08_steel: "#f6f2ea",
    M08_stair: "#efe6d6",
    M09_red_rail: "#a63d40",
    M11_setts: "#dcc6a3",
    M15_grille: "#c3bcb0",
    POOL: "#86c9c6",
    SOIL: "#8d7358",
    CTX_green: "#9ab56a",
    CTX_rock: "#cbc3b4",
    ATOLL_turquoise: "#12a89d",
    ATOLL_coral: "#e8553e",
    ATOLL_saffron: "#f5a623",
    ATOLL_leaf: "#5aa02c",
    ATOLL_ocean: "#1d5fae",
    ATOLL_frangipani: "#f08aa6",
    K_coral: "#d9604a",
    K_saffron: "#e3a63f",
    K_leaf: "#6f9a48",
    K_ocean: "#2f629f",
    K_teal: "#2f9a92",
    K_pink: "#dd92a4",
    K_white: "#f4f0e8",
    K_dark: "#4a4642",
    K_grey: "#b9b3a8",
    K_steelblue: "#8fa9b8",
    K_mirror: "#cfdfe0",
    K_lamp: "#f6e3bd",
    K_crust: "#c98f52",
    K_water: "#cfe9ea",
    K_beach: "#7fb3c9",
    K_study: "#e2c27f",
    K_work: "#8fb8b8",
    K_res: "#dda697",
    sand: "#ecdfc3",
    path: "#efeae1",
    road: "#d9d4cb",
    green: "#a9bf78",
  };
  const SHAPING = { uJoin: { value: 0 }, uCourt: { value: 0 }, uTint: { value: 0 } },
    groups = {};
  for (const k of ["home", "low", "inn", "bridge", "court", "land", "site"]) scene.add((groups[k] = new T.Group()));
  groups.land.userData.layer = groups.site.userData.layer = "context"; // they come in the building's pack
  const bridgeNormal = head.axis.n,
    bridgePoint = head.axis.p;
  let id = 1;
  for (const name of Object.keys(head.parts)) {
    const [where, kind] = name.split("|"),
      geometry = part(name);
    const colour = col(COLOURS[kind] ?? "#ff00ff"),
      pool = kind === "POOL",
      glass = kind.startsWith("M07"),
      far = where === "site" || where === "land",
      solid = /M01|M02|RAFT|M03|M11|CTX_rock/.test(kind);
    const grey = studioGrey;
    const material = mat({
      uniforms: { ...SHAPING, uC: { value: colour }, uId: { value: ((id++ * 37) % 251) / 255 + 0.001 } },
      side: T.DoubleSide,
      vert:
        where === "court"
          ? FLAT.replace("wp=w.xyz;", "w.y=mix(min(w.y,-.6),w.y,uCourt);wp=w.xyz;").replace(
              "out",
              "uniform float uCourt;out",
            )
          : FLAT,
      decl: wallDeclare({ glass }),
      frag: wallFragment({ where, bridgePoint, bridgeNormal, way, far, pool, kind, solid, glass, grey }),
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    groups[where].add(mesh);
  }
  // solar panels, tilted, from the saved places
  const points = [];
  for (const p of head.pv) {
    const cos = Math.cos(p[3]),
      sin = Math.sin(p[3]),
      q = (u, v) => [p[0] + u * cos + v * sin, p[1] + v * 0.17 + 0.2, p[2] - u * sin + v * cos],
      a = q(-0.5, -0.85),
      b = q(0.5, -0.85),
      d = q(0.5, 0.85),
      e = q(-0.5, 0.85);
    points.push(...a, ...b, ...d, ...a, ...d, ...e);
  }
  const earthGeometry = new T.BufferGeometry();
  earthGeometry.setAttribute("position", new T.BufferAttribute(new Float32Array(points), 3));
  groups.home.add(
    new T.Mesh(earthGeometry, mat({ vert: FLAT, frag: FACE + "put(toon(vec3(.29,.435,.60),n,wp),n,.77,1.);" })),
  );
  // the floor: black studio cloth, then sand; the lagoon west and south of it
  const floor = new T.Mesh(
    new T.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2).translate(0, -0.35, 0),
    mat({
      vert: FLAT,
      frag: floorFragment,
    }),
  );
  floor.frustumCulled = false;
  floor.userData.layer = "context";
  scene.add(floor);
  return { G: groups, SHAPING, floor };
}
