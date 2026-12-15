# Stellar Command · STAR_COMMAND_RTS-001 qualification

This record covers the implementation candidate built on 15 December 2026. [Play guide](../README.md) · [Donor audit](../PROVENANCE.md) · [Package and route hashes](evidence.json) · [Measured results](measurements.json) · [Capture hashes](screenshots.sha256)

| Revision or artifact | Identity |
| --- | --- |
| [Accepted #35](https://github.com/QSOLKCB/Games2/pull/35) | `b298db6672e4e5ceeae0f477441a3abf72e1bb74` |
| Accepted tree | `b0f2ad282219bcfaa06bc9cca98d4a91406f06fa` |
| [Implementation](https://github.com/QSOLKCB/Games2/commit/538b8fec8dddebc44880335549df8d9a84724dae) on `codex/implement-star-command-rts` | `538b8fec8dddebc44880335549df8d9a84724dae` |
| Implementation tree | `50d7a936d3d814eba4e5447b87d591402709bac3` |
| Stellar Command package, 24 files | `ab286f6723507eb584fc341183e525fe1ad8236f6c059d6f4a00de9806fa008b` |
| Package manifest SHA-256 | `7b82d39f987a94125d32e11c795dc67ab87d2dc80244d97ecf711e66a6381552` |
| Cabinet version, 472 files | `fe7253e4575c7765c27021d6312bf88b372dd946487d02843fac84c656006f5d` |

The #35 tree matched its reviewed head. Its [PR checks](https://github.com/QSOLKCB/Games2/actions/runs/49514393335) and [automatic main workflow](https://github.com/QSOLKCB/Games2/actions/runs/49516918771) passed. The published site manifest and Signal Bastion bytes matched the accepted build. Chromium played the deployed island online and offline. The new build preserves all 21 earlier package records, including 417 files totalling 2,755,392 bytes.

## What was played

[Quiet Orbit briefing](stellar-briefing.jpg) · [First uplink](stellar-orbit.jpg) · [Rime](stellar-rime.jpg) · [Dawn Array](stellar-dawn.jpg) · [Completion](stellar-complete.jpg) · [Production on touch](stellar-touch.jpg) · [Lumen fleet](stellar-touch-battle.jpg) · [Four colonies](stellar-skirmish.jpg)

| Packaged Chromium 156.0.8078.4, Playwright 1.64.0 | Outcome |
| --- | --- |
| Tide Union, keyboard and mouse | Ten offline wins, 395 accepted gameplay orders over 12,293 simulation ticks. Reload at the second briefing, full clear persisted. Unattended finale lost, retry started a fresh world. |
| Lumen Pact, 390 × 844 touch emulation | Ten offline wins, 369 orders over 14,110 ticks. Native select configured once. From Deploy onwards, 1,189 trusted touch presses, zero other pointer presses and zero keydowns. |
| Tide skirmish on Quiet Orbit | Three Ace rivals with 520 crystal each. Offline victory at tick 1,969 after 67 orders. 64 eliminations, both research tiers, campaign key still absent. |
| Device and recovery checks | 16 viewport sizes. Mouse drag selection, keyboard shortcuts, guard, patrol, harvesting, attack, blocked placement, queue refunds, pause, restart, speed, guide, blur, cancelled touch and standard gamepad emulation. Disconnect while already paused required neutral controls before resume. |
| Additional layout sweep | 314 viewport pairs across two font choices and two screens, 1,256 cases. No horizontal overflow or unreachable controls in those cases. Short displays permit vertical scrolling. |

The [planner](../../tests/stellar-plan.mjs) submits ordinary commands to a separate simulation. The [browser harness](../../tests/cartridges/star-command-rts.mjs) plays the installed game at 4× with a controlled animation clock. It reads the HUD at 60-tick command boundaries and settlement, comparing tick, phase, speed, selection, population, queue, bank, deliveries, signal, tier, kills and Nexus health with the independent run. The game receives input events through its real controls. The browser does not receive a replacement world, extra resources or a victory hook. [The receipt](evidence.json) gives input and terminal world hashes for both doctrines on every map.

## Simulation checks

- Node 22.18.0 passed 418 root tests, 28 Strike Pixel tests and 19 Circuit Vice tests. Bun 1.4.5 passed the overlapping 60 Stellar Command and 18 shared campaign tests. Workflow policy, source checks, standalone builds, cabinet build and complete site verification passed.
- The [economy](../../tests/stellar-economy.test.mjs), [spatial](../../tests/stellar-spatial.test.mjs) and [scenario](../../tests/stellar-campaign.test.mjs) checks cover cargo, spending, refunds, queues, AI production, visibility, route edits, formation assignments, invalid orders, death and settlement. Both sides use the same command admission and production code.
- Review exposed stale pursuit when incidental fire pinned a unit, and multiple pursuers converging on one destination. The simulation now checks contacts independently of firing and moves each pursuit formation together. Regression cases cover contact loss, a stationary target and a moving target. Packaged checks distinguish approaching an unseen charted Nexus from engaging a visible one. They also cover the corrected skirmish briefing and Foundry shortcut order.
- [Stability](../scripts/stability.mjs) ran 1,000 fresh pairs on each runtime with 1,452,554 ticks per pass. Identical orders reproduced complete snapshots at checkpoints and settlement, including explored and visible cells. Crystal accounts and bounds were checked while running. Each runtime saw 201 wins and 799 losses across mixed stress policies. The stress policies exercise recovery and determinism. Their win rates have no bearing on human balance. Both traces hashed to `a176a61856a559ce6ec393ff5442a3e27711011e690dc64ed0bf885bde55da7e`.

### Crowded battles

Eighteen additional four-colony skirmishes per runtime reached 67 live units. Timings cover 2,379 individual simulation steps per runtime with at least 60 units at step entry. Memory samples cover the process every 64 ticks. Full match details and peak process RSS are in [measurements.json](measurements.json).

| Runtime | Median step | p95 step | p99 step | Sampled peak RSS | Sampled peak heap used |
| --- | ---: | ---: | ---: | ---: | ---: |
| Node | 0.077 ms | 0.225 ms | 0.350 ms | 86,282,240 B | 19,639,176 B |
| Bun | 0.068 ms | 0.230 ms | 0.719 ms | 83,558,400 B | 13,851,032 B |

The desktop Chromium skirmish matched a replay that reached 42 live units. DevTools sampled the page JavaScript heap 34 times. First, peak and last readings were 6,120,552, 12,694,276 and 5,936,324 bytes. These process samples and simulation timings do not establish frame rate, leak freedom or performance on a particular device.

## Installation and failure recovery

1. Installed each #35 game under its own scope and seeded a three-sector progress fixture. Replaced the site at the same origin, installed Stellar Command and checked that all prior cache names and service worker scopes survived. Stopped the server and switched the browser offline. All 22 games reopened. The 21 earlier stage selectors resumed at sector four. Stellar Command started fresh and produced a Ranger.
2. Checked all offline payload bytes against the manifest. Extra, missing, damaged and forged package copies failed validation. Injected an invalid cached map. The worker removed it and returned 503 offline. After reconnecting, the downloaded map matched its original digest. A fresh offline boot completed production at tick 50.
3. Rejected nine malformed progress values. When storage access threw, a real first-sector win unlocked the next sector for the session. Reloading returned to the opening sector. The cabinet remained outside the game worker scope.
4. The audio module probe observed nonzero stereo activity at 48 kHz and silence after pause and mute. The first mission synthesis call took 87 ms on this run. The packaged Web Audio check exercised enable, pause, resume and disable.

## Reproduction

Use the root of this checkout. Build the baseline separately with `node scripts/build-site.mjs` in a clean checkout of the accepted #35 commit. Point `BASELINE` at its generated `site/site-manifest.json`. The receipt script checks the exact baseline manifest digest. Use the pinned Playwright installation and Chromium from [CI](../../.github/workflows/ci.yml) for browser checks.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node star-command-rts/scripts/verify.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/stellar-*.test.mjs tests/campaigns.test.mjs
node star-command-rts/scripts/build.mjs
node star-command-rts/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node star-command-rts/scripts/evidence.mjs "$BASELINE" > /tmp/stellar-receipt.json
cmp /tmp/stellar-receipt.json star-command-rts/docs/evidence.json
node star-command-rts/scripts/stability.mjs
bun star-command-rts/scripts/stability.mjs
node star-command-rts/scripts/battle.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
(cd star-command-rts/docs && sha256sum -c screenshots.sha256)
```

## Review boundary

The PR tracks the full cross-game browser run and hosted checks. Automation used software-rendered headless Chromium, emulated touch and a simulated controller. Physical gamepads, mobile hardware, other browser engines, human balance, listening and release acceptance remain unverified. Units can share cells in transit. Settings use native selectors before gamepad play. Campaign progress stores cleared sectors only. Dedicated polish and owner release review remain separate.
