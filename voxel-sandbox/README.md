# Forge Frontier · Sunworks

Guide a ceramic forge drone around ten floating islands. Cut through the rock, turn ore into conducting blocks and light up the islands one by one. Or choose **New world** to sculpt an island of your own with unlimited materials.

[Playable preview](https://qsolkcb.github.io/Games2/voxel-sandbox/) after the implementation merges and Pages updates. The [cabinet](../README.md) also tracks your cleared charts. No account or runtime installation is required.

![Crown of Day cutaway](docs/forge-keyboard-9-work.jpg)

## Your first circuit

Start **Honey Wharf**. The drone starts on amber. **Dig**, then **Craft**. Your one piece of amber becomes two brass blocks. Choose **Plan** to find a missing plate and **Build** to place it. Repeat Plan and Build for the other plate. The receiver turns gold.

The next nine charts introduce buried sockets, a vertical lift, branching terraces, gaps without a prescribed material and circuits spanning six levels. Sun icons mark the source. Cyan diamonds mark unpowered receivers. Connect every receiver and fit each outlined socket. Power passes through shared faces, including the top and bottom. Diagonals leave a gap. All four forged materials conduct.

| Craft two | Ingredients used | Plan symbol |
| --- | --- | --- |
| Brass | Amber | Diamond |
| Prism | Tide and shale | Triangle |
| Coil | Amber and tide | Stripes |
| Flare | Rose, amber and tide | Star |

**Plan** picks a socket and selects its recipe. A red outline means something occupies it. Dig out the existing block first. **Scan** finds the nearest missing ingredient. Dig, scan again if needed, craft, then use Plan to return. A misplaced block can be recovered intact. In later charts, check for missing links even when all the sockets match. Fill gaps yourself using any spare conductor.

Each successful excavation, placement and batch costs one charge. A win on the final charge counts. Otherwise running out ends the attempt. Retry starts a fresh copy of the chart. Time and surveying cost nothing. You earn 1,000 per chart number plus 75 per unused charge. Allow several minutes per puzzle as a design estimate. The first chart is a short introduction.

## Controls

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move one cell | Arrows or WASD | D-pad or left stick |
| Lower or raise level | Q / E | Bumpers |
| Rotate, switch full or sliced view | T, V | Left, right stick click |
| Cycle palette | Z / X or 1–9 | Triggers |
| Scan for ore | F | Back |
| Dig, build | Space, B | A, B |
| Craft, find next socket | C, G | X, Y |
| Pause or resume | P or Escape | Start |
| Choose unlocked chart | Up / Down in menu | D-pad up / down |
| Start, continue or resume | Enter | A |
| Retry from pause or results | R | Y |

Tap or click the controls for the same actions. Tap a column on the **current level** to move there. Slice exposes that plane and hides higher blocks. Coordinates show east, south, then level. In the opening view, Right increases east and Down increases south. Rotate to inspect the far side. Each order takes one fresh press. After losing focus or disconnecting, release controls before resuming. Sound is optional.

## Your own workshop

Pick a seed from 1 to 999999. Dig tunnels and place any of nine materials, even in midair. **Top** finds the surface of a column. Your world spans 16 by 16 columns, with eleven editable levels over fixed basalt. No charge, timer, campaign rewards or network connection apply here.

Pause and choose **Save** to write to the selected browser slot. You have three. **Restart** returns to the last save in this session or the layout you opened. **Load** in the workshop menu restores your chosen slot. Save explicitly before leaving. If storage is blocked, keep the page open and **Export**. Confirm the JSON download before closing. Use **Import** to open that file on another installation. Importing alone leaves all slots intact. Use the pointer or touch interface for files and slots.

World files hold the seed, geometry, selected material, cursor and view. Session counters reset. The reader accepts only the original bounded version 1 format with its integrity check. Edited or reformatted JSON can fail. Campaign clears and best scores use separate local storage. An unfinished chart does not persist.

## Run locally

From the Games2 root, use Node 22 and serve the built directory on localhost.

```sh
node voxel-sandbox/scripts/build.mjs
node voxel-sandbox/scripts/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory voxel-sandbox/dist
```

Open [localhost](http://127.0.0.1:8080/) and wait for the installation message before disconnecting. Return to that same address and browser profile. Module loading and service workers require a local server or HTTPS. The cabinet link is intended for the full site.

[Roadmap](ROADMAP.md) · [Source and licences](PROVENANCE.md) · [Qualification](docs/QUALIFICATION.md) · [Agent policy](AGENTS.md)
