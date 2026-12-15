# Void Circuit

**SPACE_ARENA-001 · Starfall Cup · Offline single-player preview**

Fly the white interceptor through ten orbital arenas. Momentum carries you across the field after you stop thrusting. Use a wreck for cover, bounce a pulse off its edge or catch a volley with Reflect.

[Launch view](docs/void-launch.jpg) · [Touch controls](docs/void-touch.jpg) · [Relay capture](docs/void-arena-2.jpg) · [Final duel](docs/void-arena-10.jpg) · [Cup result](docs/void-cup.jpg)

## First flight

Choose **Launch**. Hold **Space** to track the nearest visible rival. Strafe with **WASD**. Fly near two gold shards from fallen rivals and bring down eight ships to clear Blue Meridian. If your target ducks behind cover, move around it or manually aim a bank shot. **C** brakes your drift.

| Action | Keyboard and mouse | Touch | Standard gamepad |
| --- | --- | --- | --- |
| Thrust | WASD or arrows | Drag the stick | Left stick or D-pad |
| Track and fire | Hold Space | Hold Fire | A |
| Aim and fire | Click or drag | Drag on the arena | Right stick |
| Reflect | Tap X or Shift | Reflect | X |
| Brake | C | Brake | B |
| Launch or advance | Enter | Launch or Next | A or Start |
| Pause or resume | P or Escape | Pause or Resume | Start |
| Retry the arena | R | Restart or Try again | On-screen button |

The ship points where it fires, independent of thrust. Your pulses bank once. Orange warnings show where the next enemy volley will travel. Reflect protects against impacts for 0.7 seconds and sends incoming pulses back for five damage apiece. It takes 3.5 seconds to recharge from activation. Release and press again to use it.

Shields take damage before hull and start recharging after about three quiet seconds. Every third takedown drops a green repair cell for 24 hull and 32 shield. Shards and cells expire after 16 seconds. Stop inside the current gold relay for two seconds to lock it and refill shields. Leaving early drains the ring. Use the brake while firing.

## The Starfall Cup

| Arena | Clear condition |
| --- | --- |
| Blue Meridian | Defeat 8 rivals and collect 2 shards |
| Solar Sluice | Hold 3 relays in order through the two narrow channels |
| Honeycomb | Gather 6 shards among the five platforms |
| Redshift | Defeat 13 rivals and collect 4 shards under fan fire |
| Ion Crown | Lock 3 relays and defeat the first ace |
| Razorwake | Collect 9 shards around the long barriers |
| Ghost Port | Secure 4 relays and defeat 12 rivals |
| Cold Forge | Defeat 17 rivals and an ace around the central spine |
| Perihelion | Gather 10 shards and lock the 4 points of the diamond |
| Last Light | Defeat 16 rivals, collect 8 shards, hold 3 relays and win the final duel |

The ace appears when the other objectives are complete. Both sides get a clear field and your shield refills. The ace fires a wider fan below half health. The clock keeps running. Finish with hull remaining, even on the last tick.

Chaining takedowns within 3.5 seconds without taking a hit raises the multiplier to ×5. Darts, sentries, brutes and aces are worth 100, 150, 225 and 1,200 base points. Each reflection earns 75 points, pickups earn 100 and relays earn 500. A win adds 10 per hull point and 20 per full second left. Score is per arena. A scripted flight takes about four minutes across all ten arenas. Pilot practice, retries and route choices change that time.

## Progress and installation

The cabinet's **Continue** opens the next unlocked arena. Direct play opens Blue Meridian. The selector lets you revisit any cleared arena. Progress uses `games2.space-arena.cleared.v1`. Invalid counts are ignored. If local storage is unavailable you can continue until you leave the page. Restart resets the current flight. Focus loss or controller disconnect pauses play and clears held controls.

Sound starts off. Use the speaker button to enable the original chip soundtrack and effects. Wait for **Offline ready** at a local HTTP or HTTPS game URL before disconnecting. Bookmark that game URL for offline use. There is no account or multiplayer service.

## Local checks

Run from the Games2 root with Node 22. The cabinet browser suite uses the external Playwright installation in [deployment notes](../docs/DEPLOYMENT.md).

```sh
node --test tests/void*.test.mjs
bun test tests/void*.test.mjs
node space-arena/scripts/verify.mjs --source
node space-arena/scripts/build.mjs
node space-arena/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/browser-site.mjs
```

[Qualification](docs/QUALIFICATION.md) · [Source and audio provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Contributor policy](AGENTS.md)
