# Signal Bastion

TOWER_DEFENCE-001 is the second implementation candidate in the Strategic Frontier expedition. The [roadmap](ROADMAP.md) tracks owner review, dedicated polish and the release decision.

![Defending the lighthouse at Sunwake Bay](docs/bastion-bay.jpg)

The mail boats need a light to find the channel. Keep the first beacon burning at Sunwake Bay, then carry the signal across nine more islands to Last Meridian. Each island starts with 100 lighthouse integrity. Survive its final wave to unlock the next island. At zero integrity, the light goes out.

## Your first defence

1. Choose **Start defence**. Follow the arrows from the two red ground gates to the lighthouse. The dotted line shows the flight path. Look for gold lightning pads where one tower can cover both approaches.
2. Try **Arc** on the pad just above and left of the light (column 14, row 5). Put **Prism** three tiles directly left of the light (column 12, row 6). Together they cost 220 of your 245 starting brass on Normal.
3. Choose **Send wave**. Towers fire automatically. You can build during the attack or take as long as you need between waves. Check the forecast before sending the next convoy.
4. Select a tower to see its range, change targets, upgrade or sell. Try Frost near a bend to hold fast raiders in range longer.

You can build on an open trail. Ground raiders take the shortest available route around towers, trees, rocks and water. A placement that would cut off a gate or strand a moving raider is refused without spending brass. Wings fly straight over obstacles.

## Controls

| Action | Mouse or touch | Keyboard | Standard gamepad |
| --- | --- | --- | --- |
| Start | Start defence | Enter | A |
| Choose a tower | Select its button under Build towers | 1–6 | Left or right bumper |
| Move the cursor | Point with the mouse | Arrows | Left stick or D-pad |
| Build or inspect | Click or tap the square | Enter | A |
| Upgrade a selected tower | Upgrade | U or Enter | A |
| Cycle priority | Target button | T | Left trigger |
| Sell | Sell | X | Right trigger |
| Send a wave | Send wave | Space | X |
| Change speed | 1×, 2× or 4× | F | Click right stick |
| Pause or resume | Pause or Resume | P | Start |
| Restart the island | Restart | R | Y |
| Advance after a win | Next | Enter | A |

Press Escape or gamepad B to clear a selection. Use **Islands** to return to the briefing. On touchscreens, lift your finger on the same square to confirm. On narrow screens, scroll below the map for the workshop. With a keyboard, Tab back to the board for gameplay shortcuts. Enter and Space activate a focused button.

Losing focus or disconnecting a controller pauses play. Release all buttons and centre both sticks before resuming. **Field guide** pauses play and shows the controls and island rules. Sound starts muted. Set your system to reduced motion before opening the game to suppress recoil, bobbing and hit flashes. The status line reports the column and row as you move with arrows or a gamepad. The map has no full text equivalent.

## Spend your brass

| Key | Tower | Cost | Best use |
| --- | --- | ---: | --- |
| 1 | Pulse | 55 | Rapid shots at ground and air targets |
| 2 | Arc | 95 | Chains through up to three nearby targets and ignores armor |
| 3 | Frost | 75 | Slows clusters for 1.5 seconds. Bosses resist part of the chill |
| 4 | Mortar | 110 | Blasts ground groups. Cannot aim within the inner 1.5 tiles |
| 5 | Flak | 70 | Long-range bursts against wings only |
| 6 | Prism | 125 | Ignores armor and reaches triple power on its fifth consecutive shot at the same target |

Earn brass for each takedown and another 30 plus twice the wave number for a clear. Each tower takes two upgrades, priced at 80% and 135% of its original cost, rounded up. Each improves power and adds 0.28 tiles of base reach. Selling returns 70% of everything spent on that tower, rounded down. Lightning pads recharge towers 25% faster.

**First** targets the shortest remaining route. **Strong** and **Weak** use current health. **Near** picks the closest raider to the tower. **Air** favours wings when the tower can hit them.

Swarms outrun scouts. Armor halves most damage. Medics repair nearby raiders once per second. Jammers slow towers within two tiles, even on lightning pads. A dreadnought arrives every fifth wave and on each island’s last campaign wave. Letting one through costs 55 integrity.

## The ten lights

| Island | Ground gates | Waves | Local condition |
| --- | ---: | ---: | --- |
| Sunwake Bay | 2 | 6 | High tide speeds ground raiders along the shore |
| Ochre Steps | 3 | 6 | Dust cuts range by 15% on even waves, except for Flak |
| Pineglass | 3 | 7 | Ground raiders recover health beside trees |
| White Narrows | 3 | 7 | Tailwinds accelerate wings |
| Night Ferry | 4 | 8 | Blackouts slow towers off lightning pads for two seconds in every six |
| Blue Kilns | 3 | 8 | High tide |
| Sunken Court | 4 | 9 | Dust squall |
| Rookery | 4 | 9 | Wild sap |
| Crown Glacier | 5 | 10 | Tailwind |
| Last Meridian | 6 | 10 | Blackout |

**Calm** adds 60 starting brass and reduces enemy health by 25% from Normal. **Storm** increases enemy health by 20%. In **Endless**, waves keep coming until the lighthouse falls. Endless leaves campaign progress untouched.

The [automated build plan](../tests/bastion-plan.mjs) took about 29 simulated minutes for all 80 waves on Normal, excluding planning time. Human completion time remains unmeasured.

## Play locally and offline

From the repository root with Node 22, run

```sh
node tower-defence/scripts/build.mjs
node tower-defence/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open the [local cabinet](http://127.0.0.1:8000/Games2/) or [Signal Bastion](http://127.0.0.1:8000/Games2/tower-defence/). Wait for **Offline ready** before disconnecting. Bookmark the game URL for offline visits. The shared cabinet requires connectivity.

Only the number of cleared islands persists, under `games2.tower-defence.cleared.v1`. The cabinet campaign link opens the next unlocked briefing during a campaign. Invalid data starts at Sunwake Bay. With storage blocked, unlocks last for the current page. Leaving an island discards its towers, brass and current wave.

Games2 owns the [pixel art](src/art.js), [cabinet illustration](../cabinet/assets/tower-defence.svg) and [synthesized music](src/sound.js). Each island has a four-note call and a faster arrangement for dreadnought waves.

[Qualification and captures](docs/QUALIFICATION.md) · [Source and licensing](PROVENANCE.md) · [Engineering rules](AGENTS.md) · [Original catalogue](../docs/GAME_IDEAS.md)
