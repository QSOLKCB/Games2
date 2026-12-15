# Stellar Command · STAR_COMMAND_RTS-001

Games2 owns the factions, scenarios, economy, orders, AI, interface, artwork and score. The [original ideas catalogue](../docs/GAME_IDEAS.md) supplied the genre reference. No commercial game assets, sampled soundtrack, engine demo or ARCADE2 source ships in this cartridge.

## Games2 source

[Signal Bastion at #35](https://github.com/QSOLKCB/Games2/tree/b298db6672e4e5ceeae0f477441a3abf72e1bb74/tower-defence) is the accepted starting revision `b298db6672e4e5ceeae0f477441a3abf72e1bb74`, tree `b0f2ad282219bcfaa06bc9cca98d4a91406f06fa`.

- The [campaign selector](src/tour.js), [builder](scripts/build.mjs) and [verifier](scripts/verify.mjs) match that source byte for byte. The [offline installer](src/offline.js) changes only the expected manifest slug. The [package definition](scripts/package.mjs) binds the local inventory and module identities to the [Games2 packager](../scripts/cartridge-package.mjs). Its worker is scoped to `star-command-rts/`. The campaign key is `games2.star-command-rts.cleared.v1`.
- The [input adapter](src/input.js) carries over the focus, disconnect and neutral gamepad checks from Signal Bastion and maps them to RTS controls.
- [Stellar Command audio](src/sound.js) adapts the device lifecycle, bounded playback and stereo mixing approach of [Signal Bastion](https://github.com/QSOLKCB/Games2/blob/b298db6672e4e5ceeae0f477441a3abf72e1bb74/tower-defence/src/sound.js) under Apache-2.0. The ten themes in 5/4, instruments and cue recipes are original to this game.

## VANILLAJS v3.1.0

The [source pin](vendor/vanillajs/ENGINE_PIN.json) records the complete set of runtime modules and their Git blobs. The [release](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) resolves to `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. [MODULES.json](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/MODULES.json) retains its internal release field of `1.0.0`, blob `49d6594036141b76d733db952eb3baf40995c559`, SHA-256 `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`.

The three experimental pure JavaScript modules have Apache-2.0 headers, empty declared dependency lists and no imports. Their source files, licence and full notices match the upstream Git objects byte for byte. Copyright 2026 QSOL–IMC / Trent Slade and contributors.

| Shipped path under `vendor/vanillajs/` | SHA-256 |
| --- | --- |
| [modules/navigation/index.js](vendor/vanillajs/modules/navigation/index.js) | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` |
| [modules/time/index.js](vendor/vanillajs/modules/time/index.js) | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` |
| [modules/chip-audio/index.js](vendor/vanillajs/modules/chip-audio/index.js) | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` |

### Public contracts

- [Navigation](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md) models immutable grids of up to 65,536 cells with four cardinal neighbours and uniform edge costs. The [sector maps](src/maps.js) use 32 columns and 20 rows. The 640-cell grid fits the default search budget of 4,096. A* returns a complete shortest path or a failure status. An expansion budget counts settled cells. Formation search accepts 1 to 256 destinations. A [selection](src/rules.js) holds up to 32 units. The search can return partial destinations and proves connectivity to the anchor only. The consumer must check each unit's route, handle occupancy changes and resolve conflicting orders. The [RTS Lab](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c/demos/rts-lab) illustrates these separate policies in `worlds.js`, `traffic.js` and `flow-worlds.js`.
- [FixedClock](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/API.md#fixedclock) accepts finite nonnegative seconds and a multiplier from 0 to 4. It bounds catch-up and clears accumulated time on pause. The [game clock](src/rules.js) uses 15 ticks per second. The game owns wall-clock sampling and input cancellation.
- [Chip audio](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/CHIP_AUDIO_API.md) generates four signed 8-bit voices and mixes 48 kHz stereo PCM. Limits per score are 128 events, 262,144 input samples and 384,000 output frames. The caller owns Web Audio activation and playback.

### Additional modules evaluated

| Module | Suitability for this simulation |
| --- | --- |
| [sensing](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/SENSING_API.md) | Checks every point in an immutable 3D snapshot with at most 64 targets and 256 static boxes. A moving target requires rebuilding the snapshot. It supplies no explored terrain memory. [Game spatial rules](src/spatial.js) own tile visibility and obstacle checks. |
| [tactics](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/TACTICS_API.md) | Turn-based squad orders for at most 12 units and 24 cover blocks, with suppression and a single objective. This game needs continuous orders, production and economic decisions. |
| [world-vis](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/WORLD_VIS_001.md) | Plans camera frustum culling and detail levels for up to 128 static 3D mesh batches. Camera position must have no effect on what each faction knows. |
| [navigation-pool](https://github.com/QSOLKCB/VANILLAJS/blob/d6da91b91374d28bdd7c201d214f5618b247904c/docs/NAVIGATION_POOL.md) | A serial A* workspace tied to one grid. Each obstacle edit requires a new workspace. The cartridge uses the existing navigation module without this optional dependency. |

## ARCADE2 handoff review

GitHub [main after #13](https://github.com/QSOLKCB/ARCADE2/commit/7f3b3f62d70e56703faed738d9649e0d36ea16d7) had [no changed paths](https://github.com/QSOLKCB/ARCADE2/compare/5b5c6687800c49255b82be2ce02bd49427383f8c...7f3b3f62d70e56703faed738d9649e0d36ea16d7) against the inspected Generation I candidate `5b5c6687800c49255b82be2ce02bd49427383f8c`, tree `3edc7ce17ea043f3c33820f715d79a0232e5ebde`. The [roadmap](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/ROADMAP.md) still places selection, pathfinding, formations, economy, construction, fog and AI in future A2-011 through A2-017. Classic RTS qualification A2-020 and integrated qualification A2-030 remain planned. The [transfer study](https://github.com/QSOLKCB/ARCADE2/blob/7f3b3f62d70e56703faed738d9649e0d36ea16d7/docs/GAMES2-TRANSFER.md) grants no import approval.

The review compared three existing lab mechanisms. [KINETIC](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/kinetic/machines.js) tracks individual power cells through hand and socket transfers. [BREACH](https://github.com/QSOLKCB/ARCADE2/tree/5b5c6687800c49255b82be2ce02bd49427383f8c/breach) reconciles pickups and spending in `sim.js` and `world.js`. Its director schedules encounters using a threat budget. [VOID LANCER](https://github.com/QSOLKCB/ARCADE2/blob/5b5c6687800c49255b82be2ce02bd49427383f8c/lancer/formation.js) steers flight patterns with authored offsets. Those mechanisms assume their own rooms, inventories or flight geometry. None supplies an opponent that must harvest resources, spend them and produce units under the player's rules.

## Executed donor checks

Git object comparisons verified all 129 files in the selected VANILLAJS test export and 314 in the ARCADE2 archive. All 97 VANILLAJS checks passed on Node 22.18.0 and again on Bun 1.4.5. They cover navigation and group traffic, obstacle changes, sensing and tactical order rejection, retained rendering with a test device, clock limits and audio. Reproduce from the VANILLAJS pin using Bash.

```sh
node --test --experimental-test-isolation=none tests/{time,chip-audio,navigation,navigation-pool,flow-fields,rts-lab,flow-lab,sensing,sensing-mission,tactics,world-vis}.test.js
bun test tests/{time,chip-audio,navigation,navigation-pool,flow-fields,rts-lab,flow-lab,sensing,sensing-mission,tactics,world-vis}.test.js
```

All 39 ARCADE2 comparison checks passed on Bun 1.4.5 at the inspected Generation I candidate.

```sh
bun test tests/{breach-director,breach-economy,breach-adversarial,kinetic-conservation,lancer-flight,lancer-adversarial}.test.js
```

These results cover the two donors. The [game guide](README.md) records the separate cartridge checks.
