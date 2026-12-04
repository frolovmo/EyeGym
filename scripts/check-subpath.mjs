import { spawn, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

// Separate output keeps a normal production build and any running preview intact.
const build = spawnSync(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "build", "--outDir", "dist-subpath"],
  {
    env: { ...process.env, BASE_PATH: "/EyeGym/" },
    stdio: "inherit",
  },
);
if (build.status !== 0) process.exit(build.status || 1);
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "preview",
    "--outDir",
    "dist-subpath",
    "--host",
    "127.0.0.1",
    "--port",
    "4174",
    "--strictPort",
    "--bypass-lock",
  ],
  {
    env: { ...process.env, BASE_PATH: "/EyeGym/" },
    stdio: "pipe",
  },
);
let browser;
try {
  const url = "http://127.0.0.1:4174/EyeGym/";
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* Wait for preview startup. */
    }
    if (attempt === 49) throw new Error("Subpath preview did not start");
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await page
    .getByText("Ready for offline breaks", { exact: true })
    .waitFor({ timeout: 30000 });
  const manifest = await page.evaluate(async () =>
    (await fetch("./manifest.webmanifest")).json(),
  );
  assert.equal(manifest.start_url, "/EyeGym/");
  assert.equal(manifest.scope, "/EyeGym/");
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page
    .getByRole("heading", { name: "Give your eyes a break." })
    .waitFor();
  assert.equal(
    await page.evaluate(async () => (await fetch("./audio/ru/focus.wav")).ok),
    true,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Repository subpath: manifest, offline reload, Russian audio and UI passed.",
  );
} finally {
  await browser?.close();
  server.kill();
}
