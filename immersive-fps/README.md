# Chime Deep

Your sister Mira went down to work at a listening station. Now the company
sells the voices of the night shift. Descend ten industrial decks to bring
them home.

![Inside the listening station](docs/chime-keyboard-9-work.jpg)

Chime Deep is a first-person puzzle shooter. **The machines move on your
beat.** Take as long as you like to read the chart. Each step, turn, pulse,
wait or successful interaction advances the station once. The implementation
preview includes a complete single-player campaign.

## First dive

1. Choose **Dive in**. Pulse twice to silence the mite directly ahead.
2. Check **Map**. The arrow points east. Slide left twice to move north.
   Walk forward twice to stand on A. Use it twice to raise its pitch to 2.
3. Return to the central hall. Cross the open seal and walk over the chime.
   Stand on **X** and Use the lift. The personal log in the south passage is optional.

Unlock the next deck by matching the chord and carrying all its chimes to
the lift. Finish by the displayed beat limit with hull remaining. The lift
itself spends one beat. A failed run leaves your unlocked decks and previous
bests intact. Restart is available from pause and results.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Step forward or back | W / S or ↑ / ↓ | D-pad or left stick up / down |
| Turn a quarter | A / D or ← / → | D-pad or left stick left / right |
| Slide without turning | Q / E | Bumpers |
| Pulse ahead | Space or X | X or right trigger |
| Operate a dial, valve or lift underfoot | F | A |
| View the chart | M | Left trigger |
| Mend / Surge / Wait | C / B / T | B / Y / Back |
| Pause or resume | P or Escape | Start |
| Start or advance / retry | Enter / R | A / Y |

Tap the labelled buttons for orders or tap the scene to pulse. Press once per
order. Use Up and Down in menus to select an unlocked deck. Controller B
returns to the list from pause or results. Sound is optional. The scene
respects reduced motion. Focus loss and controller removal pause play.
Release all controls before using a newly connected pad.

## Read the station

- **ABC** are the dials in chord order. A link such as **A→AB** raises
  A and B together, cycling 0, 1, 2, 0. The first exact match opens every D
  seal permanently. K unlocks tram doors L. Brighter floor tiles mark visits.
- **Mites, bells, choirs and wardens** count down along open rows and
  columns. Breaking line of sight resets their charge. A visible choir
  accelerates the others. Pulse takes one segment off the first machine
  ahead. Surge spends one cell to take four segments off the first machine
  in each open direction.
- **P** supplies a cell. **+** gives a patch to restore up to 40 hull.
  Standing in steam costs 12 hull per beat. Use a valve **V** to vent
  the deck. Pickups disappear on collection.
- **N** holds a worker's personal log. A successful dive scores 1,000
  times the deck number, four per remaining hull point, five per spare
  beat, 30 per silenced machine and 500 for the log.

The opening receiving hall teaches one pitch. The tram exchange and
condensers introduce alternate routes and steam. The middle decks combine
multiple rings with shared lanes. The last three weave the tram and seals
through a larger loop, paired ledgers and a final broadcast lift. Allow a
few minutes per early dive and longer for the later puzzles. The recorded
routes spend 26 to 178 beats apiece. No human completion time was measured.

## Continue offline

Open the game on HTTPS or localhost, wait for the offline status and
bookmark the direct game URL. Return to that URL in the same browser profile.
The cabinet itself needs a connection. Clearing site data removes installed
files and records. The campaign saves unlocks and bests locally. Pause and
choose **Save dive** for one optional bookmark. **Load dive** from a
briefing replays the saved orders up to that beat. Saving over a different
dive asks first. The browser reports storage failures and keeps play available.

## Reproduce

From the Games2 root with Node, Bun and the repository's Chromium test setup,
run the following. Playwright is a development tool. No network service or
runtime package is required by the simulation.

```sh
node immersive-fps/scripts/build.mjs
node immersive-fps/scripts/verify.mjs
node --test --experimental-test-isolation=none tests/chime-*.test.mjs
bun test tests/chime-*.test.mjs tests/campaigns.test.mjs
node immersive-fps/scripts/stability.mjs
bun immersive-fps/scripts/stability.mjs
for mode in lifecycle campaign touch pad devices
do
  node immersive-fps/scripts/flight.mjs "$mode" || exit 1
done
node immersive-fps/scripts/recovery.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory immersive-fps/dist
```

Open [localhost](http://127.0.0.1:8080/) for standalone play.
The Games2 link goes to the parent directory when served inside the cabinet.

[Qualification](docs/QUALIFICATION.md) · [Provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Engineering policy](AGENTS.md)
