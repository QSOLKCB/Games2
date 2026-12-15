# Deepwatch Bridge · BRIDGE_COMMAND-001

Implementation evidence for the third Batch IV cartridge. The [guide](../README.md) describes the controls. The [donor review](../PROVENANCE.md) records exact pins, licence checks, orbital accuracy and exclusions.

## Candidate identity

| Object | Digest |
| --- | --- |
| Accepted [#43](https://github.com/QSOLKCB/Games2/pull/43) | `b5320f08071954f5be2813da2c433e9c690294f8` |
| Baseline tree | `667b80e581d2f754800f39e848d6e969bd49db7f` |
| Implementation | `3ca4d4d73380d3b1cb487085527d98f86849143f` |
| Implementation tree | `17102887edbb36d6c1b3ee167636d85fd8935f86` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `ff6df6cd58d2e844f942b0d1412fa187916aba0efebaa44ce48a19865d6c9afb` |
| Package SHA-256 | `c99c4f519e1cbfc1c454e00e2b7e7edc9828d60840a4686379b42615d0e73394` |
| Manifest SHA-256 | `cd32684b55009d6988c7bf1d3d6f34ede57e0e54ec8425f586ec02e7471a69f5` |
| Site version | `61ef5b873c6247645abaf23f7cee7038751555f03d6af5425e0ff0ae759f9aaf` |
| Site manifest SHA-256 | `b6d09cef8a29a1097e8be283588eafe9eb8059055c7784ab39b1dea4e015c7b7` |

These docs follow the implementation in an evidence commit on `codex/implement-bridge-command`. The PR tracks the exact submitted head, hosted CI, full browser suite and review. Merge, automatic deployment and public verification remain subsequent checks.

## Executed on the standalone cartridge

Playwright 1.64.0 drove Chromium 156.0.8078.4 in fresh profiles. Each route installed the package, switched offline, reopened the campaign and checked runtime response hashes. An uncached request outside the game scope failed after each mission. No runtime network dependency was observed. The driver read the chart telemetry and available orders on a controlled browser clock. It used the public controls. All routes began with zero progress and ended with ten clears. A reload retained all ten scores.

| Device | Missions | Orders | Watch ticks | Groups saved | Points |
| --- | ---: | ---: | ---: | ---: | ---: |
| Keyboard | 10 | 213 | 6,995 | 9 | 22,218 |
| Emulated touch | 10 | 213 | 6,995 | 9 | 22,218 |
| Virtual standard pad | 10 | 212 | 6,945 | 9 | 22,230 |

Keyboard and touch each sent 232 input events including ten starts and nine advances. The touch run had no keyboard or mouse events. The pad path had no keyboard or pointer events. Controller polling adds timing differences. Each route logged 44 drone shutdowns. The keyboard route spans 349.75 seconds of simulation. The time limits allow 135 to 180 seconds per sector. A separate test of the final sector with one decision per second lost the ship. These timings establish properties of the recorded strategy only.

- Multiple officer actions, plotting, locking, sound switching, optional Echo investigation, best-score restoration and sector boundaries passed. A fixture with four cleared sectors exercised an idle hull loss at tick 1,014. The first sector also expired at tick 2,700. Checked terminal freeze, retry, pause, focus loss, held keys and pad controls, disconnect while paused, reconnect with controls held, touch cancellation, stale release, manual and page hide.
- Sixteen emulated layouts covered widths from 320 to 1440 px. The tests checked portrait and landscape chart taps, including letterboxing, crew stations, pause, guide and debrief. The deck can scroll on small screens.
- Six recovery scenarios covered corrupted and missing cache entries, a missing worker, locked selection, malformed records, denied storage and exhausted quota. Twelve malformed progress values and twelve malformed logbook entries were exercised. A stored 1,850-point Echo record survived cache repair and a lower 1,827-point finish. Storage failures preserved session-only results without granting permanent unlocks.
- The [upgrade record](measurements.json) used an isolated three-clear fixture per previous game. All 29 prior workers and caches remained. After installing the new game, stopping the server and going offline, all 30 briefings reopened at the expected sector. Rill accepted a Course order and moved.
- The [cabinet receipt](evidence.json) binds the 21-file, 162,571-byte cartridge to a 657-entry manifest for 30 games and 300 campaign stages. All 29 prior package records and 597 game files matched the accepted build. Two standalone builds agreed. All 13 negative package cases were rejected.

[Briefing](watch-keyboard-departure.jpg) · [First watch](watch-keyboard-0.jpg) · [Escort](watch-keyboard-3.jpg) · [Final sector](watch-keyboard-9.jpg) · [Controller](watch-pad-5.jpg) · [Touch](watch-touch-8.jpg) · [Echo](watch-echo.jpg) · [Defeat](watch-defeat.jpg) · [Debrief](watch-keyboard-finish.jpg) · [12 screenshot hashes](screenshots.sha256)

## Reproduction and corrections

Version `311be01acb3168f664693fb6a49bfdf3753c975c0c756a3e7138672bb20d265b` could select Oilskin or Bass when a finger tapped the centre of a nearby drone. With eight clears in a disposable profile, open Low Battery and tap chart (410, 132), or Blue Silence at (795, 364), immediately after starting. Both left the drone unlocked. The site radius had priority. The corrected handler preserves caption priority, then chooses the closest eligible centre and uses drawing order to break drone ties. The [lifecycle check](../../tests/cartridges/bridge-command.mjs) verifies both drone and site centres. All three campaigns, lifecycle, viewport, negative package and recovery checks passed on the corrected package. Hash checks confirmed that the simulation, missions, route and stability inputs had remained identical.

One initial fixture assumed a single Pulse would disable a cutter. Its actual remaining integrity of 25 agreed with the rules. The updated regression checks that value, a rejected early repeat, unchanged charge, cooldown, the second hit and lock removal.

## Simulation and performance

Node 22.18.0 passed 713 root cases, 28 Strike Pixel cases and 19 Circuit Vice cases. Bun 1.4.5 passed 44 overlapping checks. The 26 game cases cover command admission, power conservation, interruption, task settlement, custody, movement and orbital limits, score merging, loss, pause, replay and audio. The [recorded missions](evidence.json) include timed order and final-state hashes for each crossing.

Each runtime completed 1,000 seeded replay pairs at 20 Hz, 100 per sector. Each pass ran 1,648,402 ticks. The traces matched across 83,756 checkpoints. The run admitted 57,721 orders, declined 29,667 and tested 10,000 invalid or post-settlement rejections. It observed 160 wins, 297 timeouts, 540 ship losses and three ark losses. This mixed stress workload includes deliberately poor orders. The state trace SHA-256 is `675a9918871b18f06d341b2c9f476f919975336496c97255d142e3d587faf248`.

Simulation bounds include five catch-up steps per frame, 3,600 ticks per watch, ten drones, six sites, 24 effects and six journal entries. Eight power cells are conserved across four stations with one to four cells each. Numeric commands are checked before mutation. Each terminal state rejects later orders and ticks. The chart uses one cached sector background. Audio has at most five concurrent sources.

Every fifth step on the final two charts yielded 43,822 samples. The busy subset had at least seven live drones in 12,505 samples. Memory was sampled every 200 ticks. These process observations exclude browser presentation.

| Runtime | Step p95 | Busy p95 | Sampled peak RSS bytes | Sampled peak heap bytes |
| --- | ---: | ---: | ---: | ---: |
| Node | 0.00159 ms | 0.00192 ms | 80,936,960 | 18,297,144 |
| Bun | 0.00114 ms | 0.00132 ms | 89,911,296 | 5,847,497 |

## Limits and next gates

Flight uses a two-dimensional command chart. Circular rendezvous use a normalized orbital table. The ship moves under Helm orders, without a full orbital flight model. Only cleared sectors, discoveries and best completed scores persist. Physical control, human difficulty, accessibility, listening quality and device performance remain unverified. This implementation does not grant polish or release approval.

## Re-run

From Games2, use the existing Node and Playwright toolchain. Build the accepted main revision listed above in another checkout and point `BASE_MANIFEST` at its absolute `site/site-manifest.json` location. Its SHA-256 is `e6ec15043c522a19da4d9bbaa05dac9b11431ca4f67177fae7f830e9afd34984`.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/watch-*.test.mjs tests/campaigns.test.mjs
node bridge-command/scripts/stability.mjs
bun bridge-command/scripts/stability.mjs
node bridge-command/scripts/build.mjs
node bridge-command/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node bridge-command/scripts/flight.mjs "$mode" || exit 1
done
node bridge-command/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node bridge-command/scripts/evidence.mjs "$BASE_MANIFEST" | diff - bridge-command/docs/evidence.json
(cd bridge-command/docs && sha256sum -c screenshots.sha256)
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
```

Compare deterministic inputs, states and package digests. Wall times, resource usage and presentation pixels can vary.
