#!/usr/bin/env bash
# Pose le hook de commit du dépôt (génération à jour, anti-fuite, gitleaks).
# Claude Code : /plugin marketplace add ahmeedatm/videokit puis /plugin install videokit@videokit.
# agy, OpenCode, Codex : activer videokit à côté d'agentkit ; l'installeur d'agentkit (./install.sh de ce dépôt-là) génère la config de chaque CLI
# à partir des plugins actifs, videokit compris.
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
git -C "$ICI" config core.hooksPath .githooks
echo "hook de commit actif (.githooks)"
