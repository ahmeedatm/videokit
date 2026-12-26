<div align="center">

<img src=".github/icon.svg" alt="videokit logo" width="96">

# videokit

**HTML video for coding agents.**
Compose scenes in HTML, add media, voice and music, render deterministic MP4s, for **Claude Code**,
**Antigravity (agy)**, **OpenCode** and **Codex**.

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-D97757)

</div>

---

Coding agents are good at HTML and bad at timelines. videokit gives them one skill, `video`, built on
[HyperFrames](https://github.com/heygen-com/hyperframes): every scene is an HTML page driven by a paused timeline, so a
render is frame-exact and repeatable, and the person edits the same files in the preview.

```
1 COMPOSE ────► 2 MEDIA ───────► 3 CHECK ─────────► 4 RENDER
index.html      music, voice,    frames sampled,     MP4, local
one scene per   images, icons,   layout and timing   or cloud
file            captions         checked
```

## What is inside

| Part | Content |
|---|---|
| Skill `video` | the entry point and three sub-guides: `cli.md` (create, check, preview, render, publish), `registre.md` (effects, transitions, caption styles, charts, maps), `medias.md` (music, sound effects, images, icons, voice, transcription, background removal, color grading, mixing) |
| Assets | frame presets, caption skins, LUT catalog (looks resolved on demand, no `.cube` bodies committed) |
| Scripts | media fetching with a guard against private network addresses, timing and layout checks |

## Install

### Claude Code

```
/plugin marketplace add ahmeedatm/videokit
/plugin install videokit@videokit
```

### Other CLIs

The generated outputs (`agy/`, `opencode/`, `codex/`) can be used directly; `rapport-generation.md` lists what each
CLI cannot receive. videokit is a companion of [agentkit](https://github.com/ahmeedatm/agentkit).

## Development

```
./install.sh                          # enables the commit hook
$EDITOR .rulesync/...                 # never edit the generated folders
python3 tools/generer.py && git add -A && git commit
tests/run.sh                          # generation up to date, structure, anti-leak, script tests (needs bats, rulesync, node; ffmpeg or its tests are skipped)
```

## A note on language

The prompts are written in French; the agents work in any language. English translations are welcome.

## License

[Apache-2.0](LICENSE) © Ahmed Atmane. The `video` skill adapts the HyperFrames skills (Apache-2.0); see [NOTICE](NOTICE).
