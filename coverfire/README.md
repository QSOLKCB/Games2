# Redoubt — The Last Redoubt

**COVERFIRE-001 · Playable implementation candidate.** Defend a chain of original industrial outposts against fictional rogue machines. Ten missions, 63 distinct defensive fronts built from eight formation templates, 233 machines (73 bulwarks and nine Horizon cores). Original nonlethal pulse mechanics and art.

## Play

From the repository root:

```sh
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open http://127.0.0.1:8000/Games2/ and select Redoubt. Clear all fronts in a mission to unlock the next mission. Restart returns to the first front with fresh integrity and score. Previously unlocked missions remain replayable; no mid-mission save.

| Action | Keyboard / mouse | Standard controller |
| --- | --- | --- |
| Move defence unit | A/D | Left stick or D-pad left/right |
| Aim | Mouse / arrow keys | Right stick |
| Pulse | Left click / J / Space (hold repeats) | South |
| Reload | R | West |
| Hold cover | L | LB |
| Pause | P / Escape | On-screen Pause |

Touch tap or drag the field to aim without firing; hold separate action buttons for movement, cover, pulse or reload. Independent reticle and player movement make it possible to relocate while aiming. A strike warning marks the location where a machine will discharge; move outside its indicated zone or crouch directly behind an intact barricade. Simply holding cover in a gap does not protect you. Breakers and Horizon cores do two points of barricade damage; the last absorbed strike destroys an exhausted barricade but does not leak damage. The next strike can hurt the player unless another barricade is used or the strike is evaded. Multiple simultaneous strikes are resolved in stable target order.

Cover slows movement and prevents firing but permits reloading. A seven-charge magazine reloads in 42 simulation ticks. Each pulse resolves against the nearest active visible screen-space target, with ties by stable ID. Bulwarks and Horizon cores expose their cores only in late warning and recovery; other machines can be pulsed whenever active. Score and accuracy reward actual effective hits. Clear all enemies (including waiting reinforcements) to move to the next defensive front, with fresh barricades/ammo and one restored integrity up to six. A depleted integrity bar, 50-second active front limit or 15-minute mission limit ends the run.

## Engineering

Native HTML/CSS/Canvas, deterministic 60 Hz integer rules, immutable VANILLAJS modules, independent movement/aim, locally synthesized opt-in sound, reduced-motion toggle and input cancellation on blur/hidden/pagehide. No runtime external dependency. The verified package generates a scoped service worker and SHA-256 manifest. Local progress uses the same versioned campaign contract as the other cartridges.

```sh
bun test tests/redoubt.test.mjs
node coverfire/scripts/verify.mjs --source
node coverfire/scripts/build.mjs
node coverfire/scripts/verify.mjs
```

Catalogue inspiration: Cabal, a historical genre reference only; no commercial gameplay replica, assets, characters, maps or code. Single-player implementation. Human balance/playtesting, physical device parity, separate polish and owner release gate remain pending. [Roadmap](ROADMAP.md) · [Provenance](PROVENANCE.md) · [Games2](../README.md)
