# STREET_DUEL-001 qualification

**Implementation review · 2026-12-15 UTC**
Baseline [merged PR #30](https://github.com/QSOLKCB/Games2/pull/30) at `526b6bbedb5ff181ff9d5b108ae1994d4e71c5f6`. Branch `codex/implement-street-duel`. The implementation PR supplies the candidate Git revision. All checks below refer to the package identities here.

## Package and preservation

| Identity | Value |
| --- | --- |
| Base site | `406c4f49efbee824579ee2ede97d05604bb4827fccdcd836a91e6613bb1fbc13` |
| Base site-manifest.json SHA-256 | `b062bd5158e0873b8681cfaf75e47304f79e5a7259139e13c79bd6086ed6346f` |
| Rival Circuit content version | `380266337095668f441913502a6078fe344ba5befafe8956c690a3478bcd1339` |
| manifest.json SHA-256 | `199dc7fe8735966710a345440f5bdabde6ba93111aceba260b8c4777e4c1606d` |
| Package SHA-256, 25 files | `862b2963a6f138a4c21a98f021e7260d5d4a73686ca22260b5d79c6809372973` |
| Site version, 352 files | `727aa61a1c638c6a491832d39d9ad5722ea494945ccb4dc1ab4400805dc29b69` |
| Candidate site-manifest.json SHA-256 | `0807931d9fb7a47f40ac61d4b1347f823852d9d194eb1f0210d5938f4d30b711` |

Built and verified the standalone cartridge before registering it. Rebuilt merged main and compared the exact baseline manifest. The assembled site has 17 playable cartridges and 170 stages. [The receipt](evidence.json) contains all 16 unchanged records, including Friction Arena. Independently read the bytes of each package, hashed every file and manifest, then hashed the ordered game-relative path, byte count and SHA-256 records. No dependency on the stored package digest alone. [Source closure](../PROVENANCE.md).

## Executed gameplay

Node 22.18.0, Bun 1.4.5, Playwright 1.64.0 and headless Chromium 156.0.8078.4 on Linux. The keyboard driver observes current poses and moving rings. Each decision supplies only the public nine-bit button mask. The browser receives ordinary key presses and releases. Playwright controls frame time. No state setter, health edit, clock skip, progress injection or saved match is used in the clear routes. The browser compares complete end states against the simulation. Isolated boundary and malformed-save tests use fixtures separately.

| Court | Mica, every four ticks | Tama, every six ticks |
| --- | --- | --- |
| Ferry Lights | 1,292 · 2–0 | 1,465 · 2–0 |
| Jetty Nine | 1,446 · 2–0 | 1,419 · 2–0 |
| Cloud Cinema | 1,520 · 2–0 | 1,527 · 2–0 |
| Copper Yard | 2,289 · 2–0 | 1,957 · 2–0 |
| Lantern Arcade | 2,018 · 2–0 | 1,750 · 2–0 |
| Mirror Lake | 1,650 · 2–0 | 1,743 · 2–0 |
| Pulse Garden | 1,490 · 2–0 | 1,557 · 2–0 |
| Express Line | 2,153 · 2–0 | 1,860 · 2–0 |
| Solar Steps | 3,185 · 2–1 | 2,275 · 2–0 |
| Midnight Crown | 2,214 · 2–0 | 2,187 · 2–0 |
| **Total** | **19,257 ticks · 21 rounds** | **17,740 ticks · 20 rounds** |

- Replayed both routes exactly in Node and Bun. Input receipts use unsigned little-endian 16-bit words so the Burst bit survives. State hashes use compact JSON.
- In Chromium, Mica cleared all ten courts and earned all ten unlocks. A fresh offline navigation after court five resumed at Mirror Lake. Reload after the title retained ten clears. Restart on the last court restored the original starting state.
- The initial arcade idle loss took 1,702 ticks and awarded no progress. A restart and keyboard win took 1,292. Two real keyboard banks drove independent movement and casts. P2 won 2–0 in 3,302 ticks. Practice advanced through the exact active frame of a guarded kick at tick 78. Neither local mode awarded arcade progress.
- Exercised the guide, blur, pause, restart, pick persistence, malformed saves, storage denial and a session-only advance. Verified the exact worker scope and a fresh direct offline load. Checked real Web Audio source starts, loop stop, resume and mute. Checked two emulated standard controllers, neutral gating, mixed keyboard/pad seats and disconnect. CDP touch checks include cancellations before and after sampling, releasing down into cast, simultaneous low sweep, dual input and landscape play. A new 568×320 test taps Start from the scrolled roster, checks both jump buttons are fully within the viewport, then verifies two simultaneous jumps.
- Verified standard and adversarial inputs, closed contact, projectile clashes and returns, trades, timing, hit-confirm links, meter, damage scaling, hit limits, timeouts, tied scores, counter windows and deterministic replay. Sprite tests validate 20 distinct frame masks and pixels. PCM tests hash each loop, compare split rendering and check cue bounds.
- The longer stress run used every ordered pairing on all ten courts. Node and Bun produced identical summaries and terminal-state digest `0a022a35959e26a9b1a9a4bf58b2f291117e35f7e2c4e789dc1ec8a58973c2d3`. 1,000 matches yielded 577 P1 wins, 421 P2 wins and two draws over 3,629,899 ticks with 4,467 pause checks. Sixty complete practice sessions ran 6,480,000 ticks with 8,207 resets. These asymmetric scripted inputs do not measure human balance.
- A separate 600-match exploration tried one repeated command every six ticks, otherwise neutral. Palm, kick, cast, forward palm, low palm and sweep were each tried with every courier on every court. None won any of stages 5–10. This checks those schedules only.

## Findings and corrections

The initial fast fall suppressed horizontal steering. Preserved the crossing test and restored air steering under Down. An early soak observed a heel dive at −99 subunits per tick. The donor applies impulses after its fall limit. Increased gravity within the motor instead, retained the −92 limit and added a dedicated regression. The first mobile preview crowded the roster and separated each player's landscape buttons. Rechecked the corrected layout at 320×580, 390×844, 844×390, 768×1024, 1110×850 and 1440×900.

A later sweep of 14 viewport sizes across all three modes found both jump buttons clipped by 5.8 pixels on 568×320 landscape after the scrolled roster closed. Reproduced with touch and a failing on-screen geometry assertion. Start and resize now align the entire court, including the controls on either side. All 42 combinations passed on the revised build. The new regression passed on Chromium 141 and 156. Attack data, simulation and both original input receipts are unchanged.

An additional local update test served the first PR build at the same loopback URL as the revision. A deliberately truncated interface file caused Chromium to reject the update and preserve the previous cache. Restoring the exact file and reconnecting replaced the cache, reloaded the idle menu once and left a second tab's paused simulation unchanged at tick 12. A fresh offline reload retained Iris and successfully cast a ring.

For a supplementary headless timing sample, the packaged modules stepped and drew 288 measured frames per court after 24 warm-up frames. The test used a 480×252 canvas, batches of 12 frames and a pixel readback per batch. The 95th-percentile batch averages ranged from 0.69 to 0.96 ms per frame across ten courts. This measures local CPU work and readback. Physical display and frame pacing still need separate review.

### Starward Signal accepted-baseline discrepancy

Rebuilt exact merged #30 in a separate clean tree. The site manifest matched byte for byte. With the same Playwright 1.64.0, the unchanged [Starward Signal touch assertion](https://github.com/QSOLKCB/Games2/blob/526b6bbedb5ff181ff9d5b108ae1994d4e71c5f6/tests/cartridges/starward-signal.mjs#L56) fails on Chromium 141.0.7390.37 (zero casts, expected one) and passes on Chromium 156.0.8078.4 (one cast). Independent CDP event and input traces at tick 8 found the following.

| Engine | Touch-generated click detail | Input sampled after releasing shield and tapping ping | Casts |
| --- | --- | --- | --- |
| 141 | 0 | shield and ping | 0 |
| 156 | 1 | ping alone | 1 |

The older engine's click re-enqueues the shield. The existing assertion and game are unchanged. The full cabinet uses the project's Chromium 156 environment. Rival Circuit's device suite passed separately on both builds, including its directional-release test. This retains the known older-browser issue as an explicit limitation.

## Extended offline roster

[All 100 browser results](roster.json) came from independent fresh profiles, one per courier. Each profile installed the game, switched offline, reopened the direct URL and earned every clear. A new offline navigation after stage five recovered progress and the chosen courier. All ten completed 10/10, totalling 206 rounds and 184,193 ticks. Exact state comparisons and per-stage progress assertions passed. The result file SHA-256 is `b7c7a0b0a62bf211215fcf3fc06139c7f37a0d09e3acbda8cf97dea68682abf2`.

Route selection used four-tick decisions except Tama at six. During schedule selection, Kite and Nix both lost the final at four ticks and cleared it at five. The browser used those fixed schedules from tick zero. The extra sweep demonstrates reachability with all ten couriers. It does not estimate a new player's chance of winning.

## Captures

The [roster](rival-roster.jpg), [Cloud Cinema clash](rival-court-3.jpg), [practice guard](rival-practice.jpg), [two-seat portrait](rival-touch.jpg), [two-seat landscape](rival-landscape.jpg), [compact dual jump](rival-compact.jpg) and [offline championship](rival-champion.jpg) are actual packaged Chromium captures. [File digests](screenshots.sha256) identify the seven stored JPEGs. They are review material outside the runtime package.

## Collection gates

| Executed | Result |
| --- | --- |
| VANILLAJS immutable archive | 70/70 Node checks across time, motion, arcade foundation, sprite, chip audio and projectiles |
| Workflow trust policy, source and package verification | Passed. No workflow or accepted cartridge changes. |
| Node test suites | 210 root, 28 Strike Pixel, 19 Circuit Vice. All 257 passed with zero skips. |
| Bun | 25 focused and 18 campaign checks passed. Overlaps Node. |
| Packaged Chromium | 12 Circuit Vice, 14 Strike Pixel and 26 cabinet checks passed. The full cabinet browser run took 349.336 seconds. |
| Final verification | Same 352-file site after play. The screenshot list records the integrated browser run. |

Six standalone JPEGs also matched their integrated digests. Practice had a different page background in the standalone capture (SHA-256 `4bdbe9e5a28b0b8ff272e6d989255328d54df29bbcd571ab9840d98894346b49`). Both reached the same active frame and block at tick 78. A 1080×556 comparison inside the court at (68, 76) found zero differing pixels. Full-page JPEGs are evidence of specific runs. Pixel identity across browser configurations is unverified.

The local collection pass used a clean snapshot of the runtime, registry and tests. An extra replication of the superseded first revision ended on SIGTERM after the Starward check. It is excluded from the totals. Browser tools are development-only. Hosted checks run on the implementation PR.

## Reproduce

Use the implementation revision and the browser environment described in [CI](../../.github/workflows/ci.yml). Build the accepted commit separately with `node scripts/build-site.mjs` and set `ARENA_ROOT` to that checkout. The longer soak and roster runs are supplemental.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node strikepixel/scripts/verify.mjs --source
node narc/scripts/verify.mjs --source
node street-duel/scripts/verify.mjs --source
bun test tests/rival-circuit.test.mjs tests/campaigns.test.mjs
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
node street-duel/scripts/soak.mjs
bun street-duel/scripts/soak.mjs
node narc/scripts/build.mjs && node narc/scripts/verify.mjs
node strikepixel/scripts/build.mjs && node strikepixel/scripts/verify.mjs
node street-duel/scripts/build.mjs && node street-duel/scripts/verify.mjs
node scripts/build-site.mjs && node scripts/verify-site.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
node street-duel/scripts/evidence.mjs "$ARENA_ROOT/site/site-manifest.json" > /tmp/rival-evidence.json
diff -u street-duel/docs/evidence.json /tmp/rival-evidence.json
GAMES2_ARTIFACT_DIR=/tmp/rival-roster node street-duel/scripts/roster.mjs
diff -u street-duel/docs/roster.json /tmp/rival-roster/roster.json
(cd street-duel/docs && sha256sum -c screenshots.sha256)
node street-duel/scripts/card.mjs | cmp - cabinet/assets/street-duel.svg
git diff --check
```

On the [pinned donor source](../PROVENANCE.md), the development check was `node --test --experimental-test-isolation=none tests/{time,motion2d,arcade-foundation,sprite2d,chip-audio,projectiles}.test.js` in Bash.

## Interpretation and limits

**Inferred** · The observed touch event difference explains the accepted-baseline failure. Matching input replays support determinism for the tested cases. CPU schedules show a range of viable strategies under the tested conditions.

**Untested here** · Physical touchscreens, controller hardware, keyboard rollover, audible quality, monitor frame pacing, other browser engines, human difficulty and accessibility review. These local checks do not establish production deployment, dedicated polish, acceptance or individual release. See the [roadmap](../ROADMAP.md).
