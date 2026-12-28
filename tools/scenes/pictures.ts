/**
 * Takes the same pictures of the 3D scenes every time: each scene's views, story and night, on a computer and
 * on a phone. Take a set before a change and one after, then compare them with `npm run pictures:compare`.
 * It reads dist/, which `npm run pictures` builds first.
 *
 * Run: npm run pictures -- <name>               writes .snapshots/3d-<name>/
 *      npm run pictures -- <name> sem2,sem4     only these scenes
 *      npm run models                           no pictures: opens every scene, goes through the same steps and
 *                                               stops if one fails. Runs on every pull request
 *
 * To be repeatable, the page gets a clock that moves only when asked (16 ms a frame) and the same random
 * numbers. Both sets must come from the same computer: another graphics card draws slightly differently.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { type Browser, openBrowser } from "../browser.ts";

/** What to do on the page, then how many frames to let pass before the picture. */
type Step = [name: string, action: string, frames: number];
interface Scene {
  /** The page's addresses. The first gets every step; the others one picture each */
  addresses: string[];
  steps: Step[];
  /** Also press every button in the rows under the picture, one by one, before night falls */
  everyButton?: boolean;
  /** Whether it has a story slider */
  story?: boolean;
}

const STAGE = ".model-viewer";
const click = (selector: string) => `document.querySelector(${JSON.stringify(selector)}).click()`;
const button = (i: number) => `document.querySelectorAll(".model-viewer__row button")[${i}].click()`;
const slide = (to: number) =>
  `{const s=document.querySelector("[data-scene-slice]");s.value=${to};s.dispatchEvent(new Event("input",{bubbles:true}))}`;
const drag = (x: number, y: number) => `window.__drag(${x},${y})`;
const night = click("[data-mv-night]");
const wait = "0";
/** Semesters 4 and 5 have the same controls */
const cutaway: Step[] = [
  ["open", wait, 90],
  ["turned", drag(140, 30), 40],
  ["night", night, 120],
  ["night-half", slide(0.5), 90],
  ["night-end", slide(1), 120],
  ["day-end", night, 120],
  ["day-start", slide(0), 120],
];

const SCENES: Record<string, Scene> = {
  sem1: {
    addresses: ["?3d", "?3d=inside", "?3d=night"],
    steps: [
      ["open", wait, 20],
      ["above", click('[data-mv-view="above"]'), 60],
      ["inside", click('[data-mv-view="inside"]'), 60],
      ["night", night, 60],
      ["day", night, 60],
      ["clay", click("[data-mv-clay]"), 10],
      ["look", click("[data-mv-look]"), 10],
      ["cut", click("[data-mv-cut]"), 10],
      ["cut-x", click('[data-mv-axis="x"]'), 10],
      ["turned", drag(120, 30), 20],
    ],
  },
  sem2: {
    addresses: ["?3d"],
    story: true,
    everyButton: true,
    steps: [
      ["open", wait, 30],
      ...[0.3, 0.6, 1].map((v): Step => [`story-${v}`, slide(v), 20]),
      ["night", night, 60],
      ["turned", drag(140, 30), 30],
    ],
  },
  sem3: {
    addresses: ["?3d", "?3d=section"],
    story: true,
    steps: [
      ["open", wait, 30],
      ...[0.15, 0.35, 0.5, 0.65, 0.8, 1].map((v): Step => [`story-${v}`, slide(v), 25]),
      ["whole", click("[data-mv-whole]"), 90],
      ["night", night, 90],
      ["turned", drag(140, 30), 30],
      ["play", click("[data-mv-play]"), 200],
    ],
  },
  sem4: { addresses: ["?3d", "?3d=section"], story: true, steps: cutaway },
  sem5: { addresses: ["?3d", "?3d=section"], story: true, steps: cutaway },
  sem6: {
    addresses: ["?3d", "?3d=section", "?3d=walk", "?3d=night"],
    story: true,
    steps: [
      ["open", wait, 30],
      ...[0.2, 0.45, 0.6, 0.75, 1].map((v): Step => [`story-${v}`, slide(v), 15]),
      ["walk", button(1), 200],
      ["shops", button(2), 150],
      ["section", button(3), 200],
      ["court", button(4), 150],
      ["night", night, 120],
      ["turned", drag(140, 30), 30],
    ],
  },
};

/** With --open, nothing is saved: small, two frames a step, and it works without a graphics card */
const OPEN = process.argv.includes("--open");
const SCREENS = [
  { name: "computer", width: 1100, height: 800, deviceScaleFactor: 1 },
  { name: "phone", width: 390, height: 780, deviceScaleFactor: 2 },
];
const SMALL = { name: "small", width: 360, height: 300, deviceScaleFactor: 1 };
/** How long a scene may take to open. Without a graphics card, each shader takes much longer to prepare */
const PATIENCE = OPEN ? 300_000 : 60_000;

/** What is kept about each picture, besides the picture */
interface Shot {
  /** Draw calls and points sent to the graphics card in the last frame */
  calls: number;
  points: number;
  /** Where the random numbers had got to: differs if a scene asked for more or fewer */
  chance: number;
  /** The viewer's buttons and captions */
  controls: string;
}

/** What holdStill adds to the page */
interface Held {
  __opened: () => void;
  __frames: (count: number) => Shot & { picture: string };
  __drag: (x: number, y: number) => void;
}

/** Runs in the page before its own code: replaces the clock, chance and the browser's "is it on screen?" */
function holdStill() {
  let seed = 12345;
  let now = 1000;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  performance.now = () => now;
  Date.now = () => 1.7e12 + now;

  const waiting = new Map<number, FrameRequestCallback>();
  let id = 1;
  window.requestAnimationFrame = (f) => {
    waiting.set(id, f);
    return id++;
  };
  window.cancelAnimationFrame = (i) => void waiting.delete(i);

  // A tab behind another counts as hidden, and the scenes pause: say it is always seen
  Object.defineProperty(Document.prototype, "hidden", { get: () => false });
  Object.defineProperty(Document.prototype, "visibilityState", { get: () => "visible" });
  const page = window as unknown as Held & Record<string, unknown>;
  page.IntersectionObserver = class {
    tell: (entries: object[], from: object) => void;
    constructor(tell: (entries: object[], from: object) => void) {
      this.tell = tell;
    }
    observe(target: Element) {
      const entry = { isIntersecting: true, intersectionRatio: 1, target };
      queueMicrotask(() => this.tell([{ ...entry, boundingClientRect: target.getBoundingClientRect() }], this));
    }
    unobserve() {}
    disconnect() {}
  };
  // Sizes are looked at once before each picture, not whenever the browser gets round to it
  const sizes: { look: () => void }[] = [];
  page.ResizeObserver = class {
    tell: (entries: object[], from: object) => void;
    seen = new Map<Element, string>();
    constructor(tell: (entries: object[], from: object) => void) {
      this.tell = tell;
      sizes.push(this);
    }
    observe(target: Element) {
      this.seen.set(target, "");
    }
    unobserve(target: Element) {
      this.seen.delete(target);
    }
    disconnect() {
      this.seen.clear();
    }
    look() {
      for (const [target, before] of this.seen) {
        const size = `${target.clientWidth}x${target.clientHeight}`;
        if (size === before) continue;
        this.seen.set(target, size);
        this.tell([{ target, contentRect: target.getBoundingClientRect() }], this);
      }
    }
  };

  let calls = 0;
  let points = 0;
  const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: number[]) => void>;
  for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
    const draw = gl[name];
    gl[name] = function (...args: number[]) {
      calls++;
      points += (name.includes("Elements") ? args[1] : args[2]) * (name.endsWith("Instanced") ? args.at(-1)! : 1);
      return draw.apply(this, args);
    };
  }

  // Loading takes a different number of frames each time, so the clock and chance start again once it is open
  page.__opened = () => {
    seed = 777;
    now = 5000;
  };
  page.__frames = (count: number) => {
    for (const s of sizes) s.look();
    for (let i = 0; i < count; i++) {
      now += 16;
      calls = points = 0;
      const due = [...waiting.values()];
      waiting.clear();
      for (const f of due) f(now);
    }
    const picture = document.querySelector<HTMLCanvasElement>(".model-viewer__canvas")!.toDataURL("image/png");
    const viewer = document.querySelector(".model-viewer")!.cloneNode(true) as Element;
    for (const el of viewer.querySelectorAll("canvas, .model-viewer__size")) el.remove();
    // Addresses end in ?v=…, which changes with every build
    return { picture, calls, points, chance: seed, controls: viewer.outerHTML.replace(/\?v=[0-9a-f]+/g, "") };
  };
  page.__drag = (x: number, y: number) => {
    const canvas = document.querySelector<HTMLCanvasElement>(".model-viewer__canvas")!;
    canvas.setPointerCapture = canvas.releasePointerCapture = () => {};
    const box = canvas.getBoundingClientRect();
    const send = (type: string, dx: number, dy: number) =>
      canvas.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: "mouse",
          button: 0,
          buttons: type === "pointerup" ? 0 : 1,
          isPrimary: true,
          clientX: box.x + box.width / 2 + dx,
          clientY: box.y + box.height / 2 + dy,
        }),
      );
    send("pointermove", 0, 0);
    send("pointerdown", 0, 0);
    send("pointermove", x / 2, y / 2);
    send("pointermove", x, y);
    send("pointerup", x, y);
  };
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Opens one address of a scene and takes its pictures. */
async function visit(browser: Browser, address: string, screen: typeof SMALL, steps: Step[], all: boolean) {
  const tab = await browser.newPage();
  const problems: string[] = [];
  tab.on("pageerror", (e) => problems.push((e as Error).message));
  tab.on("console", (m) => {
    // An error object's own words are in its description; its text is only "JSHandle@error"
    if (m.type() === "error")
      problems.push(
        m
          .args()
          .map((x) => x.remoteObject().description ?? x.remoteObject().value)
          .join(" ")
          .slice(0, 300) || m.text(),
      );
  });
  await tab.setViewport(screen);
  await tab.evaluateOnNewDocument(holdStill);
  await tab.goto(address, { waitUntil: "load" });

  const until = Date.now() + PATIENCE;
  for (;;) {
    const [live, failed] = await tab.$eval(STAGE, (el) =>
      ["is-live", "is-failed"].map((c) => el.classList.contains(c)),
    );
    if (live) break;
    if (failed || Date.now() > until) throw new Error(`${address} didn't open. ${problems.join(" | ")}`);
    await pause(60);
  }
  const buttons = await tab.evaluate(() => {
    (window as unknown as Held).__opened();
    document.querySelector(".model-viewer__stage")!.scrollIntoView({ block: "center", behavior: "instant" });
    return document.querySelectorAll(".model-viewer__row button").length;
  });
  await pause(500);

  const extra = all ? [...Array(buttons).keys()].map((i): Step => [`button-${i + 1}`, button(i), 80]) : [];
  const shots: Record<string, Shot & { picture: string }> = {};
  const night = steps.findIndex(([name]) => name === "night");
  const plan = extra.length ? steps.toSpliced(night, 0, ...extra) : steps;
  for (const [name, action, frames] of plan) {
    await tab.evaluate(action);
    await pause(60);
    shots[name] = await tab.evaluate((n: number) => (window as unknown as Held).__frames(n), OPEN ? 2 : frames);
  }
  await tab.close();
  if (problems.length) throw new Error(`${address}: ${problems.join(" | ")}`);
  return shots;
}

const [name, only] = OPEN ? ["open", process.argv.slice(2).find((a) => a !== "--open")] : process.argv.slice(2);
const wanted = only ? only.split(",") : Object.keys(SCENES);
if (!name || wanted.some((s) => !SCENES[s])) {
  console.error(`Usage: npm run pictures -- <name> [${Object.keys(SCENES).join(",")}]`);
  process.exit(1);
}
const OUT = new URL(`../../.snapshots/3d-${name}/`, import.meta.url);
if (!OPEN) await mkdir(OUT, { recursive: true });
const { browser, url, close } = await openBrowser(8133, { graphics: OPEN ? "software" : "card" });

async function take(scene: string) {
  const { addresses, steps, story, everyButton } = SCENES[scene];
  const started = Date.now();
  // If this scene fails, an earlier set of the same name mustn't be compared in its place
  await rm(new URL(`${scene}.json`, OUT), { force: true });
  const kept: Record<string, Shot> = {};
  for (const screen of SCREENS) {
    const phone = screen.name === "phone";
    for (const [i, query] of addresses.entries()) {
      if (phone && i) continue;
      const short: Step[] = [["open", wait, 30]];
      if (phone && story) short.push(["story-end", slide(1), 40]);
      const every = !phone && !i;
      const address = `${url(`${scene}.html`)}${query}#model`;
      const shots = await visit(browser, address, screen, every ? steps : short, every && !!everyButton);
      for (const [step, { picture, ...shot }] of Object.entries(shots)) {
        const id = [scene, screen.name, query.split("=")[1], step].filter(Boolean).join("-");
        await writeFile(new URL(`${id}.png`, OUT), Buffer.from(picture.split(",")[1], "base64"));
        kept[id] = shot;
      }
    }
  }
  await writeFile(new URL(`${scene}.json`, OUT), JSON.stringify(kept, null, 1));
  console.log(`${scene}: ${Object.keys(kept).length} pictures, ${Math.round((Date.now() - started) / 1000)} s`);
}

/** Opens every address of a scene and goes through its steps, to see that nothing breaks. */
async function open(scene: string) {
  const { addresses, steps, everyButton } = SCENES[scene];
  const started = Date.now();
  let done = 0;
  for (const [i, query] of addresses.entries()) {
    const address = `${url(`${scene}.html`)}${query}#model`;
    const plan: Step[] = i ? [["open", wait, 2]] : steps;
    done += Object.keys(await visit(browser, address, SMALL, plan, !i && !!everyButton)).length;
  }
  console.log(`${scene}: opens, ${done} steps, ${Math.round((Date.now() - started) / 1000)} s`);
}

// Two at a time: more would only wait for the graphics card
const queue = [...wanted];
const work = OPEN ? open : take;
try {
  await Promise.all(
    [0, 1].map(async () => {
      for (let s = queue.shift(); s; s = queue.shift()) await work(s);
    }),
  );
  console.log(OPEN ? `All ${wanted.length} open` : `Saved to .snapshots/3d-${name}/`);
} finally {
  await close();
}
