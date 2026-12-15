# Signal Bastion · TOWER_DEFENCE-001

Games2 owns the maps, waves, tower and enemy rules, interface, [pixel art](src/art.js), [music and effects](src/sound.js) and cartridge illustration. The [catalogue](../docs/GAME_IDEAS.md) supplied the genre. All runtime code and assets ship locally. The game contains no commercial game content, sampled soundtrack, engine demo or ARCADE2 source.

## Games2 adapters

[Void Circuit at #33](https://github.com/QSOLKCB/Games2/tree/d4d5fe7397424f3afe8b77b93e62da45ff51263b/space-arena) supplied the Apache-2.0 [campaign selector](src/tour.js), [build](scripts/build.mjs) and [verification](scripts/verify.mjs) entry points byte for byte. The [installer](src/offline.js) changes only the expected manifest slug. [Package metadata](scripts/package.mjs) supplies the game inventory and engine blobs to the [Games2 packager](../scripts/cartridge-package.mjs). The worker can control only this cartridge's directory. The campaign uses `games2.tower-defence.cleared.v1`.

The Web Audio device controls adapt [Astrolance sound.js](https://github.com/QSOLKCB/Games2/blob/e370b624e5b45e288f328e7eb0ba0e050c2eaf30/star-rail/src/sound.js) at `e370b624e5b45e288f328e7eb0ba0e050c2eaf30` under Apache-2.0. Signal Bastion owns the compositions, instruments, effects, wrapping stereo echoes and duplicate cue suppression.

## VANILLAJS v3.1.0

The [release source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) resolves to commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The [module catalogue](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) has an internal release field of `1.0.0`, blob `49d6594036141b76d733db952eb3baf40995c559` and SHA-256 `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`.

The [complete pin](vendor/vanillajs/ENGINE_PIN.json) lists the three Git blobs. Each is experimental pure JavaScript under Apache-2.0, with no imports and an empty declared dependency list. The source files, licence and full notices match the Git objects byte for byte. Copyright 2026 QSOL–IMC / Trent Slade and contributors.

| Shipped path under `vendor/vanillajs/` | SHA-256 |
| --- | --- |
| [modules/navigation/index.js](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [modules/time/index.js](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [modules/chip-audio/index.js](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

### Fit and constraints

- [NavigationGrid and FlowFieldSearch](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md) share one shortest-distance field across all ground arrivals. The immutable grid has uniform cardinal costs and a 65,536-cell limit. Signal Bastion maps column and row directly to the grid's X and Z axes. A single goal on a 16 × 10 board takes at most 160 expansions. Each reachable step reduces cost by one. Equal paths prefer north, west, east, then south. The field describes one occupancy snapshot. [Game routing](src/routes.js) owns rebuilding and admission after edits. The engine does no traffic control.
- [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) accepts finite nonnegative seconds and a speed multiplier from 0 to 4. It bounds catch-up and clears accumulated time on pause. The game owns wall-clock sampling and input cancellation.
- [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) supplies `makeChipWave`, `createChipAudio`, `CHIP_AUDIO_RATE` and `PAULA_CLOCK`. Four signed 8-bit voices yield 48 kHz stereo PCM. The mixer accepts at most 128 events, 262,144 input samples and 384,000 output frames per score. The game owns device playback.

The alternative `tilemap` module adds `motion2d` body sweeps and `sprite2d` atlases. The grid needs only occupancy and routes. The game draws its own sprites directly on Canvas. The `combat2d` actor model targets bounded hitboxes, melee windows and contact resolution for up to 64 actors. Here towers need map-wide target priorities, air and ground filters and individual effects, which the game handles locally.

## ARCADE2 assessment

[Main after #13](https://github.com/QSOLKCB/ARCADE2/commit/7f3b3f62d70e56703faed738d9649e0d36ea16d7) had [no changed paths](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) against the inspected Generation I candidate `5b5c6687800c49255b82be2ce02bd49427383f8c`, tree `3edc7ce17ea043f3c33820f715d79a0232e5ebde`. The [roadmap](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/ROADMAP.md) lists selection, pathfinding, construction, economy and AI as future labs. Classic RTS qualification (A2-020) and integrated qualification (A2-030) remain targets. The [transfer study](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md) grants no transfer approval.

[BREACH](https://github.com/QSOLKCB/ARCADE2/tree/5b5c6687800c49255b82be2ce02bd49427383f8c/breach) provided a useful comparison. Its `director.js` accounts for pending, reserved, active and spent threats and settles a wave once. Its `world.js` and `sim.js` track stocks, purchases and discarded resources. They depend on room geometry, avatar interactions and a specific combat loop. There is no qualified standalone strategy module here. Signal Bastion imports none of these files or their dependencies.

## Executed donor checks

The VANILLAJS suites passed 105/105 on Node 22.18.0 and 105/105 on Bun 1.4.5. An initial partial test export omitted `api/audio/effects.js` required by the upstream arcade combat fixture. Restoring the original `api/` tree from that commit fixed the export. The complete reruns included the RTS and flow labs, clock and mixer limits, route oracles and the three evaluated alternatives. From the pinned VANILLAJS checkout with Bash, run

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,navigation,flow-fields,rts-lab,flow-lab,tilemap,arcade-foundation,sprite2d}.test.js
bun test tests/{time,chip-audio,navigation,flow-fields,rts-lab,flow-lab,tilemap,arcade-foundation,sprite2d}.test.js
```

The ARCADE2 comparison passed 23/23 on Bun 1.4.5, including the 1,024 paired director trials. From the inspected ARCADE2 candidate, run

```sh
bun test tests/breach-{director,economy,adversarial}.test.js
```

These results cover the donors. See the [game guide](README.md) for cartridge-specific qualification.
