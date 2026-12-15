# Astrolance · The Evacuation Arc

STAR_RAIL-001 opens the Strategic Frontier expedition. This is a playable implementation candidate for the [Games2 cabinet](../README.md). The [roadmap](ROADMAP.md) tracks dedicated polish and owner release review.

![Sunward Run on approach to Oris](docs/rail-launch.jpg)

The miners of Oris are evacuating along a chain of worlds. Fly ahead of their barges and keep the route open until the last convoy reaches Solace. Your ship flies itself. You aim, manage its energy and choose which way the convoy goes.

## First flight

Choose **Launch mission**. Track the ships in red brackets and hit the quota beside the red diamond before the last formation passes. A gold reticle means a shot will connect. If two marked targets overlap, the nearer one takes the hit. Look for a warning above a hostile before it fires. Raise the barrier as the red bolts close in.

| Action | Mouse or touch | Keyboard | Standard gamepad |
| --- | --- | --- | --- |
| Aim | Move the pointer or drag on the view | WASD or arrows | Either stick or D-pad |
| Fire | Hold primary or touch the view | Space | A or right trigger |
| Barrier | Right click or press Barrier with a second finger | X | B or left trigger |
| Start or resume | Press the flight button | Enter | Start or A |
| Pause | Pause or open Controls | P or Escape | Start |
| Restart current sortie | Restart | R | Y |
| Next earned mission | Next | Enter | A |

- **Power.** A barrier costs 20 energy and lasts just under a second. It intercepts every bolt during that interval. Watch the countdown before raising it again. Firing spends energy, hits return some and releasing fire restores it faster. An empty lance needs time to cool.
- **Rescue.** Fire at the gold plus signs to recover up to three escape pods. Each returns 12 shield and refills energy. Recover all three for another 1,500 points on victory and 15 shield between boss phases.
- **Route.** Fire at the left gate for 32 shield and full energy. Flight takes this gate automatically if you let four seconds pass. The right gate leads through an elite formation and adds a lance tier and 750 points. Your sixth and sixteenth takedowns each add a tier. Only the elite route can reach tier IV.
- **Flagships.** Reach the quota to intercept the command ship in sorties 3, 6, 9 and 10. Track the exposed gold core. The ship reconfigures twice and calls escorts between phases. Break the last core before the countdown expires.
- **Recovery.** Losing focus pauses flight. Release held controls before resuming. The sound switch starts muted. Controls opens the flight manual and pauses a live sortie. Turning on reduced motion in the browser or OS reduces the speed streaks, debris flashes and transition banking.

## Flight plan

| Sortie | Approach | Repair route | Elite route | Final approach | Required | Flagship |
| --- | --- | --- | --- | --- | ---: | --- |
| Sunward Run | Orbital array | Debris field | Smelter | Beacon chain | 18 | — |
| Quartz Wake | Debris field | Orbital array | Spillway | Debris field | 22 | — |
| The Harrow | Smelter | Beacon chain | Spillway | Orbital array | 21 | Harrow |
| Copper Divide | Spillway | Smelter | Debris field | Spillway | 28 | — |
| Signal Bloom | Beacon chain | Orbital array | Smelter | Beacon chain | 31 | — |
| Sixfold Sun | Orbital array | Debris field | Beacon chain | Smelter | 27 | Heliostat |
| Black Ice | Debris field | Spillway | Orbital array | Debris field | 35 | — |
| Emberworks | Smelter | Beacon chain | Debris field | Spillway | 38 | — |
| Twin Horizon | Beacon chain | Spillway | Smelter | Beacon chain | 34 | The Twins |
| The Last Arc | Orbital array | Smelter | Spillway | Debris field | 40 | Regent |

The campaign is designed for individual sorties of roughly a minute, with longer interceptions at the end. The [scripted campaign](docs/QUALIFICATION.md) took about 11 simulated minutes. Human completion time remains unmeasured.

## Play locally or offline

From the repository root with Node 22, run the following commands.

```sh
node star-rail/scripts/build.mjs
node star-rail/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open the [local cabinet](http://127.0.0.1:8000/Games2/) or [Astrolance directly](http://127.0.0.1:8000/Games2/star-rail/). Wait for **Offline ready** before disconnecting. Bookmark the game URL for offline launches. The shared cabinet requires connectivity.

Only the number of cleared missions persists, under `games2.star-rail.cleared.v1`. The cabinet's campaign link opens the next unlocked briefing. You can replay any unlocked sortie. Invalid data starts at the first briefing. Blocked storage keeps unlocks for the current page only. Closing a sortie discards its score, upgrades and flight position.

[Verification and captures](docs/QUALIFICATION.md) · [Source and licensing](PROVENANCE.md) · [Engineering rules](AGENTS.md) · [Original catalogue](../docs/GAME_IDEAS.md)
