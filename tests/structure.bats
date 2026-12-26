#!/usr/bin/env bats
# Structure du dépôt : plugin valide, une skill video, porte, attribution HyperFrames, rien de personnel.

REPO="$(cd "$BATS_TEST_DIRNAME/.." && pwd)"

@test "manifestes : plugin et marketplace valides, nom videokit" {
  python3 -c "import json; d=json.load(open('$REPO/claude/.claude-plugin/plugin.json')); assert d['name']=='videokit'"
  python3 -c "import json; d=json.load(open('$REPO/.claude-plugin/marketplace.json')); assert d['plugins'][0]['source']=='./claude'"
}

@test "une seule skill, video, avec ses sous-guides" {
  [ "$(ls -d $REPO/claude/skills/*/ | wc -l | tr -d ' ')" = "1" ]
  for f in SKILL.md cli.md registre.md medias.md; do [ -f "$REPO/claude/skills/video/$f" ]; done
}

@test "porte : une entrée, cible videokit:video" {
  python3 -c "import json; d=json.load(open('$REPO/claude/portes.json')); assert [e['cible'] for e in d]==['videokit:video']"
}

@test "attribution HyperFrames (Apache-2.0) dans NOTICE et le README" {
  grep -q 'heygen-com/hyperframes' "$REPO/NOTICE"
  grep -q 'NOTICE' "$REPO/README.md"
}

@test "anti-fuite : aucun détail personnel" {
  run bash "$REPO/tests/anti-fuite.sh"
  [ "$status" -eq 0 ] || { echo "$output"; false; }
}

@test "aucun renvoi vers l'ancien emplacement (asif:video)" {
  run git -C "$REPO" grep -nE 'asif:video' -- . ':!tests/structure.bats'
  [ "$status" -eq 1 ] || { echo "$output"; false; }
}

@test "guides : tout chemin cité existe dans la skill" {
  run python3 "$REPO/tests/liens.py"
  [ "$status" -eq 0 ] || { echo "$output"; false; }
}
