# Stellar Command · The Dawn Array

A buried transmitter answers your landing at Quiet Orbit. Nine more sectors lie between the first signal and the Dawn Array. Choose a doctrine, build a colony and compete with rival expeditions for crystal and control of the uplinks.

![Stellar Command in play on the sector grid](docs/stellar-dawn.jpg)

STAR_COMMAND_RTS-001 is the third implementation candidate in the Strategic Frontier expedition. The [roadmap](ROADMAP.md) tracks dedicated polish and owner release review.

## First contact

1. Choose **Deploy**. The simulation starts immediately. Your teal Nexus is at the lower left in Quiet Orbit. The Harvester starts mining on its own.
2. Select **Fleet**, choose **Attack**, then tap the ringed beacon above and to the right of your base. Your Scout and two Rangers take separate positions around the beacon.
3. Keep at least one fleet unit on or beside the beacon for three uncontested seconds to capture it. Neighbouring diagonal squares count. A beacon you own reveals nearby ground and earns one signal per second while uncontested. Captured beacons stay yours when you leave, but a rival can take them back.
4. Reach 34 signal before your rival. While the counter runs, select **Nexus** to recruit another Harvester and try building a Foundry on clear ground.

Protect the Nexus in every sector. Lose it and your expedition ends. You can win by completing the sector objective first or by eliminating every rival Nexus. **Next** opens the next operation after a campaign win. **Restart** resets the current battle. **Sectors** returns to the briefing.

## Orders and controls

Click or tap a unit to select it. Drag a box around several units to form a group. Shift-click or Shift-drag to add units. With a group selected, tap open ground to move or a visible rival to engage that target. A right-click also issues an order. Tap **×** beside Nexus to clear a selection or cancel an order. To inspect an enemy or a visible deposit, clear the selection first.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Deploy, select or confirm | Enter | A |
| Move cursor | Arrows | Left stick or D-pad |
| Select fleet or miners | A or Q | X or Back/Select |
| Clear selection or pending order | Escape | B |
| Move, attack, patrol, guard, harvest | M, E, T, G, H | Bumpers highlight an action, right trigger activates it |
| Build Foundry, Archive or Spire | B, V, S | Bumpers and right trigger |
| Queue production or research | 1–4 at a selected building | Bumpers and right trigger |
| Cancel last job | X | Bumpers and right trigger |
| Cycle 1×, 2× and 4× speed | F | Left trigger |
| Pause or resume | P | Start |
| Restart | R | Y |

Choose **Move** to travel without firing. **Attack** lets the group stop to fight on the way. **Patrol** sends it back and forth. **Guard** holds position. **Harvest** directs selected miners to a visible deposit. Ground formations route around structures and ridges. Groups receive distinct destinations, though units can overlap in transit.

Dashed lines show planned routes for selections of up to eight units. The fog remembers explored terrain. Use **Attack** on a charted HQ marker to approach it or on a visible enemy building to engage it directly. Live contacts require sight. Basalt ridges block ground sight and ground-to-ground fire. Scouts have long sight and Kites can cross ridges.

## Colony economy

Campaign colonies start with 320 crystal each. **Tide Union** completes structures two seconds sooner and carries 32 crystal per Harvester. **Lumen Pact** carries 24, with 25% more unit health and one extra tile of unit sight.

Each gold seam holds 2,400 crystal. Harvesters collect a load in 2.4 simulated seconds, then travel back to the Nexus. Only deliveries add to your bank. A destroyed Harvester loses its cargo. Spending leaves your cumulative freight score intact. When nearby seams run out, reveal more deposits with a Scout. Idle miners on **Harvest** orders will seek another explored seam.

| Building | Cost | Production keys and crystal costs |
| --- | ---: | --- |
| Nexus | Starting base | 1 Harvester 50 · 2 Ranger 42 · 3 Scout 36 |
| Foundry | 110 | 1 Ranger 42 · 2 Crawler 85 · 3 Mender 58 · 4 Kite 95 |
| Archive | 125 | 1 Vector lens 100 · 2 Phase coil 165 |
| Spire | 95 | Automatic perimeter defence |

Choose a structure, then mark the upper-left corner of a visible, empty 2×2 site within six tiles of a finished friendly building. Leave deposits, beacons, docks and routes open. Each side can have ten buildings including the Nexus, 32 units including reservations and five jobs per building including the active job. Jobs cost crystal up front. **Cancel last** refunds the unfinished fraction, rounded down. Destroyed buildings lose their queues.

Rangers provide mobile infantry. Crawlers are slower armored walkers. Menders repair other mobile allies. Research the Vector lens to unlock Kites and extend unit sight by one tile. The Phase coil then raises attack power by 30%. Rival colonies harvest, pay and queue under the same rules.

## Campaign and skirmish

| Sector | Rivals | AI | Campaign objective |
| --- | ---: | --- | --- |
| Quiet Orbit | 1 | Cadet | Earn 34 signal |
| Kiln Basin | 1 | Cadet | Deliver 1,000 crystal |
| Fern Divide | 1 | Cadet | Earn 86 signal |
| Rime Lens | 1 | Cadet | Eliminate the rival Nexus |
| Glass Choir | 1 | Line | Reach tier II, then earn 44 signal |
| Ternary Rift | 2 | Cadet | Earn 115 signal |
| Ash Exchange | 2 | Line | Deliver 2,400 crystal |
| Lichen Crown | 2 | Line | Eliminate both rival Nexuses |
| Polar Echo | 2 | Ace | Reach tier II, then earn 96 signal |
| The Dawn Array | 3 | Ace | Earn 180 signal |

**Skirmish** uses an unlocked sector. Pick one to three rivals, Cadet, Line or Ace AI and 200, 320 or 520 starting crystal per colony. The last Nexus standing wins. Skirmish leaves campaign progress untouched.

The [automated campaign plan](../tests/stellar-plan.mjs) took about 14 simulated minutes with Tide Union and 16 with Lumen Pact. Human playtime remains unmeasured.

## Access and recovery

- On narrow screens, scroll outside the map to reach the controls. Dragging on the map selects units. Use touch, mouse or keyboard to pick a sector, doctrine and skirmish settings before deployment. Gamepad controls cover deployment and the battle itself.
- Tab to the board for keyboard play. Enter and Space activate focused buttons. The status line reports orders and selections. The tactical map relies on vision and team colours and has no full text equivalent.
- Opening the **Manual**, losing focus or disconnecting a controller pauses play. Release buttons and centre the sticks before resuming. Sound starts muted. Enable reduced motion before loading to suppress impact rings and idle animation. Units and projectiles still move.

## Play locally and offline

From the repository root with Node 22, run

```sh
node star-command-rts/scripts/build.mjs
node star-command-rts/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open the [local cabinet](http://127.0.0.1:8000/Games2/) or [Stellar Command directly](http://127.0.0.1:8000/Games2/star-command-rts/). Wait for **Offline ready** and bookmark the direct game URL. The shared cabinet requires connectivity.

Only the cleared-sector count persists, under `games2.star-command-rts.cleared.v1`. The cabinet campaign link opens the next unlocked briefing during a campaign. Invalid data starts at Quiet Orbit. Blocked storage keeps unlocks for the current page. Leaving a battle discards its colony and research.

[Qualification and captures](docs/QUALIFICATION.md) · [Source and licensing](PROVENANCE.md) · [Engineering rules](AGENTS.md) · [Original catalogue](../docs/GAME_IDEAS.md)
