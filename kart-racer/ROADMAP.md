# Circuit Critters · Roadmap

[Repository policy](../AGENTS.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md) · [Implementation schedule](../docs/IMPLEMENTATION_FIRST.md) · [Game rules](AGENTS.md)

| Stage | Status | Scope and evidence |
| --- | --- | --- |
| KART_RACER-001 · Implementation | [Implementation candidate](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+KART_RACER-001+in%3Atitle) | [The Ribbon Rally](README.md), two five-race championships and ten Tour tracks. [Qualification](docs/QUALIFICATION.md), [replay and package receipts](docs/evidence.json) and [source record](PROVENANCE.md) |
| KART_RACER-002 · Polish | Deferred until implementation merges and the owner schedules the separate pass | Human driving and difficulty, presentation, effects, music and mix, controls, accessibility, navigation, performance, recovery, offline and browser regression |
| Initial release review | Pending | Both PRs merged, green required checks on the release candidate, deployed preview and offline proof, limitations, owner play through the cabinet and explicit release approval |

The first pass expands the proposed short race into ten two-lap circuits. All six drivers use the same pinned road response. The original [catalogue](../docs/GAME_IDEAS.md) stays intact. The [donor audit](PROVENANCE.md) records the vehicle and rendering candidates, the selected immutable closure and licence notices. Each stage keeps its own landscape, track, strip and obstacle layout in Games2.

No online multiplayer, paid content or commercial assets. Implementation approval grants no release status.
