# Void Circuit roadmap

Void Circuit is the fourth and final game of G2-EXPEDITION-I. The original [catalogue](../docs/GAME_IDEAS.md) informs the genre. All ten arenas, rules, artwork and sound are original to Games2.

| Stage | Status | Evidence and gates |
| --- | --- | --- |
| SPACE_ARENA-001 · Implementation | Candidate for owner review after [Section Nine #32](https://github.com/QSOLKCB/Games2/pull/32) | [Play guide](README.md), [engine audit](PROVENANCE.md), [qualification](docs/QUALIFICATION.md), [implementation review](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+SPACE_ARENA-001) |
| SPACE_ARENA-002 · Dedicated polish | Deferred to the Grand Polish Campaign after implementation merge | Separate PR and owner review with gameplay, performance and regression evidence |
| Initial release review | Pending | Both merges, passing required CI, verified deployed preview, recorded limitations, owner cabinet playthrough and explicit release approval |

## Implementation scope

Offline inertial skirmishes, shields, collision and reflection, four rival classes, score chains, timed relays and shard recovery. Keyboard, mouse, touch and standard gamepad controls share the same 30 Hz simulation. Only campaign progress persists. Network multiplayer remains outside initial scope.

## Dedicated polish

- Observe first-time pilots, tune assist and duel pressure, and evaluate alternative controls, accessibility, legibility and pause recovery on physical devices.
- Review sprite and HUD animation, telegraphs, particle density, soundtrack variation, feedback and sound levels.
- Measure frame pacing, power use and responsiveness on hardware. Replay complete campaigns and repeat offline update, input, recovery, packaging and cabinet tests.
- Record the accepted implementation and polish revisions, preview checks and remaining limitations before requesting owner release review.

[Master roadmap](../ROADMAP.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md) · [Implementation schedule](../docs/IMPLEMENTATION_FIRST.md)
