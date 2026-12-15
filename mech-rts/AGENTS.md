# Iron Citadel engineering policy

Read the [repository policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md), [implementation schedule](../docs/IMPLEMENTATION_FIRST.md), [ideas](../docs/GAME_IDEAS.md), [donors](../docs/DONOR_CATALOGUE.md), [game guide](README.md) and [roadmap](ROADMAP.md).

- Keep MECH_RTS-001 within the original game and necessary cabinet integration. Apply the owner's conditional Omega implementation merge gate. Recheck the exact head, reviews, protections and CI. Verify main and the automatic Pages preview before continuing. Leave MECH_RTS-002 and release review separate.
- Retain deterministic ten-tick simulation, resource accounting, assembly reservations, legal formation destinations and finite battle limits. Use the same order validator for both fleets. Protect production exits and update paths after construction or destruction.
- Keep the campaign, visuals, game rules and progression inside Games2. Preserve the [audited module closure](PROVENANCE.md), notices and licence. Do not silently modify an upstream or import an unqualified lab. No external runtime imports, tracking, paid features or copied commercial content.
- Maintain independent, scoped offline installation. Check focus, interrupts, held input, reconnect, blocked saves, pause, restart, settlement and campaign unlocks with packaged gameplay. Repeat the [qualification](docs/QUALIFICATION.md) and compare all previous cabinet packages. Record real results and limitations. No manual deployment or release.
