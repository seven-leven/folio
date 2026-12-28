/**
 * Shared setup for the browser-based tools (snapshot, pictures): serve dist/
 * the way GitHub Pages does and launch a headless Chrome.
 *
 * Chrome is found at CHROME_PATH, or the usual install locations on Windows,
 * macOS and Linux (GitHub's Ubuntu runners have it at /usr/bin/google-chrome).
 */
import puppeteer, { type Browser } from "puppeteer-core";
import { readdir } from "node:fs/promises";
import { statSync } from "node:fs";
import { DIST, serveDist } from "./serve.ts";

export { type Browser, DIST };

const CANDIDATES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

function chromePath(): string {
  const fromEnv = process.env.CHROME_PATH;
  if (fromEnv) return fromEnv;
  for (const p of CANDIDATES) {
    try {
      statSync(p);
      return p;
    } catch {
      /* not here */
    }
  }
  throw new Error("Chrome not found. Install it or set CHROME_PATH.");
}

/** Pages in dist/, homepage first. */
export async function distPages(): Promise<string[]> {
  const pages: string[] = [];
  for (const e of await readdir(DIST, { withFileTypes: true }))
    if (e.isFile() && e.name.endsWith(".html")) pages.push(e.name);
  return pages.sort((a, b) => (a === "index.html" ? -1 : b === "index.html" ? 1 : a.localeCompare(b)));
}

/** Uses the real graphics card, which a headless Chrome otherwise may not. */
const GRAPHICS = [
  "--enable-gpu",
  "--ignore-gpu-blocklist",
  ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []),
];

/** Draws 3D on the processor: slow, but the same with or without a graphics card, such as on GitHub's computers. */
const SOFTWARE = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const DRAWING = { none: [], card: GRAPHICS, software: SOFTWARE };

/** Serves dist/ under /folio/ and launches Chrome; call close() when done. `graphics` is for 3D pages. */
export async function openBrowser(
  port = 8130,
  { graphics = "none" }: { graphics?: keyof typeof DRAWING } = {},
): Promise<{ browser: Browser; url: (page: string) => string; close: () => Promise<void> }> {
  const server = await serveDist(port);
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    protocolTimeout: 600_000,
    args: ["--hide-scrollbars", "--force-color-profile=srgb", "--no-sandbox", ...DRAWING[graphics]],
  });
  return {
    browser,
    url: (page) => `http://localhost:${port}/folio/${page}`,
    close: async () => {
      await browser.close();
      await new Promise((r) => server.close(r));
    },
  };
}
