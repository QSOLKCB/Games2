# Iron Citadel · MECH_RTS-001

Local qualification on 15 December 2026. [Play guide](../README.md) · [Source and licensing](../PROVENANCE.md) · [Campaign and package receipt](evidence.json) · [Measurements](measurements.json) · [Screenshot hashes](screenshots.sha256)

| Item | Identity |
| --- | --- |
| Accepted main after [Frontline Works #37](https://github.com/QSOLKCB/Games2/pull/37) | `33d984cb6fae6e02ba3887df63734836d92b2a53` |
| Accepted tree | `b1afdb331fdf55b2db7ad7173a9018d3c008d022` |
| [Implementation](https://github.com/QSOLKCB/Games2/commit/12dbb42b6c68bbcc2f21600c4b76b4f505de6341) on `codex/implement-mech-rts` | `12dbb42b6c68bbcc2f21600c4b76b4f505de6341` |
| Implementation tree | `2299d9ac806a56dd6d9fc9277d030ce2fd2b934e` |
| Package SHA-256 · 23 files | `ec61f01b6a475f8bd36470cfdd075e3628d542197f7aaedc698dc79154a6f9fb` |
| Game manifest SHA-256 | `bab2477ebd7b2d657c9c7b0a36d74e2ddb6424fe6e59d370a9bbe0fe29d4f978` |
| Cabinet version · 521 files | `9b21e1b6cf363670ccc480a1cd0458fad4ec571bce63cd0046614e9730e6da49` |
| Cabinet manifest SHA-256 | `949e44f36820a8a5f067844afa291c546b9d22c8407541db56507a96dedf97a5` |

The 24-game build preserved all 23 prior registry entries and package identities. Those cartridges account for 465 files and 3,121,581 bytes. The new cabinet lists 240 stages. Extra, missing, damaged and forged package variants all failed verification.

## Played in packaged Chromium

[Chart](citadel-briefing.jpg) · [Dawn Anvil](citadel-anvil.jpg) · [Clapper Gate](citadel-gate.jpg) · [The Last Peal](citadel-peal.jpg) · [Final result](citadel-complete.jpg) · [Skirmish](citadel-warden.jpg)

[Touch chart](citadel-touch-briefing.jpg) · [Touch orders](citadel-touch.jpg) · [Touch finale](citadel-touch-peal.jpg) · [Touch result](citadel-touch-complete.jpg) · [Controller result](citadel-pad.jpg)

- Chromium 156.0.8078.4 with Playwright 1.64.0 installed the verified package, reopened it offline and rehashed the served assets. The [browser driver](../../tests/cartridges/mech-rts.mjs) issued ordinary controls at 4× with a controlled animation clock. It compared displayed glass, scores, heat, Keep health, counts, selection, tick and outcome against an independent simulation instance every 30 ticks. The [planner](../../tests/citadel-plan.mjs) only mutates the external model.
- Desktop and emulated touch each cleared ten islands, with 266 accepted orders over 9,445 ticks per route. Both breached the two shielded Keeps, lost the unattended finale at tick 490, restarted and retained ten clears. Desktop reloaded at Ribbon Pass. The 390 × 844 touch run recorded 933 trusted touch presses and zero keyboard or other pointer presses.
- A standard controller emulator alone won Dawn Anvil 6–0 and opened Ribbon Pass. [Device cases](../../tests/citadel-devices.mjs) exercised keyboard, mouse, touch, interrupted gestures, held buttons, loss of focus, disconnection and neutral reconnect, audio, pause, restart and controls across 16 viewport sizes.
- In [skirmish](../scripts/skirmish.mjs), the same opening budget and player policy lost 0–6 to Weaver and won 6–1 against Warden. Neither changed campaign progress. Chromium's sampled JavaScript heap peaked at 8,375,648 and 7,497,148 bytes respectively, with 27 samples per match.
- A local origin upgraded from the previous 23 installations. With its server stopped, all previous games opened their fourth briefing from three-clear fixtures. Iron Citadel started fresh and assembled a machine offline. A corrupted map and evicted stylesheet both returned 503 offline. Reconnection restored matching hashes and enabled another cold offline start.
- Twelve malformed campaign records conferred no unlocks. With storage blocked or writes over quota, actual first wins unlocked the next island for that session only. Reload reset those sessions.

## Simulation and resources

Node 22.18.0 passed 526 root checks, 28 Strike Pixel tests and 19 Circuit Vice tests. Bun 1.4.5 passed the overlapping 42 Iron Citadel and 18 shared campaign checks. Workflow validation, package verification and the complete cabinet build passed. Track the full cabinet browser run, hosted CI, review and deployment separately on the implementation PR.

The [economy](../../tests/citadel-economy.test.mjs) and [spatial](../../tests/citadel-spatial.test.mjs) suites cover every design, both teams, caps, partial refunds, reconnected production, 16,720 opening placement probes, 1,000 obstacle revisions, unreachable paths, legal formation positions and changed routes. [Campaign tests](../../tests/citadel-campaign.test.mjs) replay every input record through settlement, exercise idle defeat on each island and check selection cleanup, heat, shielding and simultaneous exchanges.

The [stability gate](../scripts/stability.mjs) ran 500 campaign and 500 skirmish pairs on each runtime. It checked 10,490 complete state snapshots and 18,650 command refusals over 790,771 ticks per pass. Both runs produced 411 wins and 589 losses using automated stress policies and matched trace SHA-256 `d3f7279853df76f897a3489daca15ec4b7db3b5ba1f6c273bba077d3824c4dc1`.

Twenty further skirmishes per runtime reached 23 live machines, with 2,518 measured ticks starting at 18 or more machines and 385 ticks initiating exchanges. The samples cover the fixed simulation step including rival decisions. Memory was sampled every 50 ticks.

| Runtime | Median | p95 | p99 | Sampled peak RSS | Sampled peak heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node | 0.00605 ms | 0.01860 ms | 0.06044 ms | 72,736,768 B | 8,914,144 B |
| Bun | 0.00566 ms | 0.01822 ms | 0.05402 ms | 76,226,560 B | 8,614,912 B |

## Corrections and limits

A sparse design and a custom iterator could separate validation from payment. The validator now rejects malformed vectors and accessors before spending. Refitting an Atlas with Jets eight ticks into a nine-tick step projected it past its destination. The [regression](../../tests/citadel-campaign.test.mjs) confirms its new travel is six of seven ticks. The Clapper Gate briefing now agrees with its five-note requirement.

The device regressions cover additive selection of coincident frames and an old pointer release that could place a newly armed Tap. The first synthetic drag test saw Chromium omit a follow-up button click. A verified board tap separates that gesture from assigning a wing. Both selection checks remain. The first campaign plan lost Coral Crown. The successful approach takes the southern crossing with a different frame mix.

An isolated audio analyser measured signal during play and silence after pause and mute. First uncached synthesis calls took 112.8 ms and 66.9 ms on islands one and ten. Only completed islands persist. Machines can share transit cells. Software-rendered Chromium, sampled memory and scripted inputs leave physical controllers and touch devices, hardware frame rate, other browser engines, listening quality, human balance and accessibility assessment unverified. Dedicated polish and release remain separate.

## Reproduction

Build the accepted #37 tree in a separate directory. Set `BASELINE` to that build's `site/site-manifest.json`. Use the [CI browser environment](../../.github/workflows/ci.yml). Run from this repository's root.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node mech-rts/scripts/verify.mjs --source
bun test tests/citadel-*.test.mjs tests/campaigns.test.mjs
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
node mech-rts/scripts/build.mjs
node mech-rts/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node mech-rts/scripts/evidence.mjs "$BASELINE" > /tmp/citadel-receipt.json
cmp /tmp/citadel-receipt.json mech-rts/docs/evidence.json
node mech-rts/scripts/stability.mjs
bun mech-rts/scripts/stability.mjs
node mech-rts/scripts/flight.mjs devices
node mech-rts/scripts/flight.mjs campaign
node mech-rts/scripts/flight.mjs touch
node mech-rts/scripts/skirmish.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
(cd mech-rts/docs && sha256sum -c screenshots.sha256)
```
