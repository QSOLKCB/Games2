# ARENA_FIGHTER-001 · Qualification

**15 December 2026 UTC · Friction Arena implementation review**

Accepted Games2 baseline [PR #29](https://github.com/QSOLKCB/Games2/pull/29) at `c9cff5ac0e2681ff12ff18df2994a4a837d013f9`. The baseline was checked out separately, rebuilt and verified. Local Linux environment with Node 22.18.0, Bun 1.4.5, Playwright 1.64.0 and headless Chromium 156.0.8078.4. The browser exercised built packages served on loopback under `/Games2/`.

## Package and collection

| Measurement | Executed result |
| --- | --- |
| Redoubt collection | 15 cartridges, 303 files · `6f56ac63c9cc144600921ab0c480028f253f73275408c660f08a58b668f65b93` |
| Friction Arena version | `d827c71588d05bb22da9921c03fdc4f39e41f88f6c23080de38ab3d7136b0c5e` |
| Manifest SHA-256 | `d8b54e10e2a8b7800ff3ab6e018b0a33d5cba3320d9d93d5fb9c11f6e8946178` |
| Package SHA-256 | `5567feb2aff96816a34643802cc20f3dba2bd5002ba50117e54a8ea049fb42be` |
| Candidate collection | 16 cartridges, 160 campaign stages, 326 files · `406c4f49efbee824579ee2ede97d05604bb4827fccdcd836a91e6613bb1fbc13` |

[Machine-readable results](evidence.json) include every retained identity and both complete route hashes. All 15 existing rows match exactly, including version, file count, manifest and package hashes. The site was verified with the repository tools and independently rehashed from disk. The package digest covers JSON-encoded, path-sorted `{path,bytes,sha256}` rows including the manifest. Friction Arena has 21 listed resources plus the manifest. Neither screenshot nor test code enters the package.

## Executed checks

- Pinned VANILLAJS archive, 53/53 tests across time, motion2d, arcade foundation and sprite2d. The initial partial archive omitted a sprite lab fixture. Restoring that fixture from the same revision resolved the failure. [Audited closure](../PROVENANCE.md).
- Node, 184 root tests including 21 Friction Arena tests, 28 Strike Pixel and 19 Circuit Vice. **231 passed**. Bun also passed the 39 Friction Arena and campaign checks. These overlap the Node suite.
- Workflow policy, source inventories, engine pins, individual packages, complete cabinet build and verification. An intermediate verifier rejected stale bytes after a hint and HUD edit during other browser tests. The first clean sweep was interrupted by SIGTERM in another cartridge and passed on a full rerun. The subsequent CPU adjustment was independently rebuilt and requalified from a clean snapshot.
- Chromium, 12 Circuit Vice checks, 14 Strike Pixel checks and 25 complete cabinet checks. Cabinet entry, real-time heavy attack, opt-in audio, blur pause and offline restart. The broader collection also exercises campaign deep links, failed installation, cache isolation, reconnect and preservation of paused play.
- In a separate temporary copy, adapted the existing [update exercise](../../tests/updates.mjs) by changing only the target package and inspector in the test logic. An incomplete Friction Arena update left the verified cache intact. After repair, the menu reloaded once, the paused tab kept its exact state, and the new package loaded offline.
- Direct package route, controlled browser clock. Idle Rivet lost 0–2 on tick 1,294. The terminal state stayed frozen and progress was empty. Restart and hold Heavy won 2–0 on tick 1,587. Advance opened Parcel Run. Fresh offline navigation restored earned progress and one Drive was recorded in the new session. Restart cleared those statistics.
- Local VS, two independent keyboard banks, a throw through guard, side switch, pause, restart and an actual player-two win. Training advanced from startup into a blocked active frame while paused. Neither mode advanced the tournament. Malformed saves, roster restoration and session progress with storage denied passed.
- Emulated dual standard pads, neutral gating, movement, actions, pause, disconnect and assignment to player two. Touch at 320 and 390 pixels plus 844 × 390 landscape. Simultaneous movement and dodge, two-player movement, cancelled movement, cancelled short tap and immediate block release into light all passed. The Friction Arena device suite also passed separately on Chromium 141.0.7390.37.
- [Node checks](../../tests/friction-arena.test.mjs) cover exact timing, stun, priority from both sides, trades, throws, guard heat, every special, floor effects, bounded adversarial inputs, draws, timeout, practice reset and input cancellation. Isolated mechanics tests may arrange boundary positions. Both campaign routes below use ordinary constructor and button inputs only.

### Response to repeated attacks

An initial matrix exposed a weakness. Holding Heavy won 46 of the first 50 fighter / stage pairings. From bout two onward the CPU can now anticipate three identical swings by guarding, interrupting a long windup or striking during recovery. Its reaction interval and both players’ move data are unchanged. This defeated an early Zip pilot at Gale Bridge. The pilot now uses its evasive special and intercepts an approaching rival. All win assertions and the six-tick cadence are unchanged.

The final regression runs all ten fighters in every venue while holding just one button. Across the 200 trials, Heavy wins by stage were **10, 5, 2, 1, 1, 0, 0, 0, 0, 0**. Light won once at the quay. These are results for the default seed and these inputs. They do not establish human difficulty.

### Moving-rail correction

An extra Local VS run on the first PR revision found Rivet one pixel beyond the new right rail at tick 2,333 in a Vice Works mirror match. The simulation advanced the rail at contact but waited until the next movement step to constrain the fighters. Hit stop extended that discrepancy. Two new regression tests failed on that revision. The second also caught a training hazard advancing through hit stop.

The corrected simulation confines both centres before returning the new ring and advances the training deck only on active ticks. The two tests now pass. The exact inputs, scores and tick counts of the two complete Cup routes are unchanged. The state digests reflect the new practice clock.

The [longer regression](../scripts/soak.mjs) ran all 100 ordered roster pairs in all ten venues in **both Node and Bun**. Each run finished 1,000 matches, 3,809,278 ticks and 4,821 pause checks. The longest match took 8,295 ticks. There were 580 player-one wins, 419 player-two wins and one draw. The two input streams use different cadences. This is a bounds check, so these totals do not measure player advantage. Both runtimes produced the same SHA-256 over the concatenated final states, `dc2d3e6b5d586b34ba9665f69e5382846a4c602830d81ca8da4c0a9fe7a9957d`.

The same script ran every partner mode at every venue through the natural 108,000-tick practice limit. Each runtime recorded 40 completed sessions, 4,320,000 ticks and 5,932 pair resets. Every paused deck remained stationary through impact freeze and each new pair began at deck time zero.

## Complete campaigns

The [pilot](../../tests/friction-driver.mjs) samples current state and holds buttons for four ticks as Rivet or six as Zip. Each Node route starts every bout using the public constructor and replays every input byte to deep equality. The [browser route](../../tests/cartridges/arena-fighter.mjs) begins with empty storage, sends keyboard presses and releases, advances through the UI and checks every terminal state against Node. It leaves the page after bout five, switches offline, opens the campaign link and wins the remaining five there. It retries the final and checks the saved complete Cup after reload. No injected win, stage skip or clock edit inside the game.

| Bout | Rivet · Node and Chromium | Zip · Node |
| --- | --- | --- |
| Copper Quay | 2–0 · 1,506 ticks | 2–0 · 1,979 ticks |
| Parcel Run | 2–0 · 1,200 | 2–0 · 1,577 |
| Blue Cache | 2–0 · 2,046 | 2–0 · 1,267 |
| Bell Foundry | 2–0 · 1,495 | 2–0 · 1,891 |
| Sky Orchard | 2–0 · 1,790 | 2–0 · 1,752 |
| Glass Exchange | 2–0 · 1,707 | 2–0 · 1,541 |
| Vice Works | 2–0 · 1,891 | 2–0 · 2,147 |
| Gale Bridge | 2–1 · 2,702 | 2–0 · 2,243 |
| The Red Mile | 2–1 · 2,878 | 2–0 · 1,699 |
| Crown Dynamo | 2–0 · 2,062 | 2–1 · 2,540 |
| **Total** | **22 rounds · 19,277 ticks** | **21 rounds · 18,636 ticks** |

### Browser captures

[Original capture hashes](screenshots.sha256)

[Selection](friction-roster.jpg) · [Training frame](friction-training.jpg) · [Two-player touch](friction-touch.jpg) · [Landscape](friction-landscape.jpg) · [Offline final](friction-bout-10.jpg) · [Champion](friction-champion.jpg)

## Starward Signal baseline discrepancy

Rebuilt untouched Redoubt and ran the [existing packaged test](../../tests/cartridges/starward-signal.mjs#L46-L56) independently with both installed browser binaries and two Playwright clients. The entire 15-game baseline suite passed 24 checks with Chromium 156 and Playwright 1.64.0.

| Chromium | Playwright 1.62.1 | Playwright 1.64.0 | Observed shield-release touch click | Next sampled input |
| --- | --- | --- | --- | --- |
| 141.0.7390.37 | Fail, 0 casts | Fail, 0 casts | detail 0 | shield + ping |
| 156.0.8078.4 | Pass, 1 cast | Pass, 1 cast | detail 1 | ping |

To reproduce on the baseline, point `NODE_PATH` at each Playwright installation, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to each binary in turn and run `node scripts/browser-site.mjs` against the rebuilt site. The failing assertion is line 56, expected one cast. In a separate controlled-clock probe, hold Shield at 320 × 720 for 160 ms, send touch end, immediately tap Ping and advance 160 ms. Capture-phase event logging and non-pausing DevTools logpoints on the packaged input handler showed both clicks reporting pointer type touch. In 141 the [zero-detail click handler](../../starward-signal/src/app.js#L108) queued another shield tap at tick 8. The [ping rule](../../starward-signal/src/world.js#L111) requires shield to be off. In 156 only ping reached that sample. This isolates a browser-dependent interaction in the accepted game. Its existing test and package are unchanged. A separate owner decision would be needed to change that package.

## Reproduce the review

Use the implementation revision with Node 22 and the external browser tooling pinned in [CI](../../.github/workflows/ci.yml). Build the baseline in a separate clean checkout. No browser package is installed into the game.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node strikepixel/scripts/verify.mjs --source
node narc/scripts/verify.mjs --source
node arena-fighter/scripts/verify.mjs --source
bun test tests/friction-arena.test.mjs tests/campaigns.test.mjs
node arena-fighter/scripts/soak.mjs
bun arena-fighter/scripts/soak.mjs
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
node narc/scripts/build.mjs && node narc/scripts/verify.mjs
node strikepixel/scripts/build.mjs && node strikepixel/scripts/verify.mjs
node arena-fighter/scripts/build.mjs && node arena-fighter/scripts/verify.mjs
node scripts/build-site.mjs && node scripts/verify-site.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
git diff --check
node arena-fighter/scripts/evidence.mjs "$REDOUBT_ROOT/site/site-manifest.json" > /tmp/friction-evidence.json
diff -u arena-fighter/docs/evidence.json /tmp/friction-evidence.json
```

Each input digest hashes one unsigned button byte per tick. Each final state digest hashes the JSON serialization of that state. Browser captures document the run. Their exact pixels can vary with the host.

## Interpretation and limits

**Inferred** · The differing touch click counts explain the reproducible Starward symptom on the two tested builds. The runs support deterministic gameplay for the exercised inputs and environments.

**Untested here** · Physical controllers, phones, GPUs and speakers, independent browser engines, human match balance and production Pages. Hosted CI and owner acceptance are reported on the PR. The Grand Polish Campaign and release review remain pending.
