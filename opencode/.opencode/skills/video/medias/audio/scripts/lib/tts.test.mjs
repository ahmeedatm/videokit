import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  chmodSync,
  rmSync,
  existsSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import {
  parseFfmpegDurationBanner,
  ffprobeDuration,
  synthesizeOne,
  synthesizeHeygen,
  synthResult,
  pickProvider,
  resolveVoiceId,
} from "./tts.mjs";

test("parseFfmpegDurationBanner reads ffmpeg's stderr Duration line", () => {
  const stderr = [
    "ffmpeg version 6.0",
    "Input #0, wav, from 'a.wav':",
    "  Duration: 00:00:03.42, bitrate: 705 kb/s",
    "At least one output file must be specified",
  ].join("\n");
  assert.equal(parseFfmpegDurationBanner(stderr), 3.42);
});

test("parseFfmpegDurationBanner handles an hours component", () => {
  const stderr = "  Duration: 01:02:03.50, start: 0.000000, bitrate: 128 kb/s";
  assert.equal(parseFfmpegDurationBanner(stderr), 3723.5);
});

test("parseFfmpegDurationBanner returns NaN when there is no Duration line", () => {
  assert.ok(Number.isNaN(parseFfmpegDurationBanner("ffmpeg: command not found")));
  assert.ok(Number.isNaN(parseFfmpegDurationBanner("")));
  assert.ok(Number.isNaN(parseFfmpegDurationBanner(undefined)));
});

// Regression for the actual bug: ffprobeDuration used to collapse "ffprobe
// binary is missing" (ENOENT — the "essentials"-style Windows ffmpeg build
// with no ffprobe.exe) and "file is genuinely unreadable" into the same NaN,
// giving audio.mjs no way to tell "measure differently" from "give up".
//
// Builds an isolated PATH containing only a fake `ffmpeg` stub (no `ffprobe`
// at all) so ffprobeDuration's spawnSync("ffprobe", ...) call ENOENTs for
// real, then verifies it recovers the duration via the ffmpeg fallback
// instead of returning NaN.
test("ffprobeDuration falls back to ffmpeg when the ffprobe binary itself is missing", () => {
  const dir = mkdtempSync(join(tmpdir(), "tts-ffprobe-fallback-"));
  const fakeFfmpeg = join(dir, "ffmpeg");
  writeFileSync(
    fakeFfmpeg,
    "#!/bin/sh\necho 'Duration: 00:00:02.50, start: 0.000000, bitrate: 128 kb/s' 1>&2\nexit 1\n",
  );
  chmodSync(fakeFfmpeg, 0o755);
  const originalPath = process.env.PATH;
  try {
    process.env.PATH = dir; // only the fake ffmpeg resolves; no real ffprobe on this PATH
    assert.equal(ffprobeDuration("/does/not/matter.wav"), 2.5);
  } finally {
    process.env.PATH = originalPath;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ffprobeDuration returns NaN when neither ffprobe nor ffmpeg resolve", () => {
  const dir = mkdtempSync(join(tmpdir(), "tts-no-binaries-"));
  const originalPath = process.env.PATH;
  try {
    process.env.PATH = dir; // empty directory — nothing resolves
    assert.ok(Number.isNaN(ffprobeDuration("/does/not/matter.wav")));
  } finally {
    process.env.PATH = originalPath;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("synthesizeOne(elevenlabs) creates the output dir before writing", async () => {
  const dir = mkdtempSync(join(tmpdir(), "tts-el-mkdir-"));
  const wavAbs = join(dir, "assets", "voice", "line-0.wav"); // nested, not yet created
  const savedKey = process.env.ELEVENLABS_API_KEY;
  try {
    // Unset the key so the Python side fails fast — the mkdir must run before
    // the spawn regardless, which is what this guards.
    delete process.env.ELEVENLABS_API_KEY;
    await synthesizeOne({
      provider: "elevenlabs",
      text: "hi",
      voiceId: "v",
      wavAbs,
      hyperframesDir: dir,
    });
    assert.ok(existsSync(dirname(wavAbs)), "output directory should be created");
  } finally {
    if (savedKey === undefined) delete process.env.ELEVENLABS_API_KEY;
    else process.env.ELEVENLABS_API_KEY = savedKey;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("synthesizeHeygen surfaces a thrown HTTP error (e.g. 402) instead of swallowing it", async () => {
  const res = await synthesizeHeygen(
    { text: "hi", voiceId: "v1", lang: "en", speed: 1, wavAbs: "/tmp/x.wav" },
    {
      heygenAuthHeaders: () => ({}),
      heygenJSON: async () => {
        throw new Error("HeyGen POST /voices/speech → HTTP 402\nplan_upgrade_required");
      },
    },
  );
  assert.equal(res.ok, false);
  assert.match(res.error, /402/);
  assert.match(res.error, /plan_upgrade_required/);
});

test("synthesizeHeygen surfaces a failed audio_url fetch with its status", async () => {
  const res = await synthesizeHeygen(
    { text: "hi", voiceId: "v1", lang: "en", speed: 1, wavAbs: "/tmp/x.wav" },
    {
      heygenAuthHeaders: () => ({}),
      heygenJSON: async () => ({ data: { audio_url: "http://audio.example/x" } }),
      fetch: async () => ({ ok: false, status: 403 }),
    },
  );
  assert.equal(res.ok, false);
  assert.match(res.error, /HTTP 403/);
});

test("synthesizeHeygen reports a missing audio_url", async () => {
  const res = await synthesizeHeygen(
    { text: "hi", voiceId: "v1", lang: "en", speed: 1, wavAbs: "/tmp/x.wav" },
    { heygenAuthHeaders: () => ({}), heygenJSON: async () => ({}) },
  );
  assert.equal(res.ok, false);
  assert.match(res.error, /no audio_url/);
});

test("synthesizeHeygen reports wav transcode failures", async () => {
  const dir = mkdtempSync(join(tmpdir(), "hf-tts-test-"));
  try {
    const res = await synthesizeHeygen(
      { text: "hi", voiceId: "v1", lang: "en", speed: 1, wavAbs: join(dir, "voice.wav") },
      {
        heygenAuthHeaders: () => ({}),
        heygenJSON: async () => ({ data: { audio_url: "http://audio.example/x" } }),
        fetch: async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(0) }),
        transcodeToWav: () => false,
      },
    );
    assert.equal(res.ok, false);
    assert.equal(res.error, "wav transcode failed (ffmpeg)");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("synthResult names a non-zero subprocess exit", () => {
  const res = synthResult({ status: 2 }, "/tmp/none.wav", "kokoro (npx hyperframes tts)");
  assert.equal(res.ok, false);
  assert.match(res.error, /kokoro .* exited with status 2/);
});

// Kokoro shells out to `npx hyperframes tts`; a fake npx on PATH records the argv
// synthesizeOne really builds, so a dropped flag fails here. Windows runs npx via
// node directly, so the stub never resolves there.
async function kokoroArgv(options) {
  const dir = mkdtempSync(join(tmpdir(), "tts-kokoro-argv-"));
  const argvLog = join(dir, "argv.txt");
  writeFileSync(join(dir, "npx"), `#!/bin/sh\nprintf '%s\\n' "$@" > "${argvLog}"\n`);
  chmodSync(join(dir, "npx"), 0o755);
  const originalPath = process.env.PATH;
  try {
    process.env.PATH = dir;
    await synthesizeOne({
      provider: "kokoro",
      text: "hi",
      voiceId: "am_michael",
      wavAbs: join(dir, "line-0.wav"),
      hyperframesDir: dir,
      ...options,
    });
    return readFileSync(argvLog, "utf8").trim().split("\n");
  } finally {
    process.env.PATH = originalPath;
    rmSync(dir, { recursive: true, force: true });
  }
}

test(
  "synthesizeOne(kokoro) forwards a non-default speed to the CLI",
  { skip: process.platform === "win32" },
  async () => {
    const argv = await kokoroArgv({ speed: 0.8, lang: "es" });
    assert.deepEqual(argv.slice(-4), ["--lang", "es", "--speed", "0.8"]);
  },
);

test(
  "synthesizeOne(kokoro) leaves --speed off at the default",
  { skip: process.platform === "win32" },
  async () => {
    assert.ok(!(await kokoroArgv({})).includes("--speed"));
  },
);

test("pickProvider heygen with an unreadable credentials path says to fix that path", () => {
  const saved = ["HEYGEN_API_KEY", "HYPERFRAMES_API_KEY", "HEYGEN_CONFIG_DIR"].map((k) => [
    k,
    process.env[k],
  ]);
  const dir = mkdtempSync(join(tmpdir(), "tts-cred-"));
  try {
    delete process.env.HEYGEN_API_KEY;
    delete process.env.HYPERFRAMES_API_KEY;
    process.env.HEYGEN_CONFIG_DIR = dir;
    mkdirSync(join(dir, "credentials"));
    assert.throws(() => pickProvider("heygen"), /fix or remove that path/);
  } finally {
    for (const [k, v] of saved) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

// Serves `pages` as HeyGen's catalog, one per token, and returns resolveVoiceId plus the page tokens it asked for.
function mockCatalog(t, pages) {
  const previous = process.env.HEYGEN_API_KEY;
  process.env.HEYGEN_API_KEY = "test";
  t.after(() => {
    if (previous === undefined) delete process.env.HEYGEN_API_KEY;
    else process.env.HEYGEN_API_KEY = previous;
  });
  const tokens = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const token = new URL(url).searchParams.get("token");
    tokens.push(token);
    const index = token ? Number(token) : 0;
    const more = index + 1 < pages.length;
    return Response.json({
      data: pages[index].map(([voice_id, language]) => ({ voice_id, language })),
      has_more: more,
      next_token: more ? String(index + 1) : null,
    });
  });
  return { tokens, pick: (lang) => resolveVoiceId({ provider: "heygen", lang }) };
}

const MARCIA = "05f19352e8f74b0392a8f411eba40de1";

for (const [catalog, english, french] of [
  ["full names", "English", "French"],
  ["ISO codes", "en", "fr"],
  ["regional codes", "en-US", "fr-FR"],
  ["names with a region", "English (US)", "FRENCH (Canada)"],
  ["names with a bare region", "English US", "French - France"],
]) {
  test(`a HeyGen line gets a voice of its language from a catalog of ${catalog}`, async (t) => {
    const { pick } = mockCatalog(t, [
      [
        ["none", null],
        ["fy-1", "Western Frisian"],
        ["en-1", english],
        ["fr-1", french],
      ],
    ]);
    for (const lang of ["fr", "FR", "fr-FR", "fr_CA", "French", " french "])
      assert.equal(await pick(lang), "fr-1", lang);
    // No Japanese voice anywhere: the English one.
    assert.equal(await pick("ja"), "en-1");
  });
}

test("every way to ask HeyGen for English gives the pinned voice without reading the catalog", async (t) => {
  const { pick, tokens } = mockCatalog(t, [[["en-1", "English"]]]);
  for (const lang of [undefined, "en", "en-US", "English", "english"])
    assert.equal(await pick(lang), MARCIA, lang);
  assert.deepEqual(tokens, []);
});

test("a HeyGen language found only on page 2 is picked, and later pages are not read", async (t) => {
  const { pick, tokens } = mockCatalog(t, [
    [["en-1", "English"]],
    [["fr-1", "French"]],
    [["fr-2", "French"]],
  ]);
  assert.equal(await pick("fr"), "fr-1");
  assert.deepEqual(tokens, [null, "1"]);
});

test("a HeyGen language on no page falls back to English, else to the first voice", async (t) => {
  const { pick, tokens } = mockCatalog(t, [[["de-1", "German"]], [["en-1", "en"]]]);
  assert.equal(await pick("ja"), "en-1");
  assert.deepEqual(tokens, [null, "1"]);
  assert.equal(await mockCatalog(t, [[["de-1", "German"]], []]).pick("ja"), "de-1");
  await assert.rejects(mockCatalog(t, [[]]).pick("ja"), /pass --voice/);
});
