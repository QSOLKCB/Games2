# Sentinel Wastes · FUTURESHOCK-001

[Implementation review](https://github.com/QSOLKCB/Games2/pull/51) · [Pilot guide](../README.md) · [Terrain and source audit](../PROVENANCE.md) · [Package and replay digests](evidence.json) · [Measurements](measurements.json)

The implementation includes the ten basins, package, tests and cabinet
integration. A separate evidence commit adds this directory. See the PR
for the exact review head, complete cabinet browser run and hosted results.

| Identity | Value |
| --- | --- |
| Accepted main after #50 | `23f29e02adc6329eb9bab871a9ec225ab5af8df4` |
| Accepted tree | `1bb031083d5a65afc345f1ad0f66eb8647ec9457` |
| Branch | `codex/implement-futureshock` |
| Implementation | `673943505d723ebe9336e88f051f8ec0220039b5` |
| Implementation tree | `90fbf570d6a1612a5fea6c671e2da05d749b2543` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `3c00421ce1aa47c6d1fb6877e05016b549defc30113a1168665e37db38477b15` |
| Manifest SHA-256 | `eed57a5e84dadc8789ac6c645af745f9a1632bfc19033338bad82b783eb3ef88` |
| Package SHA-256 | `9c6acdfe5ffe90b0c5048d8da02a8f974e34dc0aa2a422450071574a01ab2279` |
| Cabinet identity | `f9c94bd14d168150a7fd0e842b38c10fd5b2af7b7223a927c2b93321c399cf45` |
| Cabinet manifest SHA-256 | `5b8f1293fb77eb1107931c362c3e5ce8578de97cb010a650d49cb96a39b74f6a` |

## Survey routes

Node 22.18.0 passed 916 root tests, 28 Strike Pixel tests and 19 Circuit Vice
tests. Bun 1.4.5 passed 49 overlapping game and campaign tests. Workflow
policy, source checks, package and cabinet verification passed.

Playwright 1.64.0 drove Chromium 156.0.8078.4 against the installed standalone
package. Each input tour began in a fresh profile. After installation,
the browser went offline, navigated back from a blank page and rehashed
the installed assets. A request outside the cartridge worker failed.
[Survey instructions](../../tests/wastes-plan.mjs) specify turns, heading
changes, stops and button holds. The browser received ordinary inputs at
250 ms intervals. It used the normal briefing and advance menus, with
a controlled clock and no gameplay state edits. Each tour verified the ten
bests and campaign completion again after reloading.

| Run | Wins | Ticks | Engines | Machines | Scans | Seeds | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Serialized simulation | 10 | 12,501 | 33 | 41 | 33 | 28 | 114,135 |
| Keyboard | 10 | 12,501 | 33 | 41 | 33 | 28 | 114,135 |
| Emulated touch | 10 | 12,501 | 33 | 41 | 33 | 28 | 114,135 |
| Virtual standard controller | 10 | 12,501 | 33 | 41 | 33 | 28 | 114,135 |

The keyboard recording counted 203 trusted key presses including menus.
Touch counted 218 trusted contacts. The controller tour registered zero
keyboard or pointer events. Results matched per basin. The last crossing
ended with 26 hull. No human time or difficulty estimate was measured.

[Briefing](wastes-keyboard-brief.jpg) · [Brass Horizon](wastes-keyboard-0-work.jpg) · [Glass Orchard](wastes-keyboard-2-work.jpg) · [A Long Shadow](wastes-keyboard-5-work.jpg) · [A Sea of Sky](wastes-keyboard-9-work.jpg) · [Touch](wastes-touch-8-work.jpg) · [Pad](wastes-pad-4-work.jpg) · [Final rain](wastes-keyboard-finish.jpg)

## Recovery and corrections

- [Defeat](wastes-defeat.jpg) after 533 idle ticks left campaign progress
  empty. A retry restored the full skimmer and clock. Winning then reloading
  opened the second basin. The browser checked Web Audio, mouse and touch
  dragging, cancel with three fingers down, focus loss, page hiding, analog
  movement, held keys and the focused native Restart button. A missing pad
  paused play. Reconnecting with A, Y or Start held required neutral input
  before the next action.
- Nineteen [layout checks](../../tests/wastes-devices.mjs) covered the
  [portrait view](wastes-basin-390.jpg), [landscape chart](wastes-map.jpg),
  controls, guide, pause and results. Labels changed without moving held
  targets. See the [large map](wastes-chart.jpg).
- Six isolated scenarios exercised a missing worker, damaged and evicted
  cache entries, locked basins, malformed records, denied storage and quota
  exhaustion. Missing or corrupt data failed closed offline and recovered
  on reconnect. Both Node and Bun rejected 14 package mutations.
- An early Split Needle route struck a ruin at the north side of a pod.
  The route now heads east before continuing north. The independent search
  reached 33 engines, 34 pods, 71 machine anchors and ten arches through
  the movement solver. A separate reference checked 1,280 terrain and
  ruin rays. These finite geometry checks omit weather and enemy actions.
- An early scenery probe placed a sand mark beyond the terrain. Its position
  is now bounded. The first three input tours on `80ba3ab4` agreed on
  outcomes but a capture showed 37% in the panel and 38% on the cockpit at
  15 of 40 restoration ticks. Both now round up. The browser checks 38%
  and the 1.8-second Scan cooldown on tick 145. All three tours were repeated.
- Early spark-cap fixtures included existing projectiles, then placed new
  ones below ground. The corrected fixture starts fresh and sets clearance
  from the sampled surface. A separate check rejects a buried spark.
  The fixtures also isolate linked machines, an interrupted repair, a
  closed Mirror, overheat, shelter, guarded impacts and last-tick settlement.

## Stability and costs

At 20 Hz the clock admits up to five ticks per frame. The longest time limit for
a basin is 4,800 ticks. Each terrain contains at most 32 × 32 cells with
two triangles per cell. Limits per basin are 15 ruins, 13 machines, six
engines, six pods and 64 active sparks. The live view uses a 960 × 540
software depth buffer. Audio tests rendered ten original loops and 18 cues.

Node and Bun each matched 1,000 replay pairs. Each pass covered 447,188
ticks, 10,468 checkpoints, 100 wins, 75 hull losses, 25 timeouts and 800
shorter runs still active. The gate rejected 10,000 invalid samples per
runtime. It exercised 24,985 squall ticks, including 8,445 in shelter and
1,185 under Guard. These protections can overlap.

| Observed SHA-256 | Value |
| --- | --- |
| Commands | `4e0ca9a743693871f8edc0c69417748c31f5f9c28caf8186b438b72a19eeb83c` |
| State | `a18c0bef9e621279f706a3e5361e35a38323ab3396e27349f630cfa7991868e5` |

| Diagnostic | Node | Bun |
| --- | ---: | ---: |
| Step p95, 117,188 calls in the last two basins | 0.02207 ms | 0.02122 ms |
| Step p95, 51,467 calls in A Sea of Sky | 0.02543 ms | 0.02471 ms |
| Maximum process RSS | 111,976 KiB | 101,960 KiB |

In headless Chromium, 12,501 full-effect draws with a centre pixel readback
each averaged 7.12 ms. Median was 7 ms, p95 9.9 ms, p99 11.2 ms
and maximum 16.2 ms. Ten initial calls took up to 42.9 ms. All ten rendered
routes matched the simulation-only twins and reproduced their opening PNG
in the same browser session. These timings exclude DOM, input and display
composition. They do not establish hardware frame rates or universal pixel
or replay equality.

The skimmer follows the ground and pulse elevation tracks the selected
target. Hills and ruins affect visibility. Small screens reduce map detail.
Physical controllers, real touch devices, human difficulty and accessibility
remain untested. A separate polish pass and owner release review remain due.

## Cabinet and reproduction

The cabinet has 37 games, 370 stages and 819 indexed files. The new
package has 23 files totalling 177,029 bytes. All 750 files and all 36
previous cartridge records matched. A disposable upgrade test installed
the prior collection, seeded three cleared stages in each old game and
switched to this site. It installed Sentinel Wastes, stopped the server
and opened all 37 briefings offline. Progress, worker scopes and caches
were preserved. A fresh skimmer moved forward and activated Scan.

Use a separate build of the accepted #50 commit. Set `BASE_MANIFEST` to
its `site/site-manifest.json` with SHA-256
`612487ff58b8970f85b4b45fe5ddffc23d8bec0d14205e5ba0e237688fa2220a`.
From the candidate root with the repository's browser tooling, run the following.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/wastes-*.test.mjs tests/campaigns.test.mjs
node futureshock/scripts/stability.mjs
bun futureshock/scripts/stability.mjs
node futureshock/scripts/build.mjs
node futureshock/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node futureshock/scripts/flight.mjs "$mode" || exit 1
done
node futureshock/scripts/recovery.mjs
node futureshock/scripts/renderer.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node futureshock/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/wastes-rebuilt.json
cmp /tmp/wastes-rebuilt.json futureshock/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd futureshock/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
