# Solstice Wing — roadmap

**Status** · Pass 1 candidate under Expedition Omega, Batch IV.

Games2's [development process](../docs/DEVELOPMENT_PROCESS.md) requires a focused implementation PR, a **separate** polish PR and an owner release gate. Development cannot bypass that process.

**Inspiration reference:** Wing Commander IV / Prophecy. The delivered title, characters, levels, art, soundtrack, code and story must be original.

## Implementation → Polish → Release Review

| Pass | Identifier | Status | Evidence gate |
| --- | --- | --- | --- |
| Implementation | WING_SQUADRON-001 | **Candidate** | Ten missions, free flight, wing orders, escorts, capital ships and branching encounters at a fixed tick rate. [Immutable module audit](PROVENANCE.md) · [Verification and recovery](docs/QUALIFICATION.md) |
| Polish | WING_SQUADRON-002 | **Blocked on implementation merge** | Controls, feel, balance, original art, sound, UI/accessibility, frame budget, regression, actual play and a separately reviewed PR |
| Release Review | Initial release | **Not eligible** | Both implementation and polish merged, green required CI, playable deployed cabinet preview, limitations documented and explicit owner approval |

## Design and engineering scope

An original cinematic space fighter campaign with simulation independent from cutscene FPS.

The player can enter both routes of ten sorties with the same flight
controls. A fixed 30 Hz simulation owns flight, enemy formations, escort
orders, damage and gate crossings. Planets, sector skies, cockpit, music
and mesh projection follow independently. See the [pilot guide](README.md).

The separate polish pass should assess physical controllers, audio, aiming
comfort, small-screen readability, close passes, thermal recovery and timing
on the last two crossings. Repeat both campaign routes and installation
recovery after any change.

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
