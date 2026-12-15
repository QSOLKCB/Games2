# Deepwatch Bridge source record

BRIDGE_COMMAND-001 is an original Games2 game. The [catalogue](../docs/GAME_IDEAS.md) provided a genre reference. The crew, dialogue, mission design, artwork, music, rules and progress belong to this cartridge. See the [licence](LICENSE), [notice](NOTICE) and [donor catalogue](../docs/DONOR_CATALOGUE.md).

## Accepted Games2 sources

The base is [Apex Vista, PR #43](https://github.com/QSOLKCB/Games2/pull/43), merge [`b5320f08071954f5be2813da2c433e9c690294f8`](https://github.com/QSOLKCB/Games2/commit/b5320f08071954f5be2813da2c433e9c690294f8), tree `667b80e581d2f754800f39e848d6e969bd49db7f`.

The [Apex Vista cartridge](https://github.com/QSOLKCB/Games2/tree/b5320f08071954f5be2813da2c433e9c690294f8/need4speed2) supplied the campaign menu, packaging, installation and Web Audio lifecycle patterns. The tests adapt its [audio device fixture](https://github.com/QSOLKCB/Games2/blob/b5320f08071954f5be2813da2c433e9c690294f8/tests/vista-audio.test.mjs), package and browser checks. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) are byte-identical to that revision. [offline.js](src/offline.js) changes the expected slug. [package.mjs](scripts/package.mjs) supplies the exact inventory and engine blobs to the [Games2 packager](../scripts/cartridge-package.mjs). The generated worker uses a cache bound to the game's slug, scope and package version.

The accepted cabinet manifest SHA-256 is `e6ec15043c522a19da4d9bbaa05dac9b11431ca4f67177fae7f830e9afd34984`. Its registry digest matches [cartridges.json](https://github.com/QSOLKCB/Games2/blob/b5320f08071954f5be2813da2c433e9c690294f8/cartridges.json) at that merge. The [evidence script](scripts/evidence.mjs) compares all 29 previous games and their file lists, recomputes built hashes and records order and state digests for each of ten mission routes.

## Immutable VANILLAJS v3.1.0

The [pinned source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. All four experimental pure JavaScript modules have no dependencies. The [receipt](vendor/vanillajs/ENGINE_PIN.json) lists each Git blob. The shipped modules, licence and notices match their original bytes.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [orbital-physics](vendor/vanillajs/modules/orbital-physics/index.js) | `04001b0d8aca2e6c7b1300ccdeb2c2aa9293a0e6a5bbb254c75613ca209bc134` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

### Why the contacts move

[KeplerOrbit](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/BLOAT_NEXUS_UFF.md#orbital-physics-newtonian-gravitational-dynamics) models one test mass around a stationary central mass. VANILLAJS independently implements the solver in JavaScript and cites the [SI constant](https://github.com/QSOLKCB/UFF/blob/596cd732df61587aa1a9801cad1ec13483b1347f/uff/constants.py) and [model reference](https://github.com/QSOLKCB/UFF/blob/596cd732df61587aa1a9801cad1ec13483b1347f/docs/MODELS.md) from QSOLKCB/UFF at `596cd732df61587aa1a9801cad1ec13483b1347f`, [Apache-2.0](https://github.com/QSOLKCB/UFF/blob/596cd732df61587aa1a9801cad1ec13483b1347f/LICENSE). No UFF runtime enters the cartridge. The solver uses velocity Verlet. It accepts signed steps up to 86,400 seconds in magnitude and rejects a chord that crosses the excluded central radius before committing a step.

[missions.js](src/missions.js) constructs one 60,000 m circular reference orbit with a 1,200 s period. Each of 800 samples advances 1.5 s. At 20 game ticks per second this makes a 40 s loop. The game rounds normalized coordinates to millionths, then scales them to a contact's radius in chart kilometres and sets its direction. This lets a crew follow a moving contact and anticipate its return. The chart reuses that loop for different sites. It does not integrate mutual gravity, model the player ship as an orbiting body or claim scientific navigation accuracy.

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) bounds catch-up while [game.js](src/game.js) uses math's `clamp` to enforce chart and resource limits. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit sample voices at 48 kHz. Each score accepts up to 128 events, 262,144 sample bytes and 384,000 stereo frames. [audio.js](src/audio.js) owns the compositions, synthesized samples and device playback. Audio never controls the simulation clock.

## Other candidates reviewed

| Candidate | Decision |
| --- | --- |
| [flight](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L241-L291) | Provides six-degree-of-freedom piloting with math and collision dependencies. Helm accepts destinations on a continuous 2D chart. |
| [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Evaluates static 3D box occlusion, view cones and target order. The map uses moving contacts and circular zones. |
| [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) | Makes turn-based squad decisions using a navigation grid and sensing. The ship and drones update continuously. |
| [narrative](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/NARRATIVE_API.md) | Traverses branching dialogue graphs one explicit choice at a time. Here mission events trigger briefings and crew reports directly. |

These game comparisons contributed no runtime code or assets.

- [Starward Signal](https://github.com/QSOLKCB/Games2/blob/b5320f08071954f5be2813da2c433e9c690294f8/starward-signal/src/world.js) uses a 60 Hz planar body, relays and timed tuning. [Astrolance](https://github.com/QSOLKCB/Games2/blob/b5320f08071954f5be2813da2c433e9c690294f8/star-rail/src/game.js) separates 30 Hz flight routes and encounters from drawing. [Void Circuit](https://github.com/QSOLKCB/Games2/blob/b5320f08071954f5be2813da2c433e9c690294f8/space-arena/src/game.js) uses planar inertia and fixed-step arena encounters. Deepwatch owns its course following, orders, power transfers and linked objectives.
- [Ironwake](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/IRONWAKE/js/sim/world.js) constrains a flight body to a plane. [Vagrant Stars](https://github.com/QSOLKCB/OFFLINE-GAMES/blob/2ccc87108316327ff19b622d62952114d555aee7/VAGRANT_STARS/README.md) pairs direct 3D flight with trade. Both use game-specific ship, career and mod systems. Reviewed against [OFFLINE-GAMES](https://github.com/QSOLKCB/OFFLINE-GAMES/tree/2ccc87108316327ff19b622d62952114d555aee7), Apache-2.0.
- [Inertia Zero](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/SUBSPACE/core.js) directly controls an arena craft. [Lattice Corsair](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/LATTICE_CORSAIR/flight.js) builds systems from career and galaxy state. Both depend on gameplay assumptions outside this ten-mission bridge campaign. Reviewed against [GAMES](https://github.com/QSOLKCB/GAMES/tree/7e0a9019d07b491cffc9b698fa51acdb843c49cc), whose root licence is MIT.

## Executed checks

The original 558-file VANILLAJS export matched the pinned Git blobs. A fresh test export included the tactics lab fixture. The eight module suites passed 70/70 in Node 22.18.0 and Bun 1.4.5. The three earlier Games2 space games passed 76/76 tests in each runtime.

```sh
# Pinned VANILLAJS root, Bash
files=(tests/{orbital-physics,time,math,chip-audio,flight,sensing,tactics,narrative}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Accepted Games2 root
node --test --experimental-test-isolation=none tests/{starward-signal,astrolance-*,void-*}.test.mjs
bun test tests/{starward-signal,astrolance-*,void-*}.test.mjs
```

A separate 1,000-cycle exercise in each runtime tested clock interruptions, bounded chip rendering and 1,000 circular orbits of 1,024 steps each. Maximum position error was below 0.000083 of orbital radius and relative energy error stayed below 3.55 × 10⁻¹⁰. [Cartridge tests](../tests/watch-package.test.mjs) independently check the physical orbit, invalid updates, snapshot isolation and the mission positions including wraparound. The game table agrees with a continuous reference circle within 0.02% of the contact radius. These checks do not imply general cross-engine floating-point, device or pixel identity. See the [guide](README.md) for gameplay evidence and limitations.
