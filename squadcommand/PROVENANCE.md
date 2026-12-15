# Section Nine engineering record

SQUADCOMMAND-001 starts at Games2 [Rival Circuit, merged PR #31](https://github.com/QSOLKCB/Games2/pull/31), commit `0a4c5864d1b31a504f2c537c5882f90668737d4d`. The catalogue reference supplies genre context only.

## Original work and local reuse

Games2 owns the Sunwake campaign, crew, machines, island charts, orders, progression and scores. The game draws ten coastlines from its collision maps. It draws jointed robots, moving skiffs, chicks, incoming waves and cover from original geometry. The six music reels and fifteen sound cues use generated PCM. The cabinet illustration is original vector art. There are no commercial maps, characters, recordings, remote fonts, analytics or runtime services.

The package entry points, campaign selector, offline installer and parts of the Web Audio adapter and browser harness come from [the accepted Games2 tree](https://github.com/QSOLKCB/Games2/tree/0a4c5864d1b31a504f2c537c5882f90668737d4d/street-duel). The time progression, controls, inventory, command and target rules are specific to Section Nine. No ARCADE2 or VANILLAJS demo source enters the game. No upstream changes.

## Engine choice

Examined the public APIs, dependency declarations, source, licence notices and tests at [VANILLAJS v3.1.0](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c). Commit `d6da91b91374d28bdd7c201d214f5618b247904c`, tree `497aec33413916755fae893644c8b17e3ab76241`. The Git blob for `MODULES.json` is `49d6594036141b76d733db952eb3baf40995c559` and its SHA-256 is `848906687146559ab0808dc46d6093393ae1309fd800eb4247b73fb57049a9b7`.

The tactics module owns alternating turns for up to 12 units. It also takes a dependency on sensing, which uses static 3D world snapshots, geometry, collision and math. The final island starts 16 rogues alongside four rescuers. This real-time game uses the navigation module directly. Its closed 2D segment checks fit the integer combat module without a second world representation. Friendly movement uses reachable end slots and permits crossing paths in transit. All four selected modules are experimental leaves. No runtime imports beyond this closure, no local patches. [The receipt](vendor/vanillajs/ENGINE_PIN.json) lists paths and Git blobs and [the package plan](scripts/package.mjs) enforces the pin.

| Immutable source | SHA-256 | Use |
| --- | --- | --- |
| `modules/navigation/index.js` | `d565333fcc9ffa024ba261697f520fd34ef95ecb7e31d9d614b4dd9ec3f4a5ed` | NavigationGrid, findPath and formationSlots |
| `modules/combat2d/index.js` | `b8a2917f093f186a6646d6cbe429955b13b02eeb928188d660bcbee81a92bd44` | sweepContact2D, combatRecord, combatArray and combatInteger |
| `modules/time/index.js` | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` | FixedClock |
| `modules/chip-audio/index.js` | `7602c958dc91953e043cf11dd52c7b6e0274abba8e01841e6a30947be5ed6385` | makeChipWave and createChipAudio |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` | Apache-2.0 |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` | Upstream attribution |

## Contracts and budgets

- One simulation tick is 1/30 second. Elapsed input is capped at 100 ms, at most three catch-up ticks. Half speed changes presentation time per tick. A pause clears debt, pending gestures, cursor repeats and controller latches. A new pad input requires neutral after cancellation.
- Each tile spans 96 integer subunits, with X right and Y down. A tile index maps to the donor navigation grid's X/Z indices. The map is 20 × 12. The longest possible pulse component is below 1,920 subunits, inside the 4,096 donor limit. Basalt uses closed contacts. No 3D or floating-point combat state.
- A* and breadth-first formation placement each examine at most 240 cells per search. A new order mid-stride begins at the next cell centre. The formation scoring compares squared distances with stable donor order to break ties. Up to 24 accepted commands between ticks. Each tick spawns due rogues, updates live crew by ID, resolves remaining machines in launch order, then checks pickups, objectives and time. Disabling a rogue cancels its pending pulse. A final extraction on the last tick wins.
- Mission time caps range from 4,350 to 8,700 ticks. Authored waves and initial machines together stay below 80 per mission. At most four crew, two chicks, one moving skiff, three repair packs, three refits per member and 48 recent events. Career records accept at most 2,048 characters, ten bounded sortie records and four integer upgrade levels.
- Rendering uses a 1,500 × 900 canvas and one static terrain buffer at the same resolution. One musical source and up to six short cues play at once. Music uses 52 non-overlapping lane events per reel and at most 364,800 frames of 48 kHz stereo. Audio and drawing never determine campaign outcomes.

[Qualification](docs/QUALIFICATION.md) · [Player guide](README.md) · [Progression gates](ROADMAP.md)
