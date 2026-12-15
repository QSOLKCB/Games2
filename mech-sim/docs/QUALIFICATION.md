# Titan Relay · Implementation checks

MECH_SIM-001 opens Batch V. The source commit and package identities below identify the tested implementation. A second commit carries the evidence. The PR records its exact head, full cabinet browser sweep, review and hosted status. Merge, main CI, automatic Pages and public verification are separate checks.

## Build identities

| Item | SHA |
| --- | --- |
| Accepted #45 | `9d246aef5e26b409df73c135baeca7c0c9eef9eb` |
| Accepted tree | `1b6712f660ada679781b14ceff89b2e4eea9a0e6` |
| Implementation | `3ac1e211737f3d03e549d35ed212676a8500aa4a` |
| Implementation tree | `f6115ef8e923bd3efe9865e4abaa362a947f8cf2` |
| Package version | `b63b80c0376c1a3967967be033def07a10c180716d79f2638559c069e8e00bab` |
| Package SHA-256 | `5651909d21f6cd4388f1a098aab5c9cbfd0aa23f264869288b910c13e15ae7d5` |
| Cartridge manifest SHA-256 | `8bb8d0375023c83f4957d71e6db1f745c1bec537a43fa90f61c1e7c4d531c0be` |
| Cabinet version | `b3c88bfcbdae75d0b854e38c70c096e3035552e65dda91ab821e25f79996ab9e` |
| Cabinet manifest SHA-256 | `1a136ba4c337888c347292b1bd6a6d1f32d4f3c8f1ef3dcf447bb37bfa7c6034` |

The [mission and package receipt](evidence.json) includes all 31 retained package identities and all 30 input and state digests. [Measurements](measurements.json) include the browser runs, stability logs, offline recovery outcomes and upgrade checks. The [source record](../PROVENANCE.md) documents immutable modules and donor decisions.

## Packaged campaigns

Playwright 1.64.0 drove Chromium 156.0.8078.4. Each campaign began with a fresh profile, installed the worker, went offline, reopened the game and verified the hashes of served runtime members. An uncached request outside the worker scope had to fail after every mission. No uncaught page errors or requests to external origins were observed.

The browser driver read cockpit telemetry and used ordinary controls every 250 simulated milliseconds. A controlled browser clock accelerated play. Each frame finished all ten missions and all 38 objectives. All three profiles retained their clears and best scores on reload.

| Frame and input | Ticks | Score total | Machines disabled | Lowest finishing hull |
| --- | ---: | ---: | ---: | ---: |
| Delta · keyboard | 11,151 | 55,001 | 56 | 59 |
| Kite · emulated touch | 9,718 | 56,921 | 57 | 85 |
| Mesa · virtual standard controller | 13,423 | 52,991 | 57 | 25 |

Keyboard and controller rows matched their respective ordinary input replays for tick, score, hull, objective count and machine count. Touch Guide automatically brakes on entering a ring. Its per-tick control timing differs from the keyboard pilot. For Kite, the touch pilot conserved energy by running only above 90 charge. All ten browser results matched a separate simulation of that policy. The [standard replays](evidence.json) also cover Kite with the same policy as the other two frames. The input audit observed 469 keyboard downs in Delta, 1,146 touch starts in Kite, no mixed device events and no keyboard or pointer actions in Mesa.

![Kite at Gale Engine](titan-touch-8-lock.jpg)

The lifecycle run exercised independent torso drag, stick steering, map switching, Web Audio, standby, held vents, focus loss, page hide, controller disconnect and reconnect. Held A, Y or Start and displaced axes could not rearm the pad. Touch cancellation froze the run. The first mission expired unattended at 2,200 ticks. A retry cleared it, and a reload opened the next briefing. Nineteen emulated sizes from 320 × 480 to 1440 × 900 covered controls, loadouts, cab and map, pause, manual, restart and results.

### Corrections and recovery

- The first nominal pilot failed Gale Engine and The Tidelock in Kite. Adjusted its power and armour, then repeated all three frames on every map. A separate touch timing trial lost Gale Engine after 913 ticks. The revised touch pilot reserved energy for Ward and extracted after 1,424 ticks with 86 hull.
- The briefing Map control initially changed the view label without changing the picture. A rendered-canvas regression reproduced it on the earlier build. The map now takes priority in the renderer. Added a Ward activation sound, improved close-range markers and allowed the thumb pad to override touch Guide’s forward drive. Reran the packaged checks.
- The first cabinet source check caught the unfinished cover during integration. Completed the original artwork and restarted the suite from workflow verification.
- Fifteen source, dependency and package mutations failed verification. All six browser recovery scenarios passed. The suite tested denied writes, inaccessible storage, twelve malformed bests and twelve malformed progress values, locked options and forced selection attempts. A missing worker still allowed a first mission. A damaged and a missing cache entry failed closed offline and recovered after reconnecting. Replaying preserved a higher best score of 99,999.

## Simulation evidence

Node 22.18.0 passed 772 root cases, 28 Strike Pixel and 19 Circuit Vice cases. Bun 1.4.5 passed 49 overlapping checks. The 31 cartridge tests cover frame and input admission, zonal damage, steering, trigger timing, heat, cell draw, guard locks, repair ownership, relays, core access, rescue load, loss and extraction priority. The same input stream at 24, 60 and 144 presentation frames per second produced identical simulation state. After a stall, the game accepts at most 0.25 seconds and five steps.

Across all districts, 1,286 free cell centres are reachable. The tests compared 5,144 cardinal transitions against continuous motion and indexed visibility. Walkers use swept box movement against static structures. The pathfinder uses at most 225 cell expansions. Each of the ten immutable district worlds keeps at most 384 cached cell paths. Hostile counts follow the authored maps and peak at eleven. The simulation caps each mission at 4,200 ticks, 48 bolts and 32 effects.

Both runtimes matched 1,000 pairs of deployments each. Each pass covered 1,574,440 ticks. The run compared 80,095 full checkpoints and rejected 10,000 invalid operations per runtime. The stress set included delayed, partial and idle inputs. Its 99 victories covered all 30 frame and district combinations. It also produced 668 hull losses and 233 timeouts. The stress set does not measure player win rates.

| Digest | SHA-256 |
| --- | --- |
| Commands | `2175dbd4bf5df7a46c8f58b58775f5fb3e5b8ea5fe27bac8a2f013b88b226555` |
| State | `32a4b28bbb6f2ec9d8ce54d63cdb84a6c870bf2ecf9a584dc4a7702bc2e86b25` |

Every fifth tick in the last two districts yielded 34,824 timed simulation steps. The busy subset began with seven or more active machines on 25,106 steps. Timings exclude audio and rendering. Observed peaks included six bolts, six effects and fifteen path entries.

| Runtime | Busy p95 | Busy p99 | Whole process maximum RSS |
| --- | ---: | ---: | ---: |
| Node | 0.05280 ms | 0.07358 ms | 118,904 KiB |
| Bun | 0.06535 ms | 0.09693 ms | 111,732 KiB |

A separate Chromium source probe included a pixel readback per draw. District p95 times ranged from 3.5 to 6.5 ms over 1,164 draws. A separate batch without forced readback showed p95 spikes up to 47 ms. The engines matched 23 PCM hashes with a maximum retained sample budget of 8,970,240 bytes and up to eight live sources.

## Cabinet and boundaries

The new cabinet includes 32 playable games and 320 campaign stages. All 31 earlier packages and 640 game files matched the accepted inventory. Titan Relay adds 23 files and 198,235 bytes. The full site contains 704 manifest entries. The upgrade check installed all old workers, wrote isolated progression fixtures, switched to the new site on the same origin and installed the walker. After taking the browser offline and stopping the server, all 32 games reopened on their expected district or stage. The earlier scopes and caches remained. Forward drive moved the new walker offline.

The simulation uses a flat ground plane with fixed-height optics. Legs and cab turn independently. Solids block motion and visibility. Moving rigs can overlap each other and do not deform scenery. The renderer uses perspective and layered faces, with possible overlap in close passes. Results cover local automated tests and emulation. They leave human difficulty, physical controllers, audio listening, accessibility and target hardware performance unqualified. The separate polish and release gates remain open.

## Repeat the checks

From the Games2 root, use the existing Node, Bun and Playwright tools. Build #45 separately and set `BASE_MANIFEST` to its absolute `site/site-manifest.json` path. The expected SHA-256 is `966169a70b3a1773804703218df30e7e40d34c1bc3d6cd5088d83fcd63c5bea9`.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/titan-*.test.mjs tests/campaigns.test.mjs
node mech-sim/scripts/stability.mjs
bun mech-sim/scripts/stability.mjs
node mech-sim/scripts/build.mjs
node mech-sim/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node mech-sim/scripts/flight.mjs "$mode" || exit 1
done
node mech-sim/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node mech-sim/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/titan-rebuilt.json
cmp /tmp/titan-rebuilt.json mech-sim/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd mech-sim/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
