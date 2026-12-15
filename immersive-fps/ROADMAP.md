# Chime Deep — roadmap

[Games2](../ROADMAP.md) · [Development process](../docs/DEVELOPMENT_PROCESS.md) · [Engineering policy](AGENTS.md)

The original immersive FPS proposal called for accessible exploration and
authored environmental puzzles on an industrial station. The implementation
makes each step a beat. Players can check routes and solve pitch changes at
their own pace. The [preserved catalogue](../docs/GAME_IDEAS.md) records the genre reference.

| Stage | Status | Evidence and remaining gates |
| --- | --- | --- |
| IMMERSIVE_FPS-001 · Implementation | Candidate for [PR #49](https://github.com/QSOLKCB/Games2/pull/49) | [Ten decks](README.md), [provenance](PROVENANCE.md), [qualification](docs/QUALIFICATION.md). Check exact head CI, review, merge and automatic main deployment against the expedition ledger. |
| IMMERSIVE_FPS-002 · Polish | Deferred to collection campaign | After implementation merge, a separate PR must assess puzzle legibility, first-deck guidance, difficulty, effects and music, touch target sizing, physical controllers, contrast and small-screen map readability, frame pacing, save recovery, offline updates and full browser regressions. |
| Initial release review | Pending owner decision after both passes | Record both reviewed merges, passing required CI, the deployed preview, known limitations and the owner's playthrough and explicit approval. |

The current scope is single-player. The ten-deck descent has fixed geometry,
a campaign record and one optional local dive bookmark. A collected log gives
a score bonus in the current run. There is no remote progression or import of
arbitrary levels.
