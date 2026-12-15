# Apex Vista · Meridian Grand Tour

Take the Kestrel out of the garage at Azure Strand. Three rivals have a head start. Catch one on the straight, stay close enough to pick up a slipstream and move out before the headland. An early lift can save more time than a late pass on the shoulder.

[Play from the cabinet](https://qsolkcb.github.io/Games2/) · [Implementation evidence](docs/QUALIFICATION.md) · [Source and licence record](PROVENANCE.md) · [Roadmap](ROADMAP.md)

![The Kestrel heads into the first right at Azure Strand](docs/vista-keyboard-series-0.jpg)

## Race for points

Finish two laps in the top three within two minutes to unlock the next circuit. Each league awards **10, 7 or 5** for your best podium on each circuit. Win a title with five podiums and at least **34 points** in that league. Return to any unlocked event to improve your score.

| Coastal League | What to watch | Highland League | What to watch |
| --- | --- | --- | --- |
| Azure Strand | Passing room by the bay | Silver Pass | Frost and a tightening tunnel bend |
| Heather Run | Linked moorland curves | Mosaic Bay | Two fast causeways |
| Copper Mesa | Canyon tunnel exit | Ember Ridge | Blind climb and lava tube |
| Lumen Port | Braking point after the docks | Rainlight | Wet asphalt and reduced grip |
| Verdant Steps | Hidden valley bend | Crown Divide | Consecutive turns over the summit |

The **Kestrel** balances power and grip. The **Sable** turns quickly and brakes hard. The **Northstar** is fastest in clear air but needs a longer run into a bend. The electric **Axiom** launches quickly and gets back to speed after a slide.

The arrow gives a suggested speed in km/h for the road 42 metres ahead. Watch for the next bend beyond it. The map marks you in orange and the other cars in turquoise. Draft within 4–39 metres behind a moving rival on the same line. A collision breaks the tow. Easing off or braking helps the tyres recover after a skid.

## Race your ghost

Choose **Time trial** in the garage. Beat the displayed par across both laps. A finish inside the two-minute limit can set a personal best even if it misses par. Your fastest drive on that circuit returns as a non-contact ghost. Compare six sector times against it. Negative differences mean you are ahead. Trials leave unlocks and championship points alone.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Choose circuit or car | Use the selector, then left or right for the car | D-pad up or down for circuit, left or right for car |
| Start or confirm | Enter | A |
| Time trial | T | X |
| Throttle | Up or W | Right trigger or A |
| Steer | Left and right or A and D | Left stick or D-pad |
| Brake | Down, S or Space | Left trigger or B |
| Chase or hood camera | C | Either shoulder |
| Pause or resume | P or Escape | Start |
| Retry | R | Y |
| Garage from pause or results | Choose Garage or Return | B |

Tap to select a car, switch cameras or open the **?** guide. Hold the touch controls with two fingers to steer while accelerating or braking. Use **♫** to enable the score, motor and tyre sounds. Release the controller after confirming, pausing or reconnecting, then press again. Losing focus or disconnecting a controller pauses a live race.

## Keep playing offline

Open the game once over HTTPS or localhost, wait for **Offline ready** and bookmark the game URL. Reopen it in the same browser profile. The cartridge has its own worker and cache. A first visit to the cabinet needs a connection. Browser storage keeps Tour progress, best finishes and one input recording per course. When storage fails the game marks temporary progress **session only**. Keep that tab open. Clearing site data can remove progress and the offline installation.

Build from the Games2 root with Node 22.18 or a compatible version.

```sh
node need4speed2/scripts/verify.mjs --source
node need4speed2/scripts/build.mjs
node need4speed2/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open [the local race](http://127.0.0.1:8000/Games2/need4speed2/). Serve over HTTP on localhost for module loading and offline installation. The self-contained standalone build is in `need4speed2/dist/`.

NEED4SPEED2-001 is an implementation preview. The [development process](../docs/DEVELOPMENT_PROCESS.md) reserves feel, physical device trials and accessibility review for separate polish and owner release gates.
