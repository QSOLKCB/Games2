# Rival Circuit

**STREET_DUEL-001 · Implementation preview · QSOL-IMC**

The city's night couriers settle the fastest route across the waterfront with a street championship. Jump a low disc, duck under a level cast, or time a return and dash in behind it. Take two rounds on each of ten courts to win the Skyline Championship.

![Mica faces Saff at Ferry Lights](docs/rival-roster.jpg)

## Play

Open **Rival Circuit** in the Games2 cabinet. Pick a courier and select **Fight**. The guide in the header pauses the action. Audio starts off. The motion toggle quiets ambient movement and removes impact trails. Keyboard, touch and standard gamepads work locally.

- **Arcade** follows ten opponents. Win a court to unlock the next. Select an earlier court to replay it. A round lasts 50 seconds of active combat. A knockout ends it early. Time compares the fraction of health left. Ties award both seats one round. A tied match needs a rematch.
- **Versus** opens every court for two local players. Pick P1 and P2 separately. Mirror matches use alternate colours. One connected pad can play either seat. Two pads use separate banks.
- **Practice** offers a standing rival, either guard height, cast practice, an approaching opponent or a sparring rival. Pause to step one tick. The two body boxes and yellow strike area show contact geometry. The three timing numbers are windup, active and recovery in 60ths of a second. After a knockout, reset the pair. A session lasts up to 30 simulated minutes.

| Action | P1 | P2 | Standard gamepad |
| --- | --- | --- | --- |
| Left / right | A / D | ← / → | Left stick or D-pad |
| Jump / down | W / S | ↑ / ↓ | Up / down |
| Palm | F | J | Bottom |
| Kick | G | K | Left |
| Ring | H | L | Top |
| Counter | R | U | Right |
| Burst / Nova | T | I | Right bumper |
| Start / pause | Enter / P or Esc | Shared | Menu |

Touch the arrows and attack pads together for a directional move. Landscape versus puts each player's bank on their side. In single-player modes either keyboard bank works. Standard pad left and right change the selected courier in setup. Release a pad to neutral on connection, restart or resume. Focus loss and active pad disconnection pause play.

## Learn the timing

**Footwork.** Double-tap within 13 ticks to dash. Steer during a jump and hold down to descend quickly. Cross above a rival and your facing changes. Hold away to guard high or down and away to guard low. Both stop mid attacks. A guarded ring can cost one HP without causing a knockout.

**Height.** Forward + palm steps in, down + palm goes low, and up + palm together launches a sky hook. Forward + kick drops a heel over low guard. Down + kick sweeps. Airborne palm and kick both hit high. Down + kick in flight dives toward the ground.

**Links.** Land a palm, press kick on contact, then cast. Blocking closes this route. Each link reduces base damage by 12 percentage points, down to 50%. The fifth hit forces separation and brief protection. Catch windup for an interrupt bonus.

**Returns.** A grounded counter catches contact on ages 1–5 after the button edge. It staggers a striker or returns a ring with more damage. A third return absorbs it. A miss leaves 18 recovery ticks. Rings can collide in flight. A stronger ring survives the clash.

**Charge.** Each bar holds 30. When the ring is ready, down + cast spends one bar on a fast low shot. Burst spends two bars to escape pressure, even in hit or block stun. At three full bars it launches Nova when free. Both couriers keep unspent charge and start each new round with at least one bar.

## Championship

| Court | Rival and signature | Read the court |
| --- | --- | --- |
| Ferry Lights | Saff, raccoon · Sun Post | Duck a level cast on the open court. |
| Jetty Nine | Kite, kingfisher · Seam Line | Longer dashes cover ground after the low skimmer passes. |
| Cloud Cinema | Nix, bat · Night Ferry | Higher jumps help avoid the undulating ring. |
| Copper Yard | Loam, armadillo · Vault | Step underneath a high arc. Air strikes earn six extra damage. |
| Lantern Arcade | Tama, red panda · Duet | A delayed second ring follows the first. Links earn extra charge. |
| Mirror Lake | Iris, mantis · Green Flash | Read an accelerating ring. A return earns an entire bar. |
| Pulse Garden | Koa, oryx · Afterglow | A floating ring delays its rush. Stand on the centre pad for charge. |
| Express Line | Pip, tree frog · Upstream | Change height to draw a tracking shot, then dash once per jump. |
| Solar Steps | Mica, hare · Hopscotch | Both start at full charge. Watch for the bouncing ring or Nova. |
| Midnight Crown | Vesper, osprey · Eclipse | A dense crescent cuts through light rings. Long dash, return bonus, high jumps and air dashes rotate every 12 seconds. |

![A two-hit link at Cloud Cinema](docs/rival-court-3.jpg)

## Installation and saves

Wait for the offline installation message on HTTPS or localhost. Reopen the same cartridge URL directly offline. The online cabinet has its own navigation. Game imports, music, art and rules are local. No account, network opponent or running game service is required.

The highest consecutive clear is stored in `games2.street-duel.cleared.v1`, and the selected pair in `games2.street-duel.couriers.v1`. The cabinet's campaign link resumes at the next briefing. There are no mid-round saves. Denied storage keeps earned progress within the current page. Clearing site data removes progress and installed files.

## Build and verify

From the Games2 root with Node 22 and optional Bun, run

```sh
node street-duel/scripts/verify.mjs --source
node --test tests/rival-circuit.test.mjs
bun test tests/rival-circuit.test.mjs
node street-duel/scripts/build.mjs
node street-duel/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open `http://127.0.0.1:8000/Games2/street-duel/` for the local preview. Test tooling stays outside the game. The [qualification record](docs/QUALIFICATION.md) covers packaged browser runs, the soak and the extended offline roster checks.

[Engine and asset provenance](PROVENANCE.md) · [Roadmap](ROADMAP.md) · [Repository rules](AGENTS.md)
