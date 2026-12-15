#!/usr/bin/env bash
# Toutes les suites de videokit : génération à jour, bats (structure, anti-fuite).
set -u
cd "$(dirname "$0")/.."
code=0
python3 tools/generer.py --check || code=1
bats tests/*.bats || code=1
exit $code
