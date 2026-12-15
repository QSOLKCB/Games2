# Signal Response — The Clear Signal

**RAIL_ENFORCERS-001 · Playable implementation candidate.** Guide a response unit along an original futuristic transit rail and restore its checkpoints. Ten missions, 74 rail stops, 204 rogue machines (80 relay wardens), 93 rescue beacons and 77 neutral service drones. All targets are fictional machines and nonlethal signal pulses.

## Play

From Games2's root:

```sh
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open http://127.0.0.1:8000/Games2/ and select Signal Response. Win a mission to unlock the next; replay previously unlocked missions. Restart returns to the initial rail stop with fresh integrity and score; no mid-mission save.

| Action | Keyboard / mouse | Standard controller |
| --- | --- | --- |
| Aim | Mouse / WASD or arrows | Stick or D-pad |
| Pulse | Left click or J/Space (hold repeats) | South |
| Reload | R | West |
| Rescue scan (hold on beacon) | E | North |
| Cover (hold) | L | LB |
| Pause | P / Escape | On-screen pause |

Touch tap or drag the field to aim without firing; use the action buttons, including simultaneous touch controls. Each pulse spends one of six magazine charges; reload takes 36 ticks and restores the magazine. Pulse the orange rogue machines; shield nodes and wardens need timed openings. Neutral blue service drones and green rescue beacons must not be pulsed; faults cost score and can cost integrity. Hover the green beacon and hold Scan for 18 consecutive ticks while visible; occlusion or changing target resets progress. Cover protects against incoming pulses but prevents pulse/scan actions. Threats show a warning before their scripted pulse. All targets are resolved against the nearest visible screen-depth layer, not an invisible distant target. Each actual pulse is counted as an effective hostile hit, miss, fault or shield contact; accuracy is effective hits divided by pulses. Disabled machines and completed scans award score; clearing every objective advances the rail automatically and restores one integrity up to six at the next stop. A depleted integrity bar, 40-second active stop limit or 15-minute mission limit ends the run.

## Engineering

Deterministic integer 60 Hz rules, pointer and digital aim, closed point/AABB contact using pinned VANILLAJS, original Canvas art and locally synthesized opt-in sound. Reduced motion disables decorative rail shift and damage border. Blur, pagehide and hidden tabs pause and cancel input. No runtime external dependency. The verified build creates a scoped service worker and SHA-256 package manifest.

```sh
bun test tests/signal-response.test.mjs
node rail-enforcers/scripts/verify.mjs --source
node rail-enforcers/scripts/build.mjs
node rail-enforcers/scripts/verify.mjs
```

Catalogue inspiration: Lethal Enforcers — historical arcade genre reference only; not a reproduction of commercial code, art, characters, levels or interface. Single-player implementation. Separate polish and owner release review are pending. [Roadmap](ROADMAP.md) · [Provenance](PROVENANCE.md) · [Games2](../README.md)
