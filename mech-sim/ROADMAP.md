# Titan Relay — roadmap

**Status** · Pass 1 candidate under Expedition Omega, Batch V.

Games2's [development process](../docs/DEVELOPMENT_PROCESS.md) requires a focused implementation PR, a **separate** polish PR and an owner release gate. Development cannot bypass that process.

**Inspiration reference:** MechWarrior. The delivered title, characters, levels, art, soundtrack, code and story must be original.

## Implementation → Polish → Release Review

| Pass | Identifier | Status | Evidence gate |
| --- | --- | --- | --- |
| Implementation | MECH_SIM-001 | **Candidate** | Ten missions with cockpit control, gait, modular frames, heat, energy, damage zones and extraction. [Immutable module audit](PROVENANCE.md) · [Verification and recovery](docs/QUALIFICATION.md) |
| Polish | MECH_SIM-002 | **Blocked on implementation merge** | Controls, feel, balance, original art, sound, UI/accessibility, frame budget, regression, actual play and a separately reviewed PR |
| Release Review | Initial release | **Not eligible** | Both implementation and polish merged, green required CI, playable deployed cabinet preview, limitations documented and explicit owner approval |

## Design and engineering scope

An original vehicle-scale mech combat simulation with heat and damage zones.

Delta, Kite and Mesa use independent leg and torso control. Ten coastal
districts combine relay links, rescues, guarded cores and extraction. A
fixed 20 Hz simulation owns heat, charge, damage, contacts, navigation
and movement. The chart and cockpit read the same data. See the [pilot
guide](README.md) for loadouts and controls.

The separate polish pass should assess the legibility of the dashboard,
cab and leg coordination, close passes, light frame balance, physical
controls, audio, accessibility and performance on representative devices.
Repeat deployment, recovery and cabinet checks after changes.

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
