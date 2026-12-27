/**
 * The watercolour: washes that pool and granulate, under loose ink lines, drawn like Semester 1's own main image.
 *
 * How it works: the model is first rendered into textures (its surfaces' directions and depths, its colours, its
 * light, and the room upside down for the mirror floor), then one full-screen shader draws the picture from them.
 * Lines come from where the direction or depth jumps. Paint and paper are anchored to the model, so they turn with it.
 *
 * createLook(viewer) returns { render, resize, setLean, setNight, drift }; render() takes the place of
 * renderer.render(). The section cut works in it, because all the passes use its planes.
 */
import * as T from "three";
import { COMMON, PAINT, infoVertex, infoFragment, paintVertex } from "../shaders/watercolour.js";

// What each surface is painted with, by the model's material names: [name, colour, opacity].
// The first match wins; anything else, or a null colour, keeps its own. A fourth value is a fixed material number, for the shader.
const PALETTE = /** @type {[name: RegExp, colour: string, opacity?: number, order?: number][]} */ ([
  [/led strip/i, "#fff0cf", 1, 95], // lit at night
  [/^air$/i, "#ffffff", 0.62], // the fan's breeze, in white
  [/blade|petal|flower eye/i, null, 1, 92], // the garden: paint only, no pen
  [/leaf|bark/i, null, 1, 96], // the tree: brush dabs, no pen
  [/^book /i, null, 1, 97], // the books: colour alone
  [/glass/i, "#86cde3", 0.2],
  [/floor dark/i, "#a9553a", 1, 94], // the outer bands: swirling grain,
  [/floor light/i, "#dcb25f", 1, 94],
  [/^\*2$/, "#dcb25f"],
  [/^\*3$/, "#a9553a"],
  [/parquet|cherry/i, "#c08a45"],
  [/color i03/i, "#c3c6cc", 1, 93], // the bean bag: an outline, no creases,
  [/quartz/i, "#e9e6df"],
  [/aluminum/i, "#aab2b9"],
  [/material_10/i, "#4a4744"],
]);

export function createLook({ renderer, scene, camera, model, ground, planes, box, span, core }) {
  const meshes = [];
  model.traverse((child) => child.isMesh && meshes.push(child));
  const paintOf = (m) => PALETTE.find(([match]) => match.test(m.name));

  // --- The geometry pass: direction, material number and 1 / distance -------------------
  const infoMaterial = (id) =>
    new T.ShaderMaterial({
      side: T.DoubleSide,
      clipping: true,
      clippingPlanes: id === 91 ? [] : planes,
      uniforms: { uId: { value: id } },
      vertexShader: /* glsl */ infoVertex,
      fragmentShader: /* glsl */ infoFragment,
    });

  // --- The colour passes -----------------------------------------------------------------
  const seen = new Map();
  for (const mesh of meshes) {
    const own = mesh.material;
    const entry = paintOf(own);
    const seeThrough = own.transparent || (entry?.[2] ?? 1) < 1;
    const colour = entry?.[1] ? new T.Color(entry[1]) : own.color.clone();
    const set = { own, seeThrough, info: infoMaterial(entry?.[3] ?? 2 + seen.size) };
    set.paint = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      clippingPlanes: planes,
      color: colour,
      transparent: seeThrough,
      opacity: entry?.[2] ?? 1,
      depthWrite: !seeThrough,
    });
    seen.set(mesh, set);
  }
  const light = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, clippingPlanes: planes });
  const wear = (kind) => {
    for (const [mesh, set] of seen) {
      mesh.material = kind === "light" ? light : set[kind];
      mesh.visible = !(set.seeThrough && (kind === "info" || kind === "light"));
    }
  };

  // --- Targets and the drawing -------------------------------------------------------------
  const target = (options) => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, ...options });
  const crisp = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  // Full precision where the device has it, or far flat surfaces speckle
  const fine = renderer.extensions.has("EXT_color_buffer_float") ? { type: T.FloatType } : {};
  const info = target({ ...crisp, ...fine });
  const paint = target({ samples: 4 });
  const second = target({ samples: 4 });
  const mirror = target({ samples: 4 });
  const mirrorInfo = target({ ...crisp, ...fine });
  const sheet = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    vertexShader: paintVertex,
    fragmentShader: COMMON + PAINT,
    uniforms: {
      tInfo: { value: info.texture },
      tPaint: { value: paint.texture },
      tLight: { value: second.texture },
      tMirror: { value: mirror.texture },
      tMirrorInfo: { value: mirrorInfo.texture },
      uSize: { value: new T.Vector2(1, 1) },
      uUnproject: { value: camera.projectionMatrixInverse },
      uCamera: { value: camera.matrixWorld },
      uCentre: { value: new T.Vector3(core.x, box.min.y, core.z) },
      uSpan: { value: span },
      uHeight: { value: box.max.y - box.min.y },
      uCut: { value: 0 },
      uBase: {
        value: new T.Vector4(
          (box.min.x + box.max.x) / 2,
          (box.min.z + box.max.z) / 2,
          (box.max.x - box.min.x) / 2,
          (box.max.z - box.min.z) / 2,
        ),
      },
      uLean: { value: new T.Vector2() },
      uTime: { value: 0 },
      uNight: { value: 0 },
      cameraPosition: { value: camera.position },
    },
  });
  const page = new T.Mesh(new T.PlaneGeometry(2, 2), sheet);
  page.frustumCulled = false;
  const pageScene = new T.Scene().add(page);

  const into = (to, kind) => {
    wear(kind);
    renderer.setRenderTarget(to);
    renderer.clear();
    renderer.render(scene, camera);
  };

  // The model's own passes are only drawn again when the view or the section cut has moved, so a
  // drifting wash costs one full-screen drawing a frame
  let drawn = "";
  let shadowed = null;
  function render() {
    camera.updateMatrixWorld();
    const cuts = planes.flatMap((p) => [...p.normal.toArray(), p.constant]);
    const asked = [
      ...camera.matrixWorld.elements,
      ...camera.projectionMatrix.elements,
      ...cuts,
      info.width,
      info.height,
      model.userData.shape ?? 0,
    ].join();
    if (asked !== drawn) drawModel();
    drawn = asked;

    sheet.uniforms.uCut.value = planes.length ? 1 : 0;
    renderer.setRenderTarget(null);
    renderer.render(pageScene, camera);
    // The section cut's outline, over the drawing
    camera.layers.set(1);
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
    camera.layers.enable(0);
  }

  function drawModel() {
    const kept = { shadows: renderer.shadowMap.autoUpdate, env: scene.environmentIntensity, ground: ground.visible };
    // What moves is small: the shadows are only worked out again when the section cut changes
    const cut = planes.map((p) => p.normal.toArray().join() + p.constant).join();
    renderer.shadowMap.autoUpdate = false;
    if (cut !== shadowed) renderer.shadowMap.needsUpdate = true;
    shadowed = cut;
    camera.layers.set(0);

    ground.visible = false;
    into(paint, "paint");
    ground.visible = true;
    // Light on white surfaces; the ground's shadow is kept in alpha
    into(second, "light");

    renderer.shadowMap.autoUpdate = false;
    ground.visible = false;
    into(info, "info");
    // The mirror floor: the whole model turned over about the floor, seen from the same place. The
    // section cut's planes turn over with it.
    const floor = box.min.y;
    const turnOver = () => {
      for (const p of planes) {
        p.constant += 2 * floor * p.normal.y;
        p.normal.y *= -1;
      }
      model.scale.y *= -1;
      model.position.y = model.scale.y < 0 ? 2 * floor : 0;
      model.updateMatrixWorld(true);
    };
    turnOver();
    into(mirror, "paint");
    into(mirrorInfo, "info");
    turnOver();
    wear("own");
    for (const mesh of meshes) mesh.visible = true;
    ground.visible = kept.ground;
    renderer.shadowMap.autoUpdate = kept.shadows;
  }

  function resize(width, height) {
    const ratio = renderer.getPixelRatio();
    // Washes are soft, so the watercolour's can be painted small; only the pen's texture needs every dot
    const wash = Math.min(1, Math.max(0.55, 1000 / (width * ratio)));
    for (const [t, scale] of /** @type {[T.WebGLRenderTarget, number][]} */ ([
      [info, 1],
      [paint, wash],
      [second, wash],
      [mirror, wash],
      [mirrorInfo, Math.max(wash, 0.75)],
    ]))
      t.setSize(Math.round(width * ratio * scale), Math.round(height * ratio * scale));
    // The pen and brush are sized for a sheet about 950 wide; a smaller picture is the same drawing, shrunk
    const shrink = Math.min(2.4, Math.max(1, 950 / width));
    sheet.uniforms.uSize.value.set(width * shrink, height * shrink);
  }

  // Wet paint is never quite still: the sheet rocks a little on its own, and tipping it adds to that
  const lean = new T.Vector2();
  const sway = new T.Vector2();
  const tip = () => sheet.uniforms.uLean.value.set(lean.x + sway.x, lean.y + sway.y);
  const setLean = (x, y) => {
    lean.set(x, y);
    tip();
  };
  const drift = (seconds) => {
    sheet.uniforms.uTime.value = seconds;
    sway.set(0.26 * Math.sin(seconds * 0.31), 0.2 * Math.sin(seconds * 0.23 + 1.3));
    tip();
  };
  const setNight = (x) => {
    sheet.uniforms.uNight.value = x;
  };
  return { render, resize, setLean, setNight, drift };
}
