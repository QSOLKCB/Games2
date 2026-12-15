# Solstice Wing · Implementation checks

WING_SQUADRON-001 adds the fourth Batch IV cartridge. This record covers the implementation and cabinet integration. The PR records the separate evidence head, full cabinet browser run, review and exact hosted checks. Automatic deployment and public verification follow a merge.

## Reproduction identities

| Item | SHA |
| --- | --- |
| Accepted #44 | `b2b84582c9d64a35645120ead24c2f404e83273c` |
| Accepted tree | `7e825a5b5a16d1247a070fd8bf19c8dc20a59de1` |
| Implementation | `23a1e943b574a30657c7de6007872b8320aca772` |
| Implementation tree | `6041b13383675932f5fdb9091a5fac07bbcbb13f` |
| Package version | `4d3dc7db971c033ca3346a4c2d0a7b9dbb926df72df8039c9c72d514031d906a` |
| Package SHA-256 | `7bdbe42705abe60e731c1909401019d8d1048f0222ab210b2733fdfdc278d0a5` |
| Cartridge manifest SHA-256 | `1d5bb37c04db1fa05508d5852a6ea83a66e56c71a38962b12d46b43fa8bc91a3` |
| Cabinet version | `ad741acf5ecd7236afd9bf11cc0fbd13b21755ce8688dcfe749aa7a3595c2480` |
| Cabinet manifest SHA-256 | `966169a70b3a1773804703218df30e7e40d34c1bc3d6cd5088d83fcd63c5bea9` |

The [file and flight receipt](evidence.json) records every cartridge identity and two sets of input and state hashes. The [measurements](measurements.json) include simulation timings and memory, input counts, installation recovery and upgrade results. The [source audit](../PROVENANCE.md) gives module identities, dependency closure and reuse decisions.

## Packaged flights

Playwright 1.64.0 drove Chromium 156.0.8078.4 in separate profiles. Each campaign installed the worker, went offline, reopened from a blank page and verified the fetched runtime members against their hashes. A probe outside the worker scope had to fail after each sortie. The page reported no external origins or uncaught page errors. The pilot read the flight instruments every 200 simulated milliseconds and sent ordinary device commands. The controlled browser clock sped up the exercise.

| Flight | Clears | Simulation ticks | Hostiles cleared | Lowest finishing hull | Lowest ferry HP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dawn · keyboard, chase | 10 | 5,491 | 93 | 24 | 226 |
| Dusk · keyboard, cockpit | 10 | 5,773 | 96 | 100 | 171 |
| Dawn · emulated touch | 10 | 5,491 | 93 | 24 | 226 |
| Dawn · virtual standard controller | 10 | 5,491 | 93 | 24 | 226 |

All four runs matched the corresponding simulation rows for tick, branch, hull, ferry health and clear count. The second keyboard route used a reload after ten Dawn clears. All 20 route flags survived the next reload. The campaign audit counted 526 keyboard downs across both routes, 467 touch starts on the touch route, and zero keyboard or pointer inputs on the controller route. The controller used an emulated Gamepad API. No human pilot or physical device assessment is implied.

![Dawn or Dusk in Glass Sunrise](wing-keyboard-0-0-fork.jpg)

The lifecycle checks exercised manual steering with mouse, touch and controller, pause, held keys, guide, Web Audio switching, page hide, focus loss, touch cancellation and disconnect. A held A, Start or Y and an off-centre axis could not rearm the pad. A fresh press after neutral resumed without firing. The unattended first flight lost after 3,398 ticks. A restart cleared it and reopened at the next briefing. Layout checks covered 19 emulated viewports from 320 × 480 to 1440 × 900, including short desktops and landscape phones.

### Corrections and recovery

- Initial carrier volleys defeated the pilot on five routes. Adjusted damage and cadence. Retained all 20 route completion assertions.
- The first source check rejected a data URI. Removed the favicon reference. Isolated Chromium fixtures also reproduced a dropped touch launch on implicit pointer capture release and a guide close that failed across a frame. Retained matched releases and stopped clearing pending dialog clicks every frame.
- The initial 16-size check found clipped flight controls and offscreen navigation after resume. An early keyboard run completed both routes but failed the final source comparison because the resume fix landed during the run. Three more short desktops exposed clipping. Resuming now returns to the flight view. Compact and stacked layouts fit the projection to available height. All current results use the rebuilt package.
- A Playwright option check reported the enabled state of the labelled selector. Reproduced with a separate fixture. The corrected recovery check verifies the native disabled property and CSS state of **every** option and still forces invalid selections to test the independent progression guard.
- Six recovery checks passed. A missing worker still allowed online flight before repair. A corrupt cached module and evicted stylesheet failed closed offline and recovered on reconnect. Progress survived. Blocked storage and quota failures retained session progress. The suite covered twelve malformed values each for clear counts and routes, both route bits in a single record, and locked and unlocked selections.
- Fourteen isolated mutations to the source tree, imports, module pins, build inputs and packaged files failed verification. The original build verified again after the probes.

## Simulation and limits

Node 22.18.0 passed 740 root tests, 28 Strike Pixel tests and 19 Circuit Vice tests. Bun 1.4.5 passed 44 overlapping tests. The 26 cartridge cases include invalid commands and getter rejection, motion, damage, orders, gate position, cutout, storage, audio, complete replays and terminal immutability. Focused fixtures isolate player damage from wingmate volleys. At 24, 60 and 144 simulated presentation frames per second the same inputs produced identical flight states. A stalled frame accepts at most 0.2 seconds and six ticks.

Both runtimes completed 1,000 pairs each, including control variations, delays and idle losses. Each pass used 1,778,522 simulation ticks. The suite compared 60,757 checkpoints and checked 10,000 rejections per runtime. The histories matched across these runs, with 632 wins and 368 losses, including all four failure causes. This sample provides no general cross-engine equivalence guarantee.

| Digest | SHA-256 |
| --- | --- |
| Commands | `07dd518319dfc6ffc30f54f71314cf67d913485594951e25070b7c705d0e1552` |
| State | `ec9d7df0e0323802a845f17f37b0436c6bd2db94c198c7eb4a6fe8f432b9f480` |

The simulation caps a sortie at 4,500 ticks, nine hostiles, two wingmates, one ferry, two gates, 64 bolts and 48 effects. The stability sample peaked at nine hostiles, twelve bolts and six effects. Every fifth tick in the last two missions yielded 85,607 timed steps. The busy subset had at least six live opponents at the start of 11,767 steps. These are local simulation timings. They exclude drawing and audio.

| Runtime | Busy p95 | Busy p99 | Whole process maximum RSS |
| --- | ---: | ---: | ---: |
| Node | 0.05314 ms | 0.07837 ms | 123,296 KiB |
| Bun | 0.04868 ms | 0.07901 ms | 110,528 KiB |

A separate local source probe compared state around 406 Chromium draws across the twenty successful routes. No drawing changed the serialized simulation. Of 386 draws sampled with one pixel read back after warm-up, median time was 6.4 ms and p95 was 10.2 ms. The probe used replay commands directly. A separate audio comparison matched 23 PCM hashes across the two engines. The retained PCM budget is 9,094,144 bytes with up to eight live sources.

## Cabinet and remaining limits

The built cabinet contains 31 games, 310 stages and 680 manifest entries. All 30 earlier package records and 618 game files matched the accepted baseline. The new package adds 22 files and 174,447 bytes. The upgrade test installed every old worker, set isolated progress fixtures, served the new cabinet on the same origin and installed this cartridge. After the server stopped, all 31 games reopened offline at their expected briefings. The prior worker scopes and caches remained, and the new fighter responded to steering.

The flight model uses assisted translation, level roll and a pitch limit. Ships are free to pass through each other. Moving boxes approximate bolt contact. The renderer uses near clipping and face ordering. Close passes can show overlapping faces. Simultaneous events can share one cue per tick. Progress records successful routes locally without mid-sortie saves. Keyboard, emulation and local timings leave physical controls, human balance, audio listening, accessibility and hardware performance for separate evaluation. Polish and release review remain separate gates.

## Repeat the checks

From the Games2 root, use the existing Node, Bun and Playwright tools. Build #44 separately and set `BASE_MANIFEST` to its absolute `site/site-manifest.json` path. The expected SHA-256 is `b6d09cef8a29a1097e8be283588eafe9eb8059055c7784ab39b1dea4e015c7b7`.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/wing-*.test.mjs tests/campaigns.test.mjs
node wing-squadron/scripts/stability.mjs
bun wing-squadron/scripts/stability.mjs
node wing-squadron/scripts/build.mjs
node wing-squadron/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node wing-squadron/scripts/flight.mjs "$mode" || exit 1
done
node wing-squadron/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node wing-squadron/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/wing-rebuilt.json
cmp /tmp/wing-rebuilt.json wing-squadron/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd wing-squadron/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
