# G2-PORTFOLIO-002 — THE CARTRIDGE EXPEDITION

Proposed owner-reviewed portfolio schedule; this document does not authorise a merge,
release, deployment, unattended implementation queue or engine transfer.

## Baseline and objective

Games2 main `b6f20f534805d173f0ff9c06f3b31a0d5e9e6135` has six allowlisted playable previews:
Strike Pixel, Circuit Vice, Blade Circuit, Orbital Pinball, Neon Apex and Starward
Signal. PRs #18 and #19 expanded their campaigns and improved cabinet progress
and offline updates. The remaining 33 concepts are preserved in the
[portfolio register](FUTURE_GAME_DIRECTORIES.md). None is a playable cartridge yet.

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

[Stellar Command](../star-command-rts/README.md) is the sixteenth candidate.
Its ten sectors and skirmishes use the pinned VANILLAJS navigation, clock and
chip audio modules. The [RTS donor review](../star-command-rts/PROVENANCE.md)
found no qualified ARCADE2 RTS handoff. Games2 owns the economy, fog of war
and rival AI. Seventeen further concepts remain. Each implementation needs
owner review and merge.

The groups are dependency-informed planning, not approval to begin work.
Review each title's local roadmap and actual donor APIs before assigning scope.
Within a group the owner may reorder titles; merge each implementation before
branching the next from reviewed main unless a specific parallel plan is approved.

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
- Explicitly review the registry addition and obtain owner approval before merge.
  A playable preview is not a release. Record pending polish and release review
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
main, do not merge/tag/deploy, and report blockers. Do not begin the next game
without owner direction.

[Development process](DEVELOPMENT_PROCESS.md) · [Adding a cartridge](ADDING_A_CARTRIDGE.md)
