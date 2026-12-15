# Forge Frontier · VOXEL_SANDBOX-001

This record covers the implementation and its cabinet integration. The evidence commit adds only documents and images. The [implementation review](https://github.com/QSOLKCB/Games2/pull/47) identifies the reviewed head and hosted checks. [Rules and controls](../README.md) · [Provenance](../PROVENANCE.md) · [Package and replay hashes](evidence.json) · [Measurements](measurements.json)

| Identity | Value |
| --- | --- |
| Accepted main after #46 | `2528a2875cfd2223ce300f262d321d5a255c9146` |
| Accepted tree | `ada179247962ae1e9e5f1dc919fda7190eb0e56e` |
| Branch | `codex/implement-voxel-sandbox` |
| Implementation | `03d50d81fd30d4349fc0541a6705a4b7faf08b4c` |
| Implementation tree | `3afbbfff3d258915bba22c858220db5c9ce9de10` |
| VANILLAJS v3.1.0 | `d6da91b91374d28bdd7c201d214f5618b247904c` |
| Offline version | `a8ccc2be870439dcd24c35f69c853eb27740d5fd3aa88b644819b4795547b9f7` |
| Manifest SHA-256 | `9a69ad02b382dd5943f9cfc1492fc13926f8506b25bf9d23dec459054cc147f0` |
| Package SHA-256 | `fb648631a67f0069ca9a3036586f110a08b727472f313a2ca6c36216216cf3cd` |
| Site identity | `634661697fc701363afa76c3ff1d15e6f12c8e334176d07790cc7b754f7194e9` |
| Site manifest SHA-256 | `e0ad1a9f3ef98a84a11436fc865c512cc982feb3809838409b87c54a69f89023` |

## Executed locally

Node 22.18.0 passed 799 root, 28 Strike Pixel and 19 Circuit Vice tests. Bun 1.4.5 passed 44 overlapping game and campaign cases. The workflow, source, standalone and site verifiers passed. The standalone mutation probe rejected 13 missing, additional, modified, external or incorrectly pinned files.

Chromium 156.0.8078.4 with Playwright used isolated profiles, the real packaged modules, a controlled clock and ordinary inputs. On each launch the harness fetched the manifest, went offline, navigated away, relaunched through the scoped service worker, rehashed the installed runtime and confirmed that an unscoped request failed. No campaign state injection was used for the wins. Clocks include idle ticks between presses. The browser scores, resources and edits agreed with the input-only replay.

| Route | Clears | Ticks | Digs | Placements | Batches | Charge left | Total score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Serialized simulation | 10 | 399 | 68 | 62 | 33 | 50 | 58,750 |
| Offline keyboard | 10 | 690 | 68 | 62 | 33 | 50 | 58,750 |
| Offline emulated touch | 10 | 690 | 68 | 62 | 33 | 50 | 58,750 |
| Offline virtual standard pad | 10 | 1,080 | 68 | 62 | 33 | 50 | 58,750 |

The keyboard and touch tours each used 418 trusted presses including menu actions. The virtual pad tour recorded no mouse, key or touch presses. The harness checked progress and all ten best scores on reload. It also spent the entire first budget to trigger [defeat](forge-defeat.jpg), restarted and won. Checks covered focus loss, held controls, pointer cancellation, a disappearing pad, reconnecting while paused with A, Y and Start held, waiting for neutral, mouse selection, rotated picking, pause and sound. All 19 emulated viewport sizes passed the layout checks. The projection test checked 12,288 cell centres.

[Opening](forge-keyboard-brief.jpg) · [First circuit](forge-keyboard-0-work.jpg) · [Vertical lift](forge-keyboard-2-work.jpg) · [Echo chamber](forge-keyboard-5-work.jpg) · [Touch](forge-touch-8-work.jpg) · [Pad](forge-pad-4-work.jpg) · [Final network](forge-keyboard-9-work.jpg) · [Finish](forge-keyboard-finish.jpg) · [Narrow layout](forge-island-390.jpg) · [Cutaway](forge-slice.jpg)

## World recovery

In [creative play](forge-creative.jpg) the touch run opened seed 812, dug one block, built three, rotated and saved. The 3,172-byte export matched the stored text. Reload restored the block and cursor. Cancelling replacement and simulating a quota failure preserved the previous slot. Another offline profile rejected malformed, unsupported and oversized data, imported the download and saved identical bytes in another slot. The original invalid slot was unchanged. Neither profile earned chart progress.

The file reader bounds input to 3,600 bytes, checks the canonical format, version, checksum, material domain and complete foundation before opening the island. The checksum detects accidental damage. It provides no authentication. Tests also used independently recomputed checksums with invalid data.

Six separate package scenarios exercised two removed cached resources and their repair, missing worker and later installation, a locked selector, malformed saves, denied storage and quota errors. These checks used explicit test fixtures in disposable profiles.

## Corrections and stability

- The original finale used all 32 charges before the pilot could finish. Its budget now allows 40 for a measured 37-action route. Seed admission now rejects coercible objects before choosing a biome. The writer rejects sparse geometry. An initial Import element identifier conflicted with the runtime reference verifier. Renaming the element preserved the verifier.
- On version `9f8f05a8` the stopped music loop also suppressed the save chime. A dedicated regression reproduced zero starts. The corrected package started one 20,160-frame non-looping Web Audio source on Save while paused.
- On `910b9d58`, after one click, holding the same arrow across the first press’s cleanup deadline left the cursor at 3 instead of 4. Each pointer press now has its own identity. The regression passed, and a separate ten-press mouse run moved from 2 to 12. All five standalone browser suites and the recovery checks passed again after repackaging.

The game runs at 20 fixed steps per second with five catch-up steps and a 12-order queue. Creative counters saturate. A power search visits at most 2,816 editable cells. One full volume contains 3,072 blocks including the foundation. The renderer caches one sky, one island and one cutaway. Music and effects use a bounded local sample bank.

Each engine ran 1,000 paired scenarios with 500 chart wins and 500 losses, 1,000 different creative seeds, 2,000 restores including a completely filled volume, 10,000 rejected commands, 244,974 ticks per pass and 15,189 state checkpoints. The stability input files stayed byte-identical through audio and pointer corrections. Both engines produced the same command SHA-256 `7544aef0cea787af3ccca4e5bfdb81ecfdaf18ab3992860cba0298e03e721a50` and state SHA-256 `2f263bafbd1c00243a9aa65eccb89a729f085feee09503946c25753fef53a591`.

| Runtime | Charts 9–10 step p95 | Creative edit p95 | Restore p95 | Process maximum RSS |
| --- | ---: | ---: | ---: | ---: |
| Node | 0.00284 ms | 0.00053 ms | 0.55753 ms | 123,908 KiB |
| Bun | 0.00315 ms | 0.00030 ms | 1.17386 ms | 79,516 KiB |

Simulation times exclude drawing and audio. Memory includes runtime and harness. These samples establish no cross-device guarantee.

## Cabinet and limits

The cabinet contains 33 playable previews and 330 stages. All 32 earlier package identities and 663 files matched. Forge Frontier adds 22 files and 147,023 bytes. The full site lists 727 entries. The upgrade test installed the old cabinet cartridges, set isolated progress fixtures and switched sites on the same origin. It verified the earlier caches and scopes, took Chromium offline and stopped the server. All 33 games opened at the expected briefing. Dig and Craft worked on the new island.

World editing is bounded to one island at a time. Blocks can float and there is no gravity simulation. The three slots require explicit saves. Slot and file management use browser controls. Human difficulty, audio listening, physical controls, accessibility and hardware performance remain unqualified. The [polish and owner release gates](../ROADMAP.md) remain open.

## Repeat the checks

From the Games2 root, use the existing Node, Bun and Playwright tools. Build #46 separately and set `BASE_MANIFEST` to its absolute `site/site-manifest.json` path. The expected SHA-256 is `1a136ba4c337888c347292b1bd6a6d1f32d4f3c8f1ef3dcf447bb37bfa7c6034`.

```sh
node scripts/verify-workflows.mjs
node scripts/verify-site.mjs --source
node --test tests/*.test.mjs
node --test strikepixel/tests/*.test.mjs
node --test narc/tests/*.test.mjs
bun test tests/forge-*.test.mjs tests/campaigns.test.mjs
node voxel-sandbox/scripts/stability.mjs
bun voxel-sandbox/scripts/stability.mjs
node voxel-sandbox/scripts/build.mjs
node voxel-sandbox/scripts/verify.mjs
for mode in campaign touch pad lifecycle devices
do
  node voxel-sandbox/scripts/flight.mjs "$mode" || exit 1
done
node voxel-sandbox/scripts/recovery.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node voxel-sandbox/scripts/evidence.mjs "$BASE_MANIFEST" > /tmp/forge-rebuilt.json
cmp /tmp/forge-rebuilt.json voxel-sandbox/docs/evidence.json
node narc/scripts/browser.mjs
node strikepixel/scripts/browser.mjs
node scripts/browser-site.mjs
node scripts/verify-site.mjs
(cd voxel-sandbox/docs && sha256sum -c screenshots.sha256)
```

The [screenshot hashes](screenshots.sha256) identify this run. Timing and screenshots may vary across systems.
