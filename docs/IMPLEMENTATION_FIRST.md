# G2-PORTFOLIO-002 — THE CARTRIDGE EXPEDITION

The schedule records the [owner's Omega direction](#g2-expedition-omega--the-final-marathon)
for the remaining implementation PRs. The schedule alone grants no authority.

## Baseline and objective

Games2 main `b6f20f534805d173f0ff9c06f3b31a0d5e9e6135` had six allowlisted playable previews:
Strike Pixel, Circuit Vice, Blade Circuit, Orbital Pinball, Neon Apex and Starward
Signal. PRs #18 and #19 expanded their campaigns and improved cabinet progress
and offline updates. The remaining 33 concepts are preserved in the
[portfolio register](FUTURE_GAME_DIRECTORIES.md). None was playable at that revision.

Implement the remaining catalogue first, then polish the collection in a
dedicated campaign. One focused implementation PR per title; no mandatory
interleaved polish PR. Preserve the two-pass **per-game release** gate, but
remove polish as a prerequisite for starting the next title. All prior polish
and owner review evidence remains valid for its actual reviewed revision;
requalify affected behaviour, not historical work by default.

## Phase 0 — ARCADE2 handoff (held)

ARCADE2 is the independent gameplay laboratory; VANILLAJS remains the reusable
engine and Games2 owns original production games. At planning time
[ARCADE2 PR #9](https://github.com/QSOLKCB/ARCADE2/pull/9) merged A2-006 BREACH
at `b8b3460a4d281d967c986f504699b9c6909224dc`; the roadmap still describes
A2-007 as held pending explicit owner acceptance. A merge is not qualification.

Default start gate for this expedition: owner confirms ARCADE2 is finished and
accepts the relevant immutable handoff. The [ARCADE2 roadmap](https://github.com/QSOLKCB/ARCADE2/blob/main/ROADMAP.md)
currently proposes A2-010 (action standard), A2-020 (classic RTS standard) and
A2-030 (integrated RTS qualification). These are candidate qualification points,
not released or accepted pins. Earlier genre-specific adoption requires explicit
owner approval; do not automatically start on a tag or merge.

Before consuming a mechanism, record donor commit/tree, paths and Git blobs,
SHA-256, actual file licences/notices, dependency closure, local patches, public
API and numerical constraints, executed tests, package identity where applicable,
owner qualification and consuming game checks. No remote runtime imports,
whole-lab rebranding, speculative engine pins or automatic upstream transfer.
See [integration contract](ENGINE_INTEGRATION.md).

## Phase 1 — implementation queue (proposed order)

Owner requested the next title after PR #20: PLATFORMER-001 is an early
platform-only candidate using accepted A2-002A mechanics. The full ARCADE2
handoff remains held. PLATFORMER-001 merged (#21); the owner selected Shadow Raiders
next. SHADOW_RAIDERS-001 uses existing Games2/VANILLAJS mechanics without importing
unqualified ARCADE2 lab source. SHADOW_RAIDERS-001 merged (#22); City Reckoning used existing Games2/VANILLAJS
mechanics and merged (#23). Moonline merged (#24) with original 2D
stealth and companion rules. Relic Road merged (#25) with original mythic melee and local co-op. Lantern
Strike merged (#26) with original height-aware combat. Cloudbound Rescue merged (#27) with original trapping, platforming and safe-release rules.
Signal Response merged (#28) with original nonlethal rail targeting, rescues
and neutral protection. Redoubt merged (#29) with destructible barricades,
independent movement and aim, telegraphed strikes and armored cores.
Friction Arena opened G2-EXPEDITION-I with the Flywheel Cup and merged
in #30. Rival Circuit merged in #31 with a ten-court championship, aerial
combat, directional attacks, counter timing and local play. Section Nine merged
in #32 with ten squad missions covering rescue, escort, defence and
reconnaissance. [Void Circuit](../space-arena/README.md) closed Batch I
with ten orbital skirmishes and merged in #33.

[Astrolance](../star-rail/README.md) opened Batch II, The Strategic Frontier,
with ten rail missions, rescues and four flagship encounters. It merged in #34.

[Signal Bastion](../tower-defence/README.md) merged in #35 with ten islands,
six tower families and endless survival. Its [donor assessment](../tower-defence/PROVENANCE.md)
found no qualified ARCADE2 strategy modules to import.

[Stellar Command](../star-command-rts/README.md) merged in #36 with two
doctrines, ten sectors and skirmishes against up to three rival colonies.
Its [donor review](../star-command-rts/PROVENANCE.md) found no qualified
ARCADE2 RTS handoff.

[Frontline Works](../combined-arms-rts/README.md) closed Batch II in #37.
Ten districts connect ore transport, steel production, power, forward bases
and rail service. The [donor assessment](../combined-arms-rts/PROVENANCE.md)
records the VANILLAJS pins and ARCADE2 review. The [automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49533638276)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/33d984cb6fae6e02ba3887df63734836d92b2a53).
Chromium played the deployed preview online and offline.

[Iron Citadel](../mech-rts/README.md) opened Batch III in #38. Its ten
islands combine mech design, linked workshops and timed bell contests.
The [source record](../mech-rts/PROVENANCE.md) covers VANILLAJS navigation,
time and chip audio. The [automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49543268273)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/e7be8f4e249ca944da08c05862e3e94b432fb370).
Chromium played the deployed preview online and offline.

[Scenario Foundry](../scenario-foundry/README.md) merged in #39. Ten
turn-based charts and a local scenario editor share the same rules.
The [source record](../scenario-foundry/PROVENANCE.md) covers VANILLAJS time
and chip audio. The [automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49556994129)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/124ac3f48b5ce91404d1e18990670f6e8e882011).
Chromium played the deployed preview online and offline.

[Worldlines](../worldconquest/README.md) merged in #40. Its ten charts
combine territorial contests, trade pacts and storms that close ferry
routes. The [source record](../worldconquest/PROVENANCE.md) covers
VANILLAJS time and chip audio, the map checks and the comparison with
ARCADE2 and 4XGAMES. The [automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49566973186)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/1532fae737d1b932c83873893373130eecfe85bf).
Chromium played the deployed preview online and offline.

[Cipher Atlas](../future-detective/README.md) closed Batch III and merged
in #41. Ten cases combine rail travel, witness checks and timeline
reconstruction. The [source record](../future-detective/PROVENANCE.md)
covers VANILLAJS time and chip audio. The [automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49578245216)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/4a9208c11441f7a6bfbca385229d36999dbe6044).
Chromium played the deployed preview online and offline.

[Circuit Critters](../kart-racer/README.md) opened Batch IV and merged in
#42. Ten two-lap races and two five-race cups feature six animal drivers,
drift bursts and three items. The [source record](../kart-racer/PROVENANCE.md)
covers VANILLAJS road handling, math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49589844530)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/318341a4fdf388014dd6fbf5cb704a83260240c7).
Chromium played the deployed preview online and offline.

[Apex Vista](../need4speed2/README.md) merged in #43. Ten scenic circuits
support four cars, two league titles and time trials against a local ghost.
The [source record](../need4speed2/PROVENANCE.md) covers VANILLAJS road
geometry, handling and vehicle audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49602153353)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/b5320f08071954f5be2813da2c433e9c690294f8).
Chromium played the deployed preview online and offline.

[Deepwatch Bridge](../bridge-command/README.md) merged in #44. Its ten
sectors combine crew orders, power routing, orbital rescues and civilian
escorts. The [source record](../bridge-command/PROVENANCE.md) covers
VANILLAJS orbital physics, time, math and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49614194652)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/b2b84582c9d64a35645120ead24c2f404e83273c).
Chromium confirmed course orders and movement online and offline.

[Solstice Wing](../wing-squadron/README.md) closed Batch IV in #45.
Ten sorties offer two routes each, with free flight, wing orders and carrier
encounters. The [source record](../wing-squadron/PROVENANCE.md) covers
VANILLAJS flight, collision, math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49626686545)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/9d246aef5e26b409df73c135baeca7c0c9eef9eb).
All 22 deployed game files were verified. Chromium confirmed movement
online and offline.

[Titan Relay](../mech-sim/README.md) opened Batch V in #46. Three walker
frames cross ten coastal districts to recover crews and bring the tide
gates back online. The [source record](../mech-sim/PROVENANCE.md) covers
VANILLAJS geometry, collision, navigation, math, time and chip audio.
The [automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49639106721)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/2528a2875cfd2223ce300f262d321d5a255c9146).

[Forge Frontier](../voxel-sandbox/README.md) merged in #47. Its ten Sunworks
charts pair excavation and crafting with power routing. The creative workshop
saves local worlds and supports offline file transfer. The
[source record](../voxel-sandbox/PROVENANCE.md) covers VANILLAJS terrain,
math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49651912375)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/1a194d6e595e46cfe03b3f74de8de48a842d4297).

[Farland](../survival-frontier/README.md) merged in #48. Its ten rescue
routes and separate thirty-day expedition combine foraging, campcraft and
changing weather. The [source record](../survival-frontier/PROVENANCE.md)
covers VANILLAJS navigation, math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49662596471)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/e3ce4837b0663557ee8d52b8b7cccbf843accb0d).
Chromium verified the deployed game online and offline.

[Chime Deep](../immersive-fps/README.md) merged in #49 to close Batch V.
Its ten submerged decks combine first-person
exploration, machines that act on each beat and linked pitch puzzles.
The [source record](../immersive-fps/PROVENANCE.md) covers VANILLAJS math,
time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49673951644)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/6e8cd4b6fa520818d9577b49d82e1f931d5eb846).
Chromium verified the deployed game online and offline.

[Prism Debt](../cyber-fps/README.md) opened Batch VI and merged in #50.
Its ten rooftop districts combine light
curtains, decoys and timed runs to recover the city's daylight. The
[source record](../cyber-fps/PROVENANCE.md) covers VANILLAJS collision,
math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49682250250)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/23f29e02adc6329eb9bab871a9ec225ab5af8df4).
Chromium verified the deployed game online and offline.

[Sentinel Wastes](../futureshock/README.md) merged in #51.
Its ten basins feature rolling terrain, 33 rain
engines, four types of hostile machines and periodic squalls. The
[source record](../futureshock/PROVENANCE.md) covers VANILLAJS terrain,
collision, math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49689628179)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/06d8c9e5a68f7dc22b78c9ccace5f55649348a7c).
Chromium verified the deployed game online and offline.

[Entry Protocol](../tacticalresponse/README.md) merged in #52.
Two robot assistants help the player settle
79 puppets and record 35 scenes across ten trials. The
[source record](../tacticalresponse/PROVENANCE.md) covers VANILLAJS
navigation, interactions, collision, math, time and chip audio. The
[automatic deployment](https://github.com/QSOLKCB/Games2/actions/runs/49696272085)
passed on the [accepted merge](https://github.com/QSOLKCB/Games2/commit/70569d64eb71f4ff89935ef3037aa6275190cea8).
Chromium verified the deployed game online and offline.

[Rift Blast](../boomer/README.md) is the thirty-third and final
implementation candidate. Its ten keeps contain 79 courtyards, nine
Titans and twenty hidden relics. The [source record](../boomer/PROVENANCE.md)
covers VANILLAJS navigation, collision, math, time and chip audio.
The candidate cabinet spans all 39 titles and 390 stages. Final
qualification requires an accepted merge, green CI and deployment checks.

### G2-EXPEDITION-OMEGA — The Final Marathon

After [#36](https://github.com/QSOLKCB/Games2/pull/36), the owner authorised
the remaining 17 implementation PRs in sequence through Batch VI, starting
with Frontline Works. Each conditional implementation merge requires one
game plus its integration, passing tests, packaged gameplay, offline installation,
verified SHA-256 identities, unchanged prior packages and recorded evidence
and limitations. Resolve substantive review findings. Recheck hosted CI on
the exact PR head and mergeability against current main. Respect all required
approvals and branch protections. Merge only the verified head.

Verify the new main commit and tree, main CI, automatic Pages deployment
and deployed preview before continuing. Record each batch and consolidate
qualification at 39 playable previews. Omega excludes dedicated polish,
tags, releases, manual deployment and changes to upstreams or workflows.

The waves below group related work. Review each game's roadmap and donor
APIs and branch from the accepted main revision.

| Wave | Candidate directories (in suggested order) | Dependency / scope |
| --- | --- | --- |
| A — Action and arcade | `platformer`, `shadow-raiders`, `urban-vigilante`, `stealth-dancer`, `fantasy-brawler`, `ninja-combat`, `bubble-rescue`, `rail-enforcers`, `coverfire`, `arena-fighter`, `street-duel`, `squadcommand`, `space-arena`, `star-rail` | 14; qualified action controls, collision, camera, combat and feedback as applicable; squad/rail/space mechanics separately verified |
| B — Strategy | `tower-defence`, `star-command-rts`, `combined-arms-rts`, `mech-rts`, `scenario-foundry`, `worldconquest` | 6; qualified strategy mechanisms as applicable; turn-based territorial rules are separate from RTS |
| C — Other systems | `future-detective`, `kart-racer`, `need4speed2`, `bridge-command`, `wing-squadron`, `mech-sim`, `voxel-sandbox`, `survival-frontier`, `immersive-fps`, `cyber-fps`, `futureshock`, `tacticalresponse`, `boomer` | 13; use reviewed VANILLAJS and other authorised donors where appropriate; ARCADE2 is not assumed to solve 3D engines, investigation, flight or sandbox simulation |

Total planned: 33 new game implementation PRs; 39 playable titles if all pass.
Never publish a concept or mark a title complete merely because its folder exists.
A blocked title stays visible with its blocker; skip/reorder only with owner
approval. Do not silently abandon it.

## Implementation acceptance (every cartridge)

- Original independently runnable game with meaningful complete start/play/win
  or loss/restart, game-specific objectives, progression and varied content.
  Aim for a substantial campaign or equivalent replayable format; no universal
  stage count or fake repeated filler. State the intended content and playtime,
  record measured runs where available, and explain any deliberately small scope.
- Responsive input, focus/blur/pause cancellation, coherent fair challenge,
  readable HUD, baseline original sound and art, bounded authoritative simulation,
  recovery and versioned local progress where applicable. A broken control loop,
  missing essential mechanics, data loss or offline failure is not polish debt.
- Local assets and audited immutable source; independent build/verifier,
  SHA-256 manifest, stable slug, scoped service worker/cache, no external runtime
  dependency. Preserve all existing packages, progress keys and URLs.
- Add tests for actual mechanics, win/loss/restart, rejection/edge cases and
  relevant regression; use Bun for compatible new tests and preserve existing
  Node/Chromium commands and CI until an independently reviewed migration.
- Verify the packaged game in an actual browser through the cabinet and direct
  URL, offline after installation, with no external runtime requests; verify
  the whole collection and record exact revision, commands, results and limitations.
- Explicitly review the registry addition and confirm owner approval before
  merge. For Omega, check the conditions above. Record pending polish and release review
  in the game's roadmap, with concrete deferred items and evidence links.

## Phase 2 — the collection polish campaign

Start after the implementation queue is merged/qualified as playable previews
(or an explicit owner decision to rescope the queue). Finish Strike Pixel's
outstanding SP-002B; assess the five other existing previews against their current
evidence, including campaign pacing and controls. Polish the 33 new titles.
Preserve already merged polish PRs; do not claim a fresh pass has occurred.

Prefer one separate polish PR per game; shared cabinet/input/audio/accessibility
or offline infrastructure improvements may be a separate cross-collection PR
with all affected games tested. Shared improvements do not automatically satisfy
a game's dedicated polish requirement. Address controls/game feel, difficulty,
campaign pacing, graphics/animation, sound, UX/accessibility, performance,
recovery, save compatibility, offline and actual browser play. Fix critical
defects immediately in either phase.

## Phase 3 — release qualification

Each game requires merged implementation and dedicated polish, passing required
CI at the candidate, working deployed preview, documented limitations and
explicit owner authorisation following cabinet playtesting. Record per-game
decision and exact revision/package digest. No automatic release or version bump.
Collection release is a separate owner decision; all previews retain truthful
status. Upstream promotion remains separately reviewed; 33 implementation
merges do not count as 33 completed games.

## Reusable implementation handoff

For the next owner-selected directory, read root and local AGENTS/README/ROADMAP,
the cartridge contract, relevant qualified donor source and previous merged PR.
Implement only that title and required cabinet/CI integration. Record baseline
HEAD, donor pins, acceptance scope, executed checks, screenshots/actual play
evidence, limitations and the pending polish checklist. Open one PR against
main and report blockers. Apply the Omega gate within its scope. Outside that
scope, wait for owner direction before merging or starting another title.

[Development process](DEVELOPMENT_PROCESS.md) · [Adding a cartridge](ADDING_A_CARTRIDGE.md)
