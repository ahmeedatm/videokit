#!/usr/bin/env bash
# SessionStart : ~/.local/share/videokit -> racine de ce plugin (lu par les appelants hors Claude Code et par agentkit, qui y
# trouve portes.json).
RACINE="$(cd "$(dirname "$0")/.." && pwd)"
STABLE="$HOME/.local/share/videokit"
[ "$(readlink "$STABLE" 2>/dev/null)" = "$RACINE" ] && exit 0
mkdir -p "$HOME/.local/share" && rm -rf "$STABLE" && ln -s "$RACINE" "$STABLE"
exit 0
