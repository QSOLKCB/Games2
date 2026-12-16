# Prism Debt · Borrowed Sun

Vanta rents the sunrise by the minute. You're the courier taking it back,
one rooftop at a time. In this first-person arcade game, the light that
lets you through a curtain can let a drone's sparks through too.

![Morning Lease after changing to gold](docs/prism-keyboard-0-work.jpg)

## Your first delivery

1. Choose **Start run**. Hold Fire and run straight to the mint diamond.
   Stay within 1.6 m for 0.75 seconds to collect it. Check the progress bar.
2. **Shift** to gold and keep moving forward through the gold curtain.
   Slide right to line up with the second prism. Collect it the same way.
3. The pink gate marked ×2 vanishes. Carry both shares to the violet lift
   with at least one HP before the lease expires. A clear unlocks the next roof.

Hold **Map** to check the roof. The clock keeps running. Tap **Guide** for
a break and a refresher. A failed run costs no progress. Retry from pause
or results. The campaign has ten original districts. Later roofs reverse
direction, split into loop routes and put Crown drones between you and
the last lift. Every Crown on the roof must go. In Common Light there are two.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Forward and back | W / S or ↑ / ↓ | Left stick or D-pad up / down |
| Turn | Q / E or ← / → | Right stick or D-pad left / right |
| Slide | A / D | Left stick or bumpers |
| Fire | Space | A or right trigger |
| Shift, Echo, Slow | F, C, X | B, X, Y |
| Hold map | M | Left trigger or Back |
| Pause or resume | P or Escape | Start |
| Start, advance or resume | Enter | A |
| Retry from pause or results | R | Y |

Hold the view to fire and drag sideways from the press point to steer.
On a touchscreen you can hold Run and Fire with two fingers and tap Shift
with a third. Press each augmentation once. Up and Down select an unlocked
district in the menu. Controller B returns from pause or results. Release
the pad to neutral after connecting. Loss of focus or controller removal
pauses a run. Sound starts off. The scene respects reduced motion.

## Take the long way round

- **Shift** is free. Mint and gold curtains let the matching channel pass.
  Leave the curtain completely before changing back. Pink gates need the
  displayed number of collected prisms.
- **Echo** projects a double for five seconds at a cost of 30 energy.
  Slip away while drones face the echo. **Slow** costs 50 energy and
  puts machines and their sparks at quarter speed for three seconds.
  Energy returns at five per second, up to 100.
- Eyes hold a lane, skates patrol, choirs cast three sparks at a time and
  Crowns fire in pairs. Your pulse reaches 26 m and costs no energy.
  White crosses restore up to 35 HP and vanish on use.
- A clear scores 1,000 times the district number, 300 per prism,
  five per HP, two per energy point and one per unused 20 Hz tick.
  Each machine left intact adds 75. Try a second route to beat your best.

## Continue offline

Open the cartridge via HTTPS or localhost and wait for the offline copy.
Bookmark the direct game URL. Reopen it with the same browser profile.
The cabinet needs a connection. Clearing site data removes local files,
bests and unlocks. With storage blocked, records last for the session.
Leaving mid-run returns you to a briefing on your next visit.

## Reproduce

From the Games2 root with Node, Bun and the repository's Chromium test setup,
run the following. Playwright is a development tool. No network service or
runtime package is required by the simulation.

```sh
node cyber-fps/scripts/build.mjs
node cyber-fps/scripts/verify.mjs
node --test --experimental-test-isolation=none tests/prism-*.test.mjs
bun test tests/prism-*.test.mjs tests/campaigns.test.mjs
node cyber-fps/scripts/stability.mjs
bun cyber-fps/scripts/stability.mjs
for mode in lifecycle campaign touch pad devices
do
  node cyber-fps/scripts/flight.mjs "$mode" || exit 1
done
node cyber-fps/scripts/recovery.mjs
node cyber-fps/scripts/renderer.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory cyber-fps/dist
```

Open [localhost](http://127.0.0.1:8080/) for standalone play.
The Games2 link goes to the parent directory when served inside the cabinet.

[Qualification](docs/QUALIFICATION.md) · [Provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Engineering policy](AGENTS.md)
