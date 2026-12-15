# FUTURE_DETECTIVE-001 · Cipher Atlas

All ten investigations have a unique report and an affordable itinerary.
Chromium completed every case offline in three separate campaigns. Each
needed 128 accepted commands. The human difficulty of the puzzles remains
unmeasured.

[Guide](../README.md) · [Source audit](../PROVENANCE.md) ·
[Briefing](cipher-brief.jpg) · [Mobile map](cipher-touch.jpg) ·
[14 screenshot digests](screenshots.sha256)

## Tested sources

| Record | Identity |
| --- | --- |
| Accepted #40 main | `1532fae737d1b932c83873893373130eecfe85bf` |
| Accepted tree | `2e806c344ba51632daaea8641dde79243a482497` |
| Accepted site manifest SHA-256 | `f2cab0f663c9300e7c883d8bf0038f6af9874721fc9fe73e69b77cef7412e890` |
| Implementation on codex/implement-future-detective | `d96174cbfbca25766eec2563e539181b5d7aeb7b` |
| Implementation tree | `ed9413280d2d32a6f9624c7c5f0a660a8a207127` |
| Game version | `33227a046c7aed2a504a9734b349791816fcff52986d5d7165cf6087172468e7` |
| Package SHA-256 | `6d8b3f0267eeca1e681fa26d964690b89d7f00680df368b154916e7ff56aea03` |
| Game manifest SHA-256 | `0949ac1e934b2197f251439d4219a2baf4033a1a4c68f913a78cd9298572d7c7` |
| Cabinet version | `8ee6f79453fb3d5d0c366166cba96954c3cc0d51f3ede60642fd8ece05c2d1eb` |
| Cabinet manifest SHA-256 | `e6a8fb36d602ae72a0764d50e07ff9d54f2114f6613d1b18cdd2096412553ec3` |

The evidence commit adds only this directory. The implementation PR tracks
the head, hosted checks, review and deployment. This record covers local
qualification. Some linked evidence reveals puzzle solutions.

## Deductions and routes

- [Printed clues](../../tests/cipher-deductions.test.mjs) interpret the
  displayed words independently of the game's matching logic. Each of the
  six observation orders narrows the line-up from eight couriers to four,
  then two, then one. The unverified tip contradicts the checked observation.
  The test enumerated 4,008 timelines and 32,064 courier and timeline pairs
  across ten cases. Exactly one report succeeds per case.
- [Route checks](../../tests/cipher-routes.test.mjs) independently computed
  shortest fares between stations, then considered every search order
  satisfying the locks. Checking the tip during the search visit adds
  one hour without requiring another journey. The [ordinary inputs](../../tests/cipher-plan.mjs)
  achieve the resulting minima. Each simulation starts from a fresh case.
- [Order tests](../../tests/cipher-rules.test.mjs) check malformed data,
  insufficient evidence, locks, duplicate searches, wrong couriers,
  misleading tips, early and repeated filing, theory reviews and the
  zero-hour boundary. [Sound checks](../../tests/cipher-audio.test.mjs)
  exercise all ten scores and twelve cues, device faults and cancellation.

| Case | Files | Minimum hours | Available | Commands including filing |
| --- | ---: | ---: | ---: | ---: |
| The Silent Bell | 4 | 8 | 14 | 9 |
| Dew on Loan | 4 | 8 | 13 | 9 |
| The Unlisted Passenger | 5 | 13 | 17 | 14 |
| Borrowed Applause | 5 | 13 | 17 | 12 |
| The Mirror Tax | 5 | 14 | 18 | 13 |
| Room Zero | 6 | 14 | 18 | 13 |
| A Fare in Reverse | 6 | 18 | 21 | 15 |
| The Second Sunrise | 6 | 15 | 18 | 14 |
| Paper City | 6 | 18 | 21 | 14 |
| The Missing Hour | 6 | 20 | 22 | 15 |

These measure simulation hours. Reading and arranging deductions are
untimed. A campaign is ten short investigations with a natural break
after each report. No human completion time has been measured.

## Executed local checks

Node 22.18.0 passed 626 root, 28 Strike Pixel and 19 Circuit Vice tests.
Bun 1.4.5 passed 57 overlapping campaign and Cipher Atlas tests. Both
runtimes ran all 39 Cipher Atlas tests. Workflow policy and source
verification passed.

[Chromium 156.0.8078.4 with Playwright 1.64.0](../../tests/cartridges/future-detective.mjs)
installed the verified package, disabled networking, reopened its direct
link and compared offline runtime bytes with the manifest. The driver
operated the game through its controls and compared the displayed state
after commands with a separate simulation.

| Run | Observation |
| --- | --- |
| Desktop | Ten clears using keyboard and mouse, stage two after reload, final deadline loss after 11 rides and a clean restart |
| Touch | Ten clears with 254 touch presses, zero mouse or keyboard events, then the same loss and restart |
| Standard pad emulation | Ten clears with 489 presses and zero pointer or keyboard events |
| Theory | Invalid train and premature report refused, crossed-out candidate removed, review identified suspect and chronology errors, incorrect filing lost, correct filing succeeded at zero hours |
| Devices | Keyboard, pointer, audio start and mute, held inputs, interruption, blur, disconnect, neutral reconnect, 16 viewport sizes and touch scrolling |
| Recovery | Six runs including the full pad campaign, a separate opening win, 12 malformed progress values, blocked storage, failed writes, corrupted and evicted cache entries and recovery on reconnect |

[Device fixture](../../tests/cipher-devices.mjs) · [Recovery fixture](../scripts/recovery.mjs) ·
[Measurements](measurements.json) · [Timeline](cipher-line.jpg) ·
[Pad report](cipher-full-pad-report.jpg)

## Corrections reproduced before submission

The initial game version began with `519b262d`.

1. Start at Dial House, press Right, hover Echo Hall and press Enter.
   The route label showed Echo Hall but the train went to Rain Garden.
   Confirmation and the cursor now follow the displayed destination.
2. At 390 × 844, select a courier and pause. The registry could take focus
   and push Resume below the viewport. Enter could stay on the paused page.
   The workspace now hides during pause and focus goes to Resume. All four
   secondary panels passed the pointer, focus, resume and restored-state
   checks after the correction.
3. A browser assertion for a rejected theory matched both the root status
   attribute and a courier button. The test now selects the button explicitly.

All three campaigns, the device and theory runs, package checks and recovery
were repeated on the corrected game.

## Simulation measurements

[Stability](../scripts/stability.mjs) ran 1,000 pairs in each runtime
with 879 distinct input traces. The game advances once per accepted command.
Only presentation uses elapsed seconds. Every action except final filing
spends at least one hour, limiting the longest case to 23 accepted commands.
At most six stops, six records and six timeline entries can be held.

Both runs matched 22,811 checkpoints and verified 7,700 rejection attempts
each. The input generator produced 318 successful reports, 200 incorrect
couriers, 200 incorrect timelines and 282 deadline stops. These outcomes
describe test inputs and cannot establish player success rates.

| Digest | SHA-256 |
| --- | --- |
| Commands | `d55d34fc32ecce285e19bdad1ff3dbd042baafd5a175f5e7ee90547591ac27c9` |
| States | `56479d68737dc78a03af37d7c8cfe7b2754d45445abf07c5200d811621ae2f99` |

Timings cover 500 pairs in the six-record cases and exclude browser
presentation. Memory samples include the harness and both simulations.
The two input fixes left these simulation sources unchanged.

| Runtime | Ride p95, 3,695 samples | Search p95, 2,372 samples | Sampled RSS peak | Sampled heap peak |
| --- | ---: | ---: | ---: | ---: |
| Node | 0.00564 ms | 0.00565 ms | 67,325,952 B | 10,358,592 B |
| Bun | 0.00531 ms | 0.00480 ms | 64,442,368 B | 8,334,336 B |

## Offline delivery

The [cabinet receipt](evidence.json) covers 587 files, 27 games and 270
stages. All 26 retained games matched across 531 files and 3,594,969 bytes.
The new cartridge contains 20 files totalling 151,392 bytes. Two isolated
builds matched. Eleven isolated changes to sources, imports, donor modules,
pin, published files, worker and manifest were rejected.

An isolated Chromium profile installed the #40 cabinet games and set
their progress counters to three as a fixture. On the same origin the new
build added one worker and its cache. The earlier scopes and cache names
were preserved. With the server stopped and the browser offline, each
earlier campaign reopened at stage four. Cipher Atlas opened at one
and collected its first record.

Direct offline play requires installation. The cabinet needs a connection.
Only completed cases persist. Real controllers, mobile hardware, human
difficulty, subjective audio quality and accessibility acceptance remain
untested. Dedicated polish and release review remain separate.

## Reproduce

Build #40 separately in ../baseline. From the candidate root with the
repository's Chromium and Playwright setup, run

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/cipher-*.test.mjs tests/campaigns.test.mjs
node future-detective/scripts/stability.mjs
bun future-detective/scripts/stability.mjs
node future-detective/scripts/verify.mjs --source
node future-detective/scripts/build.mjs
node future-detective/scripts/verify.mjs
for mode in campaign touch devices theory
do
  node future-detective/scripts/flight.mjs "$mode" || exit 1
done
node future-detective/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node future-detective/scripts/evidence.mjs ../baseline/site/site-manifest.json > receipt.json
cmp receipt.json future-detective/docs/evidence.json
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd future-detective/docs && sha256sum -c screenshots.sha256)
```
