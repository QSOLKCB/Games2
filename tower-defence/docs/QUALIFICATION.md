# Signal Bastion implementation evidence

TOWER_DEFENCE-001 · 15 December 2026 · [Game guide](../README.md) · [Source assessment](../PROVENANCE.md) · [Package and replay hashes](evidence.json) · [Measurements](measurements.json)

## Revisions

- [Accepted Astrolance merge](https://github.com/QSOLKCB/Games2/commit/03d10d6083d8baf397f0c87f4b1ffec827404135) has tree `f537c0de2b54f69a6d6ac275380e35a288ac5bf8`, identical to the owner correction `377df1a8379baccbfb70cb4f66dc6793e7d7f9d2`. [Verification](https://github.com/QSOLKCB/Games2/actions/runs/49509027243) and [automatic Pages](https://github.com/QSOLKCB/Games2/actions/runs/49509519891) passed. The served site manifest matched a separate build. Chromium scored in Astrolance both from the live cabinet and after disconnecting.
- [Implementation](https://github.com/QSOLKCB/Games2/commit/23048f516c1dd9ba7091a88d30f7c6003c627a26) has tree `f8a9ad30ebbcd0f2f50d5268762408193cd690fc`. Qualification used a clean export of this tree. The subsequent evidence commit adds only this directory. The PR records its head and hosted check status.
- VANILLAJS v3.1.0 at `d6da91b91374d28bdd7c201d214f5618b247904c` supplies navigation, time and chip audio. No ARCADE2 code shipped. The donor audit includes tests, licence files and per-module identities.

## Campaign

The [build plan](../../tests/bastion-plan.mjs) chooses open tiles near converging paths, favours amplifiers and spends only earned brass and the starting allowance. The [packaged test](../../tests/cartridges/tower-defence.mjs) starts offline after installation, checks SHA-256 for every cached runtime file, and issues clicks and keystrokes. It uses the Playwright clock at the game's 4× setting. Node calculates expected outcomes separately. At each wave boundary the check compares phase, tick, wave, integrity, brass, tower count, kills and planning status. A reload after island one resumes at the earned briefing. After the tenth victory the test restarts, switches to Storm Endless, loses through ordinary play, checks saved progress and restarts again.

| Island | Waves | Ticks | Orders | Defeated | Integrity | Brass |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sunwake Bay | 6 | 4118 | 13 | 90 | 100 | 239 |
| Ochre Steps | 6 | 4166 | 13 | 96 | 100 | 295 |
| Pineglass | 7 | 4752 | 16 | 126 | 100 | 295 |
| White Narrows | 7 | 5095 | 17 | 133 | 100 | 234 |
| Night Ferry | 8 | 3984 | 20 | 168 | 100 | 293 |
| Blue Kilns | 8 | 5291 | 21 | 176 | 100 | 229 |
| Sunken Court | 9 | 5550 | 23 | 216 | 100 | 260 |
| Rookery | 9 | 6345 | 23 | 225 | 100 | 321 |
| Crown Glacier | 10 | 7506 | 27 | 269 | 45 | 349 |
| Last Meridian | 10 | 5990 | 28 | 280 | 100 | 282 |

The Normal campaign took 52,797 ticks at 30 Hz, or 1,759.9 simulated seconds excluding planning. One dreadnought reached the light. The 201 orders include 80 wave sends. Additional local offline campaigns using only keyboard, only emulated touch at 390×844 and only a simulated standard pad matched the table. Each started with a fresh profile and earned the unlocks. See the four device logs in [measurements](measurements.json). The [simulation suite](../../tests/bastion-campaign.test.mjs) also won and replayed every island on Calm and Storm.

[Briefing](bastion-briefing.jpg) · [Sunwake Bay](bastion-bay.jpg) · [Night Ferry](bastion-ferry.jpg) · [Rookery](bastion-rookery.jpg) · [Last Meridian](bastion-meridian.jpg) · [Campaign complete](bastion-complete.jpg) · [Touch](bastion-touch.jpg) · [Endless wave 50](bastion-endless.jpg) · [Image hashes](screenshots.sha256)

## Simulation and recovery

- [Routing tests](../../tests/bastion-routes.test.mjs) checked every initial tile on all ten maps. An independent distance oracle agreed on 1,000 seeded layouts, including 583 with disconnected gates. A mid-wave cut at Pineglass left all entrances connected but would have trapped a raider. The rejected purchase changed no state. Valid builds and sales changed the subsequent path while preserving the active edge.
- [Combat tests](../../tests/bastion-combat.test.mjs) exercised all families, priorities, armor, pulses, mortar minimum range, chill expiry, healing, interference, relay boosts and all five environmental rules. A tower upgrade or sale leaves a shot in flight at its original power. Simultaneous hits pay a single bounty. Rejected orders preserve the full snapshot. Tests check starting funds plus awards and refunds less expenditure against the balance.
- [Device tests](../../tests/bastion-devices.mjs) covered pause, speed, restart, cancelled touch and mouse gestures, audio and neutral reconnection. A background controller poll could rearm Y and erase a paused defence. A new regression reproduced this before the fix. Polling now stays disarmed outside the focused page and requires a neutral sample on return.
- A local layout sweep found eight cases of slight clipping at 551 px high. Raising the compact layout threshold to 560 px fixed them. All 1,008 checks passed across 252 sizes, two fonts and two screens. The last island briefing used a saved-progress fixture for layout only. The device test taps and restarts at 14 sizes, including 1366×551. Short screens may scroll vertically.
- Nine malformed values gave no unlock. Blocking storage still allowed a first win and a temporary second island until reload. The guide paused play. In a separate upgrade check, a profile installed all 20 prior packages with three saved clears per cartridge. After adding Signal Bastion and stopping the server, all 21 briefings opened offline. Every prior scope, cache name and saved stage survived.
- Four disposable packages with a missing file, an extra script, a damaged module or a forged digest all failed verification. A corrupted cached map returned 503 offline and was evicted. Reconnecting restored the expected digest. A fresh offline reload scored a kill at tick 203.

## Stability and scale

The [stability script](../scripts/stability.mjs) ran 1,000 cycles and 1,000 paired replays in each runtime. All pairs matched at full-state checkpoints. One pass took 827,773 ticks with 17 wins and 983 losses. Most cycles deliberately use minimal defences to test defeat and restart. Each cycle checks bounds, funds, settlement and a fresh start. Node and Bun produced simulation SHA-256 `74fae396531805c10bfadfa1b17e759f181c7ab1e2961e09259403013d60bb67`. The cross-runtime digest omits only presentation angles because Math.atan2 differed in its last decimal places. Both full-state digests are in the measurements.

The [Endless build plan](../../tests/bastion-endless.mjs) uses Calm on Sunwake Bay. It reached wave 50 and lost at tick 37,232 with 2,928 kills and nine leaks. The simulation peaked at 48 towers, 53 live enemies, 108 wave entries, 18 projectiles and 40 effects. Caps are respectively 48, 96, 160, 144 and 96. Simulation timings cover 3,442 steps starting with 48 towers and at least 24 enemies. Process samples were taken every 128 ticks.

| Runtime | Median step | p95 step | Peak sampled heap used | Peak sampled RSS |
| --- | ---: | ---: | ---: | ---: |
| Node 22.18.0 | 0.00770 ms | 0.01022 ms | 7,779,448 B | 62,877,696 B |
| Bun 1.4.5 | 0.00756 ms | 0.01255 ms | 8,615,936 B | 69,828,608 B |

The [packaged battle](../scripts/battle.mjs) replayed all 50 waves offline through controls and matched the outcome at every wave. Chromium's peak sampled JS heap was 7,822,820 bytes across three samples per wave. DevTools task time for the five waves with 48 towers ranged from 365 to 459 ms per wave under a virtual clock. These are aggregate browser task durations. The recorded peak enemy counts come from the companion simulation. Simulation timings exclude audio, drawing and browser work.

## Build identity

Local checks passed 357 root, 28 Strike Pixel and 19 Circuit Vice tests in Node, plus 71 overlapping tests in Bun. The deployment policy, source checks, complete cabinet verification and both original game browser suites passed. Signal Bastion launched from the cabinet, built, upgraded, sold, scored, paused and restarted online and offline. The site contains 447 files, 21 games and 210 stages. Independent rehashing preserved all 395 prior package files totalling 2,598,058 bytes. The 22 new cartridge files total 157,334 bytes.

| Identity | SHA-256 |
| --- | --- |
| Worker version | `1421c6ff70651b599144a95b4d37c774905bd80316a11ebf050a334764c03982` |
| Game manifest | `21f75486c377f7c747a6c6ed93c40957ece6ca6e45aa95fe33cf0cb7a1c55296` |
| Game package | `b31883eaf82c4bae57aede5b63d309b3da37494bd22081c227fe9f4d50ac9772` |
| Cabinet version | `6080380d8f88a34312570fe659c95a9b7171ffcec01a8c5e52975b01b8853cda` |

Reproduce with [repository tooling](../../docs/DEPLOYMENT.md) and a separate build of the accepted merge. Copy its `site/site-manifest.json` to `../base-site-manifest.json` relative to the candidate checkout.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/bastion-*.test.mjs tests/campaigns.test.mjs
node tower-defence/scripts/stability.mjs
bun tower-defence/scripts/stability.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node tower-defence/scripts/evidence.mjs ../base-site-manifest.json | diff - tower-defence/docs/evidence.json
(cd tower-defence/docs && sha256sum -c screenshots.sha256)
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node tower-defence/scripts/battle.mjs
```

The browser evidence uses Playwright 1.64.0 with headless Chromium 156.0.8078.4 on Linux. Touch and controller input are emulated. Human balance, listening, physical devices, other browsers and hardware frame rates remain unverified. The Canvas map has no complete text alternative. An isolated audio probe measured about 95 ms to generate the first normal track and 73 ms for its boss variation. Review that startup cost in the separate polish pass. Release and merge require owner approval.
