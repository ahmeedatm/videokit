#!/usr/bin/env python3
"""Refuse un guide de la skill qui renvoie vers un fichier absent. Code 0 = tout existe.

Trois formes sont vérifiées, les seules que l'agent suit telles quelles : `<SKILL_DIR>/chemin`, le lien Markdown
relatif au fichier, et le chemin cité depuis la racine de la skill (`medias/...`, `references/...`).
"""
import re
import sys
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent / ".rulesync" / "skills" / "video"
FICHIER = r"[\w./-]+\.(?:md|mjs|py|sh)\b"
RACINE = re.compile(r"(?<![\w./>-])((?:medias|references|registre|cli)/%s)" % FICHIER)
SKILL_DIR = re.compile(r"<SKILL_DIR>/(%s)" % FICHIER)
LIEN = re.compile(r"\]\(([^)#\s:]+)(?:#[^)]*)?\)")
# Chemin qui ne vaut que dans le dépôt HyperFrames d'origine
DEPOT = re.compile(r"\bskills/video/[\w./-]+")


def main():
    morts = []
    for guide in sorted(SKILL.rglob("*.md")):
        for n, ligne in enumerate(guide.read_text(encoding="utf-8").splitlines(), 1):
            cibles = [(m, SKILL / m) for m in SKILL_DIR.findall(ligne)]
            cibles += [(m, SKILL / m) for m in RACINE.findall(ligne)]
            cibles += [(m, guide.parent / m) for m in LIEN.findall(ligne)]
            absents = [m for m, chemin in cibles if not chemin.exists()] + DEPOT.findall(ligne)
            morts += ["%s:%d : %s" % (guide.relative_to(SKILL), n, m) for m in absents]
    print("\n".join(morts) if morts else "liens : tous présents")
    return 1 if morts else 0


if __name__ == "__main__":
    sys.exit(main())
