# Astrolance · source and asset record

STAR_RAIL-001 starts from [Games2 after #33](https://github.com/QSOLKCB/Games2/tree/d4d5fe7397424f3afe8b77b93e62da45ff51263b), tree `92ff3b44f01d0068e2eb901541d4d19d0b04f349`. Games2 owns the rail paths, mission designs, ships, environments, interface, cartridge illustration, scoring rules and synthesized music and effects. The [original catalogue](../docs/GAME_IDEAS.md) supplied the genre reference. The package includes no commercial game code, likenesses, assets, sampled music, engine demo or ARCADE2 lab.

## Games2 reuse

[Starward Signal](../starward-signal/src/world.js) uses a 60 Hz planar motion model, a battery and relay objectives. [Void Circuit](../space-arena/src/game.js) uses a 30 Hz arena with planar inertia and swept contacts. Both separate their timing and display from the simulation. Astrolance uses that separation and Void Circuit's clock rate. Its rail motion, depth ordering and encounters belong to this game. Neither game's planar physics enters the dependency set.

The [campaign selector](src/tour.js), [build](scripts/build.mjs) and [verification](scripts/verify.mjs) entry points are identical to the copies in Void Circuit at that baseline. The [installer](src/offline.js) changes only the expected game identifier. The [package definition](scripts/package.mjs) supplies the file list and engine blobs to the Games2 [builder and verifier](../scripts/cartridge-package.mjs). Its worker covers only the `star-rail/` URL scope. Source and licence notices ship in the package.

## VANILLAJS pin and closure

[VANILLAJS v3.1.0](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) resolves to commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) still carries its internal `1.0.0` field. Its blob is `49d6594036141b76d733db952eb3baf40995c559` and SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`.

The complete [pin](vendor/vanillajs/ENGINE_PIN.json) has two experimental, pure JavaScript modules with Apache-2.0 headers, no imports and empty catalogue dependency lists. Both modules, the licence and the full upstream notice match the Git objects byte for byte. Copyright 2026 QSOL–IMC / Trent Slade and contributors. No local patches.

| Path under `vendor/vanillajs/` | SHA-256 |
| --- | --- |
| `modules/time/index.js` | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| `modules/chip-audio/index.js` | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

- [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) accepts finite, nonnegative elapsed seconds. It advances the game in fixed steps of 1/30 s. Pausing clears the accumulated fraction. The caller owns the wall clock.
- [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) supplies `makeChipWave`, `createChipAudio`, `CHIP_AUDIO_RATE` and `PAULA_CLOCK`. The pure mixer admits at most 128 events, 262,144 source samples and 384,000 output frames per score. Four signed 8-bit voices feed 48 kHz stereo PCM. [Astrolance](src/sound.js) owns composition and playback. Audio timing and rendered pixels depend on the host.

## Evaluated alternatives

| Reviewed module | Contract and decision |
| --- | --- |
| `flight` | Integrates six degrees of freedom with math and collision dependencies. Astrolance follows prescribed routes with authored branches. |
| `trajectory` | Models guided motion at 120 Hz against constant-velocity boxes. The game owns encounter timing and depth mechanics on its 30 Hz rail. |
| `render-lit` | Requires WebGL1, retained meshes and a material pipeline. The game draws its own projected scenery and ships. |
| `weapon-feel` | Composes first-person aim and buffered trigger recipes with combat timers. The rail game owns its reticle, energy and upgrade rules. |

## Executed donor checks

The 51 upstream tests below passed on Node 22.18.0 and the same 51 passed on Bun 1.4.5. The run used a Git archive at the pinned commit with the tests and required demo fixtures. It checked clock and audio admission, replay and the four alternatives. The lit renderer tests use a simulated graphics device. Browser and campaign qualification are recorded separately in the [game guide](README.md).

From that VANILLAJS revision using Bash, repeat with

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,flight,trajectory,render-lit,weapon-feel}.test.js
bun test tests/{time,chip-audio,flight,trajectory,render-lit,weapon-feel}.test.js
```
