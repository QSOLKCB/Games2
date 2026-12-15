# Solstice Wing · The Orchard Fleet

Lark carries the last surviving seeds from the glass gardens. You and two volunteers, Mica and Fenn, have ten crossings to find them a new home. Pick a route through each encounter, protect the ferry and decide who receives the first seedlings.

[Games2 cabinet](https://qsolkcb.github.io/Games2/) · [Implementation evidence](docs/QUALIFICATION.md) · [Source record](PROVENANCE.md) · [Roadmap](ROADMAP.md)

![Solstice Wing follows a sickle in The Long Chord](docs/wing-keyboard-0-3-scramble.jpg)

## First crossing

1. **Launch** starts the clock. Your ship cruises automatically. Drag on the view, use the arrows, or hold **Track** to turn towards the selected contact. A gold arrow points to a contact outside the view.
2. Fire in bursts when the target ring closes in gold. Release **Fire** to cool. At full heat, the system locks until cold. Keep an eye on Lark. **Flare** clears every incoming bolt, including shots headed for the ferry.
3. When the first group falls, two gates open. **Next** switches your tracking target. Hold **Track** to turn, then boost through the gate. The gate you physically cross sets your route. Dawn restores up to 50 hull. Dusk fills your shields.
4. Clear the second group before the crossing closes. Bonuses reward time left, remaining hull, ferry health and surviving wingmates. If you or the ferry fall, or you fly more than 3,800 m from Lark, retry the sortie.

Keep **Cover** to have both wingmates fly with you. Order **Strike** to concentrate on your current target or **Guard** to keep them near Lark. Lost wingmates stay down through the crossing. A fresh sortie starts with both pilots. A carrier's escorts screen it from most damage. Its second phase starts at half hull.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Steer | Arrows | Left stick or D-pad |
| Follow target / fire | T / Space | LT / A |
| Boost / brake | Shift / S | RT / B |
| Cycle target or gate | N | X |
| Cycle wing orders | W | Y |
| Clear incoming bolts | F | RB |
| Swap cockpit and chase views | C | LB |
| Pause or resume | P or Escape | Start |
| Choose unlocked sortie | Up or down at briefing | D-pad up or down |
| Launch, resume or advance | Enter | A |
| Retry from pause or results | R | Y |
| Return to briefing | B | B |

Mouse and touch pilots can drag on the flight view or the star pad. Hold the labelled flight controls for continuous actions. Touch supports multiple contacts. **Guide** pauses play and opens the manual. Enable **Sound** for the original score, engine and cues. Release all controls after a pause or controller connection change.

## Two paths per sortie

| Sortie | Challenge | Dawn | Dusk |
| --- | --- | --- | --- |
| Glass Sunrise | Keep Lark intact | Greenhouse lane | Garden scouts |
| Running Lights | Double convoy speed | Terminator | Freight tunnel |
| Frost Line | Faster cooling and ferry hunters | Sentries | Fuel depots |
| The Long Chord | Carrier screen | Break the blockade | Broadcast decoy |
| Rose Current | Heat builds faster and clears slowly | Heat sink | Survey line |
| Broken Compass | Weaker tracking | Transmitter | Lost patrol |
| Half a Sun | No shield regeneration | Repair tugs | Battery train |
| Orchard Drift | Fast ferry and flankers | Ambush | Far turn |
| Copper Eclipse | Slower flare recharge | Inner arc | Tail of the fleet |
| Turn of the Year | Reinforced carriers | Vale | Orbital commons |

Either route unlocks the next sortie. Each successful route gets its own mark in the log. Replay an unlocked sortie to see the other dispatch. Progress stays in this browser. There is no mid-flight save. **Session only** means progress may disappear when you leave.

## Offline play

Open the game on HTTPS or localhost. Wait for the installation confirmation and bookmark the game itself. Use the same profile to return offline. The cabinet needs a connection. Clearing site data can remove both the installation and progress.

Build from the repository root using Node 22.18 or compatible.

```sh
node wing-squadron/scripts/verify.mjs --source
node wing-squadron/scripts/build.mjs
node wing-squadron/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open [the local flight deck](http://127.0.0.1:8000/Games2/wing-squadron/). The standalone web package lives in `wing-squadron/dist/`. Serve it over HTTP for browser modules and service worker support.

This implementation preview preserves separate polish and owner release gates.
