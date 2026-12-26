/**
 * Site data the components read at build time: the project list, the version, and the
 * 3D model download sizes.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { siteVersion } from "../../tools/version.ts";

// Astro bundles this file into dist/ while it builds, so paths start from the project root (where npm runs), not from here
const ROOT = pathToFileURL(`${process.cwd()}${sep}`);
const PUBLIC = new URL("public/", ROOT);

export interface Project {
  page: string;
  title: string;
  label: string;
  semester: number;
  /** A 3D model for the viewer (the Model component); paths are relative to public/ */
  model?: {
    file: string;
    poster: string;
    alt: string;
    caption: string;
    clay?: boolean;
    /** Draws the model like the project's main image (scenes/sem1/look/watercolour.js), under this name on its button */
    look?: { style: "watercolour"; label: string; night?: boolean; tilt?: boolean };
    /** The direction "Outside" is seen from, "x,y,z" */
    from?: string;
    /** Whose eyes "Inside" is seen through: "eye x,y,z, looking at x,y,z, angle" */
    inside?: string;
    /** The material of a soft part to press, in lower case (scenes/sem1/life/soft.js) */
    soft?: string;
  };
  /** The model as a live drawing (the Scene component); paths are relative to public/ */
  scene?: {
    /** The folder in public/assets/js/scenes/, and its pack in assets/projects/<name>/scene.pack */
    name: "sem2" | "sem3" | "sem4" | "sem5" | "sem6";
    poster: string;
    alt: string;
    caption: string;
    /** The slider moves through a story instead of slicing: its two ends */
    story?: [from: string, to: string];
  };
}

let projectsCache: Promise<Project[]> | undefined;
/** The architecture projects, in order (src/data/projects.json). */
export function projects(): Promise<Project[]> {
  projectsCache ??= readFile(new URL("src/data/projects.json", ROOT), "utf8").then(JSON.parse);
  return projectsCache;
}

let versionCache: Promise<string> | undefined;
/** vMAJOR.MINOR.PATCH (tools/version.ts). */
export function versionLabel(): Promise<string> {
  versionCache ??= siteVersion().then((v) => v.label);
  return versionCache;
}

const megabytes = (bytes: number) => `${(bytes / 1048576).toFixed(1)} MB`;

async function totalSize(dir: URL): Promise<number> {
  let bytes = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
    if (entry.isDirectory()) bytes += await totalSize(url);
    else if (entry.name !== "LICENSE") bytes += (await stat(url)).size;
  }
  return bytes;
}

/**
 * What a visitor downloads for a project's model: the model alone, and the viewer (three.js and
 * its scripts) with the model. Null if the model isn't made yet and FOLIO_LENIENT=1; an error otherwise.
 */
export async function modelSizes(project: Project): Promise<{ model: string; viewer: string } | null> {
  const file = project.model?.file ?? "";
  const model = await stat(new URL(file, PUBLIC)).then(
    (s) => s.size,
    () => null,
  );
  if (model === null) {
    const message = `${project.page}: no model at public/${file} (make it with npm run model)`;
    if (process.env.FOLIO_LENIENT !== "1") throw new Error(message);
    console.warn(`  (skipping the viewer) ${message}`);
    return null;
  }
  const folders = [
    "assets/vendor/three/",
    `assets/js/scenes/${project.page.replace(".html", "")}/`,
    "assets/js/scenes/kit/",
  ];
  const sizes = await Promise.all(folders.map((f) => totalSize(new URL(f, PUBLIC))));
  const viewer = sizes.reduce((a, b) => a + b, 0);
  return { model: megabytes(model), viewer: megabytes(viewer + model) };
}

const filesIn = async (dir: URL) =>
  (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((e) => e.isFile())
    .map((e) => `${e.parentPath}/${e.name}`.replaceAll("\\", "/").slice(fileURLToPath(dir).length));

/** What a visitor downloads for a project's drawn scene: its pack, its scripts and the part of three.js they use. */
export async function sceneSize(project: Project): Promise<string> {
  const name = project.scene?.name;
  const scripts = async (folder: string) =>
    (await filesIn(new URL(`assets/js/scenes/${folder}/`, PUBLIC))).map((f) => `assets/js/scenes/${folder}/${f}`);
  const files = [
    `assets/projects/${name}/scene.pack`,
    ...(await scripts(String(name))),
    ...(await scripts("kit")),
    "assets/vendor/three/three.module.min.js",
    "assets/vendor/three/three.core.js",
    "assets/vendor/three/addons/controls/OrbitControls.js",
  ];
  const sizes = await Promise.all(files.map(async (f) => (await stat(new URL(f, PUBLIC))).size));
  return megabytes(sizes.reduce((a, b) => a + b, 0));
}
