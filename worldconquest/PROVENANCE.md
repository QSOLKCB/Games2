# Worldlines · The Meridian Compact

Games2 owns the maps, factions, rules, probability displays, rival decisions, artwork and music in WORLDCONQUEST-001. The [catalogue](../docs/GAME_IDEAS.md) supplied the territory strategy concept. No commercial map, character, art, audio or game code enters this cartridge.

## Accepted Games2 source

[Scenario Foundry in #39](https://github.com/QSOLKCB/Games2/tree/124ac3f48b5ce91404d1e18990670f6e8e882011/scenario-foundry) merged at `124ac3f48b5ce91404d1e18990670f6e8e882011`, tree `cc18f0845b31f454ef20f7fcad2742de3e9e31c9`. See the [licence](LICENSE) and [notice](NOTICE).

- The [campaign helper](src/tour.js), [build](scripts/build.mjs), [verifier](scripts/verify.mjs) and [engine receipt](vendor/vanillajs/ENGINE_PIN.json) match that revision byte for byte. The cabinet reads `games2.worldconquest.cleared.v1`.
- The [installer](src/offline.js) changes the expected game slug. The [package](scripts/package.mjs) declares the files and module blobs used by the [shared packager](../scripts/cartridge-package.mjs) to generate a scoped offline worker and manifest.
- The [evidence script](scripts/evidence.mjs) checks all 25 retained packages against the #39 site manifest, SHA-256 `ce823831c90226dd4993851dd9cfd2dd0fd8094f9a702311c1a774f7769f1155`. It recomputes file and package hashes and replays the ten scenarios with ordinary commands.
- Input handling, browser device checks, Web Audio activation and stereo mixing draw on #39. The ten 6/8 pieces and game cues were composed for Worldlines.

## VANILLAJS v3.1.0

[Source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) at `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Both shipped modules are experimental pure JavaScript, have no dependencies and ship unchanged under Apache-2.0.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L218-L231) bounds the work per frame and clears accumulated time on pause changes. Elapsed seconds must be finite and nonnegative, and time scale must lie between 0 and 4. Only accepted commands advance the turn simulation.

[Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit voices to stereo at 48 kHz. Each render admits up to 128 events, 262,144 copied sample bytes and 384,000 output frames. The game owns playback.

### Candidates outside the package

[ExactGraph](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/ALIEN_MATH_005.md) depends on exact-rational and supports simple undirected graphs with at most 16 vertices. The final board has 24 provinces. We used the pinned authoring module outside the game to check small maps and induced subgraphs of larger maps. The [narrative module](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/NARRATIVE_API.md) records a branching story by replaying explicit dialogue choices. Scenario briefings need only local text. [Symbolic events](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/QGAME_MATH_001.md) translate ternary transitions into scores using gf3 and audio2d. The game uses its own musical phrases.

## Comparative strategy review

No code, assets, labs or dependencies from either comparison enter this package.

[ARCADE2 main](https://github.com/QSOLKCB/ARCADE2/commit/7f3b3f62d70e56703faed738d9649e0d36ea16d7) matched the [inspected archive](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) at `5b5c6687800c49255b82be2ce02bd49427383f8c`, tree `3edc7ce17ea043f3c33820f715d79a0232e5ebde`, with zero changed paths. The [handoff assessment](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md) is read-only. The [roadmap](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/ROADMAP.md#L19-L37) holds A2-011 and schedules strategy qualification later. Kinetic tracks charge among sockets and pickups. Breach budgets encounters. Neither supplies an approved territory economy or opponent.

[4XGAMES at `214827c22daa06b223386990ddd6885d9c22c342`](https://github.com/QSOLKCB/4XGAMES/blob/214827c22daa06b223386990ddd6885d9c22c342/js/core.js) sends AI proposals through the command API, resolves turns in stages and limits routes by visible and surveyed star systems. Its [route function](https://github.com/QSOLKCB/4XGAMES/blob/214827c22daa06b223386990ddd6885d9c22c342/js/core.js#L49-L71) uses ExactGraph only on small maps. Worldlines needs land borders, sea lanes, temporary closures and different scoring rules. The [4XGAMES notice](https://github.com/QSOLKCB/4XGAMES/blob/214827c22daa06b223386990ddd6885d9c22c342/NOTICE) documents the separate licences of its vendors.

## Executed checks

Git blob audits matched 113 exported VANILLAJS files, all 314 ARCADE2 archive files and the 45 selected 4XGAMES files. The last audit compared a local export against the [current revision](https://github.com/QSOLKCB/4XGAMES/compare/030859385ac8929e066702ef8af0518663480653...214827c22daa06b223386990ddd6885d9c22c342) and checked the four changed files in the selection against their current GitHub blobs. The simulation blob was `f5d9b6ba992339b098dc54344e08b29f5630f4ee`.

Node 22.18.0 and Bun 1.4.5 each passed 51 VANILLAJS tests and 39 4XGAMES tests. Bun passed 32 ARCADE2 tests. Run each group in its named repository at the corresponding revision in Bash.

```sh
# VANILLAJS
node --test --experimental-test-isolation=none tests/{time,chip-audio,exact-graph,narrative,qgame-math-001}.test.js
bun test tests/{time,chip-audio,exact-graph,narrative,qgame-math-001}.test.js

# 4XGAMES
node --test --experimental-test-isolation=none tests/{core,strategy}.test.mjs
bun test tests/{core,strategy}.test.mjs

# ARCADE2
bun test tests/{kinetic-conservation,kinetic-machines,breach-economy,breach-director}.test.js
```

The external map check compared the game's adjacency lists with independent axial coordinates and each chart's sea lanes. It checked every map with all lanes open and with each individual lane removed in turn. All ten maps remained connected in all 24 single-lane closures. Breadth-first search agreed with Floyd–Warshall on 10,733 ordered province pairs. ExactGraph additionally checked 100,946 ordered pairs across 395 graphs, including cyclic 16-vertex windows on six larger maps. Node and Bun produced the same traversal digest `d68909c74d3a145665c61400accad22a40de8d553f7ee2b0711e3b9b42194a40`.

On Selkie Reach, an independent bit-mask calculation matched the game's chain score for all 65,536 possible ownership subsets under all-open and three single-closure configurations. These 262,144 synthetic cases include disconnected subsets and the loss of the home province. They test scoring independently of whether a particular position can arise in play.

These checks concern the modules and map topology. See the [game guide](README.md) for cartridge qualification and limitations.
