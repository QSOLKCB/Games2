# Circuit Critters — agent rules

Read and follow [Games2/AGENTS.md](../AGENTS.md), [the Games2 development process](../docs/DEVELOPMENT_PROCESS.md), [this game's roadmap](ROADMAP.md) and [the entire preserved ideas catalogue](../docs/GAME_IDEAS.md).

- Pass 1 is in progress under KART_RACER-001. Keep all three review gates visible in the [roadmap](ROADMAP.md).
- Implement only this original game in its first implementation PR. Its polish requires a separate PR and owner review.
- Do not import trademarked names, ripped sprites, ROMs, maps, music or commercial source. The reference `Mario Kart` is conceptual.
- Use audited, immutable VANILLAJS source at an explicitly recorded commit. Keep game rules, level art, player state and progression in Games2.
- No CDN, runtime network dependencies, telemetry, accounts, payments, advertising or pay-to-win.
- Explicit fixed-step simulation and input/focus cancellation. Test true gameplay, full offline build and real browser start/restart.
- Avoid modifying the cabinet allowlist until the game has a runnable, verified package. Publishing and merging require owner authorization.

**Owner priority:** Expedition Omega, Batch IV. Only implementation is in scope.
