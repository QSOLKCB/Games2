# Scenario Foundry engineering policy

Read the [repository policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md),
[implementation schedule](../docs/IMPLEMENTATION_FIRST.md), [ideas](../docs/GAME_IDEAS.md),
[donors](../docs/DONOR_CATALOGUE.md), [game guide](README.md) and [roadmap](ROADMAP.md).

- Keep SCENARIO_FOUNDRY-001 focused on this original game and necessary cabinet integration. Apply the owner's Omega conditions on the exact candidate and verify main and automatic Pages before advancing. Keep -002 and release review separate.
- Keep scenarios declarative and bounded. Validate an entire design before installing, playing, saving or exporting. Never run imported code. Preserve campaign progress independently of custom play.
- Use fixed command ticks and deterministic turn order. Keep presentation, audio and device clocks outside replay state. Exercise ordinary input in the packaged browser, including pause, cancellation, disconnect, restart, editor, offline and storage failures.
- Preserve [immutable source records](PROVENANCE.md), notices, scope and licence. No upstream edits, unqualified labs, remote runtime dependencies, copied commercial material, accounts, advertising or paid features. Verify the standalone game before registration and compare every retained package. No manual deployment.
