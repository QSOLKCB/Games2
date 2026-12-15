# Apex Vista source record

Games2 owns the ten routes, car designs, championship, trial rules, replay format, artwork and music for NEED4SPEED2-001. The [preserved concept](../docs/GAME_IDEAS.md) supplies a genre reference. All courses and game content are original. See the [licence](LICENSE), [notice](NOTICE) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

## Accepted Games2 sources

The base is [Circuit Critters, PR #42](https://github.com/QSOLKCB/Games2/pull/42), merge [`318341a4fdf388014dd6fbf5cb704a83260240c7`](https://github.com/QSOLKCB/Games2/commit/318341a4fdf388014dd6fbf5cb704a83260240c7), tree `7b3d014c6c61d93958e795a66686d60a660e6f42`.

- [Circuit Critters](https://github.com/QSOLKCB/Games2/tree/318341a4fdf388014dd6fbf5cb704a83260240c7/kart-racer) supplied the menu, installation and packaging adapters, control and audio lifecycle patterns, and testing approach. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) remain byte-identical. [offline.js](src/offline.js) checks the new slug. [package.mjs](scripts/package.mjs) lists the complete source inventory. The generated worker binds its cache to the game's slug, scope and version.
- [Neon Apex](https://github.com/QSOLKCB/Games2/blob/318341a4fdf388014dd6fbf5cb704a83260240c7/neon-apex/src/world.js) and [Circuit Critters](https://github.com/QSOLKCB/Games2/blob/318341a4fdf388014dd6fbf5cb704a83260240c7/kart-racer/src/game.js) both exercise the same road-local vehicle API. Their time, math and road-arcade modules match these files, as does Circuit Critters' chip-audio module. Apex Vista uses its own closed 3D courses, four vehicle configurations, slipstream and tyre rules, cameras and replay data.
- The accepted site manifest has SHA-256 `ecb65375ecd58e3c10da3d5970db15d057a77452dea8977c7f46dc70c303c462`. Its registry hash matches that commit's [cartridges.json](https://github.com/QSOLKCB/Games2/blob/318341a4fdf388014dd6fbf5cb704a83260240c7/cartridges.json). The [evidence script](scripts/evidence.mjs) compares all 28 prior records and their file lists with that baseline, rehashes the built cabinet and records input and state digests for all ten championship drives. It recomputes both point totals and verifies that both titles survive a fresh read of the results.

## Immutable VANILLAJS v3.1.0

The [source revision](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. The [pin](vendor/vanillajs/ENGINE_PIN.json) records the exact Git blobs. All seven modules are experimental pure JavaScript and remain unmodified. These hashes cover the shipped bytes.

| Local file | Imports | SHA-256 |
| --- | --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | None | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | None | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [road-arcade](vendor/vanillajs/modules/road-arcade/index.js) | math | `d887ab6edec499057c75529e0a850a3edc7438fd7c0fdb302d57deca398e24fa` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | None | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [terrain](vendor/vanillajs/modules/terrain/index.js) | math | `500756acf093f44e2e6c7e993a4b8f3f6f720abaf32db99fe0189d9b65fdc186` |
| [scenic3d](vendor/vanillajs/modules/scenic3d/index.js) | math, terrain | `dfed00913da27f97806c39ddc5d472de1d9382994fed51101048b24d0775a30e` |
| [vehicle-audio](vendor/vanillajs/modules/vehicle-audio/index.js) | None | `fae1d9d8a9c68cffc02deb5233baf66e8ce94085d813c6e71111f8c456e0b283` |
| [LICENSE](vendor/vanillajs/LICENSE) | — | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | — | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

[Road handling](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/OUTRUIN_INTEGRATION.md#road-local-vehicle-api) derives from [Outruin](https://github.com/QSOLKCB/Outruin/tree/c9a0839fa1f8329f3eee4c7fd8637ae78cbad8c7), Apache-2.0. The [upstream adaptation receipt](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/demos/pursuit-lab/PROVENANCE.json) matches the source hashes checked for #42 and the shipped module digest here. [Terrain](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TERRAIN_BALLISTICS.md) adapts the Apache-2.0 heightfield from [Ski-Shooter](https://github.com/QSOLKCB/Ski-Shooter/blob/9864a6cdd741a5cb9938d6de610711be7aaeedc9/site/src/world.js), blob `9098fbb3c0374fbdb50bb7de2309d79fba4a6c39`. The source, licence and notice were checked at that revision. Neither donor contributes a level, recording or art asset.

## Runtime boundaries

- [ScenicRoad](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SCENIC3D_API.md) takes 4–32 knots, with 8–200 m horizontal spacing and at most 2,400 m of horizontal chords. The world is right-handed with +Y up and −Z forward. A positive bank raises the right edge. [tracks.js](src/tracks.js) pads each lap for continuous Catmull–Rom tangents and uses eight subdivisions per span. It rounds station distances to micrometres and curvature to 10⁻⁹ per metre. The cartridge uses owned station copies. Terrain accompanies scenic3d as a required static import. The HORIZON lab, recipes, mesh batches and generated terrain stay out of the race.
- [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L218-L231) bounds catch-up. Road-arcade receives 1/60 s updates, signed steering in [−1, 1] and curvature within ±0.05 per metre. Speed is in m/s and positive lateral offset goes right. [game.js](src/game.js) owns progress, contact, racing lines and the finish.
- [Vehicle audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/VEHICLE_AUDIO_API.md) renders 0–8,192 mono Float32 frames per call from explicit telemetry. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit sample voices for score and cues. [audio.js](src/audio.js) supplies the original compositions, motor profiles, electric sound and Web Audio playback. Device timing has no authority over the simulation.
- [Vehicle3D](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/VEHICLE3D_API.md) requires wheel support, friction and swept barrier queries. This game's road-local driving rules already constrain cars to the route. [World-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) selects retained batches for [render-lit](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/RENDER_LIT_API.md), a WebGL1 renderer. The game projects visible road sections into a Canvas scene. None of those three alternatives ships.

## Executed source checks and limitations

An export of 558 files from the pinned VANILLAJS revision matched its Git blobs. The twelve upstream test files below passed 104/104 in Node 22.18.0. Bun 1.4.5 passed **103/104**. The [HORIZON-004 reference assertion](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/tests/scenic3d-polish.test.js#L63-L72) compares a JSON digest of the demo's road triangles against a Node reference.

| Cape Aster fixture | Road triangle SHA-256 in both visual profiles |
| --- | --- |
| Node, expected and observed | `b83bd3c7a11521f579f6ac1c90638ca6fe19be4ad665a78986effbea9acc85bd` |
| Bun, observed | `a73f737e4919c2c6542df1682b172531212bb1b24c1dfb538dad5f34f51693f0` |

A separate field-by-field comparison found differences in 48 road normal components across 16 of 192 triangles. The largest absolute difference was `4.440892098500626e-16`. Recomputing each normal from the same triangle vertices, using the cross product and `Math.hypot`, reproduced all 48 differences. The road positions, labels and terrain records matched. Low and high profiles produced identical geometry within each runtime. Neither the upstream assertion nor its reference changed. The Cape Aster fixture belongs to the donor tests. Gameplay on the ten Games2 routes uses quantized station distances and bends. Replay claims apply to the tested runtime and version. There is no general cross-engine Float64 or pixel identity guarantee.

The existing Neon Apex and Circuit Critters suites passed 32/32 in both runtimes. An independent 1,000-cycle check per runtime exercised pause and catch-up, rejected inputs, chip rendering, vehicle audio block splitting and stationary starts at the outer shoulder across all cars and roads. The slowest isolated road-arcade return took 178 ticks. The [package tests](../tests/vista-package.test.mjs) also cover the actual trial controls on both shoulders. They reproduce a pre-review case in which Northstar's initial acceleration of 21 m/s² could not overcome stationary shoulder resistance of 21.4 m/s². Its corrected 23 m/s² setting passed all routes.

Reproduce the module checks from the pinned VANILLAJS root in Bash, then the earlier game checks from Games2. The Bun donor command reports the reference discrepancy above.

```sh
# VANILLAJS
files=(tests/{road-arcade,math,time,chip-audio,vehicle-audio,vehicle3d,render-lit,world-vis,scenic3d,scenic3d-polish,scenic3d-regressions,terrain}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Games2
node --test --experimental-test-isolation=none neon-apex/tests/world.test.mjs tests/kart-*.test.mjs
bun test neon-apex/tests/world.test.mjs tests/kart-*.test.mjs
```

See the [guide](README.md) for gameplay evidence, local build commands and release gates.
