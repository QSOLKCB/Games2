# Rival Circuit engineering record

STREET_DUEL-001 builds on Games2 [Friction Arena, merged PR #30](https://github.com/QSOLKCB/Games2/pull/30) at `526b6bbedb5ff181ff9d5b108ae1994d4e71c5f6`. The catalogue reference supplies historical genre context only.

## Original work and reuse

Games2 owns the new court rules, couriers, controls, CPU, stage progression, hit resolution, ring trajectories, interface, soundtrack and illustrations. Ten original 32×32 indexed head portraits have open-eye and blinking frames. Each articulated runner uses its head atlas and a per-courier stance. The ten landscapes use authored palettes, skyline geometry, water reflections and moving lights. The cabinet illustration can be regenerated with `node street-duel/scripts/card.mjs > cabinet/assets/street-duel.svg` from the repository root. Three original four-channel loops and eighteen sound cues render locally to signed stereo PCM. No imported character designs, commercial media, remote fonts or audio recordings.

From [accepted Games2](https://github.com/QSOLKCB/Games2/tree/526b6bbedb5ff181ff9d5b108ae1994d4e71c5f6/arena-fighter), reuse the campaign selector, package entry points, offline helper, device source handling and browser test harness. Adapt the roster storage, input mapping, controller axes, worker identity and presentation for this game. The combat simulation has its own movement, guard, command, shot, training and round logic. No ARCADE2 code or upstream game demo is included. No changes to VANILLAJS.

## Immutable source closure

[QSOLKCB/VANILLAJS v3.1.0](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) at `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. Inspected the public contracts, source, tests, licences and `MODULES.json` (Git blob `49d6594036141b76d733db952eb3baf40995c559`, SHA-256 `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`). The five experimental modules are leaves with no transitive imports. No patches. The [engine pin](vendor/vanillajs/ENGINE_PIN.json) lists individual Git blobs and the [package definition](scripts/package.mjs) verifies the selection. Each source and upstream notice was compared byte for byte with the immutable archive.

| Upstream file | SHA-256 | Use |
| --- | --- | --- |
| `modules/time/index.js` | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` | FixedClock |
| `modules/motion2d/index.js` | `fb50d25a6c502e294a10c5daf9b227988d4465363c38cb428415383653e7e789` | Integer platform movement through stepBody2D |
| `modules/combat2d/index.js` | `b8a2917f093f186a6646d6cbe429955b13b02eeb928188d660bcbee81a92bd44` | Attack definitions, plain inputs, closed boxes, overlaps, swept contact fractions |
| `modules/sprite2d/index.js` | `c9876733224f9bcda13e086d20e5cdcc8e2616df109f07587c37eabb2f4c12e9` | Validate authored frames, pack RGBA and masks with buildSpriteAtlas |
| `modules/chip-audio/index.js` | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` | makeChipWave and createChipAudio |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` | Apache-2.0 |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` | Upstream attribution |

The projectile module was evaluated. This game needs per-tick acceleration, delay, return ownership, bending paths and relative sweeps against other moving rings. The combat module already supplies the required exact segment test. Retaining only that primitive keeps the trajectory policy in the cartridge and avoids an additional projectile dependency closure.

## Simulation and budgets

- The constructor admits a plain options record. Every step validates both integer button masks in 0–511 before advancing. Public inspection returns a detached copy. The CPU uses only resolved state, its own decision queue and a seeded 32-bit generator. Reaction intervals shorten from 26–30 ticks to 8–12.
- Simulation is 60 Hz. Elapsed time is capped at 100 ms with at most six catch-up steps. Pause clears accumulated debt, pending player edges and device holds. Combat age starts at zero. Windup precedes the first active age, followed by recovery. Impact freeze accepts commands while combat ages and the round clock stand still.
- Distances use eight integer subunits per pixel. Runner centres stay between x = 24 and 456 pixels and heights between 0 and 123. A vertical separation below 48 pixels requires a horizontal gap of 28. Fast falls and heel dives increase gravity within the same terminal speed of 92 subunits per tick. Commands buffer for seven active ticks. Meter stays between 0 and 90.
- Each strike connects at most once. Relative ring motion is swept from previous centres against closed boxes. Sort exact contact fractions by cross multiplication, then prefer clashes at equal time and use ring IDs for stable order. A simultaneous melee hit takes precedence over a ring on the same recipient. Resolve both defences from the pre-impact poses. Mutual contacts can trade. No rendering or audio time enters a combat calculation.
- At most 12 rings, 158 retained ticks per ring, two reversals and 16 recent impact records. A competitive round lasts at most 3,000 active ticks plus freezes. At most three rounds per match. Practice stops at 108,000 total ticks. The 480×252 image uses at most ten backdrop pairs, ten portrait sheets, one looping track and six simultaneous effect sources. Each music loop uses 88 events at 48 kHz, below the donor limits of 128 events and eight seconds.

[Qualification](docs/QUALIFICATION.md) · [Player guide](README.md) · [Progression gates](ROADMAP.md)
