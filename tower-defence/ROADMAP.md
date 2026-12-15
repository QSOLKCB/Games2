# Signal Bastion roadmap

The owner selected Signal Bastion for G2-EXPEDITION-II after [Astrolance #34](https://github.com/QSOLKCB/Games2/pull/34). The implementation follows the [accepted main revision](https://github.com/QSOLKCB/Games2/commit/03d10d6083d8baf397f0c87f4b1ffec827404135). The [tower defence concept](../docs/GAME_IDEAS.md) now spans ten islands.

| Pass | Status | Evidence and remaining gate |
| --- | --- | --- |
| TOWER_DEFENCE-001 · Implementation | Candidate for owner review | [Play guide](README.md), [donor assessment](PROVENANCE.md), [qualification](docs/QUALIFICATION.md), [implementation PR](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+TOWER_DEFENCE-001). The owner reviews the game and registry addition before merge. |
| TOWER_DEFENCE-002 · Dedicated polish | Deferred to the collection polish campaign after implementation merge | Separate PR with fresh gameplay, device, performance and offline evidence. Owner review and merge required. |
| Initial release review | Pending | Both passes merged, required CI green, deployed preview verified, limitations recorded, owner playthrough from the cabinet and explicit release approval |

## Implementation scope

Defend the lighthouse across 80 campaign waves or play Endless on an unlocked island. The ten maps combine multiple ground gates, an air route, five environmental rules and three difficulty settings. Six tower families share a brass budget. Upgrades, priorities, sales and route changes work between waves and in combat. Original Canvas sprites, synthesized stereo music and local campaign progress ship with the game.

## Dedicated polish

- Observe first-time players at Sunwake Bay. Review the cost of changing a build, relay placement, late-game boss health, medic clusters, difficulty differences and the Endless curve.
- Check finger occlusion, controller navigation, keyboard focus, text alternatives, target indicators and reduced motion on real devices. Refine terrain, animation, tower silhouettes, sound levels and music transitions after observation.
- Measure route previews, first audio generation, frame pacing and memory during long, crowded battles on target hardware. Record device details and limitations.
- Repeat campaign, interruption, restart, storage recovery and deterministic replay checks. Rebuild the full cabinet, compare earlier package identities, retest offline installation and verify the deployed preview after the approved merge.

[Repository roadmap](../ROADMAP.md) · [Implementation-first policy](../docs/IMPLEMENTATION_FIRST.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md)
