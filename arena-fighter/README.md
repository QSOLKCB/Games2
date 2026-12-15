# Friction Arena

**ARENA_FIGHTER-001 · Playable implementation candidate**

The Flywheel Cup travels from a sunset shipyard to Crown Dynamo. Pick one of ten mechanical athletes. Win space, make a rival miss and decide when to spend your Drive. Every rail is a chance for six extra damage, including the one behind you.

![A blow lands at Crown Dynamo during the offline final](docs/friction-bout-10.jpg)

## Play locally

Run these commands from the Games2 root with Node 22.

```sh
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open [the cabinet](http://127.0.0.1:8000/Games2/) and pick **Friction Arena**. Wait for **Offline ready** before disconnecting. Bookmark the [game URL](http://127.0.0.1:8000/Games2/arena-fighter/) for offline play. The cabinet itself is online navigation. Sound is opt-in. The motion setting follows the browser preference until changed.

- **Tournament** starts at Copper Quay. Take two rounds to unlock the next bout. **Continue** or the cabinet campaign link opens your next unlocked briefing. Replay cleared stages with any fighter. Restart begins the current bout from round one.
- **Local VS** lets two people pick either side, any venue and even the same athlete. The second fighter gets an alternate colour in a mirror match.
- **Training** offers Stand, Block, Heavy and Spar. Read the startup / active / recovery counts under the scorecard. Mint outlines mark targets, red marks the active attack. Pause to step through a move. A knockout resets the pair. Restart after a 30-minute practice session.

| Action | Player 1 | Player 2 | Standard controller |
| --- | --- | --- | --- |
| Move | A / D | ← / → | Left stick or D-pad |
| Light | F | J | South |
| Heavy | G | K | West |
| Block | H | L | Left bumper |
| Dodge | R | U | East |
| Throw | T | I | Right bumper |
| Drive | Y | O | North |
| Pause / resume | P or Esc | P or Esc | Menu |

Solo accepts either keyboard layout. Hold Light or Heavy to repeat. Tap other moves once per use. On touchscreens, hold a direction with one finger and act with another. Local VS has two control banks. With one pad in Local VS, choose its seat before starting. With two, the first two standard pads occupy separate seats. Return to neutral after connecting or pausing. Left/right cycles fighters in setup and Menu starts a match. Use the on-screen controls to switch modes, stages or partners.

## How to win a round

- Knock out the other fighter, or keep a greater **fraction** of hull at the 45-second bell. A tied round gives a point to each. A drawn match earns no unlock.
- A short jab can interrupt a heavy windup. On simultaneous contact, a striking Drive beats a heavy, a heavy beats a light and all strikes beat throws. Equal strikes trade. Opposing throws cancel each other.
- Block on the last four ticks before impact for a perfect guard that stuns the attacker. An ordinary block builds heat. Release to cool down. At 100 heat you lose guard for 44 ticks. Throws beat a block and reverse your positions.
- Dodge with a direction or tap to retreat. The first 10 of 19 ticks avoid contact. Dodge recharges in 54 ticks. Each Drive has a separate cooldown. Neither requires a network connection or an unlock.

## Scouting the Cup

All ten rivals are playable from the start. The [move table](src/league.js) gives exact timing, reach, force, guard heat and recovery.

| Bout | Rival | What to watch |
| --- | --- | --- |
| 1 · Copper Quay | Trawl | Undertow grabs from farther away than an ordinary throw. Stay near the edge of heavy range. |
| 2 · Parcel Run | Zip | The belt reverses every four seconds. Wait out the opening slip of Skip beat. |
| 3 · Blue Cache | Rime | The ice extends slides. Ice shelf can launch you into the rail from mid-ring. |
| 4 · Bell Foundry | Kiln | Every block costs more heat. Interrupt Flashover or dodge it. |
| 5 · Sky Orchard | Briar | Contest the cooling vent at centre. A clean Root tap repairs ten hull. |
| 6 · Glass Exchange | Prism | Recharge runs twice as fast. Step inside Long exposure during its recovery. |
| 7 · Vice Works | Pylon | The rails close for 20 seconds. Pile driver braces through one strike. Throw instead. |
| 8 · Gale Bridge | Vane | Block to anchor during gusts. Backdraft pulls you into follow-up range. |
| 9 · The Red Mile | Rivet | Evade the Redline dash. Damage doubles at one-third hull or 15 seconds remaining. |
| 10 · Crown Dynamo | Regent | Contraction, heat and a final surge. Throw through Royal veto to avoid a parry. |

## Persistence and review

`games2.arena-fighter.cleared.v1` stores the highest contiguous clear count, 1–10. `games2.arena-fighter.lineup.v1` stores two roster indices. Invalid values are ignored. If storage is denied, progression lasts for this visit. Leaving the game discards the current bout. Opening Controls, losing focus, hiding the tab or losing an active pad pauses play. Resume explicitly.

[Qualification and screenshots](docs/QUALIFICATION.md) · [Sources and simulation](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Games2](../README.md)

Dedicated polish, human balance assessment and individual release approval remain separate.
