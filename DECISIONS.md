# Décisions

- Origine (2026-12-14) : la skill `video` a son propre dépôt, parti d'un premier commit.
- Source : skills HyperFrames (heygen-com/hyperframes, Apache-2.0), fusionnées en une porte et traduites (NOTICE).
- Anti-fuite : `media-fetch.mjs` liste les plages IP privées qu'il refuse (garde anti-SSRF) ; exception déclarée dans
  `tests/anti-fuite.allow`.
- Renommage en videokit (2026-12-15) : dépôt `ahmeedatm/videokit`, marketplace et plugin `videokit` (id `videokit@videokit`), préfixe `videokit:`, chemin stable `~/.local/share/videokit`. `tugna` reste le nom de code.
