# Frontline Works · COMBINED_ARMS_RTS-001

Local qualification on 15 December 2026. [Play guide](../README.md) · [Pinned sources](../PROVENANCE.md) · [Package and campaign receipt](evidence.json) · [Measurements](measurements.json) · [Screenshot hashes](screenshots.sha256)

| Identity | Value |
| --- | --- |
| [Accepted main after Stellar Command #36](https://github.com/QSOLKCB/Games2/pull/36) | `50cea41f22cf1f9fabb88573dab29a5ce1dd643a` |
| Accepted tree | `b8a83537d4c4cf83e1303b321bae06376db014d3` |
| [Implementation](https://github.com/QSOLKCB/Games2/commit/6ec7c94e68437306a26ac5df229ce02413cc63b0) on `codex/implement-combined-arms-rts` | `6ec7c94e68437306a26ac5df229ce02413cc63b0` |
| Implementation tree | `713794f78a41f53b94804fdbf7a8a3aaa4c3f7ac` |
| Frontline Works package SHA-256, 24 files | `56dcd1c13814161406473a06f445f4987940128a886a01162c9a71819de69096` |
| Manifest SHA-256 | `e8fb3e53fb91bb4331521103450095e898b32cbc13de337ff1a817b8bbaf863d` |
| Cabinet version, 497 files | `1ee91f7c72f97da7f3cc5f291eac92bbb59efd24084d61b3c917a632ff0ccd0f` |

The accepted merge tree matched the tested head of #36. Rebuilding all 23 cartridges preserved the 22 previous package identities, including 441 files totalling 2,927,869 bytes. The new cabinet offers 230 stages.

## Browser routes

[Briefing](works-briefing.jpg) · [First service](works-ferry.jpg) · [Lock Nine](works-lock.jpg) · [Copper March](works-march.jpg) · [Completion](works-complete.jpg) · [Skirmish](works-skirmish.jpg)

[Touch briefing](works-touch-briefing.jpg) · [Production](works-touch.jpg) · [Forward base](works-touch-march.jpg) · [Touch completion](works-touch-complete.jpg)

Chromium 156.0.8078.4 and Playwright 1.64.0 ran the installed game offline on a hosted path. The [desktop harness](../../tests/cartridges/combined-arms-rts.mjs) and [touch run](../scripts/battle.mjs) completed all ten districts through their primary objectives. Each run issued 233 accepted gameplay orders over 13,788 ticks at 12 Hz, or 19 minutes 9 seconds of simulated play. Desktop used mouse and keyboard. At 390 × 844, the mobile run recorded 827 trusted touch presses, no other pointer presses and no keydowns.

The [plan](../../tests/works-plan.mjs) issues ordinary moves, group orders, construction and recruitment to an independent model. The browser receives the corresponding real input events at 4× using a controlled animation clock. It compares the displayed economy, production, population, selection, scores, power, health, phase and tick to the model every 60 steps and at settlement. No game state injection or hidden victory shortcut is used. The receipt records every district's outcome, ticked order digest and terminal state digest.

- Desktop reloaded the second briefing. Each input path lost the unattended final shift on tick 1,824, restarted and retained ten clears.
- A separate offline Convoy opening with 420 starting steel per side defeated the column policy on tick 1,185. The model reached 34 units. A total of 220 steel was salvaged and 45 spent on service. Campaign storage remained empty. The Chromium JavaScript heap peaked at 11,776,996 bytes across 21 samples.
- An emulated standard controller completed Slate Ferry at tick 403, advanced and trained a Truck. The [device tests](../../tests/works-devices.mjs) exercised blur, pause, held buttons, disconnect, neutral reconnect, cancellation, speed changes, power interruption, manual commands, order refunds, sound, restart and 16 viewport sizes.
- A separate layout sweep checked controls across 314 viewport pairs with two fonts and two screens. All 1,256 cases passed. Short displays allow vertical scrolling outside the map.
- Installed all 22 earlier packages at the same origin with a three-clear progress fixture, then installed Frontline Works. Verified prior scopes and caches, stopped the server and reopened all 23 offline. Earlier games resumed at stage four. Frontline Works started fresh and produced a Crew.
- Tested nine malformed progress values and a storage access exception. A real first win with blocked storage unlocked the next shift for the session. Rejected extra, missing, altered and forged package files. A deliberately damaged map was removed and returned 503 offline. Reconnection restored the matching hash. A new offline run produced a Crew at tick 36.

## Simulation and performance

Node 22.18.0 passed 481 root checks plus 28 Strike Pixel and 19 Circuit Vice tests. Bun 1.4.5 passed the overlapping 62 Frontline Works and 18 shared campaign checks. Workflow policy, source, independent game verification and the complete site build passed. The PR tracks whole-cabinet Chromium and hosted verification separately.

- [Economy](../../tests/works-economy.test.mjs) reconciles deposits, drill buffers, cargo, losses, rolled steel, spending, service, wreck recovery and refunds. Priority power allocation freezes a paid queue when demand exceeds supply. Refunds retain space in storage.
- [Spatial tests](../../tests/works-spatial.test.mjs) compare 1,000 weighted routes against an independent solver. The [field cases](../../tests/works-field.test.mjs) cover visibility, terrain, formation and patrol changes, contact loss, cleared selections, service limits and contested stops. [Campaign checks](../../tests/works-campaign.test.mjs) replay all ten wins and verify ten idle defeats, skirmish openings and single settlement.
- [Stability](../scripts/stability.mjs) ran 500 campaign and 500 skirmish pairs on each runtime. Every pair agreed at full-state checkpoints. Each pass covered 2,955,994 ticks, with 275 wins and 725 losses under stress policies. Both runtimes returned `638e93db0be4799b638a854d61a3588d87f7eef1d20ed79e24d484177741deef`. These are deterministic test outcomes, with no human balance estimate.

Twenty additional matches per runtime reached 47 live units. A total of 3,314 steps began with 40 or more units, including 2,300 with active projectiles. The harness samples process memory at 64-tick intervals.

| Runtime | Median step | p95 | p99 | Sampled peak RSS | Sampled peak heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node | 0.025 ms | 0.116 ms | 0.238 ms | 82,563,072 B | 20,411,928 B |
| Bun | 0.032 ms | 0.092 ms | 0.208 ms | 94,146,560 B | 9,373,549 B |

## Corrections and limits

The first full comparison found that a cosmetic bearing could differ by one floating-point bit between JavaScript engines. Seven angle fields differed across 122 early checkpoints. Rounding to microradians retained full-state equality checks. Further regressions cover stale truck assignments after drill loss, switching from Move to Guard on arrival, tied objectives, the dispatch charge cap and production shortcut order. The first touch run saw concurrent stylesheet, panel and notice edits at the final integrity check. Rebuilt and repeated both full input routes against the recorded version. The post-play verifier passed.

Software Chromium, scripted clock advancement and emulated controls establish functional behaviour. They do not establish physical hardware speed, frame rate, human playtesting or listening quality. The audio module probe observed sound and silence transitions at 48 kHz with a 97.9 ms first synthesis call. Moving units may share cells. Only completed districts persist. Dedicated polish and release review remain separate.

## Reproduction

Build the accepted #36 tree separately with `node scripts/build-site.mjs`. Set `BASELINE` to that build's `site/site-manifest.json`. Use the browser installation from [CI](../../.github/workflows/ci.yml). Run from the repository root.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node combined-arms-rts/scripts/verify.mjs --source
bun test tests/works-*.test.mjs tests/campaigns.test.mjs
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
node combined-arms-rts/scripts/build.mjs
node combined-arms-rts/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node combined-arms-rts/scripts/evidence.mjs "$BASELINE" > /tmp/works-receipt.json
cmp /tmp/works-receipt.json combined-arms-rts/docs/evidence.json
node combined-arms-rts/scripts/stability.mjs
bun combined-arms-rts/scripts/stability.mjs
node combined-arms-rts/scripts/battle.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
(cd combined-arms-rts/docs && sha256sum -c screenshots.sha256)
```
