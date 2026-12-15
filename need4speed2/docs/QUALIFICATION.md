# NEED4SPEED2-001 · Apex Vista implementation qualification

This is the second Batch IV implementation. The [guide](../README.md) covers play. The [source review](../PROVENANCE.md) records the donor pins, exclusions, licences and an upstream Bun discrepancy. Physical play, polish and release approval remain separate.

## Identity

| Object | Digest |
| --- | --- |
| Accepted [#42](https://github.com/QSOLKCB/Games2/pull/42) main | `318341a4fdf388014dd6fbf5cb704a83260240c7` |
| Accepted tree | `7b3d014c6c61d93958e795a66686d60a660e6f42` |
| Implementation | `c416c07312f7c99be2a6452bbab08d0755fb62b4` |
| Implementation tree | `d4fbce7c72d04dc23991cd2ede74c1dbc59ffa9a` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `657496e6257d6945224a6cafbb0af0357640d339198bdd29a1f67c6ed4da3f06` |
| Package SHA-256 | `69b07c746ebbaa1d4c096b6d3e95f9b0ca028ddf796f59f88fe73fc9c4ccb13e` |
| Cartridge manifest SHA-256 | `339f84f3f7607b309204447c204be54f80a2c8ab785cbc49e1125cfd3793df2c` |
| Site version | `ec757bb9ccc9c5074490a373c7917a3e70e26fe7f627a2a5f6350e1a6acb1ceb` |
| Site manifest SHA-256 | `e6ec15043c522a19da4d9bbaa05dac9b11431ca4f67177fae7f830e9afd34984` |

The implementation commit identifies the game and tests. This evidence follows in a documentation commit on `codex/implement-need4speed2`. The PR identifies the final head, exact-head CI and review. Merge and automatic deployment are subsequent gates.

## Executed on the packaged game

Playwright 1.64.0 drove Chromium 156.0.8078.4 from disposable profiles. Each run installed the game at the project prefix, went offline, navigated away, reopened the cartridge and hashed every runtime response against its manifest. The driver observed player telemetry at 100 ms intervals on a controlled browser clock. It acted through the keyboard, CDP touches or a virtual standard Gamepad. After each race it checked offline state and attempted a cache-bypassing request outside the worker scope. The screen and state examples below are automated observations.

| Tour | Player input | Ticks | Coastal | Highland |
| --- | --- | ---: | ---: | ---: |
| Kestrel | 1,886 keydowns | 25,772 | 50 | 35 |
| Northstar | 2,867 touch starts | 25,557 | 47 | 38 |
| Sable | Emulated D-pad, buttons and trigger | 25,987 | 47 | 36 |

- Every route started with empty progress, placed in the top three ten times, won both leagues and kept all ten clears after offline reload. The measured event counts cover the Tour. The touch route had zero mouse and keyboard events. The controller route had no mouse, touch or keyboard events.
- After the keyboard Tour the driver selected the Axiom for all ten time trials. All ten runs beat par. Each trial left the championships and progress intact. All ten best times returned on reload. In a separate clean run the first Kestrel trial took 1,782 ticks. The ghost advanced in hood view and a slower 1,926-tick finish preserved the first run. All six sector comparisons appeared. A malformed recording was ignored on reload.
- A throttle-only drive placed fourth at tick 5,319. Parking at the line expired at 7,200. Checked terminal freeze, restart, guide, camera, sound switch, blur, page hide, held inputs, touch cancellation, braking, analog steering, pause and controller disconnect. Reconnecting with A, Start or Y held required a neutral poll before a fresh action. A five-clear fixture exercised both D-pad selector limits and access to races and trials.
- Sixteen emulated viewport sizes from 320 × 480 to 1440 × 900 covered garage, driving, guide, pause and results. Menus can scroll. The road and touch inputs fit together during races.
- Recovery covered a locked selector, missing worker, missing and corrupted cached content, twelve malformed progress strings, blocked storage and quota errors. Damaged resources returned 503 while offline and were restored on reconnect. Session-only progress remained usable.
- A separate upgrade test installed all 28 prior games, set isolated three-clear fixtures and replaced the served tree with the candidate. The prior cache names and scopes remained. With the server stopped and the browser offline all 29 briefings opened at the expected stage. Apex Vista started with empty progress and accelerated and steered.

[Starting grid](vista-keyboard-grid.jpg) · [Mosaic Bay](vista-keyboard-series-6.jpg) · [Crown Divide](vista-keyboard-series-9.jpg) · [Rainlight on touch](vista-touch-series-8.jpg) · [Silver Pass on pad](vista-pad-series-5.jpg) · [Hood and ghost](vista-ghost.jpg) · [Trial result](vista-trial.jpg) · [Defeat](vista-defeat.jpg) · [All 12 hashes](screenshots.sha256)

## Simulation and regression

- Node 22.18.0 passed 686 root, 28 Strike Pixel and 19 Circuit Vice cases. Bun 1.4.5 passed 52 overlapping checks including the 34 local cases. Two independent package builds agreed. Sixteen deliberate inventory, dependency, pin and integrity mutations failed validation. The cabinet passed source, workflow and built-site verification with 29 games, 290 stages and 635 manifest entries. The new package contains 25 files and 212,036 bytes. Rehashing all 572 older game files preserved every previous package and manifest identity.
- The [receipt](evidence.json) contains per-course command and state hashes for a separate 60 Hz drive over 25,716 ticks, both championship results reloaded from storage and all retained packages. The [measurements](measurements.json) include browser outcomes, input counts, recovery, stability and process readings.
- Each runtime reproduced 1,000 pairs over 3,559,998 ticks per pass and 60,719 checkpoints. There were 500 races and 500 trials, 100 starts per circuit and 250 per car. Both observed 789 wins, 211 losses including 182 expiries, 3,875 player contacts and 10,000 invalid command rejections. The matching state digest was `696d31c72f220da7a9b13747d30c6ecec8f14761f4f673c4606cef901a2425f7`.
- The simulation admits four cars, six splits, 7,200 ticks, no more than six fixed steps per frame and one validated ghost per circuit. Storage admission caps each ghost at 65,536 characters. The 960 × 540 Canvas projects at most 36 segments ahead. The replay verifier rejects invalid inputs before step mutation and compares paired state throughout the run.

Every sixth step with all four cars active on the final two tracks produced 52,060 timings. Of those, 3,417 sampled a close group within 25 m. Memory was sampled at 300-tick intervals. Results reflect these processes and workloads only.

| Runtime | Step p95 | Close group p95 | Sampled peak RSS bytes | Sampled peak heap bytes |
| --- | ---: | ---: | ---: | ---: |
| Node | 0.00224 ms | 0.00242 ms | 98,398,208 | 29,860,568 |
| Bun | 0.00275 ms | 0.00290 ms | 89,595,904 | 6,554,625 |

A [separate native-clock check](cadence.json) recorded eight seconds per camera during the opening drive on Azure Strand. Each used a fresh offline Chromium process at 1280 × 850 with audio off and SwiftShader reported. Each run observed 480 callback intervals. The 95th percentile for wall-clock intervals was 16.9 ms in chase and 17.0 ms in hood view. Other workloads could run concurrently. These short observations measure callback cadence only.

## Corrections and remaining limits

Northstar stalled from rest at the edge of the shoulder. Increasing its launch acceleration from 21 to 23 m/s² cleared the resistance threshold. All 80 car, circuit and shoulder combinations recovered. A collision left the gear one tick behind the new speed. Transmission now runs after contact and the regression checks tick 134. A malformed trace entry with a non-callable `toString` could throw during arithmetic. Replay now checks the type first.

The upstream HORIZON-004 demo's triangle hash matched in Node and differed in Bun. The [donor comparison](../PROVENANCE.md) isolates 48 normal components differing by at most 4.45 × 10⁻¹⁶. The demo is absent from this cartridge. Game inputs use quantized distances and curvature. No upstream code or test was changed.

The driving model uses longitudinal and lateral road coordinates. It has no off-road exploration. Trials retain one fastest finish per circuit across cars. There is no mid-race save. Browser storage, service workers and audio availability depend on browser settings. No physical controller, real handset, listening assessment, human difficulty, accessibility approval or hardware performance certification was performed.

## Reproduce

From the repository root, use the Node and Playwright environment in the existing cabinet workflow. Use a separate clean checkout of the accepted main commit above to build the previous site manifest. Set `BASE_MANIFEST` to that absolute file path. Its SHA-256 must be `ecb65375ecd58e3c10da3d5970db15d057a77452dea8977c7f46dc70c303c462`.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/vista-*.test.mjs tests/campaigns.test.mjs
node need4speed2/scripts/stability.mjs
bun need4speed2/scripts/stability.mjs
node need4speed2/scripts/build.mjs
node need4speed2/scripts/verify.mjs
for mode in campaign trial touch pad lifecycle devices
do
  node need4speed2/scripts/flight.mjs "$mode" || exit 1
done
node need4speed2/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node need4speed2/scripts/evidence.mjs "$BASE_MANIFEST" | diff - need4speed2/docs/evidence.json
(cd need4speed2/docs && sha256sum -c screenshots.sha256)
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
```

Wall times, memory, screenshots and browser timing can vary. The replay receipts, package identities and deterministic state are the reproducible comparisons.
