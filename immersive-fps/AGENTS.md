# Chime Deep — engineering policy

Read the [Games2 policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md),
[portfolio schedule](../docs/IMPLEMENTATION_FIRST.md), [local roadmap](ROADMAP.md),
[ideas catalogue](../docs/GAME_IDEAS.md) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

- Keep IMMERSIVE_FPS-001 focused on this original industrial station and its cabinet integration. Preserve existing cartridge identities. Registration follows working standalone offline qualification.
- Preserve the [engine pin and notices](PROVENANCE.md). No upstream edits, third-party runtime packages, copied commercial material, accounts, remote assets or telemetry.
- Keep position and facing discrete, with a bounded fixed clock. Presentation, device and audio time cannot advance a beat. Preserve the charged lanes, the last-beat settlement order, the versioned bookmark reader and explicit input cancellation.
- Recheck reachability from every reachable puzzle state whenever a deck changes. Replay actual commands with hazards enabled. Run [packaged tests](README.md#reproduce) and verify the cabinet.
- IMMERSIVE_FPS-002 requires a separate PR and review. Owner approval of this preview or its deployment cannot authorise a release.
