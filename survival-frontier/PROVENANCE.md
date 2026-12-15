# Farland source record

SURVIVAL_FRONTIER-001 is an original Games2 survival game. The [ideas catalogue](../docs/GAME_IDEAS.md) supplied the genre. Farland owns its maps, plant cycles, weather, wildlife, people, artwork, music and expedition rules. See the [licence](LICENSE), [notice](NOTICE), [donor catalogue](../docs/DONOR_CATALOGUE.md) and [engine policy](../docs/ENGINE_INTEGRATION.md).

## Accepted base and reused work

[Forge Frontier, PR #47](https://github.com/QSOLKCB/Games2/pull/47) merged at [`1a194d6e595e46cfe03b3f74de8de48a842d4297`](https://github.com/QSOLKCB/Games2/commit/1a194d6e595e46cfe03b3f74de8de48a842d4297), tree `692a07b95df47bd896f632b6ca94e00c3ff85903`. The code and notices are Apache-2.0.

- Farland uses [Forge Frontier](https://github.com/QSOLKCB/Games2/tree/1a194d6e595e46cfe03b3f74de8de48a842d4297/voxel-sandbox) patterns for campaign selection, score storage, input cancellation, the main loop, offline installation, package checks, browser tests and documentation. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) preserve the original bytes. [offline.js](src/offline.js) changes the cartridge slug. The [package inventory](scripts/package.mjs) names every published source and the four engine blobs. The [packager](../scripts/cartridge-package.mjs) generates the scoped worker and versioned cache.
- [Forge Frontier audio](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/voxel-sandbox/src/audio.js), [audio tests](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/tests/forge-audio.test.mjs) and [stability measurements](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/voxel-sandbox/scripts/stability.mjs) supplied PCM handling, device lifecycle, test fixtures and timing helpers. Farland's compositions, instruments and cues are new.

The accepted site manifest SHA-256 is `e0ad1a9f3ef98a84a11436fc865c512cc982feb3809838409b87c54a69f89023`. The registry digest matches [cartridges.json](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/cartridges.json) at that revision. [evidence.mjs](scripts/evidence.mjs) compares the 33 prior packages and their file lists, hashes each packaged game file and checks every campaign replay against its full final state. It reports command and state digests alongside hours, health, scores, gathering, crafting and rescues.

## Immutable VANILLAJS v3.1.0

The [pinned commit](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. All four selected modules are experimental pure JavaScript. Each has an empty dependency list. The [pin](vendor/vanillajs/ENGINE_PIN.json) records exact Git blobs. All shipped modules and upstream notices match their source bytes.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [navigation](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

## How route orders work

[world.js](src/world.js) uses `seededRandom` for the landscape and wildlife positions. At each travel order it builds a new `NavigationGrid` from the known map. The two coordinates are column and row. Tiles hidden by fog, cliffs and unbridged water are blocked. Travelling on foot with a raft can convert a water cell to a bridge for later routes.

The [engine search](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/navigation/index.js) accepts at most 65,536 cells. This game bounds A* to 220 expansions on a 20 × 11 map. It considers four neighbours and uses cell index as the final tie breaker. A successful path contains both endpoints. Farland drops the starting cell. An unreachable destination or exhausted budget yields no partial trail. A route minimises steps. Mud can still cost an extra hour and wildlife may move during the journey.

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) drives bounded 20 Hz ticks. [game.js](src/game.js) charges expedition hours for successful actions. A wilderness save reconstructs progress from a seed and a bounded sequence of these actions. Its checksum detects accidental corruption and can be recomputed by anyone. Package verification uses SHA-256 separately. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) renders four sample voices at 48 kHz. [audio.js](src/audio.js) owns playback outside simulation state.

## Alternatives inspected

These comparisons contributed no code, prose or assets.

| Candidate | Decision |
| --- | --- |
| VANILLAJS [terrain](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TERRAIN_BALLISTICS.md) | An immutable triangular heightfield supplies slopes and continuous surface intersections. Farland changes discrete cells when resources regrow, fires expire or players build bridges. |
| VANILLAJS [interactions](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/interactions/index.js) | The first matching rule tests scalar equality and yields flat effects. Recipes, available capacity, regrowth timers, rescue supplies and turn costs need game-specific checks and updates together. |
| VANILLAJS [narrative](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/NARRATIVE_API.md) | Its graph advances on explicit story choices. The campaign records rescues, repairs and travel directly through world actions. |
| Games2 [Titan Relay](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/mech-sim/src/game.js) | Its four shared engine modules match these pins. Its walker uses routes through static geometry and timed rescues. Farland orders require current exploration and water data. |
| Games2 [Stellar Command](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/star-command-rts/src/game.js) and [Deepwatch Bridge](https://github.com/QSOLKCB/Games2/blob/1a194d6e595e46cfe03b3f74de8de48a842d4297/bridge-command/src/game.js) | Harvesters move ore into a faction bank. Ship crews tow or assist orbital contacts. Farland puts the available supplies and aid kits in the traveller's pack. |
| [OFFLINE-GAMES, Ironwake](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/IRONWAKE/js/sim/missions.js) | Convoy rescue depends on ship encounters and surviving haulers. Reviewed the [game notices](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/IRONWAKE/NOTICE.md) and 66 archived files under the Apache-2.0 repository licence. |
| [ARCADE2, The Resistance](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/resistance/sim.js) | Its rescue spends a key in a proximity check. The Games2 handoff requires owner qualification for imported mechanisms. The [comparison](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) returned zero changed files from the verified 314-file Apache-2.0 archive. |

## Executed checks

The 558-file VANILLAJS export and a fresh 108-file subset matched their pinned Git objects. Eight upstream suites passed 69/69 checks on each of Node 22.18.0 and Bun 1.4.5. Eight earlier Games2 suites passed 65/65 in each runtime. Bun passed 41/41 Ironwake tests and 26/26 ARCADE2 checks on their isolated archives.

```sh
# VANILLAJS v3.1.0, Bash
files=(tests/{math,navigation,interactions,narrative,time,flow-fields,chip-audio,terrain}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Accepted Games2 root
files=(tests/{forge-*,titan-routes,watch-orders,stellar-spatial,stellar-economy}.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# OFFLINE-GAMES and ARCADE2 roots respectively
bun test IRONWAKE/tests/{free-roam,sim}.test.js
bun test tests/resistance-{records,sim}.test.js
```

[Farland tests](../tests/farland-package.test.mjs) check pin integrity, deterministic builds, package mutations, barriers, search budgets and map connectivity. An independent breadth-first reference checks route lengths under fog, after bridging the channels and on 40 wilderness seeds.

A separate local probe covered 1,000 seeds in each runtime. Each expedition gathered wood, reeds and herbs, crafted a raft and a kit, walked to a spring and restored its journal. All 39 authored destinations were reachable after opening ten crossings across the campaign. Of 10,039 route queries in the probe, 3,349 returned paths, 6,646 had no known path and 44 targeted the current tile. The route, restored-state and sample-audio digests agreed across these two runs. These figures describe the sampled conditions.

A second local run used the [Wild route](../tests/farland-plan.mjs) on the same seeds. For each seed the probe saved at a different fraction of the route, restored that journal and replayed the remaining orders. Both runtimes reproduced all 1,000 final states, covering 192,400 orders per runtime. This approach stays close to the opening camp. It finished at 100 health with 60 tiles surveyed and 32,200 points on each sampled seed. It does not measure the difficulty of exploring farther. See the [guide](README.md) for gameplay qualification.
