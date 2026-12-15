# Void Circuit engineering policy

Read the [Games2 rules](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md), [implementation schedule](../docs/IMPLEMENTATION_FIRST.md), [game guide](README.md), [roadmap](ROADMAP.md), [preserved ideas](../docs/GAME_IDEAS.md) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

- Keep SPACE_ARENA-001 focused on Void Circuit. Reserve SPACE_ARENA-002 for the Grand Polish Campaign. Release needs explicit owner approval.
- Preserve the 30 Hz fixed simulation, bounded integer movement, separate presentation, input cancellation, scoped offline worker and versioned campaign key.
- Review [provenance](PROVENANCE.md) before changing the engine pin. Keep immutable VANILLAJS files unpatched. Engine changes need a separate review.
- Maintain original game-owned arenas, visuals and music. No commercial source or assets, runtime services, telemetry, ads, network multiplayer or paid features.
- Run the [qualification checks](docs/QUALIFICATION.md) on the actual package. Keep the ordinary-input campaign, device tests, recovery tests and earlier game identities intact.
- No manual deployment, merge, tag or release without owner authorisation.
