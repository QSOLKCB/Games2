# Rift Blast — engineering policy

Read the [Games2 policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md),
[portfolio schedule](../docs/IMPLEMENTATION_FIRST.md), [local roadmap](ROADMAP.md),
[ideas catalogue](../docs/GAME_IDEAS.md) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

- Keep BOOMER-001 focused on this original single-player fantasy campaign and its cabinet integration. Qualify standalone gameplay and offline installation before registration. Preserve every previous package.
- Keep [source pins and notices](PROVENANCE.md) immutable. No upstream edits, third-party runtime packages, third-party assets, commercial replicas, ads, accounts, remote calls or telemetry.
- Preserve the 20 Hz step, bounded catch-up, input cancellation, controller neutral latch and stable touch layout. Share the camera projection and wall traversal between spells and art. Keep movement, lava, orb contact, phase changes and enemy navigation on simulation ticks. Refresh the hound field on a player cell change or vault opening.
- Run the [package checks](README.md#reproduce), navigation, occlusion, recovery and timing tests. Replay [ordinary inputs](../tests/rift-plan.mjs) through the full campaign with and without secrets. Test the whole cabinet after integration.
- BOOMER-002 is a separate polish PR after implementation merge. The owner decides on release after both reviewed passes and deployed gameplay.
