[![Games2 Arcade — v2.0.0: Expedition Omega. 39 playable games, 390 campaign stages. Offline-first.](docs/games2-banner.svg)](https://qsolkcb.github.io/Games2/)

**[Play the arcade](https://qsolkcb.github.io/Games2/) · [v2.0.0 — Expedition Omega](https://github.com/QSOLKCB/Games2/releases/tag/v2.0.0) · [Cartridge registry](cartridges.json) · [Roadmap](ROADMAP.md)**

**Original QSOL-IMC browser games. Built with VANILLAJS. Owned by their creators.**

Games2 is an **offline-first games monorepo** with **39 playable cartridges and 390 campaign stages**. The Cartridge Expedition began with six playable games and added the remaining 33 original concepts in PRs #21–#53. The entire implementation portfolio is now merged and deployed. The v2.0.0 collection release marks that milestone; individual cartridge polish and owner release review remain separate.

Every game lives in its own root directory with independent controls, content, progression and packaging. Install cartridges for offline play; no mandatory accounts, ads, paid unlocks, telemetry or subscription services.

**Insert cartridge. Press start. Own the game.**

[Build and play locally](#start-here) · [Final qualification](#expedition-omega--complete) · [Portfolio register](docs/FUTURE_GAME_DIRECTORIES.md)

## Campaigns in the cartridge cabinet

| Game | Campaign |
| --- | --- |
| [Strike Pixel](strikepixel/README.md) | Ten league fixtures plus a 25-point marathon |
| [Circuit Vice](narc/README.md) | Ten districts with 40 streets and 212 sectors |
| [Blade Circuit](cyber-ninja/README.md) | Ten routes with 78 defended lines |
| [Neon Apex](neon-apex/README.md) | Ten courses totalling 46.92 km |
| [Starward Signal](starward-signal/README.md) | Ten charts with 3–12 relays each |
| [Orbital Pinball](pinball/README.md) | Ten layouts with 3–5 beacons and targets from 2,000 to 15,000 |
| [Spiral Spring](platformer/README.md) | Ten two-district routes with relay coils, patrols, checkpoints and hidden gems |
| [Shadow Raiders](shadow-raiders/README.md) | Ten martial arts raids across 71 districts with 156 enemies |
| [City Reckoning](urban-vigilante/README.md) | Ten urban missions across 75 streets with 48 civilian shelters |
| [Moonline](stealth-dancer/README.md) | Ten stealth missions across 65 rooftop sectors, 65 encrypted relays and Mote decoys |
| [Relic Road](fantasy-brawler/README.md) | Ten mythic trials across 68 arenas, 20 Colossi and solo/local co-op |
| [Lantern Strike](ninja-combat/README.md) | Ten missions through 79 arenas, 181 adversaries and 31 wardens; jumping, throwing and timed guard |
| [Cloudbound Rescue](bubble-rescue/README.md) | Ten missions across 72 roosts with 263 creatures; capsule capture, one-way platforms and safe release |
| [Signal Response](rail-enforcers/README.md) | Ten missions across 74 rail stops, 204 rogue machines, 93 rescues and 77 neutral drones |
| [Redoubt](coverfire/README.md) | Ten missions across 63 defensive fronts, 233 rogue machines, destructible cover and targeted strikes |
| [Friction Arena](arena-fighter/README.md) | Ten Flywheel Cup rivals, ten playable fighters, local versus and frame-step training |
| [Rival Circuit](street-duel/README.md) | Ten couriers and ten waterfront courts, directional combos, reflected rings, local versus and practice |
| [Section Nine](squadcommand/README.md) | Ten island rescues with independent crew orders, linked switches, skiff escorts, defence and refits |
| [Void Circuit](space-arena/README.md) | Ten orbital arenas with inertial flight, pulse reflections, shard collection, relay captures and three ace duels |
| [Astrolance](star-rail/README.md) | Ten rail flights with branching routes, rescue pods, barrier timing and four three-phase flagships |
| [Signal Bastion](tower-defence/README.md) | Defend ten island lighthouses across 80 waves with six tower families, changing routes and endless survival |
| [Stellar Command](star-command-rts/README.md) | Lead one of two factions across ten sectors in beacon races, freight contracts, research missions and sieges |
| [Frontline Works](combined-arms-rts/README.md) | Reopen the railway through ten flooded districts with mobile construction, ore convoys, steel mills and field repairs |
| [Iron Citadel](mech-rts/README.md) | Design and refit a mech squad, link workshops to your Keep and hold the bells across ten sky islands |
| [Scenario Foundry](scenario-foundry/README.md) | Stamp seals, defend colour plates and deliver mail across ten harbour charts, then design and playtest your own scenarios |
| [Worldlines](worldconquest/README.md) | Negotiate trade pacts, build markets and check contest odds as the Wind League pursues ten island charters |
| [Cipher Atlas](future-detective/README.md) | Ride night trams across Vela, test witness accounts and reconstruct the missing hour in ten cases |
| [Circuit Critters](kart-racer/README.md) | Race six animal drivers on ten two-lap tracks and chase the Orchard and Lantern Cups |
| [Apex Vista](need4speed2/README.md) | Race four cars across ten scenic circuits, compete for two league titles and challenge your own ghost in time trials |
| [Deepwatch Bridge](bridge-command/README.md) | Command four officers, intercept drifting ferries and protect civilian ships across ten sectors of the Lumen Sea |
| [Solstice Wing](wing-squadron/README.md) | Fly with two wingmates, escort the seed ferry Lark and choose a Dawn or Dusk route in each of ten sorties |
| [Titan Relay](mech-sim/README.md) | Pilot three walker frames across ten coastal districts, rescue stranded crews and restart the tide gates |
| [Forge Frontier](voxel-sandbox/README.md) | Forge circuits across ten floating islands or build, save and exchange your own worlds in the creative workshop |
| [Farland](survival-frontier/README.md) | Forage, build camps and rescue travelers on ten coastal routes or keep a journal through thirty days in the wild |
| [Chime Deep](immersive-fps/README.md) | Recover stolen voices across ten submerged decks, tune the pitch seals and outlast the machines |
| [Prism Debt](cyber-fps/README.md) | Shift between mint and gold, slip past rooftop patrols and bring 42 prisms of daylight back to ten districts |
| [Sentinel Wastes](futureshock/README.md) | Fly a skimmer across ten dry basins, weather the squalls and restart 33 rain engines |
| [Entry Protocol](tacticalresponse/README.md) | Direct two robots and cast Star or Moon light to calm 79 puppets in ten theatre trials |
| [Rift Blast](boomer/README.md) | Dash across lava, weave three spells and recover 60 keys across ten volcanic keeps |

Select a cartridge to see its campaign and progress. **Start campaign** opens
the first briefing. **Continue** selects the next unlocked stage. Strike Pixel
opens in **Yard league** automatically from this link. Choose **Play** for
the ordinary game menu. Unlocked stages can be replayed in any order. The browser
stores the number cleared per game under `games2.<slug>.cleared.v1`. Clearing
site data removes progress. If storage is unavailable, progress lasts until
you leave the page. There are no mid-stage saves.

Installed games [check for updates](docs/DEPLOYMENT.md#automatic-game-updates)
on launch and when you come back online. You can finish a run before reopening
the game. Keep site data to preserve your progress.

Run `bun test tests/campaigns.test.mjs` for the campaign checks. The full
repository suite also runs these checks with the existing Node test runner.

**Play online:** [Games2 Arcade](https://qsolkcb.github.io/Games2/) ·
[Rift Blast](https://qsolkcb.github.io/Games2/boomer/).
The final expedition deployment passed from reviewed main. The cabinet's registry
contains all 39 titles as playable previews. See the [final deployment run](https://github.com/QSOLKCB/Games2/actions/runs/49704443902)
and [deployment policy](docs/DEPLOYMENT.md). PR code never deploys to production.

> This is not a product. This is INDEPENDENCE.
>
> Make amazing alien tech and put it under an Apache-2.0 licence.

## Start here

Build and play the complete approved collection locally, with Node.js 22:

```sh
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open **http://127.0.0.1:8000/Games2/**. Select a cartridge and choose **Play
Cartridge**. Each game opens in its own page and owns its controls, audio and
offline cache. No npm installation is needed to build or play.

| Audience | Read |
| --- | --- |
| Player / curious creator | The arcade above, [Strike Pixel controls](strikepixel/README.md#controls) and [original ideas](docs/GAME_IDEAS.md) |
| Contributor / Codex | [Root agent policy](AGENTS.md), [mandatory development process](docs/DEVELOPMENT_PROCESS.md), then the game's own `AGENTS.md` |
| Polishing Strike Pixel | [SP-002 and release progression](strikepixel/ROADMAP.md); [original SP-001 handoff](strikepixel/CODEX_HANDOFF.md) is historical scope evidence |
| Maintaining the monorepo | [Games2 roadmap](ROADMAP.md), [donor catalogue](docs/DONOR_CATALOGUE.md) |
| Integrating VANILLAJS | [Engine integration and upstream feedback](docs/ENGINE_INTEGRATION.md) |
| Adding a cartridge | [Registration, packaging and verification guide](docs/ADDING_A_CARTRIDGE.md) |
| Reviewing infrastructure | [Deployment policy](docs/DEPLOYMENT.md) and [cabinet verification](docs/CABINET_VERIFICATION.md) |

## Project boundaries

| VANILLAJS | Games2 |
| --- | --- |
| Reusable modules, numerical contracts, simulation, rendering and audio | Complete games with original rules, missions, levels and presentation |
| Physics, Game Labs, tools, mod formats, editor and tutorials | Game-specific mod packs, progression, assets, saved games and releases |
| Separately reviewed engine PRs and releases | One game per new-game PR, followed by focused polish PRs |
| May adopt proven reusable mechanisms after independent review | Uses a **pinned** engine revision; never a moving `main` dependency |

**ARCADE2** is the independent gameplay laboratory. Its mechanisms may enter Games2 only through a qualified, reviewed handoff; engine promotions remain independently reviewed in VANILLAJS. See [ARCADE2](https://github.com/QSOLKCB/ARCADE2) and the [integration contract](docs/ENGINE_INTEGRATION.md).

**Starting engine reference:** [VANILLAJS v2.5.0 — The Creator Gateway](https://github.com/QSOLKCB/VANILLAJS/releases/tag/v2.5.0), release commit `32b4fb1ca80e854297998aa00f87a8f012398b89`. Its APIs remain experimental. Strike Pixel records its exact selected modules, file digests and unchanged engine sources in [its provenance manifest](strikepixel/vendor/vanillajs/provenance.json).

## Monorepo rules

- **Generally one new game per implementation PR.** Technical exceptions require a stated reason.
- **Implementation-first portfolio.** The owner authorised the [expedition](docs/IMPLEMENTATION_FIRST.md) one title per PR. Any ARCADE2 adoption requires a qualified handoff. Dedicated polish and owner release review remain separate gates under the [development process](docs/DEVELOPMENT_PROCESS.md).
- **One directory per game.** Each game owns `README.md`, `AGENTS.md` and `ROADMAP.md`, plus its code and assets. Every game roadmap visibly tracks **Implementation → Polish → Release Review**.
- **No erased ideas.** Preserve the full [ideas catalogue](docs/GAME_IDEAS.md) and all [donor references](docs/DONOR_CATALOGUE.md). New proposals are additive.
- **Original works only.** Historic and commercial games are inspiration, not permission to copy copyrighted characters, levels, ROMs, music, art or code.
- **Offline-first and player-owned.** No accounts, telemetry, ads, microtransactions, loot boxes, battle passes, paid unlocks or entitlement checks by default.
- **Correctness before speed.** Test actual gameplay and failure paths, describe executed versus inferred results, and retain provenance.
- **No silent publishing.** Merges, releases, deployments and irreversible operations require owner approval.

## Where it began — Strike Pixel

### [Strike Pixel](strikepixel/README.md) — `/strikepixel/`

An original colourful block-built first-person shooter against offline bots, with snappy movement, responsive weapons and replayable arcade matches. No pay-to-win systems or premium currencies.

SP-001 provides **Sunrelay Yard**, three weapons, three offline bots, score/time-limited matches and an independently served static package. Start with the [local play instructions](strikepixel/README.md), [original verification record](strikepixel/docs/VERIFICATION.md) and [next milestones](strikepixel/ROADMAP.md). The [original implementation handoff](strikepixel/CODEX_HANDOFF.md) remains available for scope review. Its implementation merged in PR #2. It remains a playable cartridge in the released collection; separate individual release approval is still required.

Strike Pixel tracks its remaining gameplay and presentation polish in its own roadmap.
Each additional cartridge follows its own implementation, polish and owner release review.

## One collection, independent cartridges

[`cartridges.json`](cartridges.json) is the curated publication allowlist. The
launcher derives local URLs from validated slugs. Only approved `playable` and
`released` entries are built; `concept` and `development` entries cannot launch.
The racing and spaceflight cards retain the original Neon Apex and Starward Signal
names, artwork and cabinet URLs. Select a card for its current play status.

`node scripts/build-site.mjs` invokes every approved game's existing build and
verifier, then copies its complete package into `site/<slug>/`. Every deployment
contains the whole current approved collection. Adding a game does not remove
unchanged games. Temporary outputs, tests, browser profiles, development tooling
and unregistered game directories never enter the artifact.

[Drive Neon Apex](neon-apex/README.md) for controls and the Saffron Coast course.

PRs run Node, source/package, site and browser checks on hosted GitHub runners.
The production workflow builds and verifies the same artifact before deploying
from `main`, with a `github-pages` environment restricted to that branch. The
cabinet has no service worker; Strike Pixel retains its own scoped, digest-verified
offline installation. The cabinet requires connectivity, while installed games
can be opened directly offline.

[Fly Starward Signal](starward-signal/README.md) for controls and the Pelagic Array mission.

## Expedition Omega — complete

The [implementation-first expedition](docs/IMPLEMENTATION_FIRST.md) delivered all
33 original backlog concepts in PRs #21–#53. The final 17 implementations formed
Expedition Omega, concluding with [Rift Blast (#53)](https://github.com/QSOLKCB/Games2/pull/53).
The [v2.0.0 collection release](https://github.com/QSOLKCB/Games2/releases/tag/v2.0.0)
records the completed implementation programme: **39 playable previews, 390 campaign stages, zero remaining original implementations.**

The final implementation's [qualification record](https://github.com/QSOLKCB/Games2/pull/53)
reports the following executed checks:

| Qualification | Result |
| --- | --- |
| Node tests | 1,030 passed |
| Overlapping Bun tests | 53 passed |
| Local Chromium checks | 74 passed |
| Offline installations | All 39 reopened offline |
| Complete cabinet artifact | 868 files verified |
| Previously accepted packages | All 38 preserved unchanged |
| Hosted verification and automatic Pages deployment | Passed |

The final merge is [`72c4b16955657b3dc6fca2e45b3345e9d4b37ce3`](https://github.com/QSOLKCB/Games2/commit/72c4b16955657b3dc6fca2e45b3345e9d4b37ce3).
These are the reported checks for the expedition baseline, not a new qualification run.

[Final PR checks](https://github.com/QSOLKCB/Games2/actions/runs/49702638421) ·
[Main verification and Pages](https://github.com/QSOLKCB/Games2/actions/runs/49704443902) ·
[Rift Blast qualification](boomer/docs/QUALIFICATION.md) ·
[Full changelog](https://github.com/QSOLKCB/Games2/compare/v1.2.0...v2.0.0)

### Next — the Grand Polish Campaign

With the implementation queue complete, the next programme is dedicated to refining
existing cartridges: gameplay balance, controls, graphics and animation, audio,
HUD and accessibility, performance, recovery and offline behaviour. Physical device
playtesting and human difficulty assessment remain outstanding where not evidenced.
The campaign has not commenced. Each game's separate polish and owner release review
remain governed by the [development process](docs/DEVELOPMENT_PROCESS.md).
No individual cartridge is promoted to released status by the collection tag alone.

## Original ideas and donor references

The broader idea catalogue covers arcade run-and-gun, beat-'em-ups, fighting games, pinball, FPS, tactical shooters, racing, RTS, tower defence, strategy, investigations, survival, mech combat and spaceflight.

It also preserves earlier proposed concepts such as a Skynet: Future Shock-style FPS, Need for Speed II-style racing, Risk-style territorial strategy, Cannon Fodder-style squad action, SWAT 4-style tactics and an original QwakeTF-based boomer shooter. The portfolio register tracks the original titles developed from these genre references.

[Read the complete idea inventory](docs/GAME_IDEAS.md) · [Review source/donor references](docs/DONOR_CATALOGUE.md)

## Games2 → VANILLAJS

After **three completed Games2 games**, review candidates for independent extraction into VANILLAJS. An important shared engine fix may be reviewed earlier. This is a configurable planning milestone, **not an automatic code-promotion or CI trigger**.

Completed means a runnable game, its documentation, executed prescribed checks and an owner-approved release or equivalent reviewed completion milestone. A folder or design document does not count.

Reusable physics, editors, audio systems and other mechanics may become VANILLAJS modules, Game Labs or tutorials only through separately reviewed and authorised upstream PRs. Games2 remains the owner of game content.

[Read the integration contract](docs/ENGINE_INTEGRATION.md) · [Read the Games2 roadmap](ROADMAP.md)

## History and licensing

The collection's first tag was [v1.0.0](https://github.com/QSOLKCB/Games2/releases/tag/v1.0.0).
Strike Pixel SP-001 and the Cartridge Cabinet merged in PRs #2 and #3,
respectively. The collection grew through separate game implementations and reviews,
culminating in [v2.0.0 — Expedition Omega](https://github.com/QSOLKCB/Games2/releases/tag/v2.0.0).

[The exact pre-foundation README](docs/ORIGINAL_README_2026-11-16.md) is preserved unchanged, including the original informal game concepts and donor URLs. The live catalogue is deliberately easier to navigate without discarding this source.

Games2's repository licence is [Apache-2.0](LICENSE). Donor licences and asset rights must be checked **per file and at pinned revisions** before adaptation; belonging to QSOLKCB does not itself grant permission for every third-party asset.

**Build the game. Test the mechanics. Teach the creator. Improve the engine.**
