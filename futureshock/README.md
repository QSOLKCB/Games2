# Sentinel Wastes · The Rain Engines

The riverbeds are roads now. Take a wind skimmer into the old reservoir
network and bring the rain back. Ten basins stretch from the first brass
turbine to the dry fleet and the last dam.

![Inside the skimmer at Brass Horizon](docs/wastes-keyboard-0-work.jpg)

## First rain

1. Choose **Launch**. The first tower is straight ahead, just beyond the
   engine. Tap **Scan**, then hold **Fire** until the tower breaks.
2. Ride north to the amber ring. Stop within seven metres of the centre
   and wait two seconds. The restored engine adds up to 15 hull points
   and gives you a place to shelter.
3. Follow the arrow to the cyan arch. Arrive with hull and time remaining
   to open the next basin. A failed crossing leaves your best scores and
   unlocked basins intact.

The heading arrow points to the nearest unfinished engine until the arch
opens. You can choose a different route. Check **Map** for the whole basin
and links from engines to machines. Time keeps moving on the map.
Use **Pause** or **Guide** when you need a break.

## The skimmer

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Ride or reverse | W / S or ↑ / ↓ | Left stick or D-pad up / down |
| Turn | Q / E or ← / → | Right stick or D-pad left / right |
| Slide sideways | A / D | Left stick or bumpers |
| Hold Fire | Space | A or right trigger |
| Scan / Guard | F / C | B / X |
| Hold Boost | X | Y |
| Hold Map | M | Back or left trigger |
| Pause or resume | P or Escape | Start |
| Launch, advance or resume | Enter | A |
| Retry from pause or results | R | Y |

Press the view to fire. Drag sideways from the press point to steer.
On touchscreens, hold movement buttons and Fire together, tap Scan or
Guard once and hold Boost to accelerate. Menus accept Up and Down for
unlocked basins. Controller B returns to the list from pause or results.
Release all controls to neutral after connecting a pad. Focus loss and
controller removal pause play. Sound is optional. The game respects
reduced motion.

## Read the weather

- **Scan** doubles pulse damage for seven seconds and exposes silver
  Mirrors. It recharges nine seconds after activation. Towers hold their
  ground. Kites orbit their posts. Titans send three sparks at a time.
  Only the machines linked to an engine have to go before it can start.
- **Fire** tracks elevation up to 95 m when you face a visible target.
  Ridges and ruins interrupt the pulse. Pause between bursts. A full
  coil needs 2.5 seconds to vent before the next shot.
- **Boost** doubles travel speed to 20 m/s and drains 20 charge per second.
  Release to regain ten per second. Cyan seed pods refill charge and restore
  up to 32 hull. The skimmer follows the land automatically.
- **Guard** spends 35 charge to block damage for three seconds. A squall
  lasts two seconds and can cost 20 hull. Wait out the wind within 14 m
  of a restored ring or raise Guard just before the front hits. Squalls
  arrive every 40 seconds in Brass Horizon and every 16 in A Sea of Sky.
- On a clear, earn 1,000 times the basin number, 500 per engine, 350 per
  seed, 100 per machine dispersed, eight per hull point, two per remaining
  charge and one per unused 20 Hz tick.

## Offline crossings

Install on HTTPS or localhost. Wait for the offline status, then bookmark
the direct game URL. Reopen it in the same browser profile. The cabinet
needs a connection. Stage unlocks and bests save after each win. Leaving
during a crossing takes you back to a briefing. Clearing site data removes
offline files and records. If storage is blocked, progress lasts for the
current session.

## Reproduce

From the Games2 root with Node, Bun and the repository's Chromium test setup,
run the following. Playwright is a development tool. No network service or
runtime package is required by the simulation.

```sh
node futureshock/scripts/build.mjs
node futureshock/scripts/verify.mjs
node --test --experimental-test-isolation=none tests/wastes-*.test.mjs
bun test tests/wastes-*.test.mjs tests/campaigns.test.mjs
node futureshock/scripts/stability.mjs
bun futureshock/scripts/stability.mjs
for mode in lifecycle campaign touch pad devices
do
  node futureshock/scripts/flight.mjs "$mode" || exit 1
done
node futureshock/scripts/recovery.mjs
node futureshock/scripts/renderer.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory futureshock/dist
```

Open [localhost](http://127.0.0.1:8080/) for standalone play.
The Games2 link goes to the parent directory when served inside the cabinet.

[Qualification](docs/QUALIFICATION.md) · [Provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Engineering policy](AGENTS.md)
