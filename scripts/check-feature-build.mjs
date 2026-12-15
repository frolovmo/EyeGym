import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const directory = process.argv[2] || "dist";
const config = JSON.parse(readFileSync("config/features.json", "utf8"));
const manifest = JSON.parse(
  readFileSync(join(directory, "feature-manifest.json"), "utf8"),
);
assert.deepEqual(
  manifest,
  config,
  "Build does not match the active feature properties. Rebuild first.",
);
const bundle = readdirSync(join(directory, "assets"))
  .filter((name) => name.endsWith(".js"))
  .map((name) => readFileSync(join(directory, "assets", name), "utf8"))
  .join("\n");
const sw = readFileSync(join(directory, "sw.js"), "utf8");
const english = JSON.parse(readFileSync("src/i18n/en.json", "utf8"));
for (const [id, enabled] of Object.entries(config.exercises)) {
  for (const language of ["en", "ru"]) {
    const relative = `audio/${language}/${id}.wav`;
    assert.equal(
      existsSync(join(directory, relative)),
      enabled,
      `${relative}: unexpected packaged availability`,
    );
    assert.equal(
      sw.includes(relative),
      enabled,
      `${relative}: unexpected service-worker cache availability`,
    );
  }
  if (!enabled) {
    assert.equal(
      bundle.includes(english.e[id].name),
      false,
      `Disabled label is bundled: ${id}`,
    );
    assert.equal(
      bundle.includes(english.e[id].instructions.slice(0, 45)),
      false,
      `Disabled instructions are bundled: ${id}`,
    );
  }
}
for (const [id, enabled] of Object.entries(config.programs))
  if (!enabled)
    assert.equal(
      bundle.includes(english.program[id]),
      false,
      `Disabled preset label is bundled: ${id}`,
    );
console.log(
  `Feature artifact check passed: ${config.distribution}, ${Object.values(config.exercises).filter(Boolean).length} exercises.`,
);
