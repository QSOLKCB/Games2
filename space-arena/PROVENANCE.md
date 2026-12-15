# Void Circuit source and audio record

SPACE_ARENA-001 uses the [Games2 tree at a946aee](https://github.com/QSOLKCB/Games2/tree/a946aee9b18ab70af7090f8801c2471d67456370) as its starting point. The campaign selector is the shared Games2 copy. The installer uses the same update policy with the game identifier changed to `space-arena`. The [package definition](scripts/package.mjs) supplies the approved file list to the Games2 builder, verifier and service worker template. Offline installation stays within the game's own URL scope.

Games2 owns the arenas, hazards, ships, pilot controls, visual effects, cartridge illustration, rules, scoring and music. All sound comes from locally generated waveforms. The [catalogue](../docs/GAME_IDEAS.md) supplies the genre reference. No commercial artwork, maps, audio, game code, ARCADE2 lab or VANILLAJS demo ships with this game.

## Reviewed engine

[VANILLAJS v3.1.0](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) resolves to commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) has Git blob `49d6594036141b76d733db952eb3baf40995c559` and SHA-256 `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`. Its internal release field still reads `1.0.0`. The tag and resolved commit identify the snapshot.

All four selected source files carry Apache-2.0 headers and declare empty dependency lists. They are experimental pure JavaScript. The [pin](vendor/vanillajs/ENGINE_PIN.json) lists the exact paths and Git blobs that source verification checks. Byte comparison against the Git objects covered all four modules, the upstream licence and the full notice. No local patches were applied.

| Path under `vendor/vanillajs/` | SHA-256 | API or attribution |
| --- | --- | --- |
| `modules/motion2d/index.js` | `fb50d25a6c502e294a10c5daf9b227988d4465363c38cb428415383653e7e789` | `direction2D` |
| `modules/combat2d/index.js` | `b8a2917f093f186a6646d6cbe429955b13b02eeb928188d660bcbee81a92bd44` | `sweepContact2D` |
| `modules/time/index.js` | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` | `FixedClock` |
| `modules/chip-audio/index.js` | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` | `makeChipWave`, `createChipAudio` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` | Apache-2.0 |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` | Upstream attribution |

### Selection and limits

- The flight module integrates 3D bodies and orientations with dependencies on math and 3D box collision. Orbital physics integrates central gravity in SI units. Void Circuit uses planar inertia and steering in a bounded 960 × 540 arena. A 30 Hz fixed clock drives the game. The direction table supplies 16 integer vectors scaled by 4,096. Void Circuit interprets the second component as positive down in screen space.
- Integer positions use 16 subunits per logical pixel, so one engine unit of 256 subunits corresponds to 16 pixels. The closed 2D sweep returns a rational first contact. Its bounds are ±1,000,000 subunits per coordinate, ±4,096 per displacement component and 0–512 for radius. No 3D solver participates. Browser pixels, audio timing and floating-point calculations across devices have no bit-identity guarantee.
- The soundtrack module sequences phrases through a separate audio2d dependency. The [game score](src/sound.js) uses chip-audio directly for four-channel stereo synthesis at 48 kHz. Five harmonic progressions each have two melodies. Each four-bar loop has 104 events and at most 384,000 frames. The ten cues and percussion use generated tones, a descending drum sweep and seeded noise. Playback starts muted. The Web Audio adapter keeps one music buffer and at most six active effects. Pausing stops all voices.

## Upstream checks

Node 22.18.0 passed 83 checks against the pinned Git archive, covering the four selected modules and the alternatives above. Early partial exports lacked soundtrack demo fixtures and then shared API and geometry files. Those incomplete runs are excluded. The final run included the test-only dependencies. To repeat in a full checkout of the pinned VANILLAJS commit, use Bash and Node 22.

```sh
node --test --experimental-test-isolation=none tests/{motion2d,arcade-foundation,chip-audio,time,flight,collision,orbital-physics,soundtrack,soundtrack-sequence}.test.js
```

[Game guide and verification](README.md) · [Review gates](ROADMAP.md)
