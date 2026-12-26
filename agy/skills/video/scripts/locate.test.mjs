import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("./locate.mjs", import.meta.url));
const HAS_FFMPEG =
  spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0 &&
  spawnSync("ffprobe", ["-version"], { stdio: "ignore" }).status === 0;

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "locate-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("final maps the picked strips back to the full image", () => {
  const args = ["final", "shot.png", "--region", "0,0,0.6,0.6", "--vids", "3,4", "--hids", "3,4"];
  const { box, center } = JSON.parse(execFileSync(process.execPath, [SCRIPT, ...args]));
  // Strips 3 and 4 of 6, padded by a quarter strip on each side: (2 - 0.25) / 6 to (4 + 0.25) / 6 of 0.6.
  assert.deepEqual(box, [0.175, 0.175, 0.425, 0.425]);
  assert.deepEqual(center, [0.3, 0.3]);
});

test("the image may come after the options", { skip: !HAS_FFMPEG }, (t) => {
  const dir = fixture(t);
  const image = join(dir, "shot.png");
  const out = join(dir, "check.png");
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=size=64x64", "-frames:v", "1", image]);
  const args = ["mark", "--box", "0.1,0.1,0.5,0.5", "--out", out, image];
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(out));
});

test("auto sends an image of several megabytes", (t) => {
  const image = join(fixture(t), "shot.png");
  writeFileSync(image, Buffer.alloc(3_000_000));
  // Stands in for the detector: it answers only when the whole image arrived.
  const stub = `globalThis.fetch = async (url, { body }) => {
    const sent = JSON.parse(body).contents[0].parts[0].inline_data.data.length;
    const text = JSON.stringify({ box_2d: sent === 4_000_000 ? [100, 200, 300, 400] : [0, 0, 0, 0] });
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
  };`;
  const result = spawnSync(
    process.execPath,
    ["--import", `data:text/javascript,${encodeURIComponent(stub)}`, SCRIPT, "auto", image, "logo"],
    { encoding: "utf8", env: { ...process.env, GEMINI_API_KEY: "test" } },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).box, [0.2, 0.1, 0.4, 0.3]);
});
