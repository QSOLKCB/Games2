# Titan Relay source record

MECH_SIM-001 is an original Games2 game. The [ideas catalogue](../docs/GAME_IDEAS.md) gave a genre reference. The districts, frames, objectives, rules, music, art and progression belong to this cartridge. See the [licence](LICENSE), [notice](NOTICE), [donor catalogue](../docs/DONOR_CATALOGUE.md) and [engine policy](../docs/ENGINE_INTEGRATION.md).

## Accepted Games2 sources

The base is [Solstice Wing, PR #45](https://github.com/QSOLKCB/Games2/pull/45), merge [`9d246aef5e26b409df73c135baeca7c0c9eef9eb`](https://github.com/QSOLKCB/Games2/commit/9d246aef5e26b409df73c135baeca7c0c9eef9eb), tree `1b6712f660ada679781b14ceff89b2e4eea9a0e6`.

- [Solstice Wing](https://github.com/QSOLKCB/Games2/tree/9d246aef5e26b409df73c135baeca7c0c9eef9eb/wing-squadron) supplied the campaign selector, input handling, installation, packaging and browser test patterns under Apache-2.0. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) match those files exactly. [offline.js](src/offline.js) changes the cartridge name. [package.mjs](scripts/package.mjs) gives the [packager](../scripts/cartridge-package.mjs) the complete source inventory and module identities. Generated worker caches are separate for each game, scope and version.
- The [Solstice Wing audio module](https://github.com/QSOLKCB/Games2/blob/9d246aef5e26b409df73c135baeca7c0c9eef9eb/wing-squadron/src/audio.js) and [device tests](https://github.com/QSOLKCB/Games2/blob/9d246aef5e26b409df73c135baeca7c0c9eef9eb/tests/wing-audio.test.mjs) supplied the playback lifecycle, buffer and mixing techniques. The 12/8 compositions, timbres, hydraulic motor and cues are new.

The accepted cabinet manifest SHA-256 is `966169a70b3a1773804703218df30e7e40d34c1bc3d6cd5088d83fcd63c5bea9`. Its registry digest matches [cartridges.json](https://github.com/QSOLKCB/Games2/blob/9d246aef5e26b409df73c135baeca7c0c9eef9eb/cartridges.json) at that merge. The [evidence script](scripts/evidence.mjs) compares all 31 prior packages and their complete file lists. It recomputes the hashes of every built game file, replays all 30 mission and frame combinations from serialized controls and records input and state digests.

## Immutable VANILLAJS v3.1.0

The [pinned source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. The six selected modules are experimental pure JavaScript. `geometry` imports `collision`, which imports `math`. The other three modules have no dependencies. The [receipt](vendor/vanillajs/ENGINE_PIN.json) lists each Git blob. The shipped modules, licence and notices match their original bytes.

| File | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [collision](vendor/vanillajs/modules/collision/index.js) | `99c0f4bc106d4162fc5bea057a7108d7cf52526279b2a8ad4e4f27c1f0e6f5c1` |
| [navigation](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [geometry](vendor/vanillajs/modules/geometry/index.js) | `186c7e4a930deece17a7b6f739f796ab75b0e0381631364ce6f7928a0544c8e2` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

## Movement and clearance

[game.js](src/game.js) owns the 20 Hz walk, swivel, heat, energy, crew load, damage and mission rules. Ground speed depends on frame, commanded direction, condition and surface. [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) bounds catch-up. Math supplies clamping and seeded scenery. The [audio module](src/audio.js) uses the [four-voice chip mixer](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) at 48 kHz. Audio and drawing run independently of the simulation clock.

- [Collision](vendor/vanillajs/modules/collision/index.js) sweeps a cube with 3.8 m half-width centred at height 8 m. `moveAndSlide` removes inward velocity on contact and permits up to six slide iterations. The game keeps the old position on truncation. Animated limbs and camera motion have no collision authority.
- [Geometry](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L50-L60) indexes the same static buildings and boundary walls. `StaticAABBIndex` snapshots up to 65,536 uniquely named boxes and bounds coordinates to ±10⁹ m. Segment queries take an origin and displacement and preserve original collider indices and stable ID ties. Moving actors stay outside the static index. Changing the map requires a new snapshot.
- [Navigation](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L84-L120) provides the immutable X/Z grid and four-neighbour A* search. Each 15 × 15 district uses 24 m cells. Searches admit at most 225 expansions. Failed searches return no partial path. The guide skips grid waypoints only when a segment with the walker's clearance fits. Routes are cached per district outside replay state, with a bound of 384 entries. Wet and hot ground change the cost of travel to the pilot. The grid search minimizes cell count.

## Other candidates reviewed

| VANILLAJS module | Decision |
| --- | --- |
| [vehicle3d](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/VEHICLE3D_API.md) | Models a wheeled chassis, gearing and suspension. Titan Relay uses powered walking with independent body and cockpit rotation. |
| [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Adds a perception snapshot and ordering policy. The game already has a static index and chooses contacts with mission-specific priorities. |
| [ballistics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/modules/ballistics/index.js) | Advances vertical motion under gravity. District travel is grounded on a level plane. |
| [weapon-feel](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WEAPON_FEEL.md) | Adds a separate first-person game controller and combat timers. The fictional walker uses heat and shared energy with one tick-based input model. |
| [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | Plans visibility and detail for retained mesh batches and adds render-lit. [art.js](src/art.js) projects its own clipped geometry into Canvas 2D. |

The following comparisons contributed no source or assets.

- [Strike Pixel](https://github.com/QSOLKCB/Games2/blob/9d246aef5e26b409df73c135baeca7c0c9eef9eb/strikepixel/src/bots.js) uses grid routes and 3D movement in a 60 Hz character arena. Its older VANILLAJS v2.5.0 package carries the same bytes for time, math, collision, navigation and geometry. [Iron Citadel](https://github.com/QSOLKCB/Games2/blob/9d246aef5e26b409df73c135baeca7c0c9eef9eb/mech-rts/src/game.js) and [Frontline Works](https://github.com/QSOLKCB/Games2/blob/9d246aef5e26b409df73c135baeca7c0c9eef9eb/combined-arms-rts/src/spatial.js) use navigation for formations and dynamic construction in strategy games.
- [ARCADE2 Breach](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/breach/world.js) updates door blockers and uses separate X and Y sweeps. [Iron Front](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/iron/sim.js) uses side-view motion. These Apache-2.0 labs operate in two dimensions. A [comparison](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) found zero changed files from the 314-file archive checked against Git.
- [CorpoWars3d](https://github.com/QSOLKCB/CorpoWars3d/tree/5701949e4ef7047b715db808b777450c3bf49d53/src) combines squad control, a tactical map and a software renderer with a stationary camera cache. [DRONE-RACER](https://github.com/QSOLKCB/DRONE-RACER/blob/90c393e3abd535c7fb2a0a431f4176f9408356e7/src/game.js) uses free flight and race gates. Both are Apache-2.0. [Blackstar AGA](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/BLACKSTAR_AGA/renderer.js) uses a sector-based first-person stage in [GAMES](https://github.com/QSOLKCB/GAMES/blob/7e0a9019d07b491cffc9b698fa51acdb843c49cc/LICENSE), whose root licence is MIT.

## Executed checks

The 558-file VANILLAJS export and a fresh 149-file test subset matched the immutable Git objects. Thirteen upstream suites passed 96/96 checks each in Node 22.18.0 and Bun 1.4.5. Selected tests of previous Games2 titles passed 85/85 in each runtime. Separate Bun checks passed 72/72 for ARCADE2 and 29/29 for CorpoWars3d.

```sh
# VANILLAJS v3.1.0 root, Bash
files=(tests/{time,math,collision,navigation,chip-audio,geometry-layer2,geometry-opt,geometry-batch,sensing,vehicle3d,world-vis,ballistics,weapon-feel}.test.js)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# Accepted Games2 root
files=(tests/{wing-*,citadel-*,works-spatial}.test.mjs strikepixel/tests/world.test.mjs)
node --test --experimental-test-isolation=none "${files[@]}"
bun test "${files[@]}"

# ARCADE2 and CorpoWars3d roots respectively
bun test tests/{breach,iron}-*.test.js
bun test tests/{physics,fps}.test.js
```

A separate local exercise per runtime used 1,000 seeded 13 × 10 grids. An independent breadth-first search agreed with A* on all 584 reachable and 416 disconnected pairs. Every one of the 12,338 route steps cleared a continuous sweep. All 16,000 indexed casts matched exhaustive collision queries. The exercise also covered clock interruptions and chip buffers. The observed digests matched across these two runtimes for the sampled inputs.

The [district checks](../tests/titan-routes.test.mjs) compare the authored layouts with continuous motion and indexed visibility on every cardinal edge from free ground. [Package checks](../tests/titan-package.test.mjs) cover source identity, tampering, rebuilt packages, contact edges and route budgets. See the [game guide](README.md) for controls and qualification evidence.
