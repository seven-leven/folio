/**
 * Compares two sets from `npm run pictures`, picture by picture. Where they differ it saves a copy with the
 * changed pixels in red, in .snapshots/3d-<after>/changed/.
 *
 * Run: npm run pictures:compare -- <before> <after>
 *
 * Fewer than 200 changed pixels is reported as specks and doesn't fail: where two surfaces lie on each other the
 * graphics card may choose differently each time (Semester 4 has a few). Look at them if you didn't expect any.
 */
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const SPECKS = 200;
/** What pictures.ts keeps about each picture, and what to call it */
const FACTS = {
  calls: "draw calls",
  points: "points drawn",
  chance: "random numbers used",
  controls: "buttons or text",
};

const [a, b] = process.argv.slice(2);
if (!a || !b) {
  console.error("Usage: npm run pictures:compare -- <before> <after>");
  process.exit(1);
}
const dir = (name: string) => new URL(`../../.snapshots/3d-${name}/`, import.meta.url);
const CHANGED = new URL("changed/", dir(b));
type Shots = Record<string, Record<keyof typeof FACTS, number | string>>;

const scenesIn = async (name: string) => (await readdir(dir(name))).filter((f) => f.endsWith(".json")).sort();
const read = async (name: string, file: string): Promise<Shots> =>
  JSON.parse(await readFile(new URL(file, dir(name)), "utf8"));
const pixels = (name: string, id: string) =>
  sharp(fileURLToPath(new URL(`${id}.png`, dir(name))))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

/** How many pixels differ, or null if the pictures aren't the same size. Saves the marked copy if any do. */
async function differing(id: string): Promise<number | null> {
  const [before, after] = await Promise.all([pixels(a, id), pixels(b, id)]);
  const { width, height } = after.info;
  if (before.info.width !== width || before.info.height !== height) return null;
  if (before.data.equals(after.data)) return 0;
  const marked = Buffer.from(after.data);
  let count = 0;
  for (let i = 0; i < marked.length; i += 4) {
    if (before.data.readUInt32LE(i) === after.data.readUInt32LE(i)) {
      // Fade what stayed the same, so the red shows
      for (let c = 0; c < 3; c++) marked[i + c] = 160 + marked[i + c] * 0.37;
    } else {
      count++;
      marked.set([230, 0, 0], i);
    }
    marked[i + 3] = 255;
  }
  await mkdir(CHANGED, { recursive: true });
  await sharp(marked, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(fileURLToPath(new URL(`${id}.png`, CHANGED)));
  return count;
}

const [before, after] = await Promise.all([scenesIn(a), scenesIn(b)]);
const both = before.filter((s) => after.includes(s));
const alone = [...before, ...after].filter((s) => !both.includes(s));
if (alone.length) console.log(`Not compared, only in one set: ${alone.map((s) => s.slice(0, -5)).join(", ")}`);
if (!both.length) {
  console.error("Nothing to compare.");
  process.exit(1);
}

await rm(CHANGED, { recursive: true, force: true });
let total = 0;
let specks = 0;
let changed = 0;
for (const file of both) {
  const [A, B] = await Promise.all([read(a, file), read(b, file)]);
  for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
    total++;
    if (!A[id] || !B[id]) {
      changed++;
      console.log(`${id}: only in ${A[id] ? a : b}`);
      continue;
    }
    const facts = (Object.keys(FACTS) as (keyof typeof FACTS)[]).filter((k) => A[id][k] !== B[id][k]);
    const count = await differing(id);
    if (!facts.length && count === 0) continue;
    const small = !facts.length && count !== null && count < SPECKS;
    small ? specks++ : changed++;
    const what = facts.map((k) => (k === "controls" ? FACTS[k] : `${FACTS[k]} ${A[id][k]} -> ${B[id][k]}`));
    if (count === null) what.unshift("different size");
    else if (count) what.unshift(`${count} pixels${small ? " (specks)" : ""}`);
    console.log(`${id}: ${what.join(", ")}`);
  }
}
console.log(`\n${total} pictures: ${total - specks - changed} the same, ${specks} with specks, ${changed} changed.`);
if (specks + changed) console.log(`The changed pixels are red in .snapshots/3d-${b}/changed/`);
process.exit(changed ? 1 : 0);
