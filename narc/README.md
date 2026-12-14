# Circuit Vice — Districts 09–18

## Campaign play

Ten districts contain 40 streets with 212 sectors in total. Each street spans four to six sectors. The opening stretch of District 09 still starts at Night Response. Later stretches run through the tram loop, quay, night market, power plaza, viaduct and factory row in different orders.

Read the direction arrow and the street strip at the top of the screen. The white marker tracks your position. Visit each amber signal box and press **E** nearby to link it. A link turns green, scores 150 and restores up to 25 health once. The last sector holds the sentinel. If the gate is locked, check the directive for missed objectives.

Required rescues expire at two minutes. A sweep requires every suspect to be captured or defeated. Follow the arrow to the east or west gate. Each new block refreshes the three-minute clock, restores up to 35 health and replenishes supplies. Score and mission counters carry through the district. Failure restarts that district.

Choose **Continue** to start the next unlocked stage or use the selector to replay a cleared one. Progress stays in this browser. Storage failures leave unlocks available for the current page session. Mid-stage state is not saved.

**Original QSOL-IMC offline arcade action game.**
Not affiliated with commercial NARC; the original idea was a mechanics reference.
No third-party arcade sprites, source, ROM, samples, characters or commercial maps.

## Play

Open Circuit Vice from the Games2 Cartridge Cabinet or directly at
`/Games2/narc/` when the verified main-branch Pages deployment is available.
From the source checkout, build and verify with:

```sh
node narc/scripts/verify.mjs --source
node --test narc/tests/*.test.mjs
node narc/scripts/build.mjs
node narc/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Then visit `http://127.0.0.1:8000/Games2/narc/`. The standalone game is
packaged to `narc/dist/`. No npm install, CDN or runtime account is needed.
Browser verification uses a separately provisioned Playwright (CI handles it).

## Mission

Start in District 09. Rescue the operator and disable the grid for bonus points.
Link the signals at Tram Loop and Night Market, stop the sentinel at Quay 7
and reach the east evacuation gate before the timer runs out.

Capture stunned suspects for a higher score; defeated enemies count differently.
Rescue and relay shutdown provide significant bonuses. Losing the civilian after
the rescue deadline, being incapacitated or missing evacuation has consequences.
Non-hostile civilians are **not valid projectile damage targets**.

## Controls

| Control | Input |
| --- | --- |
| Move / change depth lane | WASD or arrows |
| Fire | F or left click |
| Non-lethal stun | J |
| Rescue, disable switch, arrest stunned enemy | E near target |
| Dodge / brief invulnerability | Shift |
| Reload | R |
| Pause / resume | P or Escape |
| Mute all audio | M or on-page sound button |
| Toggle original soundtrack independently | N or on-page music button |

Desktop keyboard/mouse is the tested design target; physical gamepad and touch
combat are not asserted. NC-002 adds attack wind-up telegraphs, original pose
animations, a small multi-layer procedurally scored soundtrack, separate music
control, more readable weapon/reload status and a scored debrief. Camera and
static-world projection reuse reduces repeated renderer work. Fixed logical
ticks remain unchanged. Owner hardware performance and gameplay acceptance
remain required before an initial release.

[NC-002 performance and verification plan](docs/NC_002_PERFORMANCE.md) is
explicit about what the packaged browser measures and what requires an actual
hardware playthrough.

## Engine and offline provenance

The runtime uses an immutable closure of six selected, **unchanged** VANILLAJS
modules at commit `e9121ea7297b0aeca1da131b695e7c3371a98745` with
per-file Git object hashes recorded in `vendor/vanillajs/ENGINE_PIN.json`.
All original sprites are generated from bounded original VANILLAJS Sprite
Foundry recipes at startup. The original city geometry uses its independent
25D projection module; collision/game state are fixed-tick and do not depend
on presentation.

The static game build emits an exact SHA-256 package manifest, a worker scoped
to this game's directory, and digest-checked cached files that do not overwrite
the Strike Pixel cache or the cabinet root. Build tools are never shipped.

[Full NC progression](ROADMAP.md) · [Agent policy](AGENTS.md) ·
[Games2 roadmap](../ROADMAP.md)
