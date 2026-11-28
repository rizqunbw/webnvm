# RF NEVERMIND — Combination Guide

The files in this directory power the Combination Guide page through CKEditor. They follow the `public/donatelist` typography, colors, and CKEditor live-loader pattern — but the data here is a full interactive database, not a static list. **All icons come from the NVM icon system** (`public/icons/<category>/<icon>.png`, named by icon number = DB index, never by item code). No more `imageassets` URLs.

- `combine.html` — the section shell (`#nvm-combine`): hero, search, category pills, Level/Race filters, grid container, empty state, modal dialog. The cards are rendered by JS, not written here.
- `combine.css` — **v2 redesign (2026-11-28):** centered hero, icon tiles with drop shadow, gradient modal header, pill tabs, clean material rows. Scoped styles: page rules start with `#nvm-combine`; **the modal is scoped under its own id `#nvm-combine-modal`** (not under `#nvm-combine`) because the JS moves it to `<body>` on open — inside the article an ancestor transform breaks `position:fixed` and the dialog lands cut off instead of centered. Every rule MUST start with one of those two ids (same rule as donatelist.css — a bare `.nvm-combine__` selector leaks into the site).
- `combine.js` — the data (all 39 combinations) + rendering: search, category/level/race filters, card grid, modal detail with With Ore / Recipe B / C / D tabs. Icon URLs are built as `ICON_BASE + <category> + "/" + <icon> + ".png"`.
- `loader.html` — CKEditor bootstrap. Install its contents in CKEditor **once**; it automatically retrieves HTML, CSS and JS from GitHub (pinned to the latest commit touching `public/combine`, falling back to `main`).

For future content, layout or recipe changes, edit only `combine.html`, `combine.css` or `combine.js`. No need to paste the loader again.

## What the player sees

- **Hero** — title, live pulse dot, three stat tiles (39 Combinations, 11 Weapons, 2 Shields).
- **Toolbar** — search input (matches name + category + "level X" + race), category pills (All / Weapon / Armor / Booster / Shield / Accessory / Other — only Weapon and Shield have data today, the rest show the empty state), Level dropdown (All / 65 / 67 / 70), Race dropdown (All / Accretia / Bellato / Bellato-Cora / Cora). Meta line: "N combinations found — click an item to view details".
- **Grid** — 5 columns (4 at ≤900px, 2 at ≤680px). Each card: category badge, 66px item icon, item name, "Lv. 65/67/70" badge, race badge (All Race / Accretia / Bellato / Cora).
- **Modal** — click a card (or Enter/Space on it) to open the detail dialog (Esc / backdrop / × closes). Header: 64px icon, item name, "Weapon/Shield Combination — Level X", race. Tabs: **With Ore**, **Recipe B**, **Recipe C** (only when a C result exists), **Recipe D**. Body is two columns (stacks ≤760px): left "Material Needed" (5 slots with 42px icons, quantities and sources), right "Combination Fee", "Combination Chance", "Combination Result" boxes, hint line. Result rule: "Fail: keeps the input enhancement & slots. • Success B/C/D: +0, 7 Slots."

## The 39 combinations

**Weapons — 11 base × Lv 65/67/70 = 33.** Base weapons and their ores:

| Base weapon | Ore A | Ore B | Race |
|---|---|---|---|
| Beam Saber, Beam Sword, Bulova, Beam Pressure, Lance | Newtalian | Protalrous | All Race |
| Staff, Grenade Launcher | Crotalian | Baytalrous | Bellato / Cora, Accretia |
| Siege Bow, Wing | Setalian | Dutalrous | All Race |
| Gatling | Motalian | Niotalrous | All Race |
| Flame Launcher | Tutalian | Teitalrous | Accretia |

Name rules (exact, typos kept — they are the real in-game names): Lv 65 "Saint " + name, except Beam Saber → "Saint Beam Saver", Bulova → "Saint Burova", Gatling → "Saint Gettling", Flame Launcher → "Saint Frame Launcher", Grenade Launcher → "Saint Granade Launcher". Lv 67 "Advanced Saint " + name. Lv 70 "Patron " + name. Grade B: Lv 65 = Normal + " [Rare B]" (except Wing = "Intense Saint Wing"), Lv 67/70 = "Intense " + Normal. Grade C (Lv 67/70 only): "Strong " + Normal + " [Type C]". Grade D: Normal + " [Rare D]" (Lv 65 uses the correct spelling: "Saint Beam Saber [Rare D]", "Saint Bulova [Rare D]", "Saint Gatling [Rare D]", "Saint Flame Launcher [Rare D]", "Saint Granade Launcher [Rare D]").

**Shields — 2 base × Lv 65/67/70 = 6.** Accretia: Sirius Protector (Lv 65) / Advanced Sirius Protector (67) / Patron Sirius Protector (70). Bellato/Cora: "Prokion Shield" (65, spelled Prokion) / Advanced Procyon Shield (67) / Patron Procyon Shield (70). Bellato and Cora use the same Shield item but the server has separate combine rows. Grade results: Lv 65 B = Normal + " [Rare B]", D = Normal + " [Rare D]" (no C). Lv 67/70 B = "Intense " + Normal, C = "Solid " + Normal + " [Type C]" (Bellato/Cora Lv 67/70 C has the in-game typo "Sirus": "Solid Advanced Sirus Protector [Type C]"), D = "Advanced/Patron Procyon Shield [Rare D]" for both races.

## Materials, fees and chances

**Weapons (same for all 11 at a given level):** Lv 65 — Flawless Metallic Crystal ×150, Mega Energy Core ×14, ore A ×150, ore B ×150, fee 2,500,000,000 Money. Lv 67 — ×200 / ×21 / ×200 / ×200, fee 3,000,000,000. Lv 70 — ×250 / ×35 / ×250 / ×250, fee 3,500,000,000.

**Shields:** Lv 65 — Flawless ×75, MEC ×7, Teitalrous ×150, Tutalian ×150, fee 1,300,000,000. Lv 67 — ×100 / ×11 / ×200 / ×200, fee 1,500,000,000. Lv 70 — ×125 / ×18 / ×250 / ×250, fee 1,800,000,000.

**Slots (5):** (1) Normal item ×1 — weapon: "Random Normal Weapon Box Level 65-70"; shield: "its normal Shield source". (2) Flawless Metallic Crystal — Monster Drop. (3) Mega Energy Core — Cash Shop. (4) Ore A. (5) Ore B in With Ore mode, or "Lv.{level} Type {B|C|D} Weapon/Shield Recipe" ×1 from Gacha Box in Recipe mode.

**Chances (same for weapons and shields at a level):** Lv 65 With Ore — B 20%, D 1%, Fail 79%. Recipe — B 40%, D 8%. No C. Lv 67 With Ore — B 14%, C 5.5%, D 0.5%, Fail 80%. Recipe — B 30%, C 15%, D 5%. Lv 70 With Ore — B 10%, C 4.8%, D 0.2%, Fail 85%. Recipe — B 20%, C 10%, D 3%.

**Ore sources:** each ore shows "obtained from Processing {Color} Ore +1 / +2 / +3" with the three raw-ore icons. Color map: Blue = Crotalian/Baytalrous, Red = Motalian/Niotalrous, Yellow = Tutalian/Teitalrous, Green = Setalian/Dutalrous, Black = Newtalian/Protalrous.

## Where the icons come from (do not change without re-mapping)

All icon numbers below were resolved from the `public/icons/*-icon-mapping.tsv` files (2026-11-28). The icon is the **Normal item's own icon** — B/C/D results share it (verified: e.g. "Saint Beam Saver [Rare B]" and "Saint Beam Saber [Rare D]" both use icon 228, the same as the Normal item).

- **Weapon icons** (`icons/weapon/`): Lv 65/67 share one icon, Lv 70 has its own. Beam Saber 228/262, Beam Sword 229/263, Bulova 230/264, Beam Pressure 231/265, Staff 237/271, Lance 232/266, Siege Bow 233/267, Gatling 234/268, Flame Launcher 235/269, Grenade Launcher 238/272, Wing 236/270.
- **Shield icons** (`icons/shield/`): Accretia (Sirius Protector) 47 for all levels; Bellato/Cora (Procyon Shield) 48 for all levels.
- **Materials** (`icons/resource/`): Flawless Metallic Crystal 346, Mega Energy Core 347. Processed ores: Newtalian 20, Protalrous 15, Crotalian 16, Baytalrous 11, Setalian 19, Dutalrous 14, Motalian 17, Niotalrous 12, Tutalian 18, Teitalrous 13.
- **Recipes** (`icons/resource/`): "Coupon Material \<Normal Name\> (Recipe B/C/D)" — one icon per weapon/shield × level × grade. Recipe names use the **typo base name at all levels** (e.g. "Coupon Material Advanced Saint Beam Saver (Recipe B)" = 382, "Coupon Material Patron Burova (Recipe B)" = 434). The full per-combo list lives in `combine.js` (`recipeIcons`).
- **Raw ores** (`icons/ore/`): Black +1/+2/+3 = 15/14/13, Blue = 3/2/1, Green = 12/11/10, Red = 6/5/4, Yellow = 9/8/7.

**To add a category** (Armor, Booster, Accessory, Other): add its combos to the `COMBOS` array in `combine.js` with the same shape (`id, cat, base, level, race, name, icon, iconCat, oreA, oreB, mat, chances, results, recipeIcons`) and the pill in `combine.html` will start showing them. No CSS change needed.
