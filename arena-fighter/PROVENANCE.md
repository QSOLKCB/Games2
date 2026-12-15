# Friction Arena · Engineering record

ARENA_FIGHTER-001 begins on Games2 [Redoubt, PR #29](https://github.com/QSOLKCB/Games2/pull/29), commit `c9cff5ac0e2681ff12ff18df2994a4a837d013f9`. The reference in the original catalogue supplies only the arcade fighting genre.

## Original work and local reuse

All ten mechanical athletes, personalities, moves, rules, tournament, venue illustrations, layered animation, HUD lettering and cabinet artwork were authored for this game. Canvas paths draw articulated bodies. Fixed combat rectangles stay independent of drawn poses. The soundtrack uses an original bass pattern, envelopes, pitched oscillators and filtered seeded noise. The game needs no external artwork, fonts, audio files, services, accounts or game servers.

Games2 supplies the cabinet, assertions, package builder, cache worker template and test infrastructure. From [Redoubt at the baseline](https://github.com/QSOLKCB/Games2/tree/c9cff5ac0e2681ff12ff18df2994a4a837d013f9/coverfire), the standalone cartridge retains the campaign selector, build and verification entry points. The worker registration helper and package definition are adapted to this game. The selector is covered by the shared parity test. No ARCADE2 or upstream demo code is imported.

## Audited VANILLAJS closure

[Upstream source](https://github.com/QSOLKCB/VANILLAJS/tree/d6da91b91374d28bdd7c201d214f5618b247904c) · v3.1.0 · commit `d6da91b91374d28bdd7c201d214f5618b247904c` · tree `497aec33413916755fae893644c8b17e3ab76241`. Reviewed `MODULES.json` (Git blob `49d6594036141b76d733db952eb3baf40995c559`), public contracts, source, tests and notices. All three experimental modules are leaves with empty dependency lists. The [pin](vendor/vanillajs/ENGINE_PIN.json) records Git blob identities. Source verification checks the closure and bytes against [the package definition](scripts/package.mjs).

| Unmodified upstream file | SHA-256 | Use |
| --- | --- | --- |
| `modules/time/index.js` | `de94c0bc04e6a269504c5742455ce114f824c2c0d9d59a2fd94555df5d9bb4a2` | FixedClock |
| `modules/combat2d/index.js` | `b8a2917f093f186a6646d6cbe429955b13b02eeb928188d660bcbee81a92bd44` | Closed hit and hurt boxes, overlap, move definitions and strict input validation |
| `modules/motion2d/index.js` | `fb50d25a6c502e294a10c5daf9b227988d4465363c38cb428415383653e7e789` | Bounded integer movement through stepBody2D |
| [LICENSE](vendor/vanillajs/LICENSE) | `c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4` | Apache-2.0 |
| [NOTICE](vendor/vanillajs/NOTICE) | `3e00b198d9b7e8cf9aba1b6095caf815dd276bd7cff6c3e517927bf690c2c302` | Upstream attribution |

The vendored files from the accepted Games2 closure were compared byte for byte with the upstream archive. Evaluated `sprite2d` for presentation. Its pixel atlas did not supply the joint-based path animation needed here, so it stays outside the closure. The host implements the match rules, CPU, attacks in simultaneous contact, scoring and artwork.

## Determinism and limits

- The public constructor accepts plain match data. The tick accepts two integer bitmasks in 0–255. Invalid commands are rejected before either player or the random stream advances. A 32-bit seeded CPU samples prior positions and actions every 27–31 ticks at the quay, falling to 7–11 at Crown Dynamo. It can recognise a repeated move. It cannot see pending player input.
- Simulate at 60 Hz, cap frame delta at 100 ms and run at most six catch-up steps. Pause discards input and accumulated time. The training deck counts active ticks independently of the overall session limit. One drawing pixel is four integer subunits. The nominal field spans 0–4096. Rail insets range from 264 to 1064. Movement clamps to the rail before projecting the pair to non-overlapping centres. Closing rails constrain the pair again before the tick returns, even on a hit.
- Age starts at zero. Contact is eligible at ages from startup through startup + active − 1. The first overlap consumes the swing even on a slip. Collect both contacts before enforcing priority. Equal strikes trade, with healing resolved afterwards. Impact freeze accepts buffered inputs while round time, positions and attack ages stay fixed.
- At most three competitive rounds of 2,700 active ticks each. Frozen impact and between-round ticks are separate. Practice caps at 108,000 total ticks. At most eight recent effect records and twenty sound sources. Wall time, audio scheduling and rendering cannot choose a winner.
- `window.frictionArena.inspect()` returns a detached copy. The browser pilot uses the same controls as a player and examines the resulting state. Unit boundary fixtures are kept separate from both complete routes.

[Executed qualification, browser discrepancy and limitations](docs/QUALIFICATION.md) · [Controls](README.md)
