# Cipher Atlas · The Missing Hour

At midnight every clock in Vela jumped straight to one. The city bell
never rang. Its brass tongue has gone missing, and the night porter is
sure he saw the courier who took it.

Ride the night trams, check the witness's story and put the events in
order. Each case has one courier and one timeline that fit all the records.

## Your first stop

Start **The Silent Bell** at Dial House. Search the station to recover a
service stub and a camera reading. Open **Notes** and look for two
different kinds of evidence. One describes the courier. The other helps
you put events in order.

Take the direct tram to Echo Hall. Search there, then check the porter's
tip before leaving. Compare the result with what the porter remembered.
A witness can be quite sure of a detail and still be mistaken.

![The night lines of Vela](docs/cipher-brief.jpg)

## Controls

Click or tap the other end of a line, or use the list of direct trains.
On the timeline, choose each event once and select it again to remove it.
Use **Rule out** to cross a courier off your list. Switch back to choose
a courier for your report.

| Action | Keyboard | Standard pad |
| --- | --- | --- |
| Navigate | Arrows | Stick or D-pad |
| Travel, choose, pin or file | Enter | A |
| Investigate, cross out, undo a pin or check a theory | X | X |
| Check a witness tip | C | RB |
| Notes | 2 | LB |
| Couriers | 3 | RT |
| Timeline | 4 | LT |
| Report | 5 | View |
| Return to the map | 1 or Escape | B |
| Pause or resume | P | Start |
| Restart this case | R | Y |

Use the buttons or Tab to open the guide, select a case and enable sound.
The game starts muted. Losing focus or disconnecting the pad pauses play.
Release all controls before resuming with a pad.

## Plan the journey

The mint station label shows where you are. A tick records a visit. Gold files mark available records. The pink diamond marks the place to check the tip.
Searching a stop is a separate action. You can ride either way along a
rail line. Each trip covers one link, and the number on the line is the
fare in hours. Routes and fares change between cases.

| Action | Hours |
| --- | ---: |
| Ride to a connected station | Fare on the line |
| Search an available record | 1 |
| Check the tip after searching its station | 1 |
| Review a proposed report for a conflict | 1 |
| Read, arrange evidence or file the final report | 0 |

You have time to think. The clock only changes when you take an action
that costs hours. Some records require a clue from another station first.
A useful detour can be cheaper than two trips over the same express line.
Keep one hour for each outstanding search and one for the tip check.

If you run out of affordable actions with evidence still missing, the
last tram leaves and the case closes. If the last search or check uses
your last hour, you can still file a complete report.

## Read the evidence

The eight couriers have different combinations of **shell colour**,
**antenna count** and **lens shape**. Compare each observation with the
portraits in the line-up. Later sensors describe two features together.

- **Exactly one** of an amber shell and a square lens allows amber with
  a round lens, or mint with a square lens.
- **Both or neither** allows amber with a square lens, or mint with a
  round lens.

Each observation rules out half the remaining couriers. Check the tip to
obtain the third observation. Pick the courier who fits all three.

## Reconstruct the timeline

Arrange the events in the order they happened. Your tram route can visit
the sites in a different order. Start with any known first or last event,
then keep events described as **immediately after** together. A clue that
says **before** leaves room for other events in between.

A gap counts the intervening events. For example, if exactly two events
fall between a departure and an arrival, placing the departure first puts
the arrival fourth. A gap by itself also allows the reverse order.

Once you have every record and a checked tip, submit one courier and every
event exactly once. A review can flag a conflict while you still have an
hour to spare. Filing is final. A wrong courier or an impossible sequence
loses the case. Restart to try another route or rethink an inference.

## The ten cases

| Case | Starting station | Records | Hours |
| --- | --- | ---: | ---: |
| The Silent Bell | Dial House | 4 | 14 |
| Dew on Loan | Rain Garden | 4 | 13 |
| The Unlisted Passenger | Kite Quay | 5 | 17 |
| Borrowed Applause | Echo Hall | 5 | 17 |
| The Mirror Tax | Glass Yard | 5 | 18 |
| Room Zero | Sky Archive | 6 | 18 |
| A Fare in Reverse | Dial House | 6 | 21 |
| The Second Sunrise | Echo Hall | 6 | 18 |
| Paper City | Sky Archive | 6 | 21 |
| The Missing Hour | Rain Garden | 6 | 22 |

A solved case unlocks the next one. This browser remembers the number
of cases you have cleared when storage is available. If storage is
blocked or full, new clears last for the current session. Reloading
discards an unfinished investigation.

## Run locally

From the Games2 repository root with Node 22, run

```sh
node future-detective/scripts/verify.mjs --source
node future-detective/scripts/build.mjs
node future-detective/scripts/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory future-detective/dist
```

Open [the local game](http://127.0.0.1:8080/) and wait for **Offline ready**.
Reopen the same address in the same browser to play offline. To play the
hosted game offline, bookmark the direct cartridge page after installation.
The cabinet itself requires a connection.

[Qualification](docs/QUALIFICATION.md) · [Source record](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Engineering policy](AGENTS.md)
