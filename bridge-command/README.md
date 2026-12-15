# Deepwatch Bridge · The Lumen Sea

A second voice is coming through a damaged buoy. Take command of the rescue ship **Rill**. Match orbits with stranded ferries, bring passengers home and find the ship that left its signal in the tide.

[Cabinet](https://qsolkcb.github.io/Games2/) · [Implementation evidence](docs/QUALIFICATION.md) · [Provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md)

![Rill approaches Sounder as the four duty stations track the rescue](docs/watch-keyboard-9.jpg)

## First watch

1. Select **Take command**. The mint arrow is Rill. The gold ring marks your task, and the brackets show the selected destination.
2. Choose **Course** to follow Minnow. When Science lights up, choose **Tune**. Keep following until the link completes.
3. The next objective is now selected. Choose **Course** again. Use **Pulse** when the drone enters the cyan circle. If you need cover, **Ward** lasts four seconds.
4. Choose **Jump** when you reach Outbound. Check your score and continue to the next briefing.

Tap the chart to select a site, lock a drone or plot a detour in open space. Selecting a site alone keeps your current course. Choose **Objective** to reselect your assigned site. Tracking follows moving contacts continuously. Hold brakes the ship. Shoals slow you down, storms damage the ship and rifts drain charge.

## Run the bridge

Each officer starts with two of eight reactor cells. A station’s **+** takes a cell from the strongest other station. Ties draw in crew order. Every station keeps one cell and can hold four. **Balance** restores the original distribution. Charge powers individual actions and recovers over time.

| Station | Orders and tradeoffs |
| --- | --- |
| Eno · Helm | Power raises speed. Keep pace with moving contacts and allow extra time with passengers aboard. Later rescues need three Helm cells. |
| Mira · Science | Power speeds work. Samples need three cells and release a surge at 50%. Investigate an optional Echo within 165 km to refill charge, earn 450 points and recover a fragment of the story. |
| Kel · Tactical | Power increases Pulse range, impact and repetition rate. A Pulse spends 10 charge and prioritises an in-range lock, then the nearest drone. A Ward spends 24 and also covers a linked ark within 110 km. Barred sites need a clear radius of 195 km. Barred gates need three Tactical cells. |
| Uma · Engineering | Power helps charge, shield recovery and repairs. Repair costs 24 charge. Escort links need three Engineering cells. Keep the ark intact until it clears. |

If a task stalls, restore the requested power, return to range and clear any blockade. Progress resumes automatically. Complete the crossing before time runs out. Losing the ship or a linked ark ends the mission.

## Controls

| Order | Keyboard | Standard controller |
| --- | --- | --- |
| Select sector | Selector or up/down on briefing | D-pad up/down |
| Start or advance | Enter | A |
| Follow or hold | Q / W | A / click left stick |
| Objective or cycle sites | G / N | LB / RB |
| Current task or investigate Echo | E / F | X / LT |
| Pulse or cycle locks | Space / L | RT / Select |
| Ward or repair | D / H | B / Y |
| Add power in crew order | 1, 2, 3, 4 | D-pad up, right, down, left |
| Balance | 0 | Click right stick |
| Pause or resume | P or Escape | Start |
| Back from pause or debrief | B | B |
| Restart | R | Retry from debrief or return to briefing and start again |

Every crew order has a button. Free plotting uses the chart with mouse or touch. Keyboard and controller can reach every objective through site selection. Release controls between screens and after reconnecting. Focus loss and disconnect pause the watch. Use **?** for the manual and **♫** for the score and station sounds.

## Ten crossings

| Sector | Assignment |
| --- | --- |
| First Light | Tune the relay and open the channel |
| A Bell Adrift | Intercept a drifting ferry and transfer its passengers |
| The Salt Front | Time two samples through a storm |
| Lantern Convoy | Protect a moving ark during launch |
| Glass Toll | Clear a guarded crossing |
| Two Empty Chairs | Rescue two groups on opposite orbits and revisit the same clinic |
| Low Battery | Route around the energy sink and restore the pump network |
| Blue Silence | Sample two resonators, including one under guard |
| The Last Ferry | Cover two independent escorts before clearing their exit |
| Sounder Returns | Recover a crew, decode a signal and bring the station through |

Complete a watch to keep your best score and any discovery, even when another route was faster. Each completed task earns 200 points, each disabled drone 80. Remaining hull and time add a crossing bonus. One watch allows 135 to 180 seconds. There is no mid-watch save.

## Offline installation

Open the cartridge on HTTPS or localhost. Wait for **Offline ready**, then bookmark the game itself. Use the same browser profile to return offline. The cabinet needs a connection. Clearing site data can remove the installation and records. Keep the tab open if you see **session only**.

Build with Node 22.18 or compatible from the Games2 root.

```sh
node bridge-command/scripts/verify.mjs --source
node bridge-command/scripts/build.mjs
node bridge-command/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Visit [the local bridge](http://127.0.0.1:8000/Games2/bridge-command/). The standalone web package is in `bridge-command/dist/`. Use a local web server for modules and service worker support.

BRIDGE_COMMAND-001 is an implementation preview. Dedicated polish and owner release review are separate [gates](../docs/DEVELOPMENT_PROCESS.md).
