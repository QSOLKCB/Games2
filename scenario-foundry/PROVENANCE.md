# Scenario Foundry · The Tide Press

Games2 owns the boards, printers, movement, moth turns, objectives, editor, artwork and music in SCENARIO_FOUNDRY-001. The [original idea](../docs/GAME_IDEAS.md) supplied the genre. No commercial levels, characters, game code or music enter the package.

## Games2 source

The starting point was [Iron Citadel in #38](https://github.com/QSOLKCB/Games2/tree/e7be8f4e249ca944da08c05862e3e94b432fb370/mech-rts), accepted commit `e7be8f4e249ca944da08c05862e3e94b432fb370`, tree `9505eaacea4e7625c70532c780ab00472d756c3f`. See the [licence](LICENSE) and [notice](NOTICE).

- The [campaign menu](src/tour.js), [build](scripts/build.mjs) and [verifier](scripts/verify.mjs) match that revision byte for byte. The cabinet reads the key `games2.scenario-foundry.cleared.v1`. Custom play cannot award campaign credit.
- The [installer](src/offline.js) changes the expected game slug. The [package definition](scripts/package.mjs) lists the game files and the two engine modules. The [shared packager](../scripts/cartridge-package.mjs) generates a worker scoped to this game and hashes its contents.
- The [evidence script](scripts/evidence.mjs) adapts the earlier package and campaign checks. It pins the SHA-256 of the complete #38 site manifest to `949e44f36820a8a5f067844afa291c546b9d22c8407541db56507a96dedf97a5`, compares all 24 retained package records, hashes every game file and replays accepted commands on all ten plates.
- The device checks, cancellation, Web Audio lifecycle and stereo mixing draw on #38. The score and cue recipes belong to The Tide Press.

## VANILLAJS v3.1.0

[Source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) at `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. The [engine receipt](vendor/vanillajs/ENGINE_PIN.json) records both Git blobs. Both entries are experimental pure JavaScript, have no dependencies and ship unchanged under Apache-2.0.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

`FixedClock` admits finite nonnegative elapsed seconds, time scales from 0 to 4, a positive step and a bounded number of updates per frame. Changing pause clears accumulated time. The turn simulation advances only on accepted commands. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit voices to 48 kHz stereo. A render accepts up to 128 events, 262,144 sample bytes and 384,000 output frames. The game owns playback.

### Candidate assessment

The following modules stayed outside the package.

| Candidate | Contract and fit |
| --- | --- |
| [creator-interop](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CREATOR_INTEROP_001.md) | Validates mesh assets, placements and zones in a 256 KiB project. Its nine-module closure includes scene, CAD and tactical adapters. A plate needs seven rows of nine symbols and a few rule fields. |
| [mod-sdk](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/MOD_SDK_001.md) | A dependency-free registry for versioned packs with exact dependencies. Its 32 KiB envelope and 512-node payload limit still need a game validator. A single [plate](src/format.js) uses a 1,024-character input limit, eight fixed fields, cross-field checks and board connectivity checks. |
| [symbolic-events](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/QGAME_MATH_001.md) | Maps ternary transitions to a musical score with gf3 and audio2d. The board needs bounded round events such as a flood or a gust. |
| [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) | Supports two teams, one objective, up to 12 actors and physical cover. Its six-module closure includes sensing and navigation. Printers use role-specific movement, ink and several objective types. The game checks them directly on 63 cells. |

## ARCADE2 comparison

On 15 December 2026 GitHub main resolved to [`7f3b3f62d70e56703faed738d9649e0d36ea16d7`](https://github.com/QSOLKCB/ARCADE2/commit/7f3b3f62d70e56703faed738d9649e0d36ea16d7). The [comparison](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) shows zero changed paths against the inspected revision `5b5c6687800c49255b82be2ce02bd49427383f8c`, tree `3edc7ce17ea043f3c33820f715d79a0232e5ebde`.

[Arcade Foundry](https://github.com/QSOLKCB/ARCADE2/tree/5b5c6687800c49255b82be2ce02bd49427383f8c/foundry) edits platform rooms for Sector Zero and Kinetic. Its history, storage and replay depend on that model. The [transfer assessment](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md#L27) keeps it separate from this game. The [roadmap](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/ROADMAP.md#L18-L37) lists the strategy editor at A2-025 as future work. No ARCADE2 code or assets enter the cartridge.

## Executed donor checks

Git blob comparisons matched all 119 files in the selected VANILLAJS export and all 314 files of the ARCADE2 archive. Node 22.18.0 and Bun 1.4.5 each passed 61 tests on the pinned VANILLAJS export. Bun also passed 48 ARCADE2 comparison tests. Run each group at its respective source revision in Bash.

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,creator-interop,mod-sdk,qgame-math-001,tactics}.test.js
bun test tests/{time,chip-audio,creator-interop,mod-sdk,qgame-math-001,tactics}.test.js

# ARCADE2
bun test tests/foundry-*.test.js
```

These results cover donor code. See the [game guide](README.md) for cartridge qualification and limitations.
