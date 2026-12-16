# Entry Protocol · The Lantern Trials

It’s closing night at the Lantern School. The holographic puppets won’t
stop singing. Take your lantern and two clockwork stagehands through
ten first-person rehearsals. Save a film of every quiet scene before
your focus or the clock runs out.

## House Lights

1. Send **Pip** and **Lune** to their marks. Walk to the white seal in the
   centre while they travel. Each assistant reports when ready.
2. Face the first Imp and match its star with **Cast**. With Pip in place
   one cast is enough. Stay on the seal for one uninterrupted second with
   both helpers posted. The curtain opens when the film is complete.
3. Call both helpers to the new marks. Walk through the curtain. **Swap**
   to Moon and match the second Imp. Record from the next seal and
   walk to the green exit.

Hold Map to see the whole stage. Time keeps running. Open Guide to pause
and read the instructions. Later stages turn corners and move the seal off
centre. The two Maestros on the last stage each want three alternating casts
when the crew is ready.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Walk, slide | W/S or ↑/↓, A/D | Left stick, D-pad up/down, bumpers |
| Turn | Q/E or ←/→ | Right stick or D-pad left/right |
| Cast, swap | Space, C | A or right trigger, X |
| Send or recall Pip, Lune | F, X | B, Y |
| Hold map | M | Back or left trigger |
| Pause or resume | P or Escape | Start |
| Choose trial, enter or continue | ↑/↓, Enter | D-pad up/down, A |
| Retry while paused or after results | R | Y |

Touch or click the labelled controls. Press the view to cast and drag
sideways to turn. Touch buttons work together. To turn without casting
use the turn buttons. Release controls after reconnecting a controller.
Focus loss pauses a trial. Sound starts off. The game respects reduced motion.

## Read the stage

- Follow the **symbol** above each puppet. Imps need two points of light,
  circling Whirls and alternating Duets need four, and Maestros need six.
  Maestros only accept light when both marks are occupied. As with Duets,
  check the new symbol after each match. Holding Cast repeats four times
  per second.
- **Posted** Pip doubles Star light and Lune doubles Moon light. Each
  halves the noise from matching voices, rounded up. The entire active
  chorus drains focus periodically. The next room waits for its curtain.
- **Recall** a helper with its own order. Each nearby follower can restore
  one focus per second. Interrupting a recording resets that seal’s progress.
  Completed films stay saved through the trial.
- A cast into space costs two focus. A rejected cast costs five. Each
  settled puppet gives back six and each film returns twenty, up to 100.
- **Gold** means no misses. Silver allows as many misses as there are
  rooms. Any other win earns Bronze. Earn 1,000 times the trial number,
  500 per film, 150 per voice, six per remaining focus and one per unused
  tick at 20 Hz. A 500-point bonus drops by 50 per miss down to zero.
  The debrief shows your order, film and cast counts.

## Offline rehearsals

Install on HTTPS or localhost. Wait for the offline status, then bookmark
the direct game URL. Reopen it in the same browser profile. The cabinet
needs a connection. Stage unlocks and bests save after each win. Leaving
during a trial takes you back to a briefing. Clearing site data removes
offline files and records. If storage is blocked, progress lasts for the
current session.

## Reproduce

From the Games2 root with Node, Bun and the repository's Chromium test setup,
run the following. Playwright is a development tool. No network service or
runtime package is required by the simulation.

```sh
node tacticalresponse/scripts/build.mjs
node tacticalresponse/scripts/verify.mjs
node --test --experimental-test-isolation=none tests/entry-*.test.mjs
bun test tests/entry-*.test.mjs tests/campaigns.test.mjs
node tacticalresponse/scripts/stability.mjs
bun tacticalresponse/scripts/stability.mjs
for mode in lifecycle campaign touch pad devices
do
  node tacticalresponse/scripts/flight.mjs "$mode" || exit 1
done
node tacticalresponse/scripts/recovery.mjs
node tacticalresponse/scripts/renderer.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory tacticalresponse/dist
```

Open [localhost](http://127.0.0.1:8080/) for standalone play.
The Games2 link goes to the parent directory when served inside the cabinet.

[Qualification](docs/QUALIFICATION.md) · [Provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Engineering policy](AGENTS.md)
