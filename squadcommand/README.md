# Section Nine

**SQUADCOMMAND-001 · Tactical squad action · Playable preview candidate**

Sunwake’s tide stations have gone dark. Send four small rescue machines across the islands to gather stranded chicks, escort skiffs and bring the beacons back online. The tide keeps rising while you give orders.

Choose **Deploy crew**. On Shell Key, click the yellow rescue ring, wait for the chick to climb aboard, then take the whole team to the blue launch. On later islands, clear a path together before splitting the team between switches. Open the field guide for help. It pauses an active mission.

## Orders

| Action | Mouse or touch | Keyboard | Standard gamepad |
| --- | --- | --- | --- |
| Select | Pick a rescuer or card | 1–4 | Bumpers cycle |
| Add or remove members | Shift-click, drag a selection box or use ± Pick | Shift + 1–4 | Use individual orders |
| Select everyone | All | Q | B |
| Move, focus a rogue or follow a skiff | Click or tap the target. Slide a finger to aim, release to confirm | Arrow keys or WASD, then Space or Enter | Left stick or D-pad, then A |
| Move directly to a tile | Right-click | M | Right trigger |
| Change next formation | Wedge, Line or File | F | Left trigger |
| Boost, patch or stop the selection | Corresponding order | B, C, X | X, Y, View |
| Assign skiff escort | Follow skiff | T | Left stick click |
| Half or full speed | Speed toggle | V | Right stick click |
| Deploy, pause or resume | Mission buttons | Enter to deploy, P to pause or resume | Start |
| Restart the current mission | Restart | R | Use screen control |

Orders stay with the crew you picked. Moving another group keeps the first one working. Bots defend themselves as they travel, with lower pulse power in motion. Focus a specific machine to pursue it and gain 50% more power against it. A red ring warns of a charge. A Crab marks a fixed pool on the ground. Leave the pool before it bursts.

## The four rescuers

| Crew | Specialty | Seven-second boost |
| --- | --- | --- |
| Pip | Fast scout | Rush improves travel speed and doubles progress when Pip leads a survey or rescue |
| Sol | Heavy guard | Dome cuts damage to roughly one third for everyone in the blue ring |
| Kite | Long range | Echo triples pulse frequency |
| Mint | Repairs a nearby damaged ally every second | Bloom restores eight hull per second to each nearby patient |

Boost affects each selected member who is ready. Each recharges separately in 22 seconds. Water blocks travel. Basalt blocks travel and pulses. Silt slows movement. Stop in shield reeds for half damage. Crews can pass through one another, but move orders reserve separate destinations.

Start each mission with two patches. Each repairs 48 hull on **every selected patient**, including shut-down rescuers. Pick up the gold case for one more. Completing a field task restores 18 hull to active crew. If a carrier goes down, another rescuer must reach the chick at SOS. Bring every active member and every chick inside the blue circle to extract. Lose if time runs out, everyone shuts down, a buoy fails or a required link becomes impossible with no patches left to collect.

## Ten missions

| Island | Assignment |
| --- | --- |
| Shell Key | Cross the ridge, collect a chick and return to the launch |
| Root Channel | Survey two gauges on opposite banks of the mangrove channels |
| Breaker Point | Defend a single buoy across three causeways |
| Twin Reefs | Divide the team and hold both switches at once |
| Snowcap Tow | Guide a skiff through an ice passage and pick up a passenger |
| Glass Terrace | Survey, split to run the distillers and rescue the chick |
| Cinder Steps | Guard two vents with a rescue between waves |
| Rainshadow | Recover two chicks, link switches, then escort a float |
| Mirror Crown | Survey, operate three mirrors together, rescue and defend the central lens |
| Beaconfall | Survey, rescue, link three coils, guide the ark and defend the final beacon |

A fast scripted career takes about 10½ minutes of simulation time. It makes decisions once a second and knows the map. Learning routes, collecting salvage, issuing orders at half speed and retrying add time.

## Keeping the crew

A first clear earns two workshop parts. A full return and a gold case each earn one more, once per island. Repeat an island for missed awards, a better time or a crew member’s missing return. Three distinct returns give that rescuer one rank, five more hull and one more power. Spend two, three and four parts on successive refits per bot. Each adds eight hull and one power. Refit between sorties.

The cabinet reads `games2.squadcommand.cleared.v1`. The crew uses `games2.squadcommand.crew.v1`. Restart restores the beginning of the mission with your earned upgrades. Closing the page ends a sortie. If storage is blocked you can continue for the session. An invalid crew record is left untouched. The game does not require an account, a runtime service or a connection after installation.

## Run and verify

From the repository root, use Node 22 for the cabinet gates. Serve the package from a local HTTP origin or an HTTPS subdirectory. Wait for the green offline light before disconnecting. The direct URL starts at Shell Key. The cabinet’s Continue button opens the next unlocked briefing.

```sh
node squadcommand/scripts/verify.mjs --source
node squadcommand/scripts/build.mjs
node squadcommand/scripts/verify.mjs
node --test tests/section-nine.test.mjs
bun test tests/section-nine.test.mjs
node squadcommand/scripts/trials.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/browser-site.mjs
```

[Qualification and screenshots](docs/QUALIFICATION.md) · [Engine and asset provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Contributor policy](AGENTS.md)
