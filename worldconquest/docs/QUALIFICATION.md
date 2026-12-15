# WORLDCONQUEST-001 · Worldlines

Wind completed ten charts in two offline campaigns. Each used 174 accepted
orders over 47 rounds. Both runs then lost the final chart in round 19 by
waiting, restarted it and retained all ten clears.

[Play guide](../README.md) · [Opening contest](worldlines-preview.jpg) ·
[Storm](worldlines-storm.jpg) · [Lantern Senate](worldlines-pacts.jpg) ·
[Final chart on mobile](worldlines-touch-compact.jpg) · [Campaign end](worldlines-clear.jpg)

## Source and delivery

| Record | Identity |
| --- | --- |
| Accepted #39 main | `124ac3f48b5ce91404d1e18990670f6e8e882011` |
| Baseline tree | `cc18f0845b31f454ef20f7fcad2742de3e9e31c9` |
| Baseline site manifest SHA-256 | `ce823831c90226dd4993851dd9cfd2dd0fd8094f9a702311c1a774f7769f1155` |
| Tested implementation on codex/implement-worldconquest | `60beb7d931e27c08f5f6a516ba0894335318df16` |
| Implementation tree | `7869bdd723992e8dd88419e1320e0f904bf66696` |
| Cartridge version | `6322edb6aede7bdce4cd99e6c6e5dd4e607377c7a6396c873d50c459ece4fd65` |
| Package SHA-256 | `93eea19dfcd5df6373f85c10ff01bf486f4c0a6abba09614235a06b41edb15cd` |
| Cartridge manifest SHA-256 | `68077770791d1c5b3bd11c8ef7c97d40b762a028d4f9c76da89aab350ab98d9f` |
| Cabinet version | `9992851953bf4e36e19d9a7f553c5db20aa492e79f030c91b458daa7d65a0043` |
| Cabinet manifest SHA-256 | `f2cab0f663c9300e7c883d8bf0038f6af9874721fc9fe73e69b77cef7412e890` |

The evidence commit adds only this directory. The PR tracks the resulting
head, hosted CI, review and deployment. [Provenance](../PROVENANCE.md)
records the immutable engine selection and comparative checks.

- Built and verified 26 games and 260 stages in a 566-file site inventory.
  The [receipt](evidence.json) includes all 25 retained package records.
  All 510 earlier game files (3,444,175 bytes) rehashed identically.
  Worldlines adds 21 game files totalling 150,794 bytes.
- In an isolated Chromium profile, installed the #39 games first. Set
  each earlier campaign counter to three as a storage fixture. Replaced
  the server directory on the same origin, opened Worldlines through the
  cabinet and compared the existing cache names and worker scopes. Stopped
  the server and went offline. All 25 earlier campaign links reopened at
  stage four. Worldlines opened at one and accepted a contest.
- Two isolated builds matched. The verifier rejected 11 individual changes
  in temporary copies, including added or missing modules, an external
  import, changed donor files and pin, altered published code, manifest and
  worker. [Measurements](measurements.json) list the affected paths.

## Executed checks

Node 22.18.0 passed 586 root, 28 Strike Pixel and 19 Circuit Vice checks.
Bun 1.4.5 passed 51 overlapping Worldlines and campaign checks. Workflow
policy and source checks passed. All three Worldlines test files ran in
both runtimes.

- [Contests and campaigns](../../tests/worldlines-campaign.test.mjs) cover
  13,312 seeded contest fixtures across 208 strength pairs and 64 possible
  rolls. This includes synthetic high ground and fort combinations. The
  map checks cover every single-lane closure and 262,144 Selkie Reach
  ownership and weather combinations. Replay includes all ten routes,
  idle losses, fresh starts and rejection after settlement.
- [Rules](../../tests/worldlines-rules.test.mjs) cover malformed commands,
  accounting, supply and unit limits, treaty expiry and embargo, storms,
  rival elimination, ties and final settlement. [Audio](../../tests/worldlines-audio.test.mjs)
  covers ten original pieces, thirteen cues, resource use and interruption.
- [Packaged Chromium 156.0.8078.4](../../tests/cartridges/worldconquest.mjs)
  with Playwright 1.64.0 verified the game worker and offline file hashes.
  Desktop and touch campaigns followed the [same orders](../../tests/worldlines-plan.mjs)
  through normal controls. Browser assertions compared phase, chart, score,
  counters, stores and preview odds with a separate simulation. The touch
  run counted 305 trusted touch presses and zero other presses or keys.
  Skirmish checks covered invalid seeds, a practice win, no campaign credit,
  reset on a locked campaign chart, transfer, fortification and held input.
- [Device checks](../../tests/worldlines-devices.mjs) covered mouse, keys,
  standard pad emulation, touch gestures, audio start, pause, mute, blur,
  disconnect, neutral reconnect, interrupted orders, scrolling and 16
  viewport sizes. [Recovery checks](../scripts/recovery.mjs) cleared chart
  one and advanced with 26 pad presses and no pointer or keyboard input.
  They exercised corrupt and missing cache entries, reconnect, 12 malformed
  progress values, blocked storage and write quota failure.
- Eleven captures have [SHA-256 records](screenshots.sha256).
  Hardware, human play, perceived balance, physical input, accessibility
  acceptance and release approval remain outstanding. Offline access
  requires one successful installation. Only the game owns an offline
  worker. Progress stores completed charts, without mid-round saves.

## Findings and corrections

1. Chromium exposed rectangles for controls inside a collapsed skirmish
   panel. An early reachability check failed at 390 × 844. Closed panels
   now hide their children explicitly. The test checks both panel states
   and a swipe over the map.
2. On `4d6c2247eadb49a96443bbea9446f32ef12c29ea`, hold End round,
   press P twice, then release. The native button spent a turn despite the
   pause. The new regression also caught Recruit and Commit after pause,
   End round after keyboard E and Commit after changing the count.
   All five cases failed with both mouse and touch. The correction tracks
   the pressed control and discards interrupted clicks. All ten passed on
   the corrected package. Fresh pointer and keyboard activation also passed.

## Stability and performance

The [runner](../scripts/stability.mjs) played 500 campaign and 500 skirmish
pairs per runtime. Each pair compared complete game state after construction
and every command. All 36,442 comparisons and 10,000 rejection checks passed
per runtime. The 87 wins and 913 losses describe the input generator.
They cannot establish human difficulty. Both runtimes repeated the same
hashes after the input fix. Simulation sources were unchanged.

| Digest | SHA-256 |
| --- | --- |
| Commands | `a75922043f6c401110e03ca6d02b4f04f3131b01e88a961b6fb0ddaa399bb844` |
| States | `4cbc053c3129995cb8e2fd47a8272e02391bedfc03aa2d04a8f0cec97af44d76` |

Each command is a fixed simulation tick. Only animation uses elapsed time.
At most 24 provinces, 12 units per province, 99 of each resource per league,
24 ledger lines, 20 rounds and 80 player ticks can occur. Rival turns
spend at most nine orders together. The largest observed run reached
240 total non-pass orders. Peak aggregate units observed were 103.

The recorded timing sample measures one simulation call per order on
the final 24-province map while all four leagues still own land. A pass
includes rival decisions. Memory samples include the harness, both copies
and replay checks. They describe the local processes, without browser
rendering or dedicated hardware measurements.

| Runtime | 5,145 orders p95 | 1,759 passes p95 | Peak sampled RSS | Peak sampled heap |
| --- | ---: | ---: | ---: | ---: |
| Node | 0.00246 ms | 0.12376 ms | 104,333,312 B | 26,391,544 B |
| Bun | 0.00199 ms | 0.10558 ms | 120,750,080 B | 15,312,253 B |

## Reproduce

Use separate fresh directories for the two revisions. In the accepted
baseline build the site and retain its site/site-manifest.json. In the
candidate root use the repository's Playwright and Chromium setup, then run

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/worldlines-*.test.mjs tests/campaigns.test.mjs
node worldconquest/scripts/stability.mjs
bun worldconquest/scripts/stability.mjs
node worldconquest/scripts/verify.mjs --source
node worldconquest/scripts/build.mjs
node worldconquest/scripts/verify.mjs
for mode in campaign touch devices skirmish
do
  node worldconquest/scripts/flight.mjs "$mode" || exit 1
done
node worldconquest/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node worldconquest/scripts/evidence.mjs ../baseline/site/site-manifest.json > receipt.json
cmp receipt.json worldconquest/docs/evidence.json
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd worldconquest/docs && sha256sum -c screenshots.sha256)
```
