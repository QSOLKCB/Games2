# Apex Vista — roadmap

**Status** · Pass 1 candidate under Expedition Omega, Batch IV.

Games2's [development process](../docs/DEVELOPMENT_PROCESS.md) requires a focused implementation PR, a **separate** polish PR and an owner release gate. Development cannot bypass that process.

**Inspiration reference:** Need for Speed II. The delivered title, characters, levels, art, soundtrack, code and story must be original.

## Implementation → Polish → Release Review

| Pass | Identifier | Status | Evidence gate |
| --- | --- | --- | --- |
| Implementation | NEED4SPEED2-001 | **Candidate** | Ten scenic circuits, AI races, two camera modes, championships and personal time trials. [Engine pin and audit](PROVENANCE.md) · [Gameplay, offline packaging and recovery](docs/QUALIFICATION.md) |
| Polish | NEED4SPEED2-002 | **Blocked on implementation merge** | Controls, feel, balance, original art, sound, UI/accessibility, frame budget, regression, actual play and a separately reviewed PR |
| Release Review | Initial release | **Not eligible** | Both implementation and polish merged, green required CI, playable deployed cabinet preview, limitations documented and explicit owner approval |

## Design and engineering scope

An original scenic arcade road racer with responsive handling and high visual readability.

Seven unmodified VANILLAJS v3.1.0 modules supply timing, math, road dynamics,
scenic sampling, terrain and two audio engines. Games2 owns the courses,
opponents, camera projection, artwork, scoring, replay and music. Four cars
share a bounded 60 Hz model on banked, closed circuits. Time trials replay a
validated input history for up to 7,200 ticks. See the [player guide](README.md).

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
