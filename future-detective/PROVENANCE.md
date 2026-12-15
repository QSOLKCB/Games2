# Cipher Atlas · The Missing Hour

FUTURE_DETECTIVE-001 develops the investigation concept in the [Games2 catalogue](../docs/GAME_IDEAS.md). Games2 owns the cases, locations, people, rail links, clues, deduction rules, graphics, score and sound effects. No commercial characters, maps, source or recordings enter the game.

## Accepted Games2 source

[Worldlines in #40](https://github.com/QSOLKCB/Games2/tree/1532fae737d1b932c83873893373130eecfe85bf/worldconquest) merged at `1532fae737d1b932c83873893373130eecfe85bf`, tree `2e806c344ba51632daaea8641dde79243a482497`. See the [licence](LICENSE) and [notice](NOTICE).

- The [campaign menu](src/tour.js), [build](scripts/build.mjs), [verifier](scripts/verify.mjs) and [engine receipt](vendor/vanillajs/ENGINE_PIN.json) match that revision byte for byte. The cabinet reads `games2.future-detective.cleared.v1`.
- The [installer](src/offline.js) checks this cartridge's slug. The [package adapter](scripts/package.mjs) declares the local files and Git blobs used by the [shared packager](../scripts/cartridge-package.mjs) to produce a scoped worker and manifest.
- The input, Web Audio and browser recovery checks adapt patterns from Worldlines. The game owns the investigation controls and the new compositions.
- The [evidence script](scripts/evidence.mjs) replays each case with ordinary orders. It compares the 26 retained cartridges with the #40 site manifest, SHA-256 `f2cab0f663c9300e7c883d8bf0038f6af9874721fc9fe73e69b77cef7412e890`. It checks each retained file record and recomputes each file, manifest and package digest from the new build.

## VANILLAJS v3.1.0

The [tag](https://github.com/QSOLKCB/VANILLAJS/releases/tag/v3.1.0) resolves to [commit d6da91b91374d28bdd7c201d214f5618b247904c](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c), tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Both shipped modules are experimental pure JavaScript. Each has an empty dependency list and matches the upstream source exactly.

| Included file | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L218-L231) bounds presentation updates. It accepts finite nonnegative time deltas and time scales in [0, 4]. Pause changes clear accumulated time. Only game commands advance the investigation.

[Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit sample voices into stereo PCM at 48 kHz. Each score admits up to 128 events, 262,144 sample bytes and 384,000 frames. The game owns playback.

## Candidates evaluated outside the package

- [Narrative](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/NARRATIVE_API.md) supports branching dialogue and reconstructs state by replaying explicit choices. In an external two-stop example, its structural analysis marked an archive reachable with either one or two minutes left. The travel choice correctly required two minutes. Case solving needs a check of the available clues, travel costs and possible timelines together.
- [Interactions](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L604-L643) chooses one source and target rule by priority, then compares flat fields with scalar constants. An external interview example confirmed that a missing pass blocks the chosen rule even when a lower-priority public tip exists. That suits a single access check. Here the player compares evidence across several sites and reconstructs a sequence. Both narrative and interactions have no dependencies.
- [Symbolic events](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/QGAME_MATH_001.md) maps ternary transitions to music via gf3 and audio2d. Cipher Atlas scores its scenes directly.
- [Creator interop](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CREATOR_INTEROP_001.md) validates scene assets, meshes, placements and optional tactical data. Its dependency tree includes scene-graph, sensing, tactics, cad-geometry, collision, geometry, navigation and math. The local rail map needs no imported worlds, meshes or tactical sidecar.

No ARCADE2 lab, external package, remote asset or runtime service is required.

## Executed checks

A fresh export of the pinned revision matched 109 Git blobs, including the modules, licence, notices, API contracts and selected tests. The #40 registry hash matched the accepted Git revision, and recomputing the 26 package identities from its manifest rows reproduced all 26 recorded values.

Node 22.18.0 and Bun 1.4.5 each passed 57 tests across six upstream files. Run from the VANILLAJS revision above in Bash.

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,narrative,interactions,creator-interop,qgame-math-001}.test.js
bun test tests/{time,chip-audio,narrative,interactions,creator-interop,qgame-math-001}.test.js
```

An external check ran 1,000 cycles against this cartridge's two vendor copies in each runtime. It exercised pause, resume, catch-up limits, invalid elapsed time and scale, and four-channel selection with generated square waves. Both produced the same PCM SHA-256 `656dc8aaa5a3df9da1bf6e3ea3aa8f5e68b708004b110dca4525e2912b1d87bf`. This comparison covers that specific fixture. See the [game guide](README.md) for full cartridge checks and limitations.
