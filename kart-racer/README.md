# Circuit Critters · The Ribbon Rally

Pick Pip, Mallow, Brin, Quill, Taffy or Bay and take the start line with five rivals. Race through the orchards, across Glacier Bells and into the night at Glowcap Grove. The last stop is Starlight Summit.

![Pip takes a bend at Glacier Bells](docs/kart-keyboard-tour-6.jpg)

**Start with Clover Common.** Press Race now or Enter. Your kart accelerates by itself. Steer right as the road bends, straighten out, then aim for the next mint strip. Finish two laps in the top three within two minutes to open the next track.

## Controls

| Action | Keys | Standard pad | Touch or mouse |
| --- | --- | --- | --- |
| Select unlocked track | Focus track menu, then ↑ ↓ | D-pad up / down | Track menu |
| Pick a driver | Left / Right | D-pad left / right | Portrait |
| Start, resume or continue | Enter | A or Start | Labelled buttons |
| Steer | ← → or A D | Left stick or D-pad | ◀ ▶ |
| Brake | ↓ or S | B or left trigger | Brake |
| Charge a drift | Space or left Shift | A | Drift |
| Use the held item | X | X | Item |
| Start a championship from the grid | C | X | Cup button |
| Pause | P or Esc | Start | Pause |
| Restart current heat | R | Y | Restart race in the pits |
| Leave the event | Pause, then choose Leave event | B while paused or on results | Leave event or Back to grid |

The question mark opens the guide. The music button starts the score and engine sound. Losing focus or disconnecting a controller pauses the race. Release controls before resuming. Touch supports simultaneous steering and drifting. Use the track menu to revisit unlocked races.

## Getting faster

- Stay inside the striped curbs. Mud slows the kart. A nudge can push you onto a shoulder. Steer back onto the road to recover.
- Hold Drift and steer into a bend at speed. When the meter says **Release!**, let go for a burst. Longer charges last longer. Braking or leaving the road drops the charge.
- A box fills one empty slot. Every racer gets a chance at every box on both laps. Nectar boosts for a second and a half. Bubble protects against contact for up to six seconds and pops on the first gust or mud hit. Breeze slows the next racer ahead within 95 m. A clear road gives you a tailwind instead.

## The Tour and the cups

| Orchard Cup | Lantern Cup |
| --- | --- |
| 1 · Clover Common teaches wide bends | 6 · Maple Mill puts speed strips on the outside |
| 2 · Apricot Quay introduces mud on the pier | 7 · Glacier Bells links short switchbacks |
| 3 · Honeycomb Hill rewards a long drift | 8 · Cactus Carnival offers split strips |
| 4 · Lily Lagoon alternates banks around mud | 9 · Glowcap Grove tests early turns around the middle lane |
| 5 · Kiteworks combines tight turns with short straights | 10 · Starlight Summit ends with linked hairpins |

Select a track in the first five to enter Orchard. Clear the first five Tour races and select a later track for Lantern. A cup always starts at its first heat. The six places earn **10, 7, 5, 3, 2 and 1** points. Rivals still racing when you finish are ordered by distance. Time out and you rank last. Retrying replaces the current heat. Highest total after five wins, including tied leaders.

Only Tour clears persist in this browser. A cup is a separate, single-session event. If storage is unavailable the Tour also lasts for the session. Opening the cabinet campaign link continues at the next unlocked briefing.

## Run locally

From the Games2 root with Node 22 or newer, run the following commands.

```sh
node kart-racer/scripts/build.mjs
node kart-racer/scripts/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory kart-racer/dist
```

Open [the local race](http://127.0.0.1:8080/) and wait for **Offline ready** before disconnecting. Use the same origin and path on return. A secure origin or loopback enables installation. The standalone package contains its modules, art, music, licence and notices. The cabinet link is for the assembled site.

[Implementation roadmap](ROADMAP.md) · [Source audit](PROVENANCE.md) · [Qualification](docs/QUALIFICATION.md) · [Agent rules](AGENTS.md)
