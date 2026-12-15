# Astrolance engineering policy

Read [Games2 policy](../AGENTS.md), the [development process](../docs/DEVELOPMENT_PROCESS.md), [expedition schedule](../docs/IMPLEMENTATION_FIRST.md), [play guide](README.md), [roadmap](ROADMAP.md), [original ideas](../docs/GAME_IDEAS.md) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

- Keep STAR_RAIL-001 focused on this cartridge and its cabinet tests. STAR_RAIL-002 is a separate polish PR after implementation merge. The owner controls release approval.
- Preserve the bounded 30 Hz flight rules and shared camera projection. Keep aiming and damage independent of frame rate, drawn pixels, audio and device type.
- Preserve neutral input after interruptions, the versioned progress key, the independent package and worker scope. Recheck both routes, optional rescues and all boss phases with ordinary inputs.
- Maintain game-owned art, score, missions, story and controls. Historical references concern the genre only. No commercial game assets or code, external services, account systems, advertising, telemetry, payments or network multiplayer.
- Consult [provenance](PROVENANCE.md) before changing dependencies. Keep upstream files unpatched and review any engine changes separately.
- Run the [qualification suite](docs/QUALIFICATION.md) and retain actual failure and recovery evidence. Keep earlier game packages unchanged. No manual publication, merge, release or tag without explicit owner authority.
