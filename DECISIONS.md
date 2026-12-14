# Décisions

- Origine (2026-12-14) : la skill `video` sort de tafat, qui se recentre sur la boucle design. Reprise de l'archive
  d'avant la purge de tafat ; le dépôt part d'un premier commit.
- Source : skills HyperFrames (heygen-com/hyperframes, Apache-2.0), fusionnées en une porte et traduites (NOTICE).
- Anti-fuite : `media-fetch.mjs` liste les plages IP privées qu'il refuse (garde anti-SSRF) ; exception déclarée dans
  `tests/anti-fuite.allow`.
