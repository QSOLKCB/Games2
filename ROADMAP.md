# Games2 — original games portfolio roadmap

Strike Pixel and Circuit Vice are the first two cartridges. The
[portfolio register](docs/FUTURE_GAME_DIRECTORIES.md) links each subsequent
implementation candidate and its separate polish and release-review gates.
[G2-PORTFOLIO-002 — The Cartridge Expedition](docs/IMPLEMENTATION_FIRST.md)
tracks 33 implementations beyond the original six previews. Rift Blast is
the final candidate. The owner reserves collection polish for a separate
programme.

The [original Games2 README dated 16 November 2026](docs/ORIGINAL_README_2026-11-16.md)
remains preserved verbatim, and [every historical game idea](docs/GAME_IDEAS.md)
is retained. This roadmap replaces the superseded "second game unselected"
planning state; it does not reinterpret game previews as releases.

## Verified historical baseline and active changes

| Phase | State | Acceptance / reference |
| --- | --- | --- |
| G2-DOC-001 | Merged PR #1 | Original proposal source, policies and first game planning |
| SP-001 | Merged PR #2; playable preview | Original Sunrelay Yard, three weapons, local bots, real match loop |
| G2-CABINET-001 | Merged PR #3; infrastructure | Offline cabinet, registry allowlist, build and main-only Pages deployment gate |
| SP-002A — CAD visuals | **Merged PR #5; visual baseline** | Engine-generated rounded bot/weapon/pickup meshes, industrial arena presentation, asset source provenance |
| SP-002B — gameplay and release polish | **Pending** | Balance, weapon feedback, audio, controls, accessibility, menus/HUD, 60-fps hardware check, defects and offline play regression |
| Strike Pixel release review | **Pending** | Both implementation and polish requirements merged; green CI; real deployed cabinet play; limitations; owner sign-off |
| NC-001 — Circuit Vice implementation | **Merged PR #7; playable preview, not a release** | Original 2.5D run-and-gun + arrest/rescue mission; fixed-step VANILLAJS, new self-contained game PR |
| NC-002 — Circuit Vice polish | **Merged PR #8 in collection v1.0.0** | Separate original-game polish PR and complete gameplay/browser/offline evidence |
| Circuit Vice release review | **Not eligible** | Owner tests published preview and authorises release |
| Blade Circuit, Orbital Pinball, Neon Apex, Starward Signal | **Playable previews** | Implementation and polish PRs #9–#17 merged; individual release reviews remain pending |
| G2-CAMPAIGNS | **Merged PRs #18–#19** | Six expanded campaigns, cabinet progress and automatic offline update improvements |
| G2-PORTFOLIO-002 | **32 implementations merged, Rift Blast under review** | The candidate cabinet has 39 playable previews. Dedicated polish and individual release review remain separate. |
| G2-UPSTREAM-001 | **Not started** | After three completed games or explicit earlier owner approval, evaluate reusable components in independent VANILLAJS PRs |

PRs #5 through #8 were merged. NC-002 is the separate Circuit Vice game-polish
pass; initial release still requires owner playthrough, relevant CI,
production deployment verification and explicit owner authorisation.

## Stage gates — all titles

**Implementation → dedicated polish → owner release review**, as required by
[AGENTS.md](AGENTS.md) and the [development process](docs/DEVELOPMENT_PROCESS.md).

1. **Implementation:** one game per PR by default; original playable vertical
   slice; bounded simulation; pinned immutable VANILLAJS dependencies and source
   notices; tests for rules, errors, browser interaction and offline packaging.
2. **Polish:** separate PR *after* implementation merge; genuine gameplay and
   graphics/audio improvement, fair difficulty, clear UX, accessibility, input
   cancellation, performance and recovery; measured evidence for claims.
3. **Release Review:** implementation and polish merged, mandatory CI passed,
   published cabinet preview playable, limitations recorded and explicit owner
   sign-off. An unmerged PR, scaffold or engine lab is not a completed game.

For the remaining catalogue, stage 2 is scheduled after the implementation queue,
not between every pair of new games. Stage 3 still requires both merged passes.
Fix critical defects immediately. The owner can require extra polish; two
passes are minimum practice, not an automatic release guarantee.

## Engine adoption strategy — 2026 VANILLAJS update

At the review point, VANILLAJS `main` commit
`e9121ea7297b0aeca1da131b695e7c3371a98745` includes:

| Engine subsystem | Potential Games2 use | Integration boundary |
| --- | --- | --- |
| CAD-003 Geometry Forge, CAD-001/002 profiles | Strike Pixel rounded models, original building/prop meshes, future creator art | Presentation-only meshes; do not change collision authority |
| Render-Lit, WORLD-VIS-001 | More sophisticated materials, mesh reuse, culling and conservative LOD | Device presentation only; budget and visual checks needed |
| SENSE-001 and TACTICS-001 | Fair enemies, perception, cover and squad/room orders | Deterministic policy; match source with game fixed ticks |
| TRAJECTORY-001 / weapon-feel | Flight/combat ballistics, weapon timing and visible impact feedback | Explicit numerical and swept-contact regression |
| Creator-Interop-001 | Data-only offline maps, original assets, authoring/export | Admission validation, versioned format and isolated ownership |
| combat2d, projection25d, sprite2d, motion2d | NARC-inspired game, brawlers, platformers and fighting | Original art, fixed-step gameplay, authoritative state separate |
| flight, road-arcade, vehicle3d, airframe | Racers, arcade warplanes and bridge simulations | Measured time budgets and authored game content |
| navigation, tactics, terrain, tilemap | RTS, survival, tower defence and squad action | Reused verified mechanics, original game rule sets |

**Do not equate latest main with a reviewed release pin.** SP-001's source-pinned
simulation closure remains VANILLAJS v2.5.0 commit
`32b4fb1ca80e854297998aa00f87a8f012398b89`. SP-002A introduces only
a presentation-focused CAD module from the newer commit, with a separately
checked exact Git blob. Future full engine uptake needs a dedicated compatibility
and package-provenance audit, tests and regression evidence. No CDN, third-party
runtime packages, server requirement or silently auto-updated dependencies.

## Rift Blast — thirty-third expedition implementation candidate

[BOOMER-001 — Rift Blast](boomer/ROADMAP.md) is the final title in
Batch VI. Chase the eclipse through 79 volcanic courtyards. Dash over
molten stone, switch between three spells and uncover two relic vaults
in each of ten keeps. Dedicated polish and owner release review remain
separate.

## Entry Protocol — thirty-second expedition implementation (merged PR #52)

[TACTICALRESPONSE-001 — Entry Protocol](tacticalresponse/ROADMAP.md) continued
Batch VI. Direct Pip and Lune through ten trials at the Lantern School.
Match the puppets' requests for Star or Moon light and record each scene
before the chorus breaks your focus. Dedicated polish and owner release
review remain separate.

## Sentinel Wastes — thirty-first expedition implementation (merged PR #51)

[FUTURESHOCK-001 — Sentinel Wastes](futureshock/ROADMAP.md) continued
Batch VI. Skim over the dunes of ten basins, scan for silver Mirrors
and clear the guardians of 33 rain engines. Shelter at a restored
engine when a squall hits or spend charge to protect the skimmer.
Dedicated polish and owner release review remain separate.

## Prism Debt — thirtieth expedition implementation (merged PR #50)

[CYBER_FPS-001 — Prism Debt](cyber-fps/ROADMAP.md) opened Batch VI.
Vanta rents the sunrise by the minute. Cross ten rooftop districts to
recover 42 prisms of daylight. Match light curtains, cast decoys and slow
the patrols while the lease clock keeps running. Dedicated polish and
owner release review remain separate.

## Chime Deep — twenty-ninth expedition implementation (merged PR #49)

[IMMERSIVE_FPS-001 — Chime Deep](immersive-fps/ROADMAP.md) closed Batch V.
Dive through ten decks of the Listening Station. Recover the voices of the
night shift, pulse machines in time with their charges and tune linked
dials to open pitch seals. Dedicated polish and owner release review
remain separate.

## Farland — twenty-eighth expedition implementation (merged PR #48)

[SURVIVAL_FRONTIER-001 — Farland](survival-frontier/ROADMAP.md) continued
Batch V with ten rescue routes in the Drift Almanac. Forage, cross channels,
recover radio parts and bring stranded travelers to the ferry. A separate
thirty-day expedition can resume from a local journal. Dedicated polish
and owner release review remain separate.

## Forge Frontier — twenty-seventh expedition implementation (merged PR #47)

[VOXEL_SANDBOX-001 — Forge Frontier](voxel-sandbox/ROADMAP.md) continued
Batch V with the ten Sunworks charts. Mine ore, forge conductors and route
power from the sun core to every receiver. Build freely in the creative
workshop, save to three local slots or transfer world files. Dedicated
polish and owner release review remain separate.

## Titan Relay — twenty-sixth expedition implementation (merged PR #46)

[MECH_SIM-001 — Titan Relay](mech-sim/ROADMAP.md) opened Batch V with
ten districts of the Tidelock Array. Pilot Delta, Kite or Mesa across
the flooded salt flats. Turn the cab independently of the legs, manage
heat and charge, rescue crews and restore the tide gates. Dedicated polish
and owner release review remain separate.

## Solstice Wing — twenty-fifth expedition implementation (merged PR #45)

[WING_SQUADRON-001 — Solstice Wing](wing-squadron/ROADMAP.md) closed
Batch IV. Fly ten sorties with Mica and Fenn to protect
the seed ferry Lark. Choose the Dawn or Dusk gate for a different second
encounter and dispatch in each sortie. Dedicated polish and owner release
review remain separate.

## Deepwatch Bridge — twenty-fourth expedition implementation (merged PR #44)

[BRIDGE_COMMAND-001 — Deepwatch Bridge](bridge-command/ROADMAP.md) continued
Batch IV with ten sectors of the Lumen Sea. Command the rescue ship Rill,
intercept drifting ferries and share power between four officers as they
escort civilian ships and investigate the missing Sounder. Dedicated polish
and owner release review remain separate.

## Apex Vista — twenty-third expedition implementation (merged PR #43)

[NEED4SPEED2-001 — Apex Vista](need4speed2/ROADMAP.md) continued Batch IV
with ten scenic circuits and four cars. Use the slipstream to pass rivals
in the Coastal and Highland Leagues. Compare sector times with your best
ghost in solo trials. Dedicated polish and owner release review remain
separate.

## Circuit Critters — twenty-second expedition implementation (merged PR #42)

[KART_RACER-001 — Circuit Critters](kart-racer/ROADMAP.md) opened Batch IV
with ten two-lap tracks. Pick one of six drivers, charge a drift and use
nectar, bubbles or a breeze to reach the podium. The Orchard and Lantern
Cups each span five races. Dedicated polish and owner release review remain
separate.

## Cipher Atlas — twenty-first expedition implementation (merged PR #41)

[FUTURE_DETECTIVE-001 — Cipher Atlas](future-detective/ROADMAP.md) closed
Batch III with ten cases in the floating city of Vela. Budget time for
tram rides and station searches. Test a witness tip against the records,
identify one of eight couriers and reconstruct the timeline. Dedicated
polish and owner release review remain separate.

## Worldlines — twentieth expedition implementation (merged PR #40)

[WORLDCONQUEST-001 — Worldlines](worldconquest/ROADMAP.md) continues
Batch III with ten island charts. Spend three orders each round to claim
provinces, fortify a border or sign a trade pact. Check the odds before
committing units and watch for storms on the ferry routes. Dedicated
polish and owner release review remain separate.

## Scenario Foundry — nineteenth expedition implementation (merged PR #39)

[SCENARIO_FOUNDRY-001 — Scenario Foundry](scenario-foundry/ROADMAP.md)
continues Batch III with ten turn-based charts. Guide three animal printers
through a flooded harbour. Use the workshop to draw a chart, choose rules,
playtest it and exchange scenarios as text. Dedicated polish and owner release
review remain separate.

## Iron Citadel — eighteenth expedition implementation (merged PR #38)

[MECH_RTS-001 — Iron Citadel](mech-rts/ROADMAP.md) opens Batch III with ten
sky islands. Combine a frame, tool and module to build a mech. Link forward
workshops to your Keep, then split your squad between bells as heat tides
cross the islands. Dedicated polish and owner release review remain separate.

## Frontline Works — seventeenth expedition implementation (merged PR #37)

[COMBINED_ARMS_RTS-001 — Frontline Works](combined-arms-rts/ROADMAP.md)
closed Batch II. Control the power grid, haul ore and
manufacture steel to reopen a rail valley across ten districts. Mobile Rigs
establish forward Depots while Tenders repair and resupply the column.
Dedicated polish and owner release review remain separate.

## Stellar Command — sixteenth expedition implementation (merged PR #36)

[STAR_COMMAND_RTS-001 — Stellar Command](star-command-rts/ROADMAP.md) takes
the Tide Union and Lumen Pact to ten alien sectors. Build a colony, transport
crystal and research new technology while rival colonies compete for uplinks.
Skirmishes support up to three AI rivals. Dedicated polish and release review
remain separate.

## Signal Bastion — fifteenth expedition implementation (merged PR #35)

[TOWER_DEFENCE-001 — Signal Bastion](tower-defence/ROADMAP.md) brings the
first strategy campaign to Batch II. Build and upgrade six tower families on
ten islands. Keep routes open for ground convoys and cover the air lane.
Dedicated polish and release review remain separate.

## Astrolance — fourteenth expedition implementation (merged PR #34)

[STAR_RAIL-001 — Astrolance](star-rail/ROADMAP.md) opens G2-EXPEDITION-II,
The Strategic Frontier. Protect ten evacuation lanes through asteroid fields,
orbital arrays and industrial trenches. Choose repair or overdrive at each
fork, recover stranded pilots and defeat four command ships.
Dedicated polish and release review remain separate.

## Void Circuit — thirteenth expedition implementation (merged PR #33)

[SPACE_ARENA-001 — Void Circuit](space-arena/ROADMAP.md) closes Batch I
with the Starfall Cup. Fly ten local skirmishes with inertial thrust,
rebounding pulses, shields, shard collection, relay captures and ace duels.
Dedicated polish and release review remain separate.

## Section Nine — twelfth expedition implementation (merged PR #32)

[SQUADCOMMAND-001 — Section Nine](squadcommand/ROADMAP.md) continues Batch I
after Rival Circuit. Direct four rescue bots across ten islands. Split the
crew for linked switches, guide skiffs and defend buoys. Spend salvaged
parts on individual refits. Dedicated polish and
release review remain separate.

## Rival Circuit — eleventh expedition implementation (merged PR #31)

[STREET_DUEL-001 — Rival Circuit](street-duel/ROADMAP.md) continues Batch I
with ten couriers, aerial and directional fighting, ring paths and counters.
The Skyline Championship spans ten courts. Local versus and practice use
the same rules. Dedicated polish and release review remain separate.

## Friction Arena — tenth expedition implementation (merged PR #30)

[ARENA_FIGHTER-001 — Friction Arena](arena-fighter/ROADMAP.md) opens Batch I
of the combat expedition. Ten original mechanical athletes compete for the
Flywheel Cup across ten best-of-three bouts. Local versus and frame-step
training share the same deterministic combat rules.
Dedicated polish remains deferred to the Grand Polish Campaign.

## Redoubt — ninth expedition implementation (merged PR #29)

[COVERFIRE-001 — The Last Redoubt](coverfire/ROADMAP.md): ten missions, 63
defensive fronts, 233 rogue machines (73 bulwarks and nine Horizon cores).
Destructible barricades, independent locomotion and aim, telegraphed strike
zones and reload under cover. Dedicated polish and release review pending.

## Signal Response — eighth expedition implementation (merged PR #28)

[RAIL_ENFORCERS-001 — The Clear Signal](rail-enforcers/ROADMAP.md): ten
missions, 74 rail stops, 204 rogue machines, 93 rescue beacons and 77 neutral
service drones. Nonlethal pulse targeting, depth ordering, scan, reload,
shield exposure and timed cover. Dedicated polish and release review pending.

## Cloudbound Rescue — seventh expedition implementation (merged PR #27)

[BUBBLE_RESCUE-001 — The Floating Sanctuary](bubble-rescue/ROADMAP.md): ten
missions, 72 roosts, 263 creatures, 61 crown wisps and 46 gust roosts.
Temporary capsule capture, one-way platforms, carry and safe release.
Dedicated polish and release review pending.

## Lantern Strike — sixth expedition implementation (merged PR #26)

[NINJA_COMBAT-001 — The Dawn Accord](ninja-combat/ROADMAP.md): ten original
missions, 79 arenas, 181 adversaries and 31 wardens. Height-aware melee and
swept projectiles, reflective guards, low beams and recoverable lantern gates.
Dedicated polish and release review pending.

## Relic Road — fifth expedition implementation (merged PR #25)

[FANTASY_BRAWLER-001 — The Crown of Echoes](fantasy-brawler/ROADMAP.md): ten
original mythic melee trials, 68 arenas and seals, 160 guardians including
20 Colossi. Solo and shared-screen two-player co-op, companion revival, finite
rune magic and telegraphed attacks. Dedicated polish and release review pending.

## Moonline — fourth expedition implementation (merged PR #24)

[STEALTH_DANCER-001 — The Quiet Transmission](stealth-dancer/ROADMAP.md): ten
original rooftop stealth missions, 65 sectors, 139 sentries, 27 trip beams
and 65 relays. Shadow concealment, companion decoys and optional combat.
Merged PR #24; dedicated polish deferred; initial release remains pending.

## City Reckoning — third expedition implementation (merged PR #23)

[URBAN_VIGILANTE-001 — The Last Broadcast](urban-vigilante/ROADMAP.md): ten urban
missions, 75 streets, 176 fictional adversaries and 48 civilian rescues. Close
combat, arc pulses, destructible pulse barriers, supplies, guards and dodges.
Single-player first; local co-op remains future scope. PR #23 merged; individual
release review and dedicated polish remain pending.

## Shadow Raiders — second expedition implementation (merged PR #22)

[SHADOW_RAIDERS-001 — The Obsidian Regent](shadow-raiders/ROADMAP.md): ten original
martial arts raids across 71 districts, five enemy classes, light and heavy attacks,
guard/counter and dodge, relics and saved campaign progression. Package/browser CI
and owner review were candidate gates; PR #22 is merged. Dedicated polish and
initial release remain pending. No new ARCADE2 source imported.

## Spiral Spring — first expedition implementation (merged PR #21)

[PLATFORMER-001 — The Relay Gardens](platformer/ROADMAP.md): ten original two-district
routes, three required coils per route, patrols, checkpoints, secrets and local progress.
Early platform-only adoption of accepted A2-002A; full ARCADE2 handoff remains held.
Merged PR #21; owner reported no issues. Dedicated polish and initial release remain pending.

## Game 1 — Strike Pixel

[Game roadmap](strikepixel/ROADMAP.md) · [Architecture](strikepixel/docs/ARCHITECTURE.md)

Finish presentation and gameplay **without changing authoritative collision or
fixed-step matching merely to improve aesthetics**. SP-002A uses generated
geometry for rounded robots, weapon accents, arena details, pickups and
projectiles; SP-002B retains fair bot behaviour, HUD/menu, soundtrack, input,
GPU baseline, packaging, recovery and full actual gameplay verification.

Deferred proposals are **not cancelled**: additional arenas, survival waves,
data-only mods, source-bound replay, visual map authoring, original cosmetics and
demoscene presentation remain SP-003/SP-004 and later.

## Game 2 — Circuit Vice (NARC-inspired original)

[Detailed NC roadmap](narc/ROADMAP.md) · [Concept](narc/README.md)

Original 2.5D arcade city action. Build one coherent district and a meaningful
combat/arrest/rescue loop; use `combat2d`, `projection25d`, `sprite2d`,
`motion2d`, audio and creator tooling after immutable-pin review. Design for
desktop keyboard/gamepad first, local co-op only if separately tested. Do **not**
reuse NARC branding in the released title, copyrighted graphics, recognisable
characters, music or maps. NC-001 and NC-002 merged in PRs #7 and #8. Per-game release review remains with the owner. No placeholders registered in cabinet.

## Games 3+ — preserved backlog and creation order

All 36 future directories, including the selected second game, are listed in
[the concept-directory register](docs/FUTURE_GAME_DIRECTORIES.md).
They cover the complete original catalogue: arcade ninja/brawlers, rail gallery,
bubble trapping, fighting, pinball, immersive FPS, tactical FPS, platformers,
racing, voxel/survival, RTS, defence, investigation, mechs and space.
Earlier Skynet/NFS II/Risk/Cannon Fodder/SWAT/boomer-shooter proposals are
also retained as their own directory plans.

**Next gate.** Verify the final implementation, its merge and automatic
deployment, then record collection qualification under
[The Cartridge Expedition](docs/IMPLEMENTATION_FIRST.md). The expedition
ends there. Any new ARCADE2 handoff still needs owner qualification.

## Neon Apex

Race three independent rivals through the salt flats, the switchbacks and the sunset viaduct. Each checkpoint extends the clock. Crossing the finish locks your place and time. [Implementation and polish milestones](neon-apex/ROADMAP.md).

## Games2 → VANILLAJS promotion review

After three independently runnable, tested and owner-approved finished games
(or an explicit earlier cross-game request), identify genuinely reusable
mechanics. Each promotion requires a separate VANILLAJS PR, exact upstream
source and licence audit, robust numerical/replay contracts, comparative
regression and an independently runnable engine lab. The consuming Games2
update then goes through a separate game PR. No automatic cross-repo promotion.

## Starward Signal

Pilot the survey cutter Wake through the outer Pelagic Array. Recover two echoes from each of three relays, disperse interference drones and bring all three transmissions back to Port Lumen before the signal fades. [Implementation and polish milestones](starward-signal/ROADMAP.md).

## Cabinet and operational boundaries

Only reviewed playable/released registry entries may be published. Build
the entire allowlisted collection rather than wiping old games, preserve
stable URLs and separate service-worker scopes, verify the exact Pages
artifact and deploy only from reviewed `main`. The new concept directories
must not enter `cartridges.json` or the site output until a game package
actually exists. No merge, release, owner runner or production publish without
explicit permission.

[Game ideas](docs/GAME_IDEAS.md) · [Full concept register](docs/FUTURE_GAME_DIRECTORIES.md)
· [Donor catalogue](docs/DONOR_CATALOGUE.md)
· [Engine integration policy](docs/ENGINE_INTEGRATION.md)
