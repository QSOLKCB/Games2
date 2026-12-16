# Rift Blast · The Ash Crown

An eclipse has caught the sun over a coast of burning fortresses. Break
the Crown’s hold across ten first-person keeps, from Coal Gate to the
caldera. The shortest routes cut through lava. The richest ones lead
behind the walls.

## First key

Hold **Cast** while facing the horned Idol straight ahead. Step onto the
gold key it leaves behind. Hold **Map** to spot the next gold diamond.
A gold square is a dropped key. Follow the passages and collect every key
to open the green rift. If a spirit passes through you, turn or slide away
to bring it back into view.

Find a glowing fracture and cast at it from within five floor cells. Each
keep has two hidden vaults. A relic inside restores all health and mana.
You can finish every keep without entering either vault.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Walk and slide | W/S or ↑/↓, A/D | Left stick, D-pad up/down, bumpers |
| Turn | Q/E or ←/→ | Right stick or D-pad left/right |
| Cast, swap spells | Space, C | A or right trigger, X |
| Dash | F | B |
| Hold the map | M | Back or left trigger |
| Pause or resume | P or Escape | Start |
| Select a keep, enter or continue | ↑/↓, Enter | D-pad up/down, A |
| Retry from pause or results | R | Y |

Touch or click the labelled controls. Press the view to cast, then drag
sideways to steer. Use the turn buttons to look without casting. Touch
buttons work together. The map leaves time running. Guide pauses the game.
Return the controller to neutral after reconnecting. Losing focus pauses
a run. Sound is opt-in and the game respects reduced motion.

## Three spells

| Spell | Mana | Effect |
| --- | ---: | --- |
| Shard | 0 | Four casts per second. Each deals two points and passes through a row of spirits. |
| Briar | 20 | A broad fan deals six to each spirit in reach. |
| Winter | 35 | Eight points to the first spirit and three to others near the burst. Weaker survivors freeze for two seconds. |

Swap cycles in that order. If mana runs low your next cast switches back
to Shard. Mana recovers over time. Blue wells fill it. Red hearts restore
35 health and keys restore 25 health and 40 mana. A few supplies sit on
hot stone. **Dash** doubles movement and prevents damage for a quarter
second. It recharges in two seconds.

Hounds follow you through corridors. Circling Wisps and stationary Idols
cast red orbs. Titans shed two shells, each in a ring of orbs, and speed
up as their health drops. You only need the Idols’ and Titans’ keys.

## Score and progress

Win before the eclipse closes the rift. Health reaching zero ends the run
immediately. Defeat spirits less than three seconds apart to chain them.
Each clear scores 1,000 times the keep number, 500 per key, 120 per defeat,
1,000 per relic, 100 times the best chain, five per health point and one
per unused tick at 20 Hz.

## Offline play

Install on HTTPS or localhost. Wait for the offline status, then bookmark
the direct game URL. Reopen it in the same browser profile. The cabinet
needs a connection. Stage unlocks and bests save after each win. Leaving
during a run takes you back to a briefing. Clearing site data removes
offline files and records. If storage is blocked, progress lasts for the
current session.

## Reproduce

From the Games2 root with Node, Bun and the repository's Chromium test setup,
run the following. Playwright is a development tool. No network service or
runtime package is required by the simulation.

```sh
node boomer/scripts/build.mjs
node boomer/scripts/verify.mjs
node --test --experimental-test-isolation=none tests/rift-*.test.mjs
bun test tests/rift-*.test.mjs tests/campaigns.test.mjs
node boomer/scripts/stability.mjs
bun boomer/scripts/stability.mjs
for mode in lifecycle campaign touch pad devices
do
  node boomer/scripts/flight.mjs "$mode" || exit 1
done
node boomer/scripts/recovery.mjs
node boomer/scripts/renderer.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory boomer/dist
```

Open [localhost](http://127.0.0.1:8080/) for standalone play.
The Games2 link goes to the parent directory when served inside the cabinet.

[Qualification](docs/QUALIFICATION.md) · [Provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Engineering policy](AGENTS.md)
