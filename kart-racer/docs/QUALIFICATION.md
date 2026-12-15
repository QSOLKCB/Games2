# KART_RACER-001 · Implementation qualification

[How to race](../README.md) · [Provenance](../PROVENANCE.md) · [Package records and Tour replay hashes](evidence.json) · [Measurements](measurements.json) · [Screenshot digests](screenshots.sha256)

## Build identity

| Record | Identity |
| --- | --- |
| Accepted #41 | `4a9208c11441f7a6bfbca385229d36999dbe6044` |
| Accepted tree | `e5b45da68a72213b554a445881a7ea99cf53ca9f` |
| Tested implementation | `eff4def8018a506ca0067815d3704888d7892d9f` |
| Implementation tree | `4228972c5938d9393b1c7690ad1a982fec4f9b4c` |
| Runtime version | `90b99a425a0f98eab69fc3f7e478b450f0114904babe9e2956c9738e4c71aa70` |
| Package SHA-256 | `97d26f1e5d59df3a6adf57e918d49e7e42431fc0da08a444fe5a1f5e0d17b940` |
| Manifest SHA-256 | `6fcbb098241106af2c7b6c19c2809e253432688ee97c5337692eec470dde0676` |
| Cabinet version | `0da60314b562ae9ca412cbb8bb6ba486dfef75eccddb891df4eb93acf6f7b417` |

The documentation commit adds evidence outside the 21 runtime files (148,534 bytes). The PR records the final head, tree and subsequent cabinet, hosted and review status. The full site contains 609 indexed files across 28 games and the cabinet. Byte and hash comparison preserved all 551 files of the previous 27 packages and every old package record.

## Simulation checks

- Node 22.18.0 passed 651 root, 28 Strike Pixel and 19 Circuit Vice tests. Bun 1.4.5 passed 42 overlapping kart and campaign tests. Coverage includes contact on the lap seam, equal finishes, timer expiry, item range and defence, malformed commands and scorecards, drift limits and retirement of finished racers.
- The input-only 60 Hz Tour in the receipt took 20,890 ticks. A separate driver deciding every six ticks finished on the podium on all ten tracks with each of the six drivers and won both cups. A slower driver shared the Orchard title and lost Lantern. These are scripted decisions.
- In each runtime 1,000 paired races covered 200 cups, 100 pairs per track, 2,811,792 ticks per pass, 48,345 checkpoints and 10,000 rejected inputs. Each pass produced 693 wins and 307 losses, including 20 timeouts. Both runtimes produced the same command and state hashes. The state SHA-256 was `2438a62eaedf58cfe7f80415b7ec6dd8fecd580224883dc90cec4474b6ac5fc2`.
- Six cars, two laps, at most 7,200 steps per heat. The 60 Hz clock admits six steps per frame and discards excess time. Speed is bounded by 62 m/s and offset by ±7.5 m. One item per driver, 90 ticks of drift charge, one current landscape and one music track. The renderer projects up to 165 m ahead on a 960 × 540 Canvas. Visual hills are illustrative.

Measured the first simulation in each pair every sixth tick on stages 9 and 10 while all six karts were running. The close sample requires all six within 25 m. Memory figures include the runner. These timings exclude input, rendering and audio.

| Runtime | 95th percentile, 95,241 steps | 95th percentile, 7,204 close steps | Sampled peak RSS | Sampled peak heap |
| --- | --- | --- | --- | --- |
| Node | 0.00332 ms | 0.00331 ms | 105,783,296 B | 30,153,080 B |
| Bun | 0.00376 ms | 0.00395 ms | 70,770,688 B | 8,157,715 B |

## Browser and recovery

Chromium 156.0.8078.4 and Playwright 1.64.0 used isolated contexts with controlled clocks. Tests observe the rendered telemetry and send ordinary inputs through the game. Campaign tests separately record keyboard, pointer and touch events. The virtual gamepad supplies standard axes and buttons. The different decision intervals and presentation clocks can change race times relative to the simulation receipt.

- Three complete offline Tours reached ten podiums each and restored all ten clears after reloading. Keyboard used 1,014 keydowns, emulated touch used 1,681 touch starts with zero keyboard or mouse events, and the virtual gamepad registered zero keyboard, mouse or touch events. Keyboard and touch each took 21,333 simulation ticks. The virtual pad took 21,056.
- Exercised [Orchard](kart-cup.jpg) with a heat retry and [Lantern](kart-lantern.jpg) with a return to the selected track. Both finished first overall and preserved Tour progress. Tested [defeat](kart-defeat.jpg), restart, blur, page hide, held directions and brake, interrupted multi-touch, analog steering, disconnect while racing and while paused, held A, Start and Y through reconnection, neutral rearming, audio activation and shutdown.
- Checked the grid, race, help, pause menu and results at 16 viewport sizes. Tested locked track selection, 12 malformed saves, denied storage, quota failure, missing worker with recovery, detection and restoration of corrupt and evicted assets. Thirteen independent source and package mutations were rejected. A cabinet upgrade kept all earlier worker scopes, cache names and saved test clears intact. All 28 games opened at their expected briefings after the server stopped and the browser went offline. The new race responded to steering.
- Early build `1f11fc9c` spent Nectar on a cancelled pre-tick touch and clipped controls on four short viewports. The corrected package queues quick taps on release, restores the race viewport and passed both regressions. Simulation validation now rejects a hidden steering field and a sparse scorecard before mutation.
- A first virtual-pad test tried to advance without a neutral poll. The corrected test releases the buttons before confirming. In a separate touch trial Chromium changed its reported network state after a navigation or detachment of a secondary input session. Reproduced with an isolated probe. The test keeps that session explicitly offline through the final reload and checks both the browser flag and a request outside worker scope after each race.

## Returning player correction

On PR head `38acb9d`, an isolated profile with five saved clears opened the standard URL at Clover Common. D-pad down left the track at index 0. Reproduced in packaged Chromium. The previous full gamepad Tour had used the results screen to move forward, missing this route.

The corrected package uses D-pad up and down on the grid and checks each selection against the Tour unlocks. Starting from the same five-clear fixture, the new regression verified the first and last available boundaries, selection in both directions, entry into Lantern at Maple Mill, a return to the grid, then Tour entry at Maple Mill with the five clears intact. The [returning player screen](kart-pad-return.jpg) shows the selection. This fixture is separate from the full Tours starting at zero.

The simulation, track data, driving plan, stability script and associated tests are byte-identical to the measured revision. Their SHA-256 digests were compared before retaining the paired replay and timing results. Browser trials, regression tests, build and upgrade verification use the corrected package.

## Reproduction

Use the pinned Playwright version from CI and a compatible Chromium. Run from the repository root. Save the verified site manifest from a separate #41 checkout before building this candidate.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/kart-*.test.mjs tests/campaigns.test.mjs
node kart-racer/scripts/stability.mjs
bun kart-racer/scripts/stability.mjs
node kart-racer/scripts/build.mjs
node kart-racer/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices cup; do
  node kart-racer/scripts/flight.mjs "$mode" || exit 1
done
node kart-racer/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node kart-racer/scripts/evidence.mjs /path/to/accepted-41/site/site-manifest.json
node scripts/browser-site.mjs
(cd kart-racer/docs && sha256sum -c screenshots.sha256)
```

Only Tour clears persist. Cups last one session. Offline play requires a successful first install. Human balance, physical controls, listening, accessibility, other browser engines and hardware performance remain unassessed. Dedicated polish and owner release approval remain separate.
