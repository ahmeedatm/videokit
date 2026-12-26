import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

// Agents install skills by symlinking the skills dir, so each script must still run its CLI.
test("skill CLIs run when invoked through a symlinked skills dir", () => {
  const dir = mkdtempSync(join(tmpdir(), "skills-link-"));
  try {
    symlinkSync(SKILL, join(dir, "video"), "dir");
    for (const [name, wrong, usage] of [
      ["heygen-voice.mjs", "not-a-command", /^usage: heygen-voice\.mjs clone\|delete\|list/],
      ["carve.mjs", "--not-a-flag", /^unknown flag: --not-a-flag\n\ncarve\.mjs --comp /],
    ]) {
      const script = join(dir, "video/medias/audio/scripts", name);
      const run = spawnSync(process.execPath, [script, wrong], { encoding: "utf8" });
      assert.notEqual(run.status, 0, `${name} exited ${run.status} without running its CLI`);
      assert.match(run.stderr, usage, name);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function skillScripts(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : skillScripts(path);
    return /\.(mjs|js)$/.test(entry.name) && !/\.test\.mjs$/.test(entry.name) ? [path] : [];
  });
}

test("skill scripts detect their CLI entry through lib/main-module.mjs only", () => {
  const handRolled = skillScripts(SKILL).filter(
    (path) =>
      !path.endsWith("main-module.mjs") && readFileSync(path, "utf8").includes("process.argv[1]"),
  );
  assert.deepEqual(
    handRolled.map((path) => relative(SKILL, path)),
    [],
  );
});
