# Iron Citadel · The Long Peal

The cloud sea is rising. Ten islands are held aloft by great brass bells, and the jade fleet has one passage left. Command a company of walking machines from a flying Keep. The coral choir has its own workshops and wants the same bells.

![Contesting the last three bells](docs/citadel-peal.jpg)

MECH_RTS-001 opens Batch III, Tactical Systems. [Campaign evidence](docs/QUALIFICATION.md) · [Source record](PROVENANCE.md) · [Roadmap](ROADMAP.md)

## The first island

1. Launch **Dawn Anvil**. Your Keep is on the left. Choose **All**, **March**, then the gold bell. Each ring awards one note to the side with more active machines in the marked square. Ties score nothing.
2. Select **Tap** and mark a violet crystal vent near your Keep. You earn two glass per second from the Keep and three per working Tap. Build a second Tap or spend your remaining glass on reinforcements.
3. Cycle the buttons beside the workshop portrait to design a machine. Try **Spire**, **Beam**, **Sink**. Press **Assemble**. Select All again when the machine arrives, then march the whole squad toward the centre.
4. Watch the heat bars. At 100 heat a machine stops for 2.2 seconds and cannot score. Mint moss sheds extra heat. **Vent** clears heat and locks across your selected squad for 15 glass and needs nine seconds to recharge.
5. Reach six notes or topple the coral Keep. Protect your own Keep throughout the match. If both fall together, or time expires without a victory, the island is lost. A tied note target goes to the next lead.

## Build a company

Each machine combines a frame, a tool and a module. The price is the sum of the three parts. March uses the equipped tool automatically. Rush waits until the destination to use it. Hold stops travel. Machines can pass through each other. Select a group and send it to a tile to fan out around that destination. March onto a rival structure to prioritise it within range. Crags and gaps obstruct travel. Tools reach across them.

| Frame | Glass | Hull | Base assembly | Strength |
| --- | ---: | ---: | ---: | --- |
| Swift | 31 | 104 | 4.5 s | Covers open ground quickly |
| Atlas | 59 | 214 | 7.8 s | Absorbs three damage per hit |
| Spire | 48 | 132 | 6.4 s | Adds one tile of reach |

| Equipment | Glass | Effect |
| --- | ---: | --- |
| Arc | 10 | 19 damage within two tiles, 26 heat |
| Beam | 21 | 31 damage within four tiles, 48 heat |
| Mend | 14 | Restores 23 hull on another friendly machine or structure within three tiles |
| Veil | 11 | 55 shield points |
| Jets | 7 | Cuts two ticks from each step |
| Sink | 9 | Sheds an extra heat point per tick |

Refit one machine within two tiles of an active Keep or Bay. Match its frame and change its tool or module. The price covers the new tool and module plus five glass. Health and heat carry over. A new Veil starts charged. Allow at least one second before the new tool fires.

## Link the workshops

Each new site must be within four tiles of a working structure in the Keep's network. Dotted lines show links. Losing the last link pauses assembly and local services until a new route to the Keep comes online. Leave open ground around structures and along routes. The highlighted cells show legal sites you can afford. A side can have ten structures and twelve machines including paid orders.

| Site | Glass | Function |
| --- | ---: | --- |
| Tap | 46 | Harvest a violet vent |
| Bay | 72 | Assemble at twice the Keep's rate |
| Prism | 64 | Defend a four-tile radius |
| Aegis | 59 | Restore damaged allies within four tiles |

Tap a workshop on the map or cycle the name above the portrait to choose a production site. Each workshop holds three paid jobs. Undo job refunds the unused fraction of the last order, rounded down. Destroying a workshop forfeits its queue. Income stops at 999 glass including reserves for refunds.

## The island chart

| Island | Bell pattern | Target |
| --- | --- | --- |
| Dawn Anvil | Centre bell every nine seconds | 6 notes |
| Ribbon Pass | The light changes banks every two rings | 8 |
| The Long Choir | Control two bells for a third note | 12 |
| Clapper Gate | Route around the central rift | 5 then break the Keep |
| Ember Stair | Follow the moving light through heat tides | 10 |
| Vesper Split | Divide the squad among three bridges | 18 |
| Still Kiln | Recover between short rings on a narrow spine | 11 |
| Coral Crown | Attack through one of two gates | 8 then break the Keep |
| Ninefold Sky | Rotate through three lights | 12 |
| The Last Peal | Split wings across three spans under heat tides | 23 |

Tide lanes add 55 heat after scoring. In harmony encounters, holding two or more bells awards one extra note. In breach encounters the note target lowers the rival Keep's shield. It still has to fall. The same rules apply to both fleets.

Campaign clears are stored locally. Use **Next** to continue. Reloading starts a fresh briefing. The cabinet's campaign link resumes at the next unlocked island. Blocked storage leaves session progress available until reload. **Skirmish** uses an unlocked island with 120, 180 or 260 glass on each side. Weaver distributes pairs, Lancer concentrates the squad and Warden can recall defenders. Skirmish results leave the campaign untouched.

## Controls

Tap a friendly machine, drag a box around a group or Shift-click to add to a selection. Repeated taps cycle overlapping machines. Tap open ground or right-click a destination. Choose Assign and a wing to save a squad. Recall it with the same wing button. Choose a named command before tapping to override selection.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Start, select, confirm | Enter and arrows | A and stick or D-pad |
| Select all, clear | A, Escape | X, B |
| March, rush, hold, vent | M, E, H, V | Select vents |
| Recall or save wing | 1, 2 or Shift with either | Assign and wing buttons |
| Place Tap, Bay, Prism, Aegis | T, B, S, D | Choose a button then confirm |
| Frame, tool, module | Z, C, N | Choose a button then confirm |
| Workshop, assemble, refit, undo | W, Q, U, X | Choose a button then confirm |
| Speed, pause, restart | F, P, R | Left trigger, Start, Y |

Use the bumpers to highlight a button and the right trigger to activate it. Release the controls after interruptions. The speed button cycles through 1×, 2×, 4× and ½×. Narrow screens stack the command panels below the map. Scroll outside the board to reach them.

## Local play

From the repository root run `node mech-rts/scripts/build.mjs`, then `node mech-rts/scripts/verify.mjs`. Serve `mech-rts/dist/` using localhost or HTTPS. Wait for **Offline ready** and reopen that address without networking. The cabinet and each game have separate scopes. No account or runtime package is required.
