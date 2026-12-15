# STREET_DUEL-001 qualification

**Implementation review · 2026-12-15 UTC**
Baseline [merged PR #30](https://github.com/QSOLKCB/Games2/pull/30) at `526b6bbedb5ff181ff9d5b108ae1994d4e71c5f6`. Branch `codex/implement-street-duel`. The implementation PR supplies the candidate Git revision. All checks below refer to the package identities here.

## Package and preservation

| Identity | Value |
| --- | --- |
| Base site | `406c4f49efbee824579ee2ede97d05604bb4827fccdcd836a91e6613bb1fbc13` |
| Base site-manifest.json SHA-256 | `b062bd5158e0873b8681cfaf75e47304f79e5a7259139e13c79bd6086ed6346f` |
| Rival Circuit content version | `711a2b526eaece6afdd3696402c35c7dd6251554856e88d1731fe4059d36b5a9` |
| manifest.json SHA-256 | `434265d13ab9486f5b6d4f6ff0a95c2de9f4a95cfd88ec4b6333d014ba4caace` |
| Package SHA-256, 25 files | `50cf6b2e41a3fb5f390de25c6cc93ef298cf686e62f589b9868cc01fa79c7e55` |
| Site version, 352 files | `09133686b011ec0f86a7678eaca0f6377373ebd8d59fed0363e279e612c4753b` |
| Candidate site-manifest.json SHA-256 | `d0ab5f3730e56e35bdd2a9f6f306497467690975fc6324d27e7c99a6d2ea0492` |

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
- Exercised the guide, blur, pause, restart, pick persistence, malformed saves, storage denial and a session-only advance. Verified the exact worker scope and a fresh direct offline load. Checked real Web Audio source starts, loop stop, resume and mute. Checked two emulated standard controllers, neutral gating, mixed keyboard/pad seats and disconnect. CDP touch checks include cancellations before and after sampling, releasing down into cast, simultaneous low sweep, dual input and landscape play.
- Verified standard and adversarial inputs, closed contact, projectile clashes and returns, trades, timing, hit-confirm links, meter, damage scaling, hit limits, timeouts, tied scores, counter windows and deterministic replay. Sprite tests validate 20 distinct frame masks and pixels. PCM tests hash each loop, compare split rendering and check cue bounds.
- The longer stress run used every ordered pairing on all ten courts. Node and Bun produced identical summaries and terminal-state digest `0a022a35959e26a9b1a9a4bf58b2f291117e35f7e2c4e789dc1ec8a58973c2d3`. 1,000 matches yielded 577 P1 wins, 421 P2 wins and two draws over 3,629,899 ticks with 4,467 pause checks. Sixty complete practice sessions ran 6,480,000 ticks with 8,207 resets. These asymmetric scripted inputs do not measure human balance.
- A separate 600-match exploration tried one repeated command every six ticks, otherwise neutral. Palm, kick, cast, forward palm, low palm and sweep were each tried with every courier on every court. None won any of stages 5–10. This checks those schedules only.

## Findings and corrections

The initial fast fall suppressed horizontal steering. Preserved the crossing test and restored air steering under Down. An early soak observed a heel dive at −99 subunits per tick. The donor applies impulses after its fall limit. Increased gravity within the motor instead, retained the −92 limit and added a dedicated regression. The first mobile preview crowded the roster and separated each player's landscape buttons. Rechecked the corrected layout at 320×580, 390×844, 844×390, 768×1024, 1110×850 and 1440×900.

### Starward Signal accepted-baseline discrepancy

Rebuilt exact merged #30 in a separate clean tree. The site manifest matched byte for byte. With the same Playwright 1.64.0, the unchanged [Starward Signal touch assertion](https://github.com/QSOLKCB/Games2/blob/526b6bbedb5ff181ff9d5b108ae1994d4e71c5f6/tests/cartridges/starward-signal.mjs#L56) fails on Chromium 141.0.7390.37 (zero casts, expected one) and passes on Chromium 156.0.8078.4 (one cast). Independent CDP event and input traces at tick 8 found the following.

| Engine | Touch-generated click detail | Input sampled after releasing shield and tapping ping | Casts |
| --- | --- | --- | --- |
| 141 | 0 | shield and ping | 0 |
| 156 | 1 | ping alone | 1 |

The older engine's click re-enqueues the shield. The existing assertion and game are unchanged. The full cabinet uses the project's Chromium 156 environment. Rival Circuit's device suite passed separately on both builds, including its directional-release test. This retains the known older-browser issue as an explicit limitation.

## Extended offline roster

[All 100 browser results](roster.json) came from independent fresh profiles, one per courier. Each profile installed the game, switched offline, reopened the direct URL and earned every clear. A new offline navigation after stage five recovered progress and the chosen courier. All ten completed 10/10, totalling 206 rounds and 184,193 ticks. Exact state comparisons and per-stage progress assertions passed. The result file SHA-256 is `69a7ce5d2c351fa0b9c267035a45cf68e5d9a1778e7c88f07c12481fb7b92202`.

Route selection used four-tick decisions except Tama at six. During schedule selection, Kite and Nix both lost the final at four ticks and cleared it at five. The browser used those fixed schedules from tick zero. The extra sweep demonstrates reachability with all ten couriers. It does not estimate a new player's chance of winning.

## Captures

The [roster](rival-roster.jpg), [Cloud Cinema clash](rival-court-3.jpg), [practice guard](rival-practice.jpg), [two-seat portrait](rival-touch.jpg), [two-seat landscape](rival-landscape.jpg) and [offline championship](rival-champion.jpg) are actual packaged Chromium captures. [File digests](screenshots.sha256) identify the six stored JPEGs. They are review material outside the runtime package.

## Collection gates

| Executed | Result |
| --- | --- |
| VANILLAJS immutable archive | 70/70 Node checks across time, motion, arcade foundation, sprite, chip audio and projectiles |
| Workflow trust policy, source and package verification | Passed. No workflow or accepted cartridge changes. |
| Node test suites | 210 root, 28 Strike Pixel, 19 Circuit Vice. All 257 passed with zero skips. |
| Bun | 25 focused and 18 campaign checks passed. Overlaps Node. |
| Packaged Chromium | 12 Circuit Vice, 14 Strike Pixel and 26 cabinet checks passed. The full cabinet browser run took 351.674 seconds. |
| Final verification | Same 352-file site after play. All six review captures matched the standalone JPEG digests in the integrated run. |

The local collection pass used a clean snapshot of the runtime, registry and tests. Two browser helpers were also exported to share them with the extended offline roster run. Browser tools are development-only. Hosted checks run on the implementation PR.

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
