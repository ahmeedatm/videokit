#!/usr/bin/env bash
# Pose le hook de commit du dépôt (génération à jour, anti-fuite, gitleaks).
# Claude Code : /plugin marketplace add ahmeedatm/tugna puis /plugin install tugna@tugna.
# agy, OpenCode, Codex : activer tugna à côté d'asif ; l'installeur d'asif (./install.sh de ce dépôt-là) génère la config de chaque CLI
# à partir des plugins actifs, tugna compris.
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
git -C "$ICI" config core.hooksPath .githooks
echo "hook de commit actif (.githooks)"
