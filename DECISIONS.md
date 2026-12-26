# Décisions

- Origine (2026-12-14) : la skill `video` a son propre dépôt, parti d'un premier commit.
- Source : skills HyperFrames (heygen-com/hyperframes, Apache-2.0), fusionnées en une porte et traduites (NOTICE).
- Anti-fuite : `media-fetch.mjs` liste les plages IP privées qu'il refuse (garde anti-SSRF) ; exception déclarée dans
  `tests/anti-fuite.allow`.
- Renommage en videokit (2026-12-15) : dépôt `ahmeedatm/videokit`, marketplace et plugin `videokit` (id `videokit@videokit`), préfixe `videokit:`, chemin stable `~/.local/share/videokit`. `tugna` reste le nom de code.
- Retrait du nom de code (2026-12-16) : `tugna` ne figure plus ni dans le README ni dans le code. Le test `tests/structure.bats` refuse toujours les renvois vers l'ancien emplacement du skill, et l'ancien nom du pont de hooks (`asif-hook-bridge`) est devenu `agentkit-hook-bridge` dans le rapport de génération.
- Retrait des restes du dépôt HyperFrames (2026-12-26) : `plugin-cli.mjs`, `resolve.mjs` et `eval.mjs` exigeaient un plugin nommé `hyperframes` ou son dossier `packages/`, donc échouaient toujours ici. La commande est `npx hyperframes`. `tests/run.sh` lance maintenant les tests des scripts, et `tests/liens.py` refuse un guide qui cite un fichier absent.
