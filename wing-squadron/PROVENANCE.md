# Solstice Wing source record

WING_SQUADRON-001 is an original Games2 cartridge. The [ideas catalogue](../docs/GAME_IDEAS.md) provided a genre reference. The ships, flight routes, formations, mission decisions, geometry, music, cues and progression belong to Games2. See the [licence](LICENSE), [notice](NOTICE), [donor catalogue](../docs/DONOR_CATALOGUE.md) and [engine policy](../docs/ENGINE_INTEGRATION.md).

## Accepted Games2 sources

The base is [Deepwatch Bridge, PR #44](https://github.com/QSOLKCB/Games2/pull/44), merge [`b2b84582c9d64a35645120ead24c2f404e83273c`](https://github.com/QSOLKCB/Games2/commit/b2b84582c9d64a35645120ead24c2f404e83273c), tree `7e825a5b5a16d1247a070fd8bf19c8dc20a59de1`.

- [Deepwatch Bridge](https://github.com/QSOLKCB/Games2/tree/b2b84582c9d64a35645120ead24c2f404e83273c/bridge-command) supplied the campaign selector, installation, package and test patterns. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) match its bytes. [offline.js](src/offline.js) changes the slug. [package.mjs](scripts/package.mjs) passes local source and engine identities to the [packager](../scripts/cartridge-package.mjs), which generates the offline worker with a separate cache per slug, scope and version.
- [Deepwatch Bridge audio](https://github.com/QSOLKCB/Games2/blob/b2b84582c9d64a35645120ead24c2f404e83273c/bridge-command/src/audio.js) and [Apex Vista audio](https://github.com/QSOLKCB/Games2/blob/b2b84582c9d64a35645120ead24c2f404e83273c/need4speed2/src/audio.js) supplied Web Audio startup, playback and buffer patterns. The audio tests adapt their device fixtures. Both cartridges are Apache-2.0.

The accepted cabinet manifest SHA-256 is `b6d09cef8a29a1097e8be283588eafe9eb8059055c7784ab39b1dea4e015c7b7`. Its registry digest matches [cartridges.json](https://github.com/QSOLKCB/Games2/blob/b2b84582c9d64a35645120ead24c2f404e83273c/cartridges.json) at the merge. The [evidence script](scripts/evidence.mjs) compares all 30 prior packages and their file lists, hashes every built game file, then reports input and state digests for both crossings of each mission. Each run is replayed from launch using the recorded controls.

## Immutable VANILLAJS v3.1.0

The [pinned source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. The five selected modules are experimental pure JavaScript. `flight` imports `math` and `collision`. The latter imports `math`. The other three modules have no dependencies. The [receipt](vendor/vanillajs/ENGINE_PIN.json) lists each Git blob. The shipped modules, licence and notices match their original bytes.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [collision](vendor/vanillajs/modules/collision/index.js) | `99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1` |
| [flight](vendor/vanillajs/modules/flight/index.js) | `da9d416b5148a61bdad9ec46e499a62428eb96a091be4ff40248f3bb3cb9dcc6` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

## Flight and presentation

[game.js](src/game.js) owns formation movement, the escort, the split between Dawn and Dusk and the consequences of each encounter. [Flight](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L232-L290) owns the player body's position, world velocity and quaternion orientation. Local forward is −Z. Each tick applies yaw about world +Y and pitch about local +X in radians. `lookFlight` levels roll and clears spin, keeps linear velocity and limits pitch to 0.01 radians short of vertical. The bank visible in [art.js](src/art.js) belongs to the presentation.

Assisted `stepFlight` approaches the requested velocity subject to an acceleration limit. It accepts at most 50 ms per step. The game admits one 1/30 s step per accepted command and rounds position, velocity and orientation components to seven decimal places. [Collision](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L529) sweeps against moving axis-aligned boxes over a shared tick. These boxes approximate the ships. Projected triangles and camera placement have no authority over contact.

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) bounds catch-up. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four sample voices at 48 kHz with limits of 128 events, 262,144 sample bytes and 384,000 frames per score. [audio.js](src/audio.js) produces the samples and handles playback separately from the simulation clock.

## Candidates left out

| VANILLAJS candidate | Decision |
| --- | --- |
| [airframe](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/airframe/index.js) | Adds atmospheric lift, stalls, gravity and drag. The fighter flies in space. |
| [cockpit-rig](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/cockpit-rig/index.js) | Couples camera modes to instruments and sight calibration. This game derives cockpit, chase and cinematic views from a shared basis and clips its own projected faces. |
| [trajectory](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TRAJECTORY_001.md) | Owns a separate 120 Hz simulation and adds sensing, geometry and lead-solver. The game uses direct 30 Hz segment sweeps for its short-lived moving effects. |
| [render-lit](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/RENDER_LIT_API.md) | Requires WebGL 1, retained material and lighting state. The game generates procedural geometry and projects it into Canvas 2D. |

The following comparisons contributed no code or assets. Upstream histories remain separate.

- [Astrolance](https://github.com/QSOLKCB/Games2/tree/b2b84582c9d64a35645120ead24c2f404e83273c/star-rail/src) separates 30 Hz rail encounters from drawing. Its prescribed camera path and rail-relative formations would constrain free flight. [Starward Signal](https://github.com/QSOLKCB/Games2/blob/b2b84582c9d64a35645120ead24c2f404e83273c/starward-signal/src/world.js) and [Void Circuit](https://github.com/QSOLKCB/Games2/blob/b2b84582c9d64a35645120ead24c2f404e83273c/space-arena/src/game.js) use planar motion.
- [Vagrant Stars](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/VAGRANT_STARS/js/sim/world.js) pairs assisted 3D flight with trade, traffic and jump systems. Its [renderer](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/VAGRANT_STARS/js/render.js) uses distinct near and far passes. [Ironwake](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/IRONWAKE/js/sim/world.js) constrains the flight body to a plane. Both Apache-2.0 OFFLINE-GAMES examples use the same flight blob as the selected VANILLAJS revision.
- [DRONE-RACER](https://github.com/QSOLKCB/DRONE-RACER/blob/90c393e3abd535c7fb2a0a431f4176f9408356e7/src/game.js), Apache-2.0, uses that same flight blob at 60 Hz with gate collision and lap timing. Its [Canvas renderer](https://github.com/QSOLKCB/DRONE-RACER/blob/90c393e3abd535c7fb2a0a431f4176f9408356e7/src/render.js) draws racing gates. Its optional depth renderer adds another engine dependency.
- [ARCADE2 Void Lancer](https://github.com/QSOLKCB/ARCADE2/tree/7f3b3f62d70e56703faed738d9649e0d36ea16d7/lancer) uses 60 Hz 2D movement, rectangular contacts and separate Canvas presentation. The [source comparison](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) showed zero changed files from the audited archive. [ARCADE Chrono Wing](https://github.com/QSOLKCB/ARCADE/blob/f29b780734a50171d55ae2f770930db8a487b31c/js/games/chrono.js) turns through a planar world. Both are Apache-2.0 comparisons only.
- [Lattice Corsair](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/LATTICE_CORSAIR/flight.js) integrates a top-down career and galaxy. [Blackstar AGA](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/BLACKSTAR_AGA/renderer.js) uses a perspective stage coupled to a sector game. The [GAMES root licence](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/LICENSE) is MIT.

## Executed checks

The 558-file VANILLAJS export and a fresh 96-file test subset matched the pinned Git objects. Nine upstream suites passed 67/67 in both Node 22.18.0 and Bun 1.4.5. Starward Signal, Astrolance and Deepwatch Bridge passed 78/78 in each runtime. Separate Bun runs passed 48/48 Void Lancer checks across seven suites and 22/22 DRONE-RACER checks across four suites.

```sh
# VANILLAJS v3.1.0 root, Bash
files=(tests/{time,math,collision,flight,chip-audio,airframe,cockpit-rig,trajectory,render-lit}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Accepted Games2 root
node --test --experimental-test-isolation=none tests/{starward-signal,astrolance-*,watch-*}.test.mjs
bun test tests/{starward-signal,astrolance-*,watch-*}.test.mjs

# ARCADE2 and DRONE-RACER roots respectively
bun test tests/lancer*.test.js
bun test tests/{circuits,depth-renderer,render,track}.test.js
```

A separate local exercise ran 1,000 cycles per runtime. It covered clock interruptions and catch-up, bounded chip playback buffers, thin-wall sweeps and two matching 90-step flights per cycle. For 60 straight steps before each turn, the maximum per-axis position error against the analytic velocity response measured 6.40 × 10⁻¹⁴ in Node and 7.11 × 10⁻¹⁴ in Bun, rounded up. Quaternion length error stayed below 3.34 × 10⁻¹⁶. These results apply to the sampled inputs. Floating-point results can vary across engines.

[Cartridge checks](../tests/wing-package.test.mjs) cover the pinned bytes, dependencies, rebuilt package, mutations, flight axes and momentum, thin walls and moving contacts. See the [guide](README.md) for gameplay and browser qualification.
