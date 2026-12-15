# SQUADCOMMAND-001 qualification

Implementation review for the third game in G2-EXPEDITION-I. Local checks ran on 15 December 2026 UTC. The accepted base is [Rival Circuit #31](https://github.com/QSOLKCB/Games2/pull/31) at `0a4c5864d1b31a504f2c537c5882f90668737d4d`, tree `462a820441ac64bfcdab4cdc61443dc4d4ab1578`. Fetched main matched the owner merge and its tree matched the reviewed candidate. The complete base rebuild matched the previously qualified 17-game site manifest byte for byte.

## Verified package

| Item | Value |
| --- | --- |
| Base site | `727aa61a1c638c6a491832d39d9ad5722ea494945ccb4dc1ab4400805dc29b69` |
| Base site manifest SHA-256 | `0807931d9fb7a47f40ac61d4b1347f823852d9d194eb1f0210d5938f4d30b711` |
| Section Nine offline worker version | `0f4ceadc8c1cd53694fe82bf6446119e6acac54fd7503d3ca92875f0acbe52fa` |
| Section Nine manifest SHA-256 | `7cef00aced1d7d008a69be6759ab587dcd2260c3ec892050c15a84b6fccd9c76` |
| Section Nine package SHA-256 | `26395bbc0996ffa3c8081e76c3e9ef9a124dc28a952bc393a0fbb43eef6651c9` |
| Complete site | `9e8b622cbb091daeaf856422434e323854f5efda859df0188b91b2d67dad0844` |
| Cabinet | 18 playable previews, 180 stages, 379 files |
| Preserved | All 17 accepted game records identical, including every earlier worker version, file count and manifest and package SHA-256 |

The [machine-readable receipt](evidence.json) contains all identities, route digests, leg times, ranks, loadouts and stress results. The [receipt command](../scripts/evidence.mjs) pins the base manifest bytes, verifies the assembled site, reads every shipped game file, compares lengths and digests, then hashes each ordered game-relative inventory including its manifest. The game ships 24 assets plus its worker and manifest. [Provenance](../PROVENANCE.md) covers all four modules and the engine audit.

## Executed gameplay

Each run starts with a new crew. The [commander](../../tests/section-driver.mjs) issues only selection, move, formation, focus, boost, patch and tow orders. It clears approaches before splitting for later links, uses a line to guard buoys, buys earned refits and takes each surviving member to the launch. No game state writes, unlock seeding, time extensions, instant travel or debug controls on these routes. The two decision intervals are 30 and 45 simulation ticks. In the last three columns the counts refer to the 30-tick route.

| Island | Ticks at 30 | Ticks at 45 | Rogues disabled | Patches | Hits in cover |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shell Key | 707 | 819 | 6 | 0 | 0 |
| Root Channel | 971 | 971 | 11 | 0 | 0 |
| Breaker Point | 1329 | 1359 | 19 | 0 | 1 |
| Twin Reefs | 939 | 939 | 15 | 1 | 2 |
| Snowcap Tow | 1433 | 1454 | 20 | 2 | 1 |
| Glass Terrace | 1859 | 1994 | 24 | 0 | 1 |
| Cinder Steps | 2099 | 2060 | 35 | 1 | 25 |
| Rainshadow | 2651 | 2816 | 31 | 0 | 3 |
| Mirror Crown | 3101 | 3244 | 39 | 1 | 31 |
| Beaconfall | 3940 | 4125 | 61 | 2 | 17 |

- Node and Bun each cleared both careers and replayed the recorded input streams to identical final simulation states. The 30-tick route used 276 orders in 19,029 ticks (634.3 simulated seconds), 261 machines disabled and all 40 crew returns. The 45-tick route used 264 orders in 19,781 ticks, with only Kite and Mint aboard on the final mission.
- The [additional trials](../scripts/trials.mjs) ran 200 seeded mixed-order missions in each runtime. 824,600 ticks, 56,680 accepted commands, 40,413 refused orders, peak 26 retained events, longest path 30 cells. Ten evacuations, 115 timeouts, 34 overwhelmed buoys, 27 total shutdowns and 14 exhausted crews with insufficient members for a link. Using the same initial seed produced byte-identical trial reports across runtimes.
- Isolated unit tests use controlled starting situations to check geometry, timing, resource accounting, escort, simultaneous occupancy, downed carriers, loss and invalid commands. The campaign checks are separate fresh-start runs.
- Upstream audit at VANILLAJS `d6da91b91374d28bdd7c201d214f5618b247904c` passed 78 tests. The initial minimal export omitted the tactics test's scenario file and failed module loading. The rerun included the unchanged fixture exported at the same commit. No scenario or demo enters the game.

## Packaged browser checks

[The executable suite](../../tests/cartridges/squadcommand.mjs) uses Playwright 1.64.0 and Chromium. Controlled runs drive the real animation loop with Playwright's page clock. They dispatch normal device events and inspect detached snapshots. Each Chromium campaign opens the served package, waits for installation, switches networking off and navigates from a blank page. It checks the worker URL and reads and rehashes the 24 cached assets offline. At every decision and every finish all authoritative fields are compared against a separate Node simulation. Shift selection and cycling a formation require extra physical inputs, giving 289 browser orders for the same 30-tick route.

| Check | Observed |
| --- | --- |
| Chromium 156.0.8078.4 at the assembled game URL and 141.0.7390.37 standalone | Direct, device and full offline route gates passed on both. Ten wins per build in 19,029 ticks. All four crew aboard each time. Offline reload after Snowcap Tow opened mission six and retained the upgraded crew. Final restart retained earned upgrades. |
| Mouse and keys | Drag selection, Shift removal, right-click movement, left-click pursuit, three simultaneous orders, idle fourth member, key cursor, half speed and restart |
| Loss and cancellation | Blur during key hold and drag cleared both input sources. Paused state stayed fixed. Opening the guide paused play. A real timeout gave no credit and retry restored the fresh state. |
| Touch and controller | Touch cancel, magnified aim, two-member orders, pause and restart. Standard gamepad emulation covered neutral, axes, buttons, held pause and disconnect. |
| Audio and storage | Actual stereo Web Audio buffers, music, cues, pause, restart and mute. Invalid crew record preserved, invalid progress ignored. Unavailable storage still allowed a win and next mission in memory. |
| Viewports | Six touch viewport checks from 320×568 to 896×414. Extra skiff checks on earned mission five at 320×568, 375×568, 390×844 and 568×320. A separate layout sweep used the completed crew log as a fixture to inspect all ten mission starts at 27 sizes. All 270 checks passed. |
| Runtime loading | The controlled suites asserted no page exceptions and no requests outside the serving origin. |

## Findings and corrections

- Initial connectivity audit found a sealed passage at Snowcap Tow. The revised chart routes to every objective, cache, inlet and initial rogue. An early unit fixture also chose water as a valid destination. It was moved onto land. Water and basalt continue to reject movement without cancelling a valid path.
- Sending the team directly to the last switches lost several runs. The successful route clears the breach as one crew and then splits. A depleted squad with no way to cover the required switches now gets an immediate defeat when no spare patch remains.
- One preview caught a syntax error in the field notes. Corrected the source, checked syntax and repeated the browser gates. A fast touch drag also suppressed the next native button click on Chromium 156. The trace showed pointer release over Pause and no click. The canvas now consumes the map gesture. Pause is explicitly asserted after a real drag.
- A 220-case inspection of the first layout found the bottom 3.55 pixels of Follow skiff below the 320×568 viewport. Reduced compact portrait spacing and added the earned-mission check. The workshop now uses singular counts for one part or one return. The extra assertion after the fifth mission checks the earned one-part balance. The receipt above uses the corrected package.

A Chromium 141 rerun of the intermediate portrait correction ended with process status 143 after the ninth win and no logged assertion failure. It is excluded from the passing runs.

### Starward Signal on accepted main

The unmodified [touch assertion](../../tests/cartridges/starward-signal.mjs#L56) was exercised against a fresh site built from the actual #31 merge. Both runs used Playwright 1.64.0. With Chromium 141.0.7390.37 it failed with zero casts, expected one. On the shield release at tick eight the trace showed a touch-generated click with detail 0. The input queue then held both shield and ping. With the CI Chromium 156.0.8078.4 the event had detail 1, the queue held only ping and the unchanged assertion passed with one cast. The discrepancy predates this cartridge. Neither that game nor its browser test was changed.

## Captures

Real Chromium 156 frames captured at the assembled game URL, outside the runtime. [SHA-256 inventory](screenshots.sha256).

[Briefing](section-briefing.jpg) · [Touch magnifier](section-lens.jpg) · [Skiff escort](section-mission-5.jpg) · [Three simultaneous switches](section-mission-9.jpg) · [Beacon defence](section-mission-10.jpg) · [Workshop](section-workshop.jpg) · [Timeout](section-tide.jpg) · [Campaign victory](section-return.jpg)

## Collection gates

Node 22.18.0 passed 233 root tests, 28 Strike Pixel tests and 19 Circuit Vice tests, 280 total. Bun 1.4.5 passed 40 overlapping tests including all 22 Section Nine checks. The trust policy covered two workflows. Provenance, source inventories and the independent build and site validators passed.

Chromium 156 passed all 27 cabinet checks in 584.087 seconds, plus 14 separate Strike Pixel checks and 12 Circuit Vice checks. The full collection verified again after browser play. Repeating the receipt command on the working build reproduced the clean build’s 18 game records, route reports and stress digest byte for byte.

Four disposable copies failed verification as intended. They contained an extra file, a missing campaign selector, a changed mission module and a forged manifest digest respectively. The untouched package verified before and after the exercise. In an isolated browser cache I replaced the local chart module with bad bytes. The offline worker refused it with HTTP 503 and removed the entry. Reconnecting restored the original SHA-256 `9319ae0e235cd90b470159dd90b7f6134118a76083670f1416b10444653e8a37`. Reloading offline and clicking the first rogue disabled it on tick 64.

In a separate byte comparison, all 326 files of the 17 earlier cartridges matched the original accepted builds, 2,088,585 bytes in total. These references were the 15-game Redoubt build, the Friction Arena build for the sixteenth game and the Rival Circuit build for the seventeenth.

A separate local cabinet playthrough verified the served site manifest and all Section Nine file hashes. It disabled a rogue on tick 64 both online and offline with a real mouse click on the assembled chart.

I also served the 16, 17 and 18 game builds successively at one loopback origin in Chromium 156. Each time I opened the new game from the cabinet in the same browser profile and waited for offline installation. The three worker scopes and cache names remained independent. With the server stopped and networking off, I reopened all three direct URLs in reverse order. Section Nine disabled a rogue at tick 64, Rival Circuit registered damage at tick 55 and Friction Arena registered damage at tick 54. No page exceptions were observed.

## Reproduce the qualification

Use a fresh checkout and the external Playwright and Chromium installation specified by the existing CI workflow. Run these commands from the Games2 repository root. For the upstream checks, use a separate full checkout of the pinned VANILLAJS revision.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node strikepixel/scripts/verify.mjs --source
node narc/scripts/verify.mjs --source
node squadcommand/scripts/verify.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/section-nine.test.mjs tests/campaigns.test.mjs
node narc/scripts/build.mjs
node narc/scripts/verify.mjs
node strikepixel/scripts/build.mjs
node strikepixel/scripts/verify.mjs
node squadcommand/scripts/build.mjs
node squadcommand/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd squadcommand/docs && sha256sum -c screenshots.sha256)
```

For independent evidence generation, create a sibling worktree with an unused name. The receipt and trial reports contain no paths or wall times.

```sh
git worktree add --detach ../games2-rival-base 0a4c5864d1b31a504f2c537c5882f90668737d4d
(cd ../games2-rival-base && node scripts/build-site.mjs && node scripts/verify-site.mjs)
node squadcommand/scripts/evidence.mjs ../games2-rival-base/site/site-manifest.json > ../section-rebuilt.json
cmp ../section-rebuilt.json squadcommand/docs/evidence.json
node squadcommand/scripts/trials.mjs > ../section-node.json
bun squadcommand/scripts/trials.mjs > ../section-bun.json
cmp ../section-node.json ../section-bun.json
```

Donor checks from the VANILLAJS checkout at the recorded commit, using Bash brace expansion.

```sh
node --test --experimental-test-isolation=none tests/{arcade-foundation,chip-audio,time,navigation,navigation-pool,sensing,tactics}.test.js
```

## Interpretation and limits

**Executed** applies to the specified local runtimes, inputs and packages. The PR check run and accepted main revision are tracked separately in the review. **Inferred** from the command runs, more deliberate play and retries should take longer than the measured simulation times. No human completion-time estimate has been validated.

**Untested** on physical touch hardware, physical controllers, other browser engines and assistive devices. Scripted emulation does not measure human reaction, difficulty or perceived sound quality. This candidate has no owner playthrough, deployed-preview sign-off, dedicated polish or release authorisation. See [the roadmap](../ROADMAP.md).
