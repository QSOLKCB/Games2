# SCENARIO_FOUNDRY-001 · Implementation qualification

The Tide Press adds the twenty-fifth playable preview and ten campaign
charts. [Play guide](../README.md) · [source and licence audit](../PROVENANCE.md) ·
[scenario transcripts](../../tests/foundry-plan.mjs) · [measurement data](measurements.json) ·
[individual package and chart hashes](evidence.json) · [screenshots](screenshots.sha256).

| Identity | Value |
| --- | --- |
| Accepted Iron Citadel #38 | `e7be8f4e249ca944da08c05862e3e94b432fb370` |
| Accepted tree | `9505eaacea4e7625c70532c780ab00472d756c3f` |
| Implementation commit on `codex/implement-scenario-foundry` | `35d8449c99da523fee7bb04f694152ece97108e7` |
| Implementation tree before this evidence | `a4146546bdf422b66de959aae323241c30cc6bf2` |
| Runtime version | `12f6649fb3caffdfb9f2c0b30ea5700ab1b759ac6a99f2941e48a43707480fb7` |
| Package SHA-256 | `4eb49f305bb4d458148b3cfbb7c32d77167682cce4c86da17ce18b5440833e9a` |
| Game manifest SHA-256 | `a918b42debaf05adfb330231b3762396a8cadb1bc30ebd3e618c847c20702f1c` |
| Site version | `8817b986faa2fa1d0027fd05fecf62f065d11402b6756d5f39d2c475bc502061` |
| Site manifest SHA-256 | `63a9b42fee45f2efd2691bc5b20b3541bc6fad0b8665a8d325bc888215b6afef` |

The evidence commit follows the implementation so these identifiers can be
checked without a self-referential hash. Check the implementation PR for its
final head, hosted results and subsequent deployment. This file records local
experiments. Dedicated polish, physical testing and release review remain open.

## Executed checks

- Node 22.18.0 passed 551 repository, 28 Strike Pixel and 19 Circuit Vice
  tests. Bun 1.4.5 passed 42 overlapping tests. The new game tests include an
  independent exhaustive walk over 1,701 opening destinations, gate timing,
  stun and hatch order, mail custody, settlement, rejected commands, 80-order
  termination, schema checks and audio lifecycle.
- Playwright 1.64.0 and Chromium 156.0.8078.4 played all ten charts twice in
  disposable profiles, first with keyboard and mouse and then with emulated
  touch. Both routes ran offline after a fresh load. Each route needed
  255 accepted orders over 70 rounds. The touch route counted 333 trusted
  touch starts and no keyboard or other pointer starts. The browser
  compared phase, chart, command count, round and score after every order.
  Full state hashes are simulation replays. No test injected game state for a win.
- Both campaigns reached chart ten, lost on the sixth idle pass after replay,
  restarted and retained all clears. An emulated standard pad cleared the
  first chart in 33 presses including advance, with no keyboard or pointer.
  Verified pause, held controls, blur, reconnect, input cancellation, audio,
  reduced motion and control hit tests at 16 viewport sizes.
- The offline [workshop](foundry-workshop.jpg) created Copper Star, rejected
  malformed edits and imports, saved, restored, exported and imported the
  plate in a second profile. Both custom wins left the campaign locked.
  Recovery tests also covered 12 malformed progress values, 6 invalid plate
  fixtures, storage refusal and quota failure. A corrupt script and missing
  stylesheet gave verified 503 responses offline. Reconnecting recovered both
  exact hashes and allowed offline play again.
- The new package contains 22 files and 147,898 bytes. An isolated rebuild
  reproduced its digest. Six malformed source fixtures and five damaged or
  expanded distribution fixtures failed validation. The cabinet build has
  544 files before the site manifest. Rehashing 488 files from the prior
  games matched all 24 retained packages, including each manifest. The
  same-origin upgrade test installed those 24, set each test save to three
  clears, changed the served site, visited the new game, stopped the server
  and reopened all 25 direct URLs offline. Every retained briefing selected
  stage four. The new cartridge started fresh and stamped E4.

## Simulation and budgets

A move is one fixed tick and a moth turn is one tick. No orders means no
simulation change. Each round admits at most three printer moves and one
pass. The 9 × 7 board admits three unique printers, eight moths, nine seals
or four parcels, and at most twenty rounds. Routes have integer costs.
Moth searches visit at most 63 cells per step with at most two steps per
moth. The local editor accepts at most 1,024 UTF-16 code units and retains
64 tile histories. It never executes scenario text.

The separate illustration clock targets 24 redraws per second on a
960 × 760 canvas, clamps a frame to 125 ms and catches up at most three
ticks. Reduced motion uses static command redraws. The game has no
frame-rate-dependent turn deadline. Audio is optional, with one looping
score and six cue lanes.

[Stability](../scripts/stability.mjs) compared 1,000 pairs per runtime using
seed 7487838, half on campaign boards and half on imported variations.
All 33,431 checkpoints matched, including 22,115 moves and 10,316 passes.
The 131 wins and 869 losses measure the seeded policy, with no inference
about human difficulty. Both runtimes produced state trace SHA-256
`50b300e1b345d6a0211d3d50a4cb927b4ab52f1ac206888cd41c2824b0f5faf5`.

| Local observation | Node | Bun |
| --- | ---: | ---: |
| p95 simulation step, 2,321 samples with 11 actors | 0.03462 ms | 0.01862 ms |
| Peak process RSS for this run | 72,916 KiB | 90,692 KiB |

RSS includes the test runner and runtime. Neither figure estimates physical
device performance. The 3–12 round reference routes target short individual
puzzles and roughly 25–50 minutes for a first campaign. Human timing,
difficulty, physical controllers, mobile hardware and accessibility review
remain unmeasured. The editor checks reachability and rule structure.
It cannot guarantee a solution. For instance, changing Moth Parliament
to demand all 20 of 20 holds can make the very first pass fatal.

## Findings and integration

Early chart searches missed objectives on five prototypes. Roster, deadline
and gate changes preceded the recorded clears. The source verifier rejected
an import button ID interpreted as a module reference. Renaming that control
preserved the verifier. Both first browser routes cleared all ten charts
then looked for the hidden mid-match restart button. The harness now selects
the visible Replay chart and explicitly checks the label. Mid-match restart
remains in device coverage.

On the first package, pressing Enter over a hovered seal used the prior
keyboard cell. We reproduced the lost turn and the corresponding editor
misprint. We also corrected stale touch coordinates after a no-op, missing
piece names and clipped counters with long plate names. A [browser
regression](../../tests/foundry-mixed.mjs) failed on the old build and passed
ten consecutive times on the corrected build.

The fixed 30-minute verification job now has 25 cartridges to exercise.
On an isolated #38 archive the serial cabinet suite took 1,255.995 s.
Two local trials using two Chromium processes limited together to four CPU
cores took 721.389 and 712.710 s. Both retained all 33 checks, 125 artifact
paths and equal gameplay results apart from timings. The [cabinet
runner](../../scripts/browser-site.mjs) now runs ten independent campaign
fixtures including this game on two browsers. Real-time launch checks still
use wall time. Canvas benchmarks, remaining games and cabinet lifecycle
checks stay serial. The completed game list must match the registry. Either
worker failing fails the job. Workflow files and timeouts remain unchanged.

## Reproduce

From the repository root with the [browser tools](../../docs/DEPLOYMENT.md)
available, run the normal cabinet verification plus these game checks.
Supply the exact #38 site manifest from a separate baseline build for the
last comparison.

```sh
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/foundry-*.test.mjs tests/campaigns.test.mjs
node scenario-foundry/scripts/stability.mjs
bun scenario-foundry/scripts/stability.mjs
node scenario-foundry/scripts/verify.mjs --source
node scenario-foundry/scripts/build.mjs
node scenario-foundry/scripts/verify.mjs
node scenario-foundry/scripts/flight.mjs campaign
node scenario-foundry/scripts/flight.mjs touch
node scenario-foundry/scripts/flight.mjs editor
node scenario-foundry/scripts/flight.mjs devices
node scenario-foundry/scripts/recovery.mjs
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node scripts/build-site.mjs
node scripts/verify-site.mjs
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
node scenario-foundry/scripts/evidence.mjs "$BASELINE_MANIFEST" > /tmp/foundry-evidence.json
cmp /tmp/foundry-evidence.json scenario-foundry/docs/evidence.json
(cd scenario-foundry/docs && sha256sum -c screenshots.sha256)
```
