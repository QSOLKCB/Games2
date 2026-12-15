# Forge Frontier · Sunworks

The [Games2 development process](../docs/DEVELOPMENT_PROCESS.md) keeps implementation, polish and owner release review separate. This is the second game of Expedition Omega Batch V. Its original [voxel sandbox concept](../docs/GAME_IDEAS.md) remains preserved.

| Pass | Identifier | Status and evidence |
| --- | --- | --- |
| Implementation | VOXEL_SANDBOX-001 | [Implementation candidate](https://github.com/QSOLKCB/Games2/pull/47) · [guide](README.md), [qualification](docs/QUALIFICATION.md) and [source review](PROVENANCE.md) |
| Polish | VOXEL_SANDBOX-002 | Deferred until the implementation merges and the collection campaign starts. Requires a separate PR and owner review. |
| Release review | Initial release | Pending both merges, green CI, working deployed preview, documented limitations, cabinet playtest and explicit owner approval. |

## Implementation contract

- Ten different power networks across seeded voxel islands. Charge limits work. A complete powered network with all required materials clears the chart.
- A creative mode for building, excavation and local world editing. Three independent slots, bounded exports and validated imports keep creative changes separate from campaign progress.
- Scoped offline package, original local art and audio, no multiplayer, external service or monetisation. See the [donor assessment](PROVENANCE.md) for terrain, cuboid-stream, creator-interop and world-vis.
- The world holds at most 3,072 cells. Simulation runs at 20 Hz. Input cancellation, invalid imports, device disconnection, full storage, dense worlds, campaign replay and real browser play have [automated checks](docs/QUALIFICATION.md).

## Later review

A dedicated polish pass should observe first-time players routing the unmarked links, assess colour and shape readability at small sizes, check touch target spacing and physical controllers, tune cues by ear and profile frame times on real devices. Review creative backups and guidance with owners. Recheck all progression, negative imports, packaging, offline installs, cabinet upgrades and deployment after any change.

[Agent rules](AGENTS.md) · [Portfolio](../ROADMAP.md)
