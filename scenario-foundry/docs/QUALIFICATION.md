# SCENARIO_FOUNDRY-001 · Implementation qualification

The Tide Press adds the twenty-fifth playable preview and ten campaign
charts. [Play guide](../README.md) · [source and licence audit](../PROVENANCE.md) ·
[scenario transcripts](../../tests/foundry-plan.mjs) · [measurement data](measurements.json) ·
[individual package and chart hashes](evidence.json) · [screenshots](screenshots.sha256).

| Identity | Value |
| --- | --- |
| Accepted Iron Citadel #38 | `e7be8f4e249ca944da08c05862e3e94b432fb370` |
| Accepted tree | `9505eaacea4e7625c70532c780ab00472d756c3f` |
| Implementation commit on `codex/implement-scenario-foundry` | `745d61b58f0a281c4478b7080003b099fed842fb` |
| Implementation tree before this evidence | `8dfb4145f96201d7c886e81111722f96f09ea13b` |
| Runtime version | `8d4f8bb107fa2018fc76637a1998fbd68aea19568e4100f4a78dd327fc3b8c3d` |
| Package SHA-256 | `c18f54b5fe318c4baecea2d14338516274ce46f1b0c605effe4ebd3147a75153` |
| Game manifest SHA-256 | `b443ee4e12dc20a2adc9500965ebc48ef1766481294ad9840d01bd4204bf7369` |
| Site version | `28b3b1583c9100eadc7f216d014a94f4c0eba7e07f88e26a762c61a1fab41142` |
| Site manifest SHA-256 | `ce823831c90226dd4993851dd9cfd2dd0fd8094f9a702311c1a774f7769f1155` |

The evidence commit follows the implementation so these identifiers can be
checked without a self-referential hash. Check the implementation PR for its
final head, hosted results and subsequent deployment. This file records local
experiments. Dedicated polish, physical testing and release review remain open.

## Executed checks

- Node 22.18.0 passed 552 repository, 28 Strike Pixel and 19 Circuit Vice
  tests. Bun 1.4.5 passed 43 overlapping tests. The new game tests include an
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
- The new package contains 22 files and 148,185 bytes. An isolated rebuild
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
All 33,430 checkpoints matched, including 22,114 moves and 10,316 passes.
The 131 wins and 869 losses measure the seeded policy, with no inference
about human difficulty. Both runtimes produced state trace SHA-256
`717f7f374f3373d215674946d51036ee1418d6796b443b5cf3f9dab64cd91336`.

| Local observation | Node | Bun |
| --- | ---: | ---: |
| p95 simulation step, 2,321 samples with 11 actors | 0.04358 ms | 0.01953 ms |
| Peak process RSS for this run | 68,992 KiB | 89,296 KiB |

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

On [the first review head](https://github.com/QSOLKCB/Games2/commit/108e1c5a6efac6aa624a4f51ab82e3b137a299fc),
the fourth idle turn on Moth Parliament left Bear alive. During Tailwind a
moth stopped at G7 despite the seal already being plum. It now continues to
F7 and only a fresh capture cuts short the move. A second touch outside the
board could also leave a pending tap armed. The global contact check now
cancels it. Regressions failed on the earlier head and passed on the
correction, including additional touches on both the margin and toolbar.
The new state trace reflects the changed moth turn. We repeated both
campaign routes, the device and recovery checks and the cabinet upgrade.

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
