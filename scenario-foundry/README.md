# Scenario Foundry · The Tide Press

A flood has erased the harbour atlas. Hare, Squid and Bear have one travelling
press, a dwindling supply of paper and ten charts to print before the last
post leaves. Ink moths have found the paper too.

**Play chart** starts the campaign. To take your first turn, send Hare three
tiles right to the gold seal at E4. Pick a teal dot for Squid or stamp on the
spot. **End round** gives the moths their turn. You have time to think. The
clock only advances when you give an order.

![The flooded post and its four parcels](docs/foundry-atlas.jpg)

## Work the press

Each printer moves and stamps once per round. Teal dots show legal destinations.
Hover or steer for a preview. You can pass through a teammate and end on your
own square. Pools and plum ink cost two steps. Press machinery blocks travel
and ink. Land on a key to open every gate.

| Printer | Steps | Pips | Impression |
| --- | ---: | ---: | --- |
| Hare | 4 | 2 | Short cross around the landing square |
| Squid | 2 | 3 | Straight lines up to three squares in each direction |
| Bear | 2 | 4 | A square three tiles wide, reaching around a single corner. Ignores pools |

Splash a moth to stun it for the coming moth turn. Two stamps in the same
round remove it. Moths move towards printers and guard plates, stain the
tiles they cross and take a pip from an adjacent printer. **Danger** shows
possible reach, including the next event. The stripes can cover more ground
than the moths actually visit.

- **Seal trail** rewards landing on each gold seal. Passing over one or splashing it from a distance leaves the seal open.
- **Colour guard** needs a teal majority after the moths move. The required holds can be in different rounds.
- **Special delivery** needs one courier per parcel in transit. Land on a parcel, then on the striped post. Move off the post to let the next courier through. Another printer can retrieve a fallen teammate’s parcel.

Tailwind lets moths move up to two tiles. Capturing a guard seal ends the move.
High tide costs a pip for Hare
or Squid in a pool. A new brood can refill empty nests up to the original
moth count. Paint the egg symbols teal to block hatching. The job ends when
you meet the objective, lose the last printer, run out of rounds or can no
longer reach the guard quota. Restart gives you a fresh chart.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Steer | Arrows | D-pad or left stick |
| Play, continue, resume, confirm | Enter | A |
| Select next printer | Q | B |
| Select Hare, Squid or Bear | 1, 2, 3 | Cycle with B |
| Toggle danger | D | Left bumper |
| End round | E | X |
| Pause or resume | P | Start |
| Restart | R | Y |

Use the buttons and board directly with mouse or touch. Tab reaches page
controls. Release all pad controls after reconnecting. Sound is opt-in.
The campaign saves completed charts in this browser, independently of the
workshop. Blocked storage allows session play. Leaving a match loses that
match's unfinished moves.

## Make a scenario

Open **Make a scenario** from a briefing. Choose a template and **Copy chart**.
Select rules and an event interval. Choose a tool, then tap tiles or move the
cursor with the arrows and press Enter. Paper erases. A unique printer or post
moves to the new tile. Undo remembers 64 tile edits. Use the guard quota
only for Colour guard. Try a delivery plate by copying The Lost Letters.

**Playtest** uses the same rules as the campaign. A successful test marks
the last cleared design for this session. Custom wins give no campaign
credit. Validation checks the format, objective pieces and connected ground.
Tight deadlines or hostile layouts can still make an authored puzzle impossible.

**Save plate** replaces one local slot. Copying, loading or importing replaces
the current draft. Export text first to keep a backup. **Share offline** lets you
copy a versioned JSON plate into another browser. No files, scripts or remote
assets are loaded from a design. See the [format checks](src/format.js).

## Run locally

From the repository root with Node 22, run

```sh
node scenario-foundry/scripts/verify.mjs --source
node scenario-foundry/scripts/build.mjs
node scenario-foundry/scripts/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory scenario-foundry/dist
```

Open [the local game](http://127.0.0.1:8080/) and wait for **Offline ready**.
Reopen the same address for offline play. When playing from the cabinet, keep
the direct game URL. Cabinet navigation itself requires a connection.

[Qualification](docs/QUALIFICATION.md) · [Source record](PROVENANCE.md) ·
[Implementation and deferred polish](ROADMAP.md) · [Engineering policy](AGENTS.md)
