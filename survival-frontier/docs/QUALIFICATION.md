# Farland · SURVIVAL_FRONTIER-001

[Implementation review](https://github.com/QSOLKCB/Games2/pull/48) · [Play guide](../README.md) · [Source review](../PROVENANCE.md) · [Replay and package receipts](evidence.json) · [Recorded measurements](measurements.json)

The implementation commit contains the runtime and cabinet changes. A second commit adds qualification documents and screenshots. The PR records the exact head and hosted result.

| Identity | Value |
| --- | --- |
| Accepted main after #47 | `1a194d6e595e46cfe03b3f74de8de48a842d4297` |
| Accepted tree | `692a07b95df47bd896f632b6ca94e00c3ff85903` |
| Branch | `codex/implement-survival-frontier` |
| Implementation | `40faf475a644f344b600639f0e002d7cf7b0a599` |
| Implementation tree | `c2e699494204f8e87052f04845b3f2de70ba2a05` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `044f16c8314a96973154bada201020e7764c90c59df998bbfe063b3bf5fa69d6` |
| Manifest SHA-256 | `89bc618ecbbb96b8bfcab3407d1fe8cf521635a40aa21235a8eb520fc199ed3e` |
| Package SHA-256 | `e9fd06f0bbcd0c996dc4ce2138facba430a025002dd2961b1786867ea88ab288` |
| Cabinet identity | `d19f8b0c6999cf1d040798e0d93d605423485f0987cd8ce63f702062891afdac` |
| Cabinet manifest SHA-256 | `51cf1ec2a0f6ea77b509fde7286955dd17e8c28c96e5e1faea2032d07bfd31a1` |

## Executed checks

Node 22.18.0 passed 827 root tests, 28 Strike Pixel and 19 Circuit Vice tests. Bun 1.4.5 passed 45 overlapping Farland and campaign tests. The workflow, source, package and complete site verifiers passed. Thirteen negative probes rejected missing, extra, altered, incorrectly pinned or external package references.

The deterministic rescue pilot follows authored field notes with knowledge of the terrain. It issues only ordinary movement, interaction, supply and construction commands. Replaying its serialized inputs without its routing logic reproduced the entire final state. Every successful step reconciled inventory with the recipe, crossing, consumption or rescue cost. Tests cover scheduled plant recovery, permanent camps, fire expiry, night hazards, the last available rescue hour, path cancellation and terminal immutability. Some tests isolate rules with synthetic positions and deadlines. All complete wins start with normal state.

| Run | Wins | Ticks | Expedition hours | Gathers | Crafts | Rescues | Score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Command replay | 10 | 636 | 654 | 140 | 61 | 13 | 59,396 |
| Keyboard | 10 | 1,107 | 654 | 140 | 61 | 13 | 59,396 |
| Emulated touch | 10 | 1,107 | 654 | 140 | 61 | 13 | 59,396 |
| Virtual standard pad | 10 | 1,724 | 654 | 140 | 61 | 13 | 59,396 |

Packaged Chromium 156.0.8078.4 runs used Playwright 1.64.0, isolated profiles and a controlled clock. The browser installed the worker, went offline, relaunched and rehashed installed runtime files. A request outside the scope failed. Each complete campaign verified progression and best scores after reload. Both keyboard and touch used 655 trusted input events including menu actions. The virtual controller tour had zero key, touch or mouse presses. Extra idle ticks cost no game time. The routes finished with 50–91 health. Intended play is a short introduction followed by longer multi-day trips. An hour is a unit of game time. Human play duration remains unmeasured.

[Briefing](farland-keyboard-brief.jpg) · [Linden Cove](farland-keyboard-0-work.jpg) · [Salt Mirror](farland-keyboard-2-work.jpg) · [Rootwater](farland-keyboard-5-work.jpg) · [Vesper Sound](farland-keyboard-9-work.jpg) · [Touch](farland-touch-8-work.jpg) · [Pad](farland-pad-4-work.jpg) · [Finish](farland-keyboard-finish.jpg)

## Recovery and journal

The browser exercised [loss](farland-defeat.jpg), restart and victory, mouse navigation, a repeated long button press, keyboard hold, touch cancellation, page hiding, help and sound, focus loss mid-walk, disappearance of a polled controller and reconnecting with A, Y or Start held. Resume required neutral input. Tests at 19 viewport sizes covered [small layouts](farland-cove-390.jpg), [night](farland-dusk.jpg), journal controls, tapping explored land and rejecting fog and water.

A separate offline [Wild expedition](farland-wild.jpg) used emulated touch, seed 149 and a camp near the start. It saved at hour 362, reloaded, restored the same route state and won at hour 720 for 32,200 points. Campaign progression stayed empty. Journal tests checked bad seeds, malformed data, quota failure and declining replacement after restarting. The reader accepts only canonical bounded records with a checksum, validated seed and replayable commands. It never accepts explicit inventory or progress. The checksum detects corruption and offers no authentication.

The recovery suite used six isolated fixtures. It invalidated one cache entry and removed another, restored missing resources, started without a worker and retried installation, tested locked routes and checked malformed records, denied storage and quota exhaustion.

**Corrections during development.** Early pilot notes attempted to walk into a cliff, harvest empty ground or build on occupied tiles. The corrected pilot uses legal routes. An adapted input test expected the previous cartridge’s start row. It now checks the move from row 5 to 4 and exactly one hour. On version `260c5a75` saving after loading and restarting overwrote a later journal without asking. Restart now clears the journal association. Cancelling preserved the original bytes. A separate affirmative test replaced an hour 24 checkpoint with an hour 1 save. All five packaged browser suites, mutation checks and recovery scenarios passed on the corrected package.

## Stability and resource bounds

A fixed 20 Hz clock processes up to five ticks per frame. Orders queue to twelve. Trips are bounded by 720 hours. A* considers up to 220 cells, minimising steps on the explored map. Mud may make the shortest walk slower. The ten maps have at most five prowlers. Independent route checks used breadth-first distances, fog and constructed crossings. See the [donor and navigation record](../PROVENANCE.md).

Each runtime matched 1,000 paired cases across 165,423 ticks per pass, with 13,205 full checkpoints and 10,000 rejected orders. Each case included a rescue route and a seeded Wild expedition with two journal loads. The rescue cases included 500 wins and 500 losses. The Wild cases included 100 planned wins and 900 random-play losses. They reached 720 hours. Observed hashes matched between Node and Bun.

- Command SHA-256 `cc0c38b8142feaea0013501098fe6d9593a4d9e34be097dbbb7674bb773bb1db`
- State SHA-256 `ce91d660feeeb6c4871c7661fbbac742c6dc5371c6e1ab18a1647b901157e108`

| Runtime | Last two routes step p95 | Point order p95 | Restore p95 | Process maximum RSS |
| --- | ---: | ---: | ---: | ---: |
| Node | 0.00427 ms | 0.01708 ms | 0.27078 ms | 118,380 KiB |
| Bun | 0.00285 ms | 0.02111 ms | 0.14836 ms | 88,964 KiB |

Times exclude drawing and audio. Memory includes the test harness. These measurements do not establish physical frame rates or cross-device parity.

## Integration and limits

The cabinet has 34 playable previews and 340 stages. All 33 retained packages and 685 files matched. Farland adds 22 files and 157,042 bytes. The site lists 750 entries. The upgrade check installed the previous packages, wrote isolated progress fixtures, switched to the new cabinet on the same origin and installed Farland. It verified the earlier caches and scopes, stopped the server and opened all 34 games offline at the expected briefings. The explorer gathered wood and moved east offline.

A sustainable camp near the opening fruit and spring can complete Wild without exploring far. Survey points reward longer trips. Only Wild has a resumable journal. Initial campaign clears and bests require local storage to survive reload. Human balance, physical inputs, listening, accessibility and target hardware remain unqualified. See the [separate polish and release gates](../ROADMAP.md).

## Repeat the checks

From the Games2 root, use the existing Node, Bun and Playwright tools. Build #47 separately and set `BASE_MANIFEST` to its absolute `site/site-manifest.json` path. The expected SHA-256 is `e0ad1a9f3ef98a84a11436fc865c512cc982feb3809838409b87c54a69f89023`.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/farland-*.test.mjs tests/campaigns.test.mjs
node survival-frontier/scripts/stability.mjs
bun survival-frontier/scripts/stability.mjs
node survival-frontier/scripts/build.mjs
node survival-frontier/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node survival-frontier/scripts/flight.mjs "$mode" || exit 1
done
node survival-frontier/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node survival-frontier/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/farland-rebuilt.json
cmp /tmp/farland-rebuilt.json survival-frontier/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd survival-frontier/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
