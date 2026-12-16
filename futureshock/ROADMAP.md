# Sentinel Wastes — roadmap

[Games2](../ROADMAP.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md) · [Engineering policy](AGENTS.md)

The [preserved concept](../docs/GAME_IDEAS.md) proposed an outdoor mission with dynamic machine threats and target recognition. The Rain Engines expands it to ten basins. The pilot can choose which turbines to restore first. Each one creates a new refuge on the route. The dry fleet, salt orchard and mountain lake each have a different landscape and storm interval.

| Stage | Status | Evidence and gates |
| --- | --- | --- |
| FUTURESHOCK-001 · Implementation | Candidate for [PR #51](https://github.com/QSOLKCB/Games2/pull/51) | [Ten basins](README.md), [source audit](PROVENANCE.md), [qualification](docs/QUALIFICATION.md). Verify review, exact head CI, merge, main CI, automatic Pages deployment and deployed play against the expedition ledger. |
| FUTURESHOCK-002 · Polish | Deferred to collection campaign | A separate reviewed PR after implementation merge must assess route guidance, storm and machine readability, effects, music, input feel, difficulty, accessibility, mobile layout, device performance, offline recovery and complete browser regressions. |
| Initial release review | Awaiting both passes and the owner's decision | Both reviewed passes merged, relevant CI passing, deployed cabinet preview verified, limitations recorded, owner playthrough and explicit release approval. |

The skimmer follows the surface automatically. The pilot controls heading, travel and the timing of pulses. The game saves scores and campaign unlocks locally between basins.
