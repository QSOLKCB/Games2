# Frontline Works roadmap

Frontline Works closes Batch II of the Cartridge Expedition. The implementation follows [Stellar Command #36](https://github.com/QSOLKCB/Games2/pull/36) at [accepted main](https://github.com/QSOLKCB/Games2/commit/50cea41f22cf1f9fabb88573dab29a5ce1dd643a), tree `b8a83537d4c4cf83e1303b321bae06376db014d3`. The [original combined-arms concept](../docs/GAME_IDEAS.md) became a campaign to reopen the rail network of the Copper March.

| Pass | Status | Evidence and remaining gate |
| --- | --- | --- |
| COMBINED_ARMS_RTS-001 · Implementation | Candidate under G2-EXPEDITION-OMEGA | [Play guide](README.md), [donor assessment](PROVENANCE.md), [qualification](docs/QUALIFICATION.md), [implementation PR](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+COMBINED_ARMS_RTS-001). The conditional implementation merge gate below applies. |
| COMBINED_ARMS_RTS-002 · Dedicated polish | Deferred to the collection campaign after implementation merge | Separate PR with renewed tests, gameplay evidence, accessibility and performance review, owner review and merge |
| Initial release review | Pending owner approval | Both passes merged, required CI green, deployed preview verified, limitations documented, owner playthrough via the cabinet and explicit release approval |

## Implementation

Run the blue Works through ten districts with four kinds of shift order. Build from mobile Rigs, control power demand, transport ore, roll steel and recover material from wrecks. Coordinate seven unit types with field service and forward Depots. Skirmish offers three starting formations, three stock levels and three rival policies. The [districts](src/maps.js), [pixel art](src/art.js), [cabinet artwork](../cabinet/assets/combined-arms-rts.svg) and [industrial score](src/sound.js) belong to Games2.

The owner's Omega authority covers the implementation merge only when the PR contains this game and its integration, required verification and actual packaged play pass, offline installation and package identities are checked, and prior cartridges retain their identities. Record the evidence and limitations, resolve substantive review findings and recheck approvals, protections, mergeability against current main and CI for the exact head. Merge only that verified head. Then verify the accepted main commit and tree, main CI, automatic Pages deployment and deployed preview. Dedicated polish, tags and release remain separate.

## Collection polish

- Observe first shifts and later campaigns. Check how quickly players understand loading, the power queue, station control and keeping a Depot active. Review each AI policy and the pacing of close shift deadlines.
- Test selection in crowded crossings, route and cargo indicators, visibility, touch accuracy and controller navigation. Improve cues beyond colour and address the map's reliance on vision.
- Tune effects, animation, the score and service alerts. Measure large formations, obstacle edits, sustained drawing, sound startup and memory on named devices.
- Repeat resource accounting, command replay, defeat, restart, focus recovery and offline installation checks. Verify campaign unlocks, previous package identities and the deployed preview.

[Engineering policy](AGENTS.md) · [Repository roadmap](../ROADMAP.md) · [Implementation schedule](../docs/IMPLEMENTATION_FIRST.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md)
