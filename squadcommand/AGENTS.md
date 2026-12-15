# Section Nine engineering rules

Read the [Games2 policy](../AGENTS.md), [development process](../docs/DEVELOPMENT_PROCESS.md), [implementation schedule](../docs/IMPLEMENTATION_FIRST.md), [player guide](README.md), [local roadmap](ROADMAP.md), [preserved ideas](../docs/GAME_IDEAS.md) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

- SQUADCOMMAND-001 is one original game. Keep SQUADCOMMAND-002 for the Grand Polish Campaign and release for a separate owner decision.
- Keep the independent crew, integer movement, mission rules, 30 Hz simulation and progression in Games2. Preserve bounded path searches, order validation, gesture cancellation, the scoped worker and existing progress keys.
- Review [provenance](PROVENANCE.md) and the pinned contracts before adopting changes. Never patch a vendored module in place. Upstream development requires separate review and a new immutable pin.
- No commercial identities, copied levels, ripped art, recordings, network services, analytics or paid features.
- Requalify the campaign using ordinary orders. Check real packaged input, restart, loss, persistence, offline operation and all accepted package identities. Maintain [the qualification record](docs/QUALIFICATION.md) and the [three-stage roadmap](ROADMAP.md).
- Do not merge, tag, deploy or release on the owner's behalf.
