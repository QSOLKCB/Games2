# Stellar Command roadmap

The owner selected Stellar Command for G2-EXPEDITION-II after [Signal Bastion #35](https://github.com/QSOLKCB/Games2/pull/35). The implementation starts from [accepted main](https://github.com/QSOLKCB/Games2/commit/b298db6672e4e5ceeae0f477441a3abf72e1bb74). The [original RTS concept](../docs/GAME_IDEAS.md) now spans the ten sectors of the Dawn Array.

| Pass | Status | Evidence and remaining gate |
| --- | --- | --- |
| STAR_COMMAND_RTS-001 · Implementation | Candidate for owner review | [Play guide](README.md), [donor audit](PROVENANCE.md), [qualification](docs/QUALIFICATION.md), [implementation PR](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+STAR_COMMAND_RTS-001). Owner review of the game and registry addition precedes merge. |
| STAR_COMMAND_RTS-002 · Dedicated polish | Deferred to the collection polish campaign after implementation merge | Separate PR, renewed gameplay, performance and installation checks, owner review and merge |
| Initial release review | Pending | Both passes merged, required CI green, deployed preview verified, limitations documented, owner playthrough from the cabinet and explicit release approval |

## Implementation scope

Lead Tide Union or Lumen Pact in beacon races, freight contracts, research missions and sieges. Skirmishes support up to three rivals. Each side manages finite deposits, transport, construction, production and two research tiers. The six unit types share formation orders, reconnaissance and terrain rules. The original [pixel art](src/art.js), [cabinet illustration](../cabinet/assets/star-command-rts.svg) and [ten synthesized themes](src/sound.js) belong to Games2.

## Dedicated polish

- Observe first landings and late campaigns with both doctrines. Review the opening economy, beacon pacing, technology costs, AI responses, close siege outcomes and recovery when local deposits run out.
- Test selection in crowds, path previews, fog readability, touch accuracy, controller menus, keyboard focus and non-colour cues. Review the lack of a text equivalent for the board. Tune effects, animation, music transitions and alerts on physical devices.
- Measure large formations, repeated route changes, audio startup, sustained rendering and memory on target hardware. Record the device, build and unresolved limitations.
- Repeat economy, pathfinding, replay, interruption and restart tests. Recheck campaign unlocks, offline recovery and earlier cartridge package identities. Verify the deployed preview after the approved merge.

[Repository roadmap](../ROADMAP.md) · [Implementation-first policy](../docs/IMPLEMENTATION_FIRST.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md)
