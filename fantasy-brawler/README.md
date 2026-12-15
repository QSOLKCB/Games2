# Relic Road — The Crown of Echoes

Original QSOL-IMC fantasy side-scrolling brawler. Aster and Bracken traverse the sealed relic road, restoring the Crown of Echoes one altar at a time. Ten trials across five scenery families contain 68 arenas, 68 seals and 160 guardians (including 20 Colossi). Each arena requires defeat of the guardians and collection of the altar's seal before its gate can open.

- **Solo:** Aster, blade fighter. **Local co-op:** Aster and Bracken, a heavier hammer fighter; distinct movement and attack input, health and rune reserves, no friendly fire. Stay together within 430 horizontal units. Both living heroes must approach the open gate. One field revive per arena: stand near the downed companion and hold revive. Fallen companions recover at the next arena if a survivor reaches the gate; both down ends the run.
- **Combat:** quick and heavy cuts, facing-based guard, timed parry, finite area rune bursts (cost two runes, one cast per press). Bastions block frontal light cuts; heavy strikes or flanking work. Hexers mark a fixed impact location. Colossi alternate telegraphed slashes and quakes; their ward opens in recovery or can be shattered by rune magic. Area warnings mark actual damage bounds. Guard completely blocks frontal strikes and softens area damage, so move clear when possible.
- **Resources:** springs restore two vitality and runes to each living hero once; seals add one rune. Crossing a gate restores three vitality and one rune. Max vitality 12 and runes 6 per hero. Progress is shared between solo and co-op; no mid-trial save.

| Action | Aster keyboard | Bracken keyboard (co-op) | Standard gamepad |
| --- | --- | --- | --- |
| Move | WASD (arrows in solo) | Arrow keys | D-pad/stick |
| Quick cut | J / Space | U / Numpad1 | South |
| Heavy cut | K | I / Numpad2 | West |
| Guard | L | O / Numpad3 | LB |
| Rune burst | F | M / Numpad0 | East |
| Revive (hold) | E | N / NumpadEnter | North |
| Pause/resume | P/Esc or Pause | Shared pause | On-screen Pause |

Two standard controllers have stable independent assignments while connected, and newly connected/replaced controllers require neutral input. Two on-screen touch-control sets appear in co-op. Sound is opt-in synthesized feedback; reduced motion removes parallax and flashing. Blur/hidden-page pauses and clears inputs; settings preserve gameplay focus. Mode selected at briefing, not mid-run. Browser stores clears under `games2.fantasy-brawler.cleared.v1`, with session-only fallback. No accounts or network multiplayer.

Build from root: `node fantasy-brawler/scripts/build.mjs`, `node fantasy-brawler/scripts/verify.mjs`, `node scripts/build-site.mjs`, `node scripts/site-server.mjs`; open /Games2/fantasy-brawler/ or launch via cabinet. Run `bun test tests/fantasy-brawler.test.mjs` or `node --test tests/fantasy-brawler.test.mjs`. Once installed the digest-verified scoped package works offline.

Original story, playable characters, formations, scenery, rules and synthesized cues. Historical genre reference Golden Axe is inspiration only. [Roadmap](ROADMAP.md) · [Provenance](PROVENANCE.md). Playable implementation candidate, not initial release.
