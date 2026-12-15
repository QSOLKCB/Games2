# Frontline Works · The Copper March

Floodwater has cut the railway through the Copper March. Your blue Works stands on the west bank. Across the river, Red Foundry is racing to reopen the same line. Keep the mills turning, move your construction Rigs into the field and get the trains out before the shift ends.

![Blue and red teams contest the rail network in Copper March](docs/works-march.jpg)

COMBINED_ARMS_RTS-001 is the fourth implementation candidate in the Strategic Frontier expedition. It follows [Stellar Command #36](https://github.com/QSOLKCB/Games2/pull/36). The [roadmap](ROADMAP.md) tracks the implementation, dedicated polish and owner release review.

## Send your first train

1. Choose **Begin shift** in Slate Ferry. Your Truck is already hauling ore. The Works, Turbine, Drill and Mill are online.
2. Select **Team**, choose **Advance**, then tap the striped station on the central road east of your Works. Its map coordinates are **14 / 11**. Two Crews and a Scout head out.
3. Keep at least one Crew, Scout, Crawler or Lobber within two tiles of the station. Its flag turns blue. A train leaves every ten simulated seconds while you hold it, provided you have ten steel to pay for dispatch. A rival entering the station area interrupts the countdown.
4. Dispatch three trains to win. **Next** starts the next district. **Restart** resets the shift. **Districts** returns to the briefing.

Protect your Works throughout the campaign. Losing it ends the shift. You can win any district by disabling Red Foundry's Works. Otherwise, finish the shift order first. Outpost time accumulates only while the station is held and the Depot has power. If both sides reach the same target together, take the lead to break the tie. Running out of time without a win loses the contract.

## Orders and controls

Click or tap a unit or building. Drag a box around units to select a group. Shift-click or Shift-drag adds to the selection. With units selected, tap open ground to move or a visible rival to engage. Repeated clicks on stacked units cycle your team. Right-click issues an order and prioritizes a visible rival if units overlap. Use **Advance** on the marked enemy Works to approach it through fog. **×** clears the selection and pending order.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Begin, select or confirm | Enter | A |
| Move the cursor | Arrows | Left stick or D-pad |
| Select Team or Rigs | A or Q | X or Back/Select |
| Select Trucks or Works | D or W | Bumpers highlight a button, right trigger activates it |
| Clear selection or pending order | Escape | B |
| Move, Advance, Patrol, Guard, Haul | M, E, T, G, H | Bumpers and right trigger |
| Place Garage, Depot or Redoubt | B, V, S | Bumpers and right trigger |
| Place Turbine, Drill or Mill | U, J, I | Bumpers and right trigger |
| Train at a selected building | 1–4 | Bumpers and right trigger |
| Cancel last job or switch power | X or L | Bumpers and right trigger |
| Cycle 1×, 2× and 4× speed | F | Left trigger |
| Pause or resume | P | Start |
| Restart | R | Y |

**Move** travels without fighting and holds on arrival. **Advance** stops to fight along the route. **Patrol** travels between two positions. **Guard** holds the current position. **Trucks → Haul** restores automatic transport after a manual order. **Team** selects the field units, including Tenders, and leaves Rigs and Trucks at work.

## Run the yard

Campaign teams each start with **260 steel and 20 ore**. A Drill extracts up to four ore per simulated second from a 900-ore seam. Each Drill stores 60 ore. Trucks carry 20 at a time to the Works or a powered Depot. The shared yard holds 160 ore. A full yard leaves the surplus onboard. A destroyed Truck or Drill loses its load.

Each powered Mill rolls five ore into five steel every 1.5 simulated seconds. If ore piles up, build another Mill. If the yard is empty, check the Drill, its power and the Truck route. Your steel store holds 2,000, including space reserved for refunds.

Choose **Rigs** to move the builders. Choose a structure and mark its upper-left corner within five tiles of a Rig. The whole 2×2 site must be visible and clear. A Drill must fit exactly over a live copper seam. Keep roads, bridges, stations and access to every building open.

| Structure | Steel | Grid | Function or production keys with steel cost |
| --- | ---: | ---: | --- |
| Works | Starting base | +4 | 1 Crew 30 · 2 Rig 45 · 3 Truck 35 · 4 Scout 33 |
| Turbine | 45 | +8 | Generates power |
| Drill | 65 | −2 | Extracts and stores ore |
| Mill | 80 | −3 | Rolls steel |
| Garage | 90 | −3 | 1 Crawler 75 · 2 Lobber 64 · 3 Tender 48 · 4 Scout 33 |
| Depot | 75 | −2 | 1 Crew 30 · 2 Truck 35 · 3 Rig 45 |
| Redoubt | 72 | −2 | Defends a fixed area while powered |

**Grid** shows demand and supply. Earlier buildings get priority when power runs short. Select a consumer and **Switch off** to free capacity. **Restore power** puts it back in line. A stalled building keeps paid jobs and resumes when power returns.

Each side can have 16 buildings including the Works, 36 units including production reservations, and five queued jobs per building including the active one. Pay for each job up front. **Cancel last** returns the unused fraction rounded down. A destroyed building loses its queue.

## Keep the team moving

- Roads and bridges are fast. Woods and ruins slow travel but give mobile units cover. Mud is the slowest surface. Water and ridges are impassable. Crews can hold a junction while armored Crawlers and longer-range Lobbers approach. A Scout sees nine tiles in open country. Ridges and thick woods interrupt sight.
- Send a Tender with the team. Rigs and Tenders repair nearby units and completed structures, restore supplies and recover steel from wrecks. The Works and powered Depots service nearby units. Each repair or resupply visit costs one steel.
- A powered Depot within five tiles of an occupied station cuts dispatch time to five seconds. Outpost contracts count seconds with a powered Depot near a station you control. Several active stations still earn one second per second. Forge contracts count all steel rolled, including steel already spent.

## Campaign

| District | Rival | Shift limit | Order |
| --- | --- | ---: | --- |
| Slate Ferry | Constructor | 3m 40s | Dispatch 3 trains |
| Kiln Row | Convoy | 3m 40s | Roll 330 steel |
| Reed Cut | Courier | 3m 50s | Operate a forward Depot for 32 seconds |
| Lock Nine | Convoy | 4m 30s | Dispatch 7 trains |
| Fallow Yard | Constructor | 5m 50s | Disable the rival Works |
| Brass Hollow | Courier | 5m 30s | Roll 605 steel |
| Flood Lanterns | Convoy | 5m 40s | Operate a forward Depot for 62 seconds |
| Rook Viaduct | Courier | 6m 05s | Dispatch 14 trains |
| Clinker Ridge | Courier | 6m 30s | Disable the rival Works |
| Copper March | Constructor | 7m | Operate a forward Depot for 95 seconds |

## Skirmish

Pick an unlocked district and **170, 260 or 420 steel** per side. Both teams receive the same opening equipment. Disable the rival Works within ten simulated minutes. Skirmishes leave campaign progress untouched.

- **Standard** starts with the four operating buildings, a Rig, a Truck, two Crews and a Scout.
- **Motor pool** adds a Garage and a Crawler.
- **Convoy** adds a Tender, another Truck and a third Crew.

Choose the rival separately. **Constructor** builds up before committing its team and favours fortification. **Convoy** assembles a larger group before crossing the river. **Courier** acts earlier and looks for exposed Trucks. All three extract, haul, spend, construct and queue under the same rules as the player.

## Access and limitations

- Use mouse, touch or keyboard to choose briefing settings. The controller covers deployment and field commands. Enter and Space activate focused buttons. On small screens, scroll outside the map to reach controls.
- Opening the **Guide**, losing focus or disconnecting a controller pauses play. Release the buttons and centre the sticks before resuming. Sound starts muted. Enable reduced motion before loading to reduce animated effects. Vehicles still move.
- The map relies on vision and team colours and has no full text equivalent. Fog remembers explored ground. Planned routes account for terrain and buildings. Formations get separate destinations. Independent orders and truck stops can put units on the same tile. Tap repeatedly to cycle through friendly units there.
- Only cleared districts persist. A reload or departure discards the current shift. Local progress uses `games2.combined-arms-rts.cleared.v1`. Invalid data starts at Slate Ferry. When storage is blocked, unlocks last for the current page.

## Run locally and offline

From the Games2 root with Node 22, run

```sh
node combined-arms-rts/scripts/build.mjs
node combined-arms-rts/scripts/verify.mjs
node scripts/build-site.mjs
node scripts/verify-site.mjs
node scripts/site-server.mjs
```

Open the [local cabinet](http://127.0.0.1:8000/Games2/) or [Frontline Works directly](http://127.0.0.1:8000/Games2/combined-arms-rts/). Wait for **Offline ready** and bookmark the direct game URL. The cabinet requires connectivity. Its campaign link opens the next unlocked briefing during a campaign.

[Qualification and captures](docs/QUALIFICATION.md) · [Source and licensing](PROVENANCE.md) · [Engineering rules](AGENTS.md) · [Donor catalogue](../docs/DONOR_CATALOGUE.md) · [Original ideas](../docs/GAME_IDEAS.md)
