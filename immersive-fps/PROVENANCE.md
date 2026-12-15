# Chime Deep source record

IMMERSIVE_FPS-001 follows the industrial-station concept in the [Games2 ideas catalogue](../docs/GAME_IDEAS.md). Games2 owns the decks, characters, story, machine patterns, three-note puzzles, raycast artwork, instruments, scores and sound cues. The game uses local assets throughout. See the [licence](LICENSE), [notice](NOTICE), [donor list](../docs/DONOR_CATALOGUE.md) and [integration rules](../docs/ENGINE_INTEGRATION.md).

## Games2 sources

[Farland, PR #48](https://github.com/QSOLKCB/Games2/pull/48) merged at [`e3ce4837b0663557ee8d52b8b7cccbf843accb0d`](https://github.com/QSOLKCB/Games2/commit/e3ce4837b0663557ee8d52b8b7cccbf843accb0d), tree `569f333d201c0a07c872ac72db794b7733521ff7`. QSOL-IMC and Games2 contributors supply these sources under Apache-2.0.

- [Farland](https://github.com/QSOLKCB/Games2/tree/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/survival-frontier) supplies patterns for the campaign picker, score storage, controls, frame loop, installation, package verification and browser checks. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) preserve the original bytes. [offline.js](src/offline.js) changes the cartridge slug. The [inventory](scripts/package.mjs) and [shared packager](../scripts/cartridge-package.mjs) bind a dedicated cache and worker to this game's files.
- The [audio adapter](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/survival-frontier/src/audio.js), [audio tests](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/tests/farland-audio.test.mjs), [stability script](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/survival-frontier/scripts/stability.mjs) and [stability tests](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/tests/farland-stability.test.mjs) supplied PCM handling, playback lifecycle, timing and test helpers.

The accepted cabinet manifest SHA-256 is `51cf1ec2a0f6ea77b509fde7286955dd17e8c28c96e5e1faea2032d07bfd31a1`. All 750 files in that local build matched the manifest. Its registry digest matched [cartridges.json](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/cartridges.json). [evidence.mjs](scripts/evidence.mjs) compares all 34 prior package identities and their per-file records, hashes every game file in the rebuilt cabinet and replays each deck's serialized commands against a fresh initial state.

## VANILLAJS v3.1.0

The [immutable source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field remains `1.0.0`. The [pin](vendor/vanillajs/ENGINE_PIN.json) records the Git release, exact module blobs and empty dependency lists. All three modules are pure experimental JavaScript. The selected sources and attribution files match upstream byte for byte.

| Source | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) bounds the 20 Hz simulation to five steps and 250 ms per frame. [World coordinates](src/world.js) are integer tile addresses with X east, Y south and facing north, east, south or west. A turn uses the occupied tile and its facing. Doors and machines interrupt sight along a row or column. The perspective view interpolates steps and rotations independently. There is no continuous vertical motion or metre-scale 3D body simulation.

[Art](src/art.js) uses [seededRandom](vendor/vanillajs/modules/math/index.js) for repeatable decoration. The simulation uses the same math module to clamp hull damage. The [score](src/audio.js) uses [chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) for four sample channels and 48 kHz stereo PCM. Each rendered phrase admits up to 128 events and 384,000 frames. Graphics and browser audio stay outside replay state. Browser pixels and device output can vary.

## Deck geometry audit

An [independent breadth-first search](../tests/chime-navigation.test.mjs) starts from each closed deck. A vertex records position, brass key, chord and the subset of chimes collected. At most 315 tiles × 2 key states × 27 chords × 16 subsets gives 272,160 possible vertices per deck. The solver enumerates movements and dial changes, collapsing repeated visits to the same vertex. Backward traversal from each valid lift state checks that every reachable vertex retains a path out.

Node and Bun both verified 152,164 reachable vertices over 944 non-wall tiles. Closing any one of the 34 gates with all other gates open disconnects its sides or lengthens the local crossing by at least eight steps. The keys on The Dry Choir and Double Entry require the pitch seal to open first.

Counting only cardinal steps, dial changes and the final lift operation, the shortest routes take 17, 44, 43, 69, 69, 77, 99, 93, 139 and 85 beats in deck order. These are geometric lower bounds. The search ignores machines, steam damage, facing, the optional logs and the turn limit. Players can still lose a run. The [gameplay replays](../tests/chime-plan.mjs) exercise the full rules separately.

## Alternatives examined

These comparisons supplied no code, assets or qualification claims.

| Source | Relevance |
| --- | --- |
| VANILLAJS [interactions](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/interactions/index.js) and [narrative](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/NARRATIVE_API.md) | The former tests scalar equalities on the first matching rule. The latter records explicit story choices. The station's dials change multiple pitches together, with access, pickups and exposure driven by world actions. |
| VANILLAJS [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) and [FPS foundation](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/FPS_FOUNDATION_001.md) | Sensing snapshots up to 256 static boxes and 64 point targets. Continuous character motion and 3D hit regions serve free flight or walking. Chime Deep checks four discrete lanes directly against the current tiles and machines. |
| VANILLAJS [render-lit](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/RENDER_LIT_API.md) and [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | Their WebGL1 materials and retained triangle batches serve mesh worlds. Chime Deep projects grid surfaces and depth-clips props on Canvas. |
| Games2 [Strike Pixel](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/strikepixel/src/world.js) and [Forge Frontier](https://github.com/QSOLKCB/Games2/blob/e3ce4837b0663557ee8d52b8b7cccbf843accb0d/voxel-sandbox/src/world.js) | Strike Pixel uses its earlier 3D character and combat closure with a static arena and bots. Forge Frontier samples seeded heightfields. This game has authored flat decks, mutable doors and stationary machines. |
| [ARCADE2 Breach](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/breach/world.js) | Its two-axis swept movement and encounter director control room access. Reviewed the Apache-2.0 [notice](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/NOTICE) and [handoff limits](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/docs/GAMES2-TRANSFER.md). |
| [CorpoWars3d](https://github.com/QSOLKCB/CorpoWars3d/blob/5701949e4ef7047b715db808b777450c3bf49d53/src/fps.js) | This Apache-2.0 [adaptation](https://github.com/QSOLKCB/CorpoWars3d/blob/5701949e4ef7047b715db808b777450c3bf49d53/NOTICE) binds a continuous first-person controller to squad orders and a procedural city of instanced boxes. |
| [QwakeTF](https://github.com/QSOLKCB/QwakeTF/blob/3852d20c9744350b883e38560f492a5683f2e492/src/renderer.js) | Its WebGL2 renderer uses lightmapped brushes, with free motion and gravity. The repository carries [separate asset terms](https://github.com/QSOLKCB/QwakeTF/blob/3852d20c9744350b883e38560f492a5683f2e492/ASSET_LICENSES.md). All station textures and sounds originate in Games2. |

## Executed donor checks

A local audit matched each exported file to the Git blob at the linked revision. This included 558 files in the original VANILLAJS export, a fresh 153-file subset, 314 ARCADE2 files and a 23-file CorpoWars3d subset. Node 22.18.0 and Bun 1.4.5 each passed 104 VANILLAJS tests, 48 accepted Games2 tests and 29 CorpoWars3d tests. Bun passed 28 Breach tests. Run each group from its repository root at the commit above.

```bash
# VANILLAJS v3.1.0
files=(tests/{math,time,chip-audio,character,combat3d,collision,interactions,narrative,sensing,render-lit,world-vis,terrain}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Games2 at the merge of #48
files=(strikepixel/tests/{world,art}.test.mjs tests/{farland-*,forge-world}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# CorpoWars3d
node --test --experimental-test-isolation=none tests/{physics,fps}.test.js
bun test tests/{physics,fps}.test.js

# ARCADE2
bun test tests/breach-{director,economy,input,adversarial}.test.js
```

[Cartridge tests](../tests/chime-package.test.mjs) check the consumed file hashes, module closure, deterministic rebuilds, rejected mutations and campaign replays under varying frame intervals. See the [guide](README.md) for game-specific verification.
