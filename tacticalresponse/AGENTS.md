# Entry Protocol — engineering policy

Read the [Games2 policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md),
[portfolio schedule](../docs/IMPLEMENTATION_FIRST.md), [local roadmap](ROADMAP.md),
[ideas catalogue](../docs/GAME_IDEAS.md) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

- Keep TACTICALRESPONSE-001 focused on this original single-player theatre campaign and its cabinet integration. Qualify standalone gameplay and offline installation before registration. Preserve every previous package.
- Keep [source pins and notices](PROVENANCE.md) immutable. No upstream edits, third-party runtime packages, third-party assets, commercial replicas, ads, accounts, remote calls or telemetry.
- Preserve the 20 Hz step, bounded catch-up, input cancellation, controller neutral latch and stable touch layout. Share the camera projection and wall traversal between stage lighting and art. Companion paths and the chorus use simulation ticks. Keep the cast and crew fictional.
- Run the [package checks](README.md#reproduce), navigation, occlusion, recovery and timing tests. Replay [ordinary inputs](../tests/entry-plan.mjs) with travel, chorus and focus enabled. Test the whole cabinet after integration.
- TACTICALRESPONSE-002 is a separate polish PR after implementation merge. The owner decides on release after both reviewed passes and deployed gameplay.
