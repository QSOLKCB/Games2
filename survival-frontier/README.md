# Farland · Drift Almanac

The last ferry is coming. Guide a rescue worker through the fog, recover broken radios and bring the stranded crews back to the coast. Play ten rescue routes or set out on a separate 30-day expedition.

[Cabinet](../README.md) · [Deployed preview after merge](https://qsolkcb.github.io/Games2/survival-frontier/) · [Qualification](docs/QUALIFICATION.md)

![Vesper Sound at night](docs/farland-keyboard-9-work.jpg)

## Start at Linden Cove

1. Press **Use** to gather wood at your feet. Step right and **Use** the reeds.
2. **Camp** on the cleared patch. The tent counts towards the rescue and lets you recover health with **Rest**.
3. Keep heading right. Gather fruit and use a spring. Stand on the broken boat and **Use** it to collect its radio.
4. Continue east and **Use** the flagged dock. The ferry leaves when the time allowance expires. Calling it on the last hour counts if you survive.

Study the map for as long as you like. Orders spend time, including each step of a walk. Your list shows what remains. **Radio** means one wreck to search, **rescue** one traveler to help. The orange marker shows a wreck, pink a traveler and cyan the dock. Progress unlocks the next route. Retries begin at dawn.

## Explore and survive

Each normal step takes an hour. Mud takes two. Tap or click explored land to follow a path. **Stop**, any new order, a prowler strike or a supply emergency interrupts it. Rocks block travel. To cross water, craft a raft and step into the water manually. It becomes a permanent bridge for that tile.

**Use** trees, reeds, fruit bushes and herbs to gather supplies. A pack pocket holds twelve. Fruit grows back after 18 hours, reeds after 24, herbs after 30 and wood after 48. A camp permanently replaces its patch. **Eat** one fruit for 55 food and six health. **Drink** a flask for 70 water or use a spring to drink and fill three flasks. Food and water continue to drain during these actions.

| Make | Cost | Effect |
| --- | --- | --- |
| Camp | 2 wood, 1 reed | Build on clear ground in two hours. Rest inside for six hours to heal while fed and hydrated. |
| Fire | 1 wood | Protect cells within two walking steps for 18 hours. Each distinct site counts once, even after it burns out. |
| Coat | 2 reeds | Reduce exposure by one health per hour. |
| Kit | 1 herb, 1 reed | Use at a traveler to rescue them. |
| Raft | 2 wood, 1 reed | Cross a single water tile. |

Night runs from 19:00 until 06:00. It shortens scouting range and brings prowlers out. Stay near fire or inside a camp to avoid their attacks. Rain, gales and frost increase exposure. Heat costs water. Keep both food and water above zero. If your health reaches zero or the ferry leaves without you, retry or return to the route list.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move one step | Arrows or WASD | D-pad or left stick |
| Use here | Space | A |
| Eat, drink | E, Q | B, X |
| Camp, fire, coat | C, F, V | Y, left bumper, right bumper |
| Kit, raft | K, B | Left trigger, right trigger |
| Wait three hours, rest six | T, H | Back, left stick click |
| Stop walking | X | Right stick click |
| Pause | P or Escape | Start |
| Select route | Up / Down | D-pad up / down |
| Start, advance, resume | Enter | A |
| Restart from pause or results | R | Y |

Use one press per order. After a disconnect, release controls before resuming. All actions have on-screen buttons. The journal uses browser controls. Sound starts off. The guide pauses travel.

## Thirty days in the wild

Enter a seed from 1 to 999999 and choose **Set out**. Its last digit selects a landscape. Survive 720 hours without a ferry or assigned rescues. A permanent home close to fruit and water makes survival easier. Leaving that area can earn a higher score. A successful expedition awards 30,000 plus ten per remaining health and twenty per tile surveyed. Rescue routes instead award 1,000 times the route number, three per remaining health and five per unused hour.

Pause and choose **Save journal** before leaving. **Load** replays your completed orders, including the steps taken before interrupting a walk. The one local slot keeps the last explicit save even after a win or loss. Restart sets out again with the same seed. Saving a different expedition over a journal requires confirmation. If saving fails, keep the expedition open. Clearing browser storage erases the journal and route records.

Wild play has no effect on campaign unlocks. Unfinished campaign routes do not persist. Cleared routes and best scores use separate versioned keys with session fallback.

## Offline use

From the Games2 root with Node 22, run the following commands.

```sh
node survival-frontier/scripts/build.mjs
node survival-frontier/scripts/verify.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory survival-frontier/dist
```

Open [localhost](http://127.0.0.1:8080/) and wait for installation. Revisit the same address in the same browser profile offline. Modules and scoped service workers use localhost or HTTPS. The Games2 return link expects the complete cabinet.

[Roadmap](ROADMAP.md) · [Agent rules](AGENTS.md) · [Donor review and licensing](PROVENANCE.md)
