# Rival Circuit engineering rules

Read the [Games2 policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md), [implementation sequence](../docs/IMPLEMENTATION_FIRST.md), [local roadmap](ROADMAP.md), [player guide](README.md) and [preserved idea catalogue](../docs/GAME_IDEAS.md).

- STREET_DUEL-001 is a single-game implementation preview. Keep dedicated polish for STREET_DUEL-002 in the Grand Polish Campaign. Release requires separate owner approval.
- Keep the original couriers, rules, skyline, progression and audio in Games2. Do not import commercial identities, art, ROMs or music. Keep a complete offline cartridge with no external runtime services, telemetry, paid features or account requirements.
- Review [the source closure](PROVENANCE.md) and the pinned module contracts before changes. Never edit vendored VANILLAJS. An upstream change needs its own review and immutable pin.
- Preserve integer movement, contact ordering, bounded lifetimes and the 60 Hz simulation. Presentation and device timing cannot select winners. Use detached inspection and normal buttons for qualification routes.
- Recheck cancellation, loss, win, restart, local play, practice, offline install, save recovery and prior cartridge identities. Follow [the executed qualification](docs/QUALIFICATION.md). Preserve the existing cabinet and CI gates.
- Update the [roadmap](ROADMAP.md) as evidence arrives. No merge, release, tag or deployment by the implementation agent.
