# Moonline — The Quiet Transmission
Original QSOL-IMC rooftop stealth arcade game. Recover encrypted transmissions with the courier and their companion Mote. Ten original missions span 65 sectors, 65 relays, 139 sentries in three classes and 27 low trip beams. No need to defeat a sentry to finish; each relay opens its own gate. Study patrol facing and amber sight fields, crouch in marked shade, jump trip beams and command Mote to distract a nearby sentry. The pulse baton is an alternative close-range attack. A rear or distracted strike disables silently. Sentries telegraph attacks; breaking sight reduces alert. Link unbroken at a relay; movement away interrupts the download. Vitality recovers by two between sectors; Mote recharges. A quiet sector earns a score bonus; alarms are not automatic failures.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Move | A/D or left/right | D-pad/stick |
| Jump | W/Up/Space | South |
| Crouch (hold) | S/Down | LB/down |
| Baton | J | West |
| Mote decoy | K | East |
| Link (hold near relay) | E | North |
| Pause/resume | P/Esc or Pause | On-screen Pause |

Touch buttons support simultaneous pointers. Mote targets the nearest active sentry within 228 units; a decoy lasts 192 ticks and recharges in 222 ticks. Keep the jump/decoy key released before triggering again. Audio is opt-in synthesized feedback; reduced-motion mode removes parallax and hit flicker. Blur/hidden-page pauses and clears inputs. Campaign unlocks use the existing versioned local key `games2.stealth-dancer.cleared.v1`; no mid-mission save or accounts.

Build from root: `node stealth-dancer/scripts/build.mjs`, `node stealth-dancer/scripts/verify.mjs`, `node scripts/build-site.mjs`, `node scripts/site-server.mjs`. Open /Games2/stealth-dancer/ or use the cabinet. Run `bun test tests/stealth-dancer.test.mjs` or `node --test tests/stealth-dancer.test.mjs`. Once installed the scoped verified package runs offline.

Original identity, characters, visuals, missions, code and audio. The historical genre reference is Shadow Dancer; no commercial content is reused. [Roadmap](ROADMAP.md) · [Provenance](PROVENANCE.md). Preview, not initial release.
