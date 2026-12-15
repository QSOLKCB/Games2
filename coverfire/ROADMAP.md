# Redoubt — roadmap

**Status:** COVERFIRE-001 playable implementation candidate; not an individual release or owner sign-off.

Games2's [development process](../docs/DEVELOPMENT_PROCESS.md) requires a focused implementation PR, a **separate** polish PR and an owner release gate. Development cannot bypass that process.

**Inspiration reference:** Cabal. The delivered title, characters, levels, art, soundtrack, code and story must be original.

## Implementation → Polish → Release Review

| Pass | Identifier | Status | Evidence gate |
| --- | --- | --- | --- |
| Implementation | COVERFIRE-001 | **Implementation candidate** | Ten missions and 63 defensive fronts, 233 machines, destructible barricades, independent aim/movement, telegraphed strikes and timed armor openings. [Evidence](PROVENANCE.md). Pin exact VANILLAJS source and module closure; test gameplay, packaging, offline browser behaviour and failure recovery |
| Polish | COVERFIRE-002 | **Blocked on implementation merge** | Controls, feel, balance, original art, sound, UI/accessibility, frame budget, regression, actual play and a separately reviewed PR |
| Release Review | Initial release | **Not eligible** | Both implementation and polish merged, green required CI, playable deployed cabinet preview, limitations documented and explicit owner approval |

## Design and engineering scope

An original cover-first gallery action game: a lateral mobile defence unit protecting industrial outposts against fictional rogue machines.

Pinned VANILLAJS **time, motion2d, combat2d** leaf modules for fixed ticks, bounded movement/aim and closed point contact. Game-owned barricade durability, strike warnings, armor, scoring and fronts. Projection, sensing and weapon-feel modules were not needed for this screen-space game. See [provenance](PROVENANCE.md).
Asset generation may use CAD/Creator-Interop, but independent game worlds must
remain owned by Games2; there is no runtime server or CDN requirement.

## Acceptance and exclusions

- Original, self-contained offline gameplay with a meaningful win/loss/restart loop.
- Explicit tests for invalid state/imports, time and input cancellation, sprite/mesh
  limits and browser reload (as applicable).
- Fixed simulation ticks and clear presentation/performance budgets. Do not claim
  cross-device parity without measurement.
- No commercial game replica, recognisable copyrighted characters/sound, paid
  mechanics or network multiplayer in initial scope.
- Preserve the original ideas catalogue even if this concept changes name.
- Concept status is never silently promoted to playable/released.

[Readme](README.md) · [Monorepo policy](../AGENTS.md) · [Portfolio order](../ROADMAP.md)
