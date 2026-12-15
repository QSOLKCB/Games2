# Astrolance roadmap

The owner selected Astrolance for G2-EXPEDITION-II after [Void Circuit #33](https://github.com/QSOLKCB/Games2/pull/33). The original [space rail concept](../docs/GAME_IDEAS.md) now covers a ten-sortie evacuation campaign.

| Pass | Status | Evidence and remaining gate |
| --- | --- | --- |
| STAR_RAIL-001 · Implementation | Candidate for owner review | [Play guide](README.md), [engine audit](PROVENANCE.md), [qualification](docs/QUALIFICATION.md), [implementation PR](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+STAR_RAIL-001). Owner reviews the registry addition and implementation. |
| STAR_RAIL-002 · Dedicated polish | Deferred to the collection polish campaign after implementation merge | Separate PR, renewed performance and gameplay checks, review and merge |
| Initial release review | Pending | Both merged passes, required CI, verified public install, documented limitations, owner playthrough from the cabinet and explicit release approval |

## Implementation scope

Three flight legs in each sortie, an automatic rail camera, two authored routes, drones, interceptors, fixed turrets, capital ships and four flagships. Timed barriers share energy with a four-tier lance. Recoverable pilots, scoring, campaign unlocks, controls, artwork and stereo music are local to the cartridge.

## Dedicated polish

- Observe first-time pilots. Review the quiet intervals after fast clears, boss exposure windows, the elite route reward, aim tolerance and touchscreen occlusion.
- Check cockpit legibility, reduced motion, motion comfort, ship animation, visual effects, sound balance, soundtrack transitions, menus and accessibility on physical devices.
- Measure first-planet rendering, initial music generation, power use and sustained frame pacing on target hardware. Revisit buffering if startup costs are noticeable.
- Repeat both routes, interruption and recovery tests, offline repair, full cabinet regression and public preview checks. Record the accepted revisions and unresolved findings before release review.

[Repository roadmap](../ROADMAP.md) · [Implementation-first policy](../docs/IMPLEMENTATION_FIRST.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md)
