# Astrolance implementation evidence

STAR_RAIL-001 · 15 December 2026 · [Accepted main at #33](https://github.com/QSOLKCB/Games2/commit/d4d5fe7397424f3afe8b77b93e62da45ff51263b) · [Immutable engine audit](../PROVENANCE.md)

## Campaign

The [flight pilot](../../tests/astrolance-pilot.mjs) aims at projected targets and operates the same fire and barrier controls available to a player. The [packaged check](../../tests/cartridges/star-rail.mjs) drives mouse movement, the primary button and X in a fresh Chromium profile. It advances animation frames with the Playwright clock, reads copies of flight state and compares each decision boundary and final result against Node. No level skip or save edit supplies campaign progress.

The game installs online and repeats its launch offline. The check verifies the worker URL and the length and SHA-256 of every runtime file fetched offline. It reloads after the first win, earns access to the other missions, reaches the final victory, restarts and loses the last mission, verifies progress survives and restarts again.

| Mission | Gate | Ticks | Decisions | Hostiles | Score | Shield left |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Sunward Run | Repair | 1639 | 137 | 29 | 7995 | 100 |
| Quartz Wake | Elite | 1696 | 142 | 39 | 11690 | 100 |
| The Harrow | Repair | 1905 | 159 | 38 | 12885 | 88 |
| Copper Divide | Elite | 1850 | 155 | 51 | 14435 | 100 |
| Signal Bloom | Repair | 1918 | 160 | 55 | 13365 | 100 |
| Sixfold Sun | Elite | 2075 | 173 | 54 | 17795 | 88 |
| Black Ice | Repair | 1930 | 161 | 66 | 16005 | 100 |
| Emberworks | Elite | 2007 | 168 | 65 | 19235 | 100 |
| Twin Horizon | Repair | 2228 | 186 | 61 | 18675 | 88 |
| The Last Arc | Elite | 2391 | 200 | 68 | 22915 | 60 |

At 30 Hz the script took 654.6 simulated seconds over 19,639 ticks. It made 1,641 decisions, rescued all 30 pilots and used 25 barriers. The [build receipt](evidence.json) includes input and terminal state digests. The [campaign tests](../../tests/astrolance-campaign.test.mjs) replay both forks of all ten missions, check the three phases of each command ship and verify that idling, holding fire, holding barrier or holding both in the centre loses.

[Briefing](rail-launch.jpg) · [Gate selection](rail-fork.jpg) · [Asteroid field](rail-belt.jpg) · [Trench flight](rail-trench.jpg) · [Harrow](rail-boss-3.jpg) · [Heliostat](rail-boss-6.jpg) · [The Twins](rail-boss-9.jpg) · [Regent](rail-boss-10.jpg) · [Mobile controls](astrolance-touch.jpg) · [Campaign complete](rail-clear.jpg) · [Image digests](screenshots.sha256)

## Device and recovery checks

- Playwright 1.64.0 drove headless Chromium 156.0.8078.4. The [device suite](../../tests/astrolance-devices.mjs) exercised keyboard focus, drag, both mouse chords, barrier, pause, blur, the manual, restart, held-input cancellation, simultaneous touches, pad neutral state and reconnection. Web Audio started stereo music and effects, then stopped on pause. Invalid stored progress reset to the first briefing. A blocked-storage profile still scored.
- On sorties 1 and 10 the device suite checks field and button access, fires and restarts at 13 sizes. An additional local pass checked bounds and hit targets at 252 sizes, two fonts and the same two sorties for 1,008 combinations. Only layout checks used stored progress to access sortie ten. A first supplemental attempt stayed on the existing page after changing the fragment and timed out. Fresh navigations resolved that harness issue.
- Separate fresh profiles replayed all ten missions offline with keyboard alone and an emulated standard pad alone. Both used directional input every three ticks, coalescing identical controls into 2,398 intervals. Each scored 157,200 over ten flights, with 484 takedowns and 30 rescues in 20,385 ticks. State digests agreed. The emulated touch-only run used 375×568, firing with one finger and activating the barrier with another. It reproduced the table above. These additional local runs are recorded in [measurements](measurements.json).
- A single local profile installed all 19 accepted games. A stored-progress fixture set three cleared stages per game. After upgrading the site and launching Astrolance from the cabinet, all 19 original worker scopes and cache names remained present. With the server stopped, all 20 briefings opened offline, the original games selected stage four and Astrolance selected stage one and fired.
- The verifier rejected a missing file, an added script, a changed flight module and a false manifest digest in four disposable copies. In a local profile, corrupting cached `src/missions.js` led to eviction and HTTP 503 offline. Reconnection restored its exact digest. A further offline reload scored at tick 8.

## Determinism and performance

The authoritative flight step uses integer ticks and rounded projected positions. Its camera supplies the same screen coordinates to target selection and rendering. A nearer ship wins an overlapping lock. The game admits up to 18 ships, 24 incoming pulses and 40 effects. The frame clock admits at most 100 ms and three simulation steps per callback. Music uses one stereo loop and at most six effect voices.

The [stability test](../../tests/astrolance-soak.mjs) executes one nominal and 49 reproducibly perturbed flights on each of the 20 paths, then compares a second simulation at every decision. Both runtimes agreed over 1,966,532 ticks before replay, 164,375 comparisons, 3,000 rescues and 400 flagship victories. The observed peaks were seven ships, five incoming pulses and six effects.

| Local runtime | 1,000 flights including replays, assertions and hashing | Process peak RSS |
| --- | ---: | ---: |
| Node 22.18.0 | 2,424 ms | 63,796 KiB |
| Bun 1.4.5 | 1,901 ms | 65,804 KiB |

Both produced SHA-256 `76a536510af851f118db805127e837a2399d9f64422ad7f55cdc70f27413aa86`. These measurements are for this Linux x64 host. Pixel, device and floating-point parity across browsers remain untested.

A separate software Canvas2D sample ran five full simulated missions with the packaged renderer, normal motion and a 960×540 pixel readback every tenth tick. Of 1,008 samples, the five world changes took 91.4–154.8 ms each to draw an uncached planet and scene. The remaining 1,003 samples measured 3.3 ms median, 6.0 ms p95 and 18.4 ms maximum. The sample excludes DOM layout, audio and monitor presentation. A separate isolated audio probe observed a 116 ms first music build and 79 ms first boss build. Review startup pacing during polish. No physical hardware frame rate is claimed.

## Cabinet and build identity

A fresh build of tree `92ff3b44f01d0068e2eb901541d4d19d0b04f349` matched the recovered 402-file Batch I manifest byte for byte. Its 258 root tests passed. On the original candidate `e370b624e5b45e288f328e7eb0ba0e050c2eaf30`, 302 root, 28 Strike Pixel and 19 Circuit Vice tests passed in Node. Bun passed 61 overlapping checks. The 20-game build contains 424 files and 200 campaign stages. All 374 files from the earlier 19 game packages matched their accepted bytes, totalling 2,452,466 bytes. The original game package contains 21 files totalling 145,423 bytes. Its historical browser measurements and screenshots retain the original package identity in [measurements.json](measurements.json). The receipt and table below identify the corrected package.

| Identity | SHA-256 |
| --- | --- |
| Worker version | `0e40c8dda062d6e85586076a6d321b097683312f4d3db74f1dbf411af000e99c` |
| Game manifest | `5eb9b827cf7ad5bb179f8c7902362914d64c1a5dd34257a0fea8ce1cc3a59ccd` |
| Game package | `1ae9746d3997124f4bffebb42c5f283bd552bd70e4e7531838175020e9a52d46` |
| Cabinet version | `59d3e7755219e4724675920b6b3b64faacade11c6ac1a9f5e9fe4b64477802ae` |

To reproduce, build the accepted merge with `node scripts/build-site.mjs` in a separate checkout. Copy its `site/site-manifest.json` to `../base-site-manifest.json` relative to the candidate checkout. Use the [pinned development tools](../../docs/DEPLOYMENT.md) for the browser commands.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/astrolance-*.test.mjs tests/campaigns.test.mjs
node tests/astrolance-soak.mjs
bun tests/astrolance-soak.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node star-rail/scripts/evidence.mjs ../base-site-manifest.json | diff - star-rail/docs/evidence.json
(cd star-rail/docs && sha256sum -c screenshots.sha256)
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
```

## Findings and limitations

The first elite route could offer an upgrade after the lance was already capped. It now enables a fourth tier. Malformed non-object commands could advance time and are now rejected before mutation. At 768×580 the first control row ended at y=587.1. The landscape layout now puts the controls beside the flight view. With primary fire held, a right-button press arrived as a pointer move, preventing a barrier. Releasing primary first could also keep firing. Both orders now have browser regressions.

A local cabinet run on the superseded pre-chord build stopped with status 143 after the third sortie. That partial run is excluded. The corrected build ran separately.

Software-driven play demonstrates reachability. Human balance, physical controllers, phone hardware and other browser engines remain unverified. Fast pilots can have quiet intervals between formations. Dedicated polish and release review remain separate. The [implementation PR](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+STAR_RAIL-001) records the exact candidate and hosted checks. Public preview verification follows the owner merge.


## PR #34 review correction — controller reconnect while paused

The original input adapter dropped its previous-button history on disconnect but left the neutral latch armed after a neutral poll on the paused screen. The new [mocked input regression](../../tests/astrolance-input.test.mjs) first failed on the original source (held A changed paused to playing). Disconnect now closes the latch regardless of phase. Only a connected neutral sample can rearm it. The test passes after the change: A, Start and Y cannot resume or restart on reconnect, a non-neutral stick cannot rearm the pad, a fresh press following neutral resumes, and ordinary aim/fire/barrier input recovers. The existing packaged [controller check](../../tests/astrolance-devices.mjs) also includes the paused/disconnected/held-button sequence.

Executed locally on Node 24.24.0: 303/303 root tests, 28/28 Strike Pixel tests, 19/19 Circuit Vice tests; 1,000-flight soak with the identical trace SHA-256 above; source and workflow verification; full 20-game build and verification; screenshot digest verification. The evidence receipt was independently regenerated against the exact accepted #33 baseline (baseline manifest SHA-256 `dce458913ba97f434a6488ffeb33de4f703a9af98be7a9bb6ba20b76f536202a`); all 19 retained manifest/package identities and all ten campaign input/state digests are unchanged. The new package identities are in the updated table above.

The local Playwright installation has no Chromium executable and cannot start a browser; Bun is unavailable. The additional browser regression is included in the existing hosted CI path but was not executed locally on this correction. The earlier device measurements remain historical rather than a new physical or browser qualification claim.
