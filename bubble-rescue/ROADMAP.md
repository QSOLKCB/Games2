# Cloudbound Rescue — roadmap

**Status:** BUBBLE_RESCUE-001 playable implementation candidate; not an individual release or owner sign-off.

Games2's [development process](../docs/DEVELOPMENT_PROCESS.md) requires a focused implementation PR, a **separate** polish PR and an owner release gate. Development cannot bypass that process.

**Inspiration reference:** Snow Brothers / Bubble Bobble. The delivered title, characters, levels, art, soundtrack, code and story must be original.

## Implementation → Polish → Release Review

| Pass | Identifier | Status | Evidence gate |
| --- | --- | --- | --- |
| Implementation | BUBBLE_RESCUE-001 | **Implementation candidate** | Ten missions with 72 authored roosts, 263 creatures, temporary capsules, carrying, safe release, score and progression. [Evidence](PROVENANCE.md). Pin exact VANILLAJS source and module closure; test gameplay, packaging, offline browser behaviour and failure recovery |
| Polish | BUBBLE_RESCUE-002 | **Blocked on implementation merge** | Controls, feel, balance, original art, sound, UI/accessibility, frame budget, regression, actual play and a separately reviewed PR |
| Release Review | Initial release | **Not eligible** | Both implementation and polish merged, green required CI, playable deployed cabinet preview, limitations documented and explicit owner approval |

## Design and engineering scope

An original whimsical single-screen trapping platform game with original creatures and movement.

Pinned VANILLAJS **time, motion2d, combat2d** leaf modules; reviewed motor and swept-contact helper. Game-owned one-way deck contacts, capsule/carry and rescue rules. See [provenance](PROVENANCE.md).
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
