# Circuit Critters source record

Games2 owns the drivers, karts, items, race rules, courses, artwork and music in KART_RACER-001. The [catalogue](../docs/GAME_IDEAS.md) supplied a genre reference. No commercial characters, tracks, recordings or assets enter the game. See the [licence](LICENSE) and [notice](NOTICE).

## Accepted Games2 revision

The base is [#41](https://github.com/QSOLKCB/Games2/pull/41) at [`4a9208c11441f7a6bfbca385229d36999dbe6044`](https://github.com/QSOLKCB/Games2/commit/4a9208c11441f7a6bfbca385229d36999dbe6044), tree `e5b45da68a72213b554a445881a7ea99cf53ca9f`.

- [Cipher Atlas](https://github.com/QSOLKCB/Games2/tree/4a9208c11441f7a6bfbca385229d36999dbe6044/future-detective) supplied the campaign menu, packaging, offline installation, device and Web Audio lifecycle patterns and browser checks. [tour.js](src/tour.js), [build.mjs](scripts/build.mjs) and [verify.mjs](scripts/verify.mjs) are byte-identical. [offline.js](src/offline.js) checks the new package slug. Progress uses `games2.kart-racer.cleared.v1`.
- [Neon Apex](https://github.com/QSOLKCB/Games2/blob/4a9208c11441f7a6bfbca385229d36999dbe6044/neon-apex/src/world.js) demonstrated the same road API at 60 Hz for a checkpoint race with three pace cars. Its time, math and road-arcade files match the upstream blobs here. Circuit Critters has six karts using a common driving model, two-lap races, item effects and cup standings. Course design, presentation and race code belong to the new cartridge.
- The [package adapter](scripts/package.mjs) gives the [shared packager](../scripts/cartridge-package.mjs) a closed inventory. The generated worker uses a cache specific to this slug, scope and version. The [evidence script](scripts/evidence.mjs) compares each retained file and all 27 package records with the #41 site manifest, SHA-256 `e6a8fb36d602ae72a0764d50e07ff9d54f2114f6613d1b18cdd2096412553ec3`. It recomputes file and package hashes and records input and state digests from ten races.

## VANILLAJS v3.1.0

The [immutable source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) is commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. The four experimental pure JavaScript modules are unmodified. The [receipt](vendor/vanillajs/ENGINE_PIN.json) lists each Git blob. The only import within this set is clamp from math into road-arcade.

| Local file | SHA-256 |
| --- | --- |
| [time](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [math](vendor/vanillajs/modules/math/index.js) | `4f4ebf0786b97342c11004b8830a535890b16693458a0436edb1fc581a411da7` |
| [road-arcade](vendor/vanillajs/modules/road-arcade/index.js) | `d887ab6edec499057c75529e0a850a3edc7438fd7c0fdb302d57deca398e24fa` |
| [chip-audio](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

[Road handling](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/OUTRUIN_INTEGRATION.md#road-local-vehicle-api) comes from the VANILLAJS adaptation of [Outruin](https://github.com/QSOLKCB/Outruin/tree/c9a0839fa1f8329f3eee4c7fd8637ae78cbad8c7) at `c9a0839fa1f8329f3eee4c7fd8637ae78cbad8c7`, Apache-2.0. The [upstream receipt](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/demos/pursuit-lab/PROVENANCE.json) identifies the original driving and simulation files. Their Git blobs and SHA-256 values match the pinned Outruin files, as do its licence and notice. The receipt's adaptation hash matches our road-arcade copy.

Distances are in metres. Positive offset goes right and positive distance follows the road forward. In world coordinates that convention uses +Y up and −Z forward. The module interpolates 2–128 periodic curvature samples within ±0.05 per metre. The vehicle accepts 0.001–0.1 second steps, steering in [−1, 1] and throttle, brake and boost in [0, 1]. It computes a lateral response and shoulder resistance. Game code handles contacts, drift charge and pickups. The model approximates handling and makes no claim of rigid-body accuracy or identical floating-point arithmetic across engines.

[FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#L218-L231) bounds catch-up and clears pending time on pause changes. [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) mixes four signed 8-bit sample voices at 48 kHz. It limits each score to 128 events, 262,144 sample bytes and 384,000 stereo frames.

## Other candidates reviewed

- [vehicle3d](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/VEHICLE3D_API.md) needs a surface sampler for suspension, tyre friction and world-space motion. [render-lit](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/RENDER_LIT_API.md) draws material meshes in WebGL1. [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) culls retained static mesh batches. This game projects a road into a Canvas scene and has no mesh or suspension data to supply those modules.
- [STREET-RACER at 03c038c4](https://github.com/QSOLKCB/STREET-RACER/tree/03c038c401b3dada8646aa0c5791617d09683b00/shared/racer) uses Q16.16 positions and a 60 Hz race core. Its frame adapter collects events before playback and stops catch-up at the finish. Its road projection uses the donor's courses and track compiler. These are comparisons only. See its [separate provenance](https://github.com/QSOLKCB/STREET-RACER/blob/03c038c401b3dada8646aa0c5791617d09683b00/docs/PROVENANCE.md).
- [ARCADE2](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md) has a read-only transfer proposal. Its speedrun observer extracts 60 Hz splits and position traces from platform runs. The listed entries supply no qualified kart simulation. The [inspected archive](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) at `5b5c6687800c49255b82be2ce02bd49427383f8c` has zero file differences from reviewed main `7f3b3f62d70e56703faed738d9649e0d36ea16d7`. No ARCADE2 or STREET-RACER source or assets are shipped.

## Executed donor checks

Git blob comparisons covered 153 exported VANILLAJS files, 314 ARCADE2 files, seven STREET-RACER files and four Outruin files. Node 22.18.0 and Bun 1.4.5 each passed 54 upstream VANILLAJS tests and eight Neon Apex tests. Bun passed 27 ARCADE2 tests. Run each group in the corresponding repository at its pinned revision using Bash.

```sh
# VANILLAJS
node --test --experimental-test-isolation=none tests/{time,chip-audio,math,road-arcade,vehicle3d,render-lit,world-vis}.test.js
bun test tests/{time,chip-audio,math,road-arcade,vehicle3d,render-lit,world-vis}.test.js
# Games2
node --test --experimental-test-isolation=none neon-apex/tests/world.test.mjs
bun test neon-apex/tests/world.test.mjs
# ARCADE2
bun test tests/{speedrun,lancer-input,lancer-records}.test.js
```

A separate 1,000-cycle exercise in each runtime started a stationary vehicle at the outer shoulder, alternating sides across the ten curves. Full throttle and steering towards the road brought it back within 131 ticks at 60 Hz in every sample. This isolated response test excludes other karts and course features. It also checked curve ownership, wraparound, input bounds, clock pause and hitch limits, and chip rendering. See the [guide](README.md) for gameplay qualification and limitations.
