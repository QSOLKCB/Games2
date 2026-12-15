# Worldlines · The Meridian Compact

The Wind League has one port, six units and a seat at the council. Ten
charters stand between you and the Meridian Compact. Sometimes a market
on a quiet island is worth more than a capital. Sometimes you need the
capital before the next storm cuts the ferry route.

Choose **Play chart** to start at Mistral. Pick Oriel, the province directly
east. Send five units and leave one at home. The preview gives Wind 54
winning rolls out of 64. Confirm the move, then try **Recruit +2** at
your new frontier. Take your time. Rivals wait until you choose **End round**.

![Wind previews the odds at Oriel](docs/worldlines-preview.jpg)

## Give an order

Tap a province or click it. A second tap on the destination commits the
preview. You can also use the labelled controls. To check the most recent
rival moves, expand **Ledger** below the map. The green figures after your
reserves show expected income from your current holdings.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move the cursor | Arrows | D-pad or left stick |
| Select, confirm, advance or resume | Enter | A |
| Cancel a preview | Escape | B |
| Send fewer or more | − or + | Click left or right stick |
| Cycle Wind provinces | N | RT |
| Transfer | T | View |
| Recruit, fortify, build market | Q, F, M | LB, LT, RB |
| Buy or sell grain | B, S | Hold View and press A or X |
| Sign with Ember, Iris or Sun | 1, 2, 3 | Hold View and press LB, RB or LT |
| End round | E | X |
| Pause or resume | P | Start |
| Restart | R | Y |

Use the on-screen controls or Tab for setup, sound and the guide. Sound
starts muted. Opening the guide, leaving the page or losing a connected
pad pauses play. Release all pad controls before resuming.

## Read the chart

Wind flies turquoise banners. Ember, Iris and Sun fly red, violet and gold.
A pale banner marks an independent province. The number on a banner counts
units. Crowns mark capitals and stars mark survey sites.

Pick one of your provinces, then a neighbour across a shared border or
a dotted sea lane. Preview the result and use **−** or **+** to change how
many units to send. Cancel a preview freely. Use **Transfer** to reinforce
a friendly neighbour. Leave at least one unit behind and keep each province
at 12 units or fewer.

A red ferry route closes for one round. You cannot cross it, count support
across it or use it to connect provinces. On Selkie Reach, a second land
route can keep the league together when the monsoon arrives.

## Spend three orders

Every league starts with eight gold and seven grain. Each row below costs
one order. Ending a round gives up your unused orders. Rivals take their
turns in sequence, then every surviving league collects income.

| Order | Cost | Result |
| --- | --- | --- |
| Recruit | 3 gold and 2 grain | Add two units to the selected province |
| Market | 5 gold | Collect two extra gold each round |
| Fort | 4 gold and 1 grain | Add two to the local guard |
| Buy | 3 gold | Receive four grain |
| Sell | 4 grain | Receive two gold |
| Transfer | No goods | Move units to a friendly neighbour |
| Contest | 1 grain | Try to claim an independent or rival province |
| Trade pact | Rival's quote | Secure two rounds of peace and trade |

A province has room for one building. A market or fort stays with the
province when it changes hands. Each league receives one gold and one grain
per round, plus one of each per capital. Ports add one gold. Plains and
groves add one grain. Each reserve holds 99. Surplus income goes to waste,
and the council refuses trades that would overflow a reserve.

## Weigh a contest

Each side rolls from 1 to 8. Add your roll to the number you send. Each
other friendly neighbour of the destination adds one support, up to two.
The guard adds its roll to the units already there, plus one for a ridge,
one for a capital and two for a fort. **The guard wins a tie.** The preview
counts all 64 pairs of rolls before you commit.

- **Win** and your units occupy the province. You lose one unit for every
  three defenders, always keeping at least one. The old garrison is gone.
- **Lose** and half the units you sent return home, rounded down. The
  defenders lose one for every three you sent and always keep at least one.

## Negotiate a pact

Choose a league under **Trade pacts** to pay its quote directly. A larger
league pays more to a smaller one. Neither partner can contest the other's
land this round or next. Both earn two extra gold at each round close.
The pact then expires. Wait one round to renew it. A border clash closes
talks for the rest of that round and the next, even if the guard holds.

In guild races each port earns one seal at round close. Markets and active
pacts earn two seals apiece. Check the standings before you sign. The league
closest to winning may need those same two seals.

## Win the charter

| Chart | Objective | Round limit |
| --- | --- | ---: |
| Saltwind Sound | Control five provinces | 9 |
| The Three Straits | Control four ports | 11 |
| Ochre Basin | Earn 24 guild seals | 12 |
| The Needle | Hold all three survey sites | 13 |
| The Western Court | Hold two capitals | 14 |
| Selkie Reach | Connect seven provinces to your home capital | 15 |
| Lantern Senate | Earn 42 guild seals | 16 |
| The Eighth Tide | Control six ports | 17 |
| Pillar of Glass | Hold all four survey sites | 18 |
| The Meridian Compact | Hold three capitals | 20 |

Guild and connection charters require an outright lead at round close.
A tie carries over if time remains. Your home capital counts towards a
connected chain. Losing it breaks the chain. Other charters settle as soon
as a league meets the objective.

You can also win by taking the last province of the last rival. You lose
if Wind loses its final province, a rival wins the charter or time runs out.

## Try a skirmish

Choose **Set up a skirmish** to practise any chart. Pick a seed from 1 to
4,294,967,295. The same chart, rival style, seed and sequence of orders
reproduce the same contest rolls.

**Calm** rivals spend up to two orders each round. **Normal** rivals can
spend three. **Bold** rivals can also spend three and take greater risks.
Skirmishes leave your campaign progress alone. Campaign clears stay in this
browser when storage is available. Restarting a chart discards the current
match and restores the opening position.

## Run locally

From the repository root with Node 22, run

```sh
node worldconquest/scripts/verify.mjs --source
node worldconquest/scripts/build.mjs
node worldconquest/scripts/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory worldconquest/dist
```

Open [the local game](http://127.0.0.1:8080/) and wait for **Offline ready**.
Reopen the same address to play offline. From the cabinet, bookmark the
direct game URL. Browsing the cabinet requires a connection.

[Qualification](docs/QUALIFICATION.md) · [Source record](PROVENANCE.md) ·
[Implementation and deferred polish](ROADMAP.md) · [Engineering policy](AGENTS.md)
