# Rival Circuit roadmap

[STREET_DUEL-001](README.md) · Batch I, second game · Technical arcade fighting

| Pass | Status | Evidence and remaining gate |
| --- | --- | --- |
| STREET_DUEL-001 · Implementation | Playable candidate for owner review | [Executed checks and screenshots](docs/QUALIFICATION.md), [replay evidence](docs/evidence.json), [provenance](PROVENANCE.md). One focused implementation PR, hosted checks and owner merge required. |
| STREET_DUEL-002 · Polish | Deferred to the Grand Polish Campaign | After implementation merge, separate PR and owner review. Study human matchup balance, input timing, graphics, sound, accessibility, small displays and frame budget on physical devices. Repeat package, gameplay and offline checks. |
| Initial release review | Not eligible | Both passes merged, required CI green, deployed preview verified, limitations documented and explicit owner play and release approval through the cabinet. |

The implementation uses ten original couriers, ten court rulesets, directional melee, aerial steering, ring clashes and returns, scaled links and charge management. Arcade, two-seat versus and frame-step practice run locally. The historical catalogue supplies genre context only. No network multiplayer or paid features are in scope.

[Repository policy](../AGENTS.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md) · [Expedition order](../docs/IMPLEMENTATION_FIRST.md)
