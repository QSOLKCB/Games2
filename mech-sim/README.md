# Titan Relay · The Tidelock Array

The sea is coming in. The tide gates have stopped answering and the last crews are trapped between them. Choose a coastal service walker and take its controls through ten districts of flooded switchyards, hot foundries and salt flats.

[Games2 cabinet](https://qsolkcb.github.io/Games2/) · [Source record](PROVENANCE.md) · [Implementation checks](docs/QUALIFICATION.md) · [Roadmap](ROADMAP.md)

![Delta follows the route through Hot Stamp while the cab tracks a walker](docs/titan-keyboard-2-lock.jpg)

## Getting off Salt Pier

1. Choose **Delta** and deploy. Follow the dashed green line towards the harbour mast. The arrow above the route shows distance. The north-up map also marks caches and machines.
2. Steer the legs with the arrows. Hold **G + Up** for route assistance. On a phone, hold **Guide**. You can keep walking while turning your cab independently.
3. Hold **Track** to face an exposed machine. When you see **Lock**, pulse in short bursts. A machine directly behind you is outside the cab’s travel. Turn the legs to bring it around.
4. Stop inside the mast ring. Hold **Link** until it completes. Continue to West slip and link again to extract. High tide or a hull breach ends the attempt. Retry with the same frame, or return to the briefing to swap it.

## Choose a frame

| Frame | Cruise | Pulse output / cell cost | Best suited to |
| --- | ---: | ---: | --- |
| Delta | 15 m/s | 26 / 11 | Learning the route and handling varied contacts |
| Kite | 18 m/s | 21 / 8 | Quick turns and cooling on the move. Keep a reserve for Ward to protect light armour |
| Mesa | 12 m/s | 38 / 15 | Crossing exposed ground. Allow time for turns and manage burst heat |

These are undamaged figures on dry salt. Carrying passengers slows travel. At 25% leg integrity or less the walker loses Run. Left arm damage weakens Ward. Right arm damage reduces pulse output. When a zone runs out of armour, excess damage carries into the hull.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Drive and turn legs | Arrows or WASD | Left stick or D-pad |
| Route assistance while driving | G | LB |
| Turn cab | Q / E | Right stick |
| Align cab with legs | Z | Right stick click |
| Track an exposed contact | T | LT |
| Pulse | Space | A or RT |
| Run | Shift | RB |
| Ward | X | B |
| Vent | V | Y |
| Link while stopped | F | X |
| Map / cab | C | Select |
| Pause / resume | P or Escape | Start |
| Select district / frame at briefing | Up and down / left and right | D-pad |
| Deploy, resume or advance | Enter | A |
| Retry from standby or results | R | Y |
| Back to briefing | B | B |

Drag on the star pad to drive or across the view to turn the cab. The **Guide** button supplies forward motion unless you set the pace on the pad. Using **Guide** at a locked core can turn the legs towards its warden. Commands support touch chords. The map leaves the simulation running. **Manual** pauses it. Release all controller inputs after a pause or connection change. **Sound** enables the hydraulic motor, cues and ten original themes.

## Manage the crossing

- Energy refills over time. Run, Ward, Pulse and Link compete for it. Release Ward if a link stalls. Link progress survives interruptions. A relay fills the cell. A core cools the rig. A rescue patches the legs and picks up a crew.
- Full heat trips the system until it drops below 42. Vent removes up to 55 heat for 16 energy, then takes seven seconds to recharge. Water cools and slows you. Hot slag adds heat until a thermal trip.
- Approach a cyan cache for repairs, cooling and charge. Each cache works once. Cores remain locked until their warden falls. Cover blocks pulses and incoming bursts. Watch for a colossus changing its pattern at half strength.

| District | Assignment |
| --- | --- |
| Salt Pier | Reconnect the harbour mast and use the west slip |
| Caisson Row | Get the lift crew out through flood water |
| Hot Stamp | Open a guarded core in the slag channel |
| Noon Shadow | Restore two breakers on limited charge |
| Quarry Choir | Recover both halves of the quarry signal |
| Low Lanterns | Rescue the keepers with reduced sighting range |
| Cinder Orchard | Restore three feeds between the furnaces |
| Five Bells | Power an island hospital and evacuate the night shift |
| Gale Engine | Stop two rotors and cross the turbine hall under overdrive |
| The Tidelock | Wake all three gates and bring the last keeper home |

The score awards 400 for each link including extraction, 100 per cache, 180 per disabled machine and 500 for a colossus. Extraction adds remaining simulation ticks, hull × 5 and the remaining arm and leg integrity. A clear unlocks the next district and records the best score for the district across all frames. There is no mid-mission save.

## Offline operation

Visit the game over HTTPS or localhost. Wait for installation confirmation and bookmark the game itself. The cabinet needs a connection. Return using the same browser profile to play offline. Clearing site data can remove installation and progress. **Session only** means records may disappear when you leave.

From the Games2 root, use Node 22.18 or compatible.

```sh
node mech-sim/scripts/verify.mjs --source
node mech-sim/scripts/build.mjs
node mech-sim/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open [the local walker bay](http://127.0.0.1:8000/Games2/mech-sim/). The standalone web package is in `mech-sim/dist/`. Use a local web server for modules and worker installation.

This is an implementation preview. Dedicated polish and owner release approval remain separate.
