#!/usr/bin/env bash
# Toutes les suites de videokit : génération à jour, bats (structure, anti-fuite, chemins cités), tests des scripts.
set -u
cd "$(dirname "$0")/.." || exit 1
# Un test ne doit envoyer aucune statistique d'usage, ni écrire dans la vraie bibliothèque ~/.media.
export HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_MEDIA_HOME_REQUIRED=1 PYTHONDONTWRITEBYTECODE=1
SKILL=.rulesync/skills/video
code=0
python3 tools/generer.py --check || code=1
bats tests/*.bats || code=1
python3 "$SKILL/medias/audio/scripts/lib/gemini-auth_test.py" || code=1
find "$SKILL" -name '*.test.mjs' -print0 | xargs -0 node --test --test-reporter=dot || code=1
[ "$code" -eq 0 ] && echo "tout est vert"
exit "$code"
