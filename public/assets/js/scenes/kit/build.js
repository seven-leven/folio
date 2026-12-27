/**
 * Puts a scene together from its parts. Each semester's index.js is a list of [layer, part]; a part is a function
 * that gets everything made before it (and the page's own pieces, from scene.js) and returns what it adds.
 * What changes while the scene runs is kept in `state`, which every part shares.
 *
 * The last parts leave renderer, resize, frame and lighter behind, and the scene runs (see stage.js). A scene that
 * draws only when something moves leaves no frame, and looks after itself.
 *
 * To work on one layer, open the page with ?3d&only=design (or background, context, life; several with commas).
 */
/** @import { Page, Part } from "types/kit.ts" */
import { run } from "./stage.js";

const ORDER = ["look", "design", "context", "background", "life", "finish", "night", "views", "frame"];
const LAYERS = ["design", "context", "background", "life"]; // the ones that can be shown alone

/** @param {Part[]} parts */
export const build = (parts) => async (/** @type {Page} */ page) => {
  /** @type {any} */
  const all = { ...page, state: {} };
  const only = new URLSearchParams(location.search).get("only")?.split(",");
  const owner = new Map(); // each thing in the scene, and the layer it belongs to
  let step = 0;
  for (const [layer, part] of parts) {
    if (ORDER.indexOf(layer) < step) throw new Error(`${layer}.${part.name} is listed too late: ${ORDER.join(", ")}`);
    step = ORDER.indexOf(layer);
    const made = part(all);
    Object.assign(all, made instanceof Promise ? await made : made);
    if (only) claim(all.scene, layer, owner);
  }
  if (only) prune(all.scene, (o) => o.isLight || !LAYERS.includes(owner.get(o)) || only.includes(owner.get(o)));
  if (all.frame) run(all);
};

/** Notes whose the new things are. A part can say otherwise with userData.layer. */
function claim(o, layer, owner) {
  if (!o) return;
  const its = o.userData.layer ?? layer;
  if (!owner.has(o)) owner.set(o, its);
  for (const child of o.children) claim(child, its, owner);
}

/** Takes out what isn't kept; what carries something kept stays, unseen. */
function prune(o, keep) {
  for (const child of [...o.children]) prune(child, keep);
  if (keep(o)) return;
  if (o.children.length) o.layers.disableAll();
  else o.removeFromParent();
}
