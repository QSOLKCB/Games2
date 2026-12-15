# Deepwatch Bridge — roadmap

**Status** · Pass 1 candidate under Expedition Omega, Batch IV.

Games2's [development process](../docs/DEVELOPMENT_PROCESS.md) requires a focused implementation PR, a **separate** polish PR and an owner release gate. Development cannot bypass that process.

**Inspiration reference:** Star Trek: Bridge Commander. The delivered title, characters, levels, art, soundtrack, code and story must be original.

## Implementation → Polish → Release Review

| Pass | Identifier | Status | Evidence gate |
| --- | --- | --- | --- |
| Implementation | BRIDGE_COMMAND-001 | **Candidate** | Ten sectors with crew orders, power, navigation, exploration, combat, damage and debrief. [Source audit](PROVENANCE.md) · [Verification and recovery](docs/QUALIFICATION.md) |
| Polish | BRIDGE_COMMAND-002 | **Blocked on implementation merge** | Controls, feel, balance, original art, sound, UI/accessibility, frame budget, regression, actual play and a separately reviewed PR |
| Release Review | Initial release | **Not eligible** | Both implementation and polish merged, green required CI, playable deployed cabinet preview, limitations documented and explicit owner approval |

## Design and engineering scope

An original space-vessel command simulation with stations and crew orders.

Four stations share a fixed eight-cell reactor. The rescue ship follows
plotted courses and orbiting rendezvous points through ten sectors. Each
sector combines navigation, science, salvage or escort tasks and a crossing.
The 20 Hz simulation uses unmodified VANILLAJS time, math, orbital-physics
and chip-audio modules. The [guide](README.md) covers command and progress.

The separate polish pass should assess the legibility of crowded charts,
timing on the final two watches, station feedback, gamepad layouts, physical
audio, accessibility and rendering on representative devices. Repeat the
existing recovery, campaign and cabinet checks after any change.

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
