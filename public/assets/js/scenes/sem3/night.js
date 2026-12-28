/** Day and night: lamps, moon and sun, and every colour that differs. */
/** @import { Made } from "types/sem3.ts" */
import * as T from "three";
import { ease } from "../kit/ease.js";
import { FRONT } from "./measures.js";
import {
  AIR,
  BIKE,
  GLASS,
  KERBSTONE,
  LAND,
  LINE,
  NAVY,
  PAVING,
  PEN,
  ROAD_GREY,
  SKY,
  SKY_LOW,
  STEEL,
  STONE_LINE,
  WARM,
} from "./palette.js";

/**
 * Blue dark outside, a lamp on every floor
 * @param {Made} made
 */
export function lights({ scene }) {
  const sky = new T.HemisphereLight(SKY.night, SKY_LOW.night, 1.15);
  scene.add(sky);
  const lamps = [];
  const sun = new T.DirectionalLight(0xfff3e6, 0.001);
  sun.position.set(-16, 34, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -22, near: 1, far: 90 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const fill = new T.DirectionalLight(0xd9d2e2, 0);
  fill.position.set(-20, 9, 6);
  scene.add(fill);
  const moon = new T.DirectionalLight(0x9fb1e6, 0.7);
  moon.position.set(-14, 30, 24);
  scene.add(moon);
  [
    [0.4, 2.55, 2.2, 34],
    [0.6, 5.35, 2.4, 30],
    [0.6, 8.35, 2.2, 26],
    [0.8, 11.35, 2.2, 24],
    [0.8, 14.3, 1.6, 20],
  ].forEach(([x, y, z, p], i) => {
    const l = new T.PointLight(WARM, p, 17, 1.8);
    l.position.set(x, y, z);
    l.castShadow = i < 3;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.002;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 5;
    scene.add(l);
    lamps.push([l, p, i]);
    const b = new T.PointLight(WARM, p * 0.55, 9, 1.8);
    b.position.set(x, y, z - 5.2);
    scene.add(b);
    lamps.push([b, p * 0.55, i]);
  });

  const wash = new T.SpotLight(WARM, 260, 16, 1.0, 0.9, 1.6);
  wash.position.set(0.4, 5.6, FRONT + 0.4);
  wash.target.position.set(0.4, 0, FRONT + 4.2);
  scene.add(wash, wash.target);
  lamps.push([wash, 260, 0.6]);
  return { sky, lamps, sun, fill, moon, wash };
}

/**
 * Every colour that differs by day, and the button between them
 * @param {Made} made
 */
export function dayAndNight({
  nightButton,
  scene,
  DAY,
  steel,
  glass,
  pen,
  dark,
  ink,
  faint,
  glowM,
  road,
  paveM,
  kerbM,
  land,
  bikeM,
  sky,
  lamps,
  sun,
  moon,
  wash,
  state,
}) {
  const colour = (h) => new T.Color(h),
    PAIRS = [
      [scene.fog.color, AIR],
      [dark.color, { night: NAVY, day: 0xf7f4f7 }],
      [ink.color, { night: LINE, day: STONE_LINE.day }],
      [faint.color, { night: LINE, day: 0x6f6679 }],
      [sky.color, SKY],
      [sky.groundColor, SKY_LOW],
      [road.color, ROAD_GREY],
      [paveM.color, PAVING],
      [kerbM.color, KERBSTONE],
      [land.material.color, LAND],
      [bikeM.color, BIKE],
      [steel.color, STEEL],
      [glass.color, GLASS],
    ].map(([c, { night, day }]) => [c, colour(night), colour(day)]);
  nightButton.hidden = false;
  nightButton.setAttribute("aria-pressed", "true"); // the story starts in the dark
  nightButton.addEventListener("click", () =>
    nightButton.setAttribute("aria-pressed", String(nightButton.getAttribute("aria-pressed") !== "true")),
  );
  const wantDay = () => (nightButton.getAttribute("aria-pressed") === "true" ? 0 : 1);
  const INK = new T.Color(0x2b2634);
  state.lampOn = () => 0;
  const dawn = (k) => {
    DAY.value = k;
    for (const [c, a, b] of PAIRS) c.lerpColors(a, b, k);
    const dusk = 1 - ease(0.56, 0.7, state.view);
    sky.intensity = 1.15 + 1.25 * k + 1.1 * dusk * (1 - k);
    moon.intensity = (0.7 + 1.5 * dusk) * (1 - k);
    sun.intensity = 0.001 + 2.6 * k;
    ink.opacity = 0.55 + 0.35 * k;
    faint.opacity = 0.16 + 0.3 * k;
    glowM.opacity = (1 - k) * (0.12 + 0.88 * ease(0.62, 0.7, state.view));
    pen.color.set(PEN).lerp(INK, k);
    pen.opacity = 0.26 + 0.34 * k;
    for (const [l, p, i] of lamps) l.intensity = p * state.lampOn(i) * (l === wash ? 1 - k : 1 - 0.8 * k);
  };
  state.day = wantDay();
  return { wantDay, dawn };
}
