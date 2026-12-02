# RF NEVERMIND — Donate List

The files in this directory power the right-column Donate List page through CKEditor. They follow the `public/serverrate` typography, colors, and CKEditor live-loader pattern as Server Rate, NPC List, and Drop List — but the layout here is a full redesign, built with CSS only. **No images:** every visual is CSS (grid backdrop, glow, orbit rings, coin discs, shine sweep) plus Font Awesome icons.

- `donatelist.html` — hero, "How to donate" 3-step strip, ticker, Battlepass promo, Cash Coin calculator, Premium plans, and NVM Patron Coupons. Only the **IDR price** is written here — except the Battlepass rows (promo + levels), whose three prices are written out (see below). Coupon "You will get" items that have tooltip data carry a `<span class="nvm-donate__tt" data-tt="...">` with a 20px icon + magnifier badge (see below); the Normal item of the player's choice and Money Potion stay plain text. A slim sticky Topup bar sits at the end of the section (phones only, CSS hides it on desktop).
- `donatelist.css` — scoped styles using the Server Rate tokens (`--nvm-bg #101b28`, `--nvm-line #2a3a4c`, `--nvm-text #eaf2f8`, `--nvm-muted #b2c0ce`, `--nvm-cyan #69e4f2`, inner panel `#152434`, gold `#f2c56b` for Premium only). Base font 15px / 1.5, section head h3 18px weight 600, radius 6px. Clean by design: no ticker, no particles, no scan beam, no entrance stagger, no hover lift, no animated price ticks — the only motion left is the small live-dot pulse and the calculator meter. Plus the 3-step strip, coupon tooltip items + badges, the sticky mobile Topup bar, and the floating in-game tooltip (`.nvm-donate__tooltip`, top-level rules — the tooltip element is appended to `<body>` by the JS, so it cannot live under the `#nvm-donatelist` prefix; same exception as combine's `.nvm-combine__tooltip`).
- `donatelist.js` — derives PHP and USD prices from the IDR price, Cash Coin calculator with quick chips and an amount meter, and per-day cost. Prices are set instantly, no count-up animation. No timer. The calculator starts at 250,000 CC (the minimum) so "Your price" shows real prices on load (owner 2026-12-02). It also fetches `tooltip-data.json` from raw GitHub and renders the in-game tooltip for coupon items — the same system as the combine guide (resource branch only: Title / Type / Action / [Description], hover on desktop, tap on touch, 1px border in the title colour).
- `loader.html` — CKEditor bootstrap. Install its contents in CKEditor **once**; it automatically retrieves HTML, CSS and JS from GitHub. Unchanged by this redesign.

For future content, layout or price changes, edit only `donatelist.html`, `donatelist.css` or `donatelist.js`. No need to paste the loader again. The loader only needs changing if the integration architecture itself changes.

The loader uses the latest GitHub commit to refresh assets and falls back to the main branch when GitHub API access fails.

## What the player sees

- **Hero** — big title, live pulse dot, three stat tiles (1:10 Cash Coin rate, 52 packages, IDR · PHP · USD), and a static orbit mark: a coin core with two dashed rings (no spin, no float).
- **How to donate** (owner 2026-12-02) — a 3-step strip directly under the hero, above Topup Now: ① Pick a package below ② Tap Topup Now — Indonesia via GameCP, international via Discord DM ③ Pay with QRIS or bank transfer — Cash Coin is added automatically. Numbered circles + Font Awesome icons, one short line each; stacks to one column on phones.
- **Cash Coin calculator** — a large input that formats itself with thousand separators as the player types (1000 becomes 1,000), quick-amount chips for all 9 package amounts (250,000 up to 100,000,000), an amount meter scaled to 100,000,000 CC, and a compact 'Your price' readout: three rows, one per currency — cyan FA currency icon + code on the left, white bold amount right-aligned. **The calculator starts at 250,000 CC (the minimum)**, so "Your price" shows Rp25,000 / ₱100 / $2 on load instead of 0 / 0 / 0 (owner 2026-12-02).
- **Golden Battlepass promo** — a gold-accented panel right after Topup Now, always visible (not a collapsible group). Header with a PROMO · 5 PEOPLE ONLY tag; lead line (Silver free, Gold 250 levels: Permanent Magnet Lv250, 8-piece rental fullsets, Enhancer &amp; Protector, BP EXP Potion); a highlighted promo callout ($34 = +3 levels for the first 5 buyers, then $34 = +1 level; extra levels $1.67 / level); 4 rows in the Premium row style — +1 Level (base), +3 Levels (BEST DEAL, normal $37 struck, save $3), +150 Levels (normal $282 struck, save $48), +250 Levels (MAX LEVEL, normal $449 struck, save $115). Each row has the promo price in three currencies and the two buy pills. Prices here are written out in all three currencies (static), NOT auto-derived — each promo row shows a promo price AND a struck normal price, and the +1 and +3 rows share the same Rp500,000, so the USD bump in donatelist.js would push one to $35; the BP rows carry no `data-nvm-donate-price-cell` / `data-nvm-donate-idr` and the JS leaves them alone. Keep the three prices in sync with the patch log (public/patchlogs/patchlogs.html, 28 Nov 2026 entry). Below the Golden rows, a gold divider and a **Battlepass Levels — LEVELS ONLY** sub-section: 4 standalone level packs for players who already own Gold (BP EXP Potion only, no Activator) — +1 Level Rp25,000, +10 Levels Rp240,000 ($1.60/level, save $1), +50 Levels Rp1,200,000 ($1.60/level, save $4), +100 Levels Rp2,300,000 (BEST VALUE, $1.53/level, save $13). These rows are static too, in a darker companion style so Golden stays the hero. Descriptive / marketing text on this page uses USD only — no Rp in save, normal, per-level or FROM prices — so the page reads as a global server, not an Indonesian one (owner 2026-11-28). The three-currency price columns (IDR / PHP / USD) stay as-is; only the descriptive text is USD-only. Premium treatment (28 Nov 2026): gold gradient top accent bar on the panel, filled gold tags (dark text on gold), gold-tinted panel title, a featured gold-tinted BEST DEAL row, gold-tinted buy pills inside the BP panel, and a gold divider + subhead for the Levels section.
- **Topup Now** — a panel right after the How to donate strip with a short bilingual note and two buttons: 🇮🇩 Topup Now (Indonesia) links to the GameCP donation page (`gcp.rfnvm.com/index.php?do=user_donations`, donations 24 hours via GameCP), Topup Now (International) links to the owner's Discord profile (`discordapp.com/users/1271431821690802221`, PM for international donations). The two paragraphs were shortened 2026-12-02 (same meaning, same links, fewer words).
- **Premium Service first, no cards** — Premium is the same simple full-width list as Cash Coin, not cards: 2 rows, each with the plan name and its perks (Bonus PC Cafe, +100% EXP Gain Rate, +4%/+5% Attack, 3%/4% Defense, Rp1,667 / day) on the left and the IDR / PHP / USD prices on the right in fixed-width aligned columns, at a larger 15px so the prices read bigger. The 60 Days row keeps a small LONGEST DURATION tag. Dead plan-card CSS was removed. After Topup Now comes the always-visible Golden Battlepass promo panel, then three collapsible groups — Premium Service, Cash Coin (calculator + packages), NVM Patron Coupons — each a <details> with a summary header (icon, title, meta, caret). Cash Coin is open by default; Premium and Coupons start closed so the page stays compact. The groups are an accordion: opening one closes the others. The summary header has a hover highlight and a gentle caret bounce (2.2s, only while closed) so it reads as clickable; the caret rotates 180° when open. Closed groups have a rotating conic-gradient border (3s, linear): a bright cyan light arc travels around the 2px border while the rest stays a dim cyan — an animated gradient border / border glow / rotating conic gradient, like the Battle Pass dropdown on rftempest.com/donate. Implemented with @property --nvm-border-angle so the angle animates; the border is a double background (solid color as padding-box, conic gradient as border-box). The effect stops when the group is open (plain 1px border again). The Cash Coin group keeps the nvm-donate__coin class on the <details> itself so the calculator JS (input.closest('.nvm-donate__coin')) still finds it. The order on the page is How to donate → Topup Now → Golden Battlepass → Premium Service → Cash Coin → NVM Patron Coupons. Every package row ends at the far right, INSIDE the row, with two small pill buttons — 🇮🇩 Beli Sekarang (ID) to the GameCP donation page and a globe icon + Buy Now (International) to the owner's Discord — so a player can buy straight from the row they are looking at. The flag emoji renders as the letters "ID" on Windows, so the text label is part of the button on purpose. Cash Coin package rows are divs with role="button" (not <button>), because links cannot live inside a button; keyboard fill works via Enter / Space. Prices are shown as Font Awesome currency icons + amount (rupiah-sign 25,000, peso-sign 100, dollar-sign 2 — the site loads Font Awesome Free 6.7.1, which has all three), the amount in one white bold color. The row name flexes (flex:1) so the prices block is pushed to the far right, snug against the buy pills. Each currency group is a fixed-width right-aligned column (IDR 100px, PHP 68px, USD 48px) with a 10px gap between groups (12px on Premium rows), so every amount ends on the same vertical line across all rows — like a table with invisible grid lines. The currency icons are cyan (var(--nvm-cyan)) so they stand out against the dark rows. Spacing between the three currency groups uses margin-left on each following group, not flex gap: the coupon rows live inside <summary>, where flex gap was observed not to apply (coupon rows rendered with no space between groups while Cash Coin rows had gaps), and margins work the same whether or not the container is flex. Price spans are written adjacent (no whitespace between them) so the spacing is exactly the margin everywhere. NOTE (2026-11-18): four rules once lost their `#nvm-donatelist` prefix in an edit and silently became dead ID selectors (tier-name flex, tier-prices flex, tier-price, premium tier-prices) — that is why the prices sat in the middle and the coupon rows had no gaps. Every rule in donatelist.css must start with `#nvm-donatelist `; audit for bare `#nvm-donate__` selectors after any edit.
- **Cash Coin Packages** — a simple vertical list, not a card grid (the 9-card grid overflowed: long IDR prices like Rp10,000,000 were cut off inside the narrow price tiles). Each row is one GameCP package, from 250,000 CC (Rp25,000, minimum) to 100,000,000 CC (Rp10,000,000), full-width so the prices never clip: coin amount on the left, IDR / PHP / USD on the right in fixed-width aligned columns (118px / 84px / 64px, narrower on small screens) so every row's prices line up. No (01)–(11) numbers are shown on the website — those only order the GameCP Topup dropdown. Tapping a row fills the Cash Coin calculator above with that amount (rows reuse the calculator's quick-chip handler via `data-nvm-donate-coins`, and highlight with `.is-active` when they match).
- **NVM Patron Coupons** — three groups (Weapon, Armor, Shield), 11 rows each, in the same order as the GameCP Topup dropdown (Lv70 first, routes D > C > B > Ore). Each row is a `<details>` that opens to a "You will get" list: 1x Normal item of the player's choice (weapon family / armor slot + class / shield by race), Flawless Metallic Crystal, Mega Energy Core, ore(s), 1x Recipe Piece on B/C/D routes (or a second ore on Ore routes), and Money Potion 100,000,000 as the combine-fee refund. **In-game tooltips (owner 2026-12-02):** every item in the list that has tooltip data shows a small 20px icon + magnifier badge — hover it on desktop or tap it on touch and the same in-game tooltip as the combine guide appears (Title / Type / Action / [Description], 1px border in the title colour). Keys come from `public/combine/tooltip-data.json` (fetched live from raw GitHub): Flawless `r-flawless`, Mega Energy Core `r-mec`, ores `r-newtalian` / `r-crotalian` / `r-setalian` / `r-motalian` / `r-tutalian` + secondaries `r-niotalrous` / `r-baytalrous` / `r-dutalrous` / `r-protalrous` / `r-teitalrous`, recipes `r-recipe-{weapon|armor|shield}-{65|67|70}-{b|c|d}` — 244 tooltip items across the 33 coupons. The Normal item of the player's choice and Money Potion have no tooltip data and stay plain text (no badge, no fake tooltip). No item codes anywhere on the page — names + icons only. Quantities come from the combine TSVs: Weapon Lv65 150 Flawless / 14 MEC / 150 ore / 25 Money Potion, Lv67 200 / 21 / 200 / 30, Lv70 250 / 35 / 250 / 35; Armor and Shield are half that (Lv65 75 / 7 / 150 / 13, Lv67 100 / 11 / 200 / 15, Lv70 125 / 18 / 250 / 18). Ore depends on the choice: weapon family (Melee Newtalian, Staff/Grenade Crotalian, Bow/Throwing Knife Setalian, Gatling Motalian, Launcher Tutalian), armor slot (Helmet Motalian + Niotalrous, Upper Teitalrous + Tutalian, Lower Setalian + Dutalrous, Gloves Crotalian + Baytalrous, Shoes Newtalian + Protalrous), shield is fixed (Teitalrous + Tutalian). No combine chance is shown — will-get only.
- **Premium Service** — compact cards, 30 Days and 60 Days, with feature checklists, per-day cost, and prices in three equal tiles (IDR, PHP, USD same size). The 60-day card is the featured one: gold accents, a top badge strip, and a slow shine sweep. Hovering a card lifts it and lights its border.
- **Sticky mobile Topup bar (owner 2026-12-02)** — on phones only (max-width 700px), a slim fixed bottom bar with one big Topup Now button (GameCP donation link) + a small "International? Discord DM" link, so donating is one tap away from anywhere on the page. The section gets bottom padding on mobile so the bar never covers the last rows. Desktop has no bar. **Live fix 2026-12-02:** `donatelist.js` moves the bar out of the section to `<body>` on load — `position:fixed` inside the section anchored to the transformed CKEditor wrapper on the live page, so the bar scrolled away with the page instead of staying pinned. The moved bar is styled by top-level `body > .nvm-donate__stickybar` rules (colours written out, the `--nvm-*` tokens live on `#nvm-donatelist`); the scoped rules stay for the in-section bar when JS is off.
- **Compact by design** — the hero, calculator, and cards use tight spacing so the page stays short even as items are added. The plan grid is `repeat(auto-fill, minmax(230px, 1fr))`: adding a new Premium card in the HTML automatically wraps it into the grid, no CSS change needed. All animation is kept: entrance stagger, ticker, orbit, shine, price ticks, and hover lift.
- **Motion** — almost none, on purpose: the only motion is the small live-dot pulse and the calculator meter fill. No entrance stagger, no ticker, no scan beam, no floating coins, no hover lift, and prices set instantly instead of ticking up. The page never depends on JS to appear.

## Prices — IDR is the only price you write

| # | Item | IDR (written in HTML) | PHP (auto) | USD (auto) |
|---|---|---|---|---|
| 1 | Cash Coin calculator (Rate 1:10) — minimum Rp25,000 = 250,000 Cash Coin | calculated from coin amount | calculated | calculated |
| 2 | (03) Cash Coin 250,000 | Rp25,000 | ₱100 | $2 |
| 3 | (04) Cash Coin 500,000 | Rp50,000 | ₱200 | $4 |
| 4 | (05) Cash Coin 1,000,000 | Rp100,000 | ₱400 | $7 |
| 5 | (06) Cash Coin 2,500,000 | Rp250,000 | ₱1,000 | $17 |
| 6 | (07) Cash Coin 5,000,000 | Rp500,000 | ₱2,000 | $34 |
| 7 | (08) Cash Coin 10,000,000 | Rp1,000,000 | ₱4,000 | $67 |
| 8 | (09) Cash Coin 25,000,000 | Rp2,500,000 | ₱10,000 | $167 |
| 9 | (10) Cash Coin 50,000,000 | Rp5,000,000 | ₱20,000 | $334 |
| 10 | (11) Cash Coin 100,000,000 | Rp10,000,000 | ₱40,000 | $667 |
| 11 | (01) Premium Service 30 Days | Rp50,000 | ₱200 | $4 |
| 12 | (02) Premium Service 60 Days | Rp100,000 | ₱400 | $7 |
| 13 | (12) Weapon Lv. 70 (D) | Rp150,000 | ₱600 | $12 |
| 14 | (13) Weapon Lv. 70 (C) | Rp125,000 | ₱500 | $11 |
| 15 | (14) Weapon Lv. 70 (B) | Rp105,000 | ₱420 | $10 |
| 16 | (15) Weapon Lv. 67 (D) | Rp100,000 | ₱400 | $9 |
| 17 | (16) Weapon Lv. 67 (C) | Rp75,000 | ₱300 | $8 |
| 18 | (17) Weapon Lv. 67 (B) | Rp70,000 | ₱280 | $7 |
| 19 | (18) Weapon Lv. 65 (D) | Rp55,000 | ₱220 | $6 |
| 20 | (19) Weapon Lv. 70 (Ore) | Rp50,000 | ₱200 | $5 |
| 21 | (20) Weapon Lv. 65 (B) | Rp40,000 | ₱160 | $4 |
| 22 | (21) Weapon Lv. 67 (Ore) | Rp35,000 | ₱140 | $3 |
| 23 | (22) Weapon Lv. 65 (Ore) | Rp25,000 | ₱100 | $2 |
| 24 | (23) Armor Lv. 70 (D) | Rp75,000 | ₱300 | $11 |
| 25 | (24) Armor Lv. 67 (D) | Rp65,000 | ₱260 | $10 |
| 26 | (25) Armor Lv. 70 (C) | Rp55,000 | ₱220 | $9 |
| 27 | (26) Armor Lv. 65 (D) | Rp50,000 | ₱200 | $8 |
| 28 | (27) Armor Lv. 70 (B) | Rp45,000 | ₱180 | $7 |
| 29 | (28) Armor Lv. 67 (C) | Rp40,000 | ₱160 | $6 |
| 30 | (29) Armor Lv. 67 (B) | Rp35,000 | ₱140 | $5 |
| 31 | (30) Armor Lv. 70 (Ore) | Rp30,000 | ₱120 | $4 |
| 32 | (31) Armor Lv. 65 (B) | Rp25,000 | ₱100 | $3 |
| 33 | (32) Armor Lv. 67 (Ore) | Rp20,000 | ₱80 | $2 |
| 34 | (33) Armor Lv. 65 (Ore) | Rp15,000 | ₱60 | $1 |
| 35 | (34) Shield Lv. 70 (D) | Rp75,000 | ₱300 | $11 |
| 36 | (35) Shield Lv. 67 (D) | Rp65,000 | ₱260 | $10 |
| 37 | (36) Shield Lv. 70 (C) | Rp55,000 | ₱220 | $9 |
| 38 | (37) Shield Lv. 65 (D) | Rp50,000 | ₱200 | $8 |
| 39 | (38) Shield Lv. 70 (B) | Rp45,000 | ₱180 | $7 |
| 40 | (39) Shield Lv. 67 (C) | Rp40,000 | ₱160 | $6 |
| 41 | (40) Shield Lv. 67 (B) | Rp35,000 | ₱140 | $5 |
| 42 | (41) Shield Lv. 70 (Ore) | Rp30,000 | ₱120 | $4 |
| 43 | (42) Shield Lv. 65 (B) | Rp25,000 | ₱100 | $3 |
| 44 | (43) Shield Lv. 67 (Ore) | Rp20,000 | ₱80 | $2 |
| 45 | (44) Shield Lv. 65 (Ore) | Rp15,000 | ₱60 | $1 |
| 46 | Golden Battlepass + 1 Level | Rp500,000 | ₱2,000 | $34 |
| 47 | Golden Battlepass + 3 Levels (promo, normal $37) | Rp500,000 | ₱2,000 | $34 |
| 48 | Golden Battlepass + 150 Levels (promo, normal $282) | Rp3,500,000 | ₱14,000 | $234 |
| 49 | Golden Battlepass + 250 Levels (promo, normal $449) | Rp5,000,000 | ₱20,000 | $334 |
| 50 | Battlepass + 1 Level (levels only, no Activator) | Rp25,000 | ₱100 | $2 |
| 51 | Battlepass + 10 Levels (levels only, $1.60/level, save $1) | Rp240,000 | ₱960 | $16 |
| 52 | Battlepass + 50 Levels (levels only, $1.60/level, save $4) | Rp1,200,000 | ₱4,800 | $80 |
| 53 | Battlepass + 100 Levels (levels only, $1.53/level, save $13) | Rp2,300,000 | ₱9,200 | $154 |

The (01)–(11) numbers are the GameCP package numbers, in the same order as the Topup > Donation dropdown (Premium first, then Cash Coin ascending). The website does not show the numbers — those only order the GameCP Topup dropdown.

Premium descriptions: 30 Days + Bonus PC Cafe +100% EXP Gain Rate, +4% Attack, 3% Defense; 60 Days + Bonus PC Cafe +100% EXP Gain Rate, +5% Attack, 4% Defense. Per-day cost is derived from the same IDR price (Rp1,667 / day for both plans).

## How the JS formula works

Rates are stored as `data-coin-per-idr`, `data-php-rate`, and `data-usd-rate` on the `#nvm-donatelist` section in `donatelist.html`:

- Cash Coin: **10 coins per Rp1** (Rate 1:10). IDR price = coins ÷ 10, rounded up.
- **$1 = Rp15,000** (owner decision 2026-11-19, back from Rp5,000)
- **₱1 = Rp250**

For every fixed plan, the HTML only carries `data-nvm-donate-idr="..."` on its price cell, e.g. `data-nvm-donate-idr="50000"`. `donatelist.js` fills the PHP and USD spans from that one number:

- PHP = IDR ÷ 250, rounded **up** to a whole peso.
- USD = IDR ÷ 15,000, rounded **up** to a whole dollar — then **bumped up within each section** (Premium, Cash Coin, Weapon, Armor, Shield) so no two rows in one section share the same whole-dollar price. Rows are sorted cheapest-first and each row's $ price is raised to at least $1 above the previous row's. So a player can always see that a higher-tier item costs more dollars than the one below it. The bump only touches USD; PHP is derived straight from IDR and is left alone. Example: Weapon Lv. 70 (D) Rp150,000 → base $10, bumped to $12 because the rows below it already take $2–$11.

Why bump instead of a smaller divisor? With ÷15,000, neighbouring IDR prices collapse into the same whole dollar (e.g. Weapon Rp35,000 and Rp40,000 both base $3; Armor Rp20,000, Rp25,000 and Rp30,000 all base $2). The owner (2026-11-19) wants the ÷15,000 rate back but with no duplicate $ prices inside a section, so the small colliding prices are raised until every row in the section is distinct. The bump is the minimum raise that achieves it: each section's $ prices end up as consecutive whole dollars from its cheapest row upward.

To change a price, change only the IDR number in `donatelist.html` (and the matching `data-nvm-donate-idr` on the per-day span). To add a new plan, copy a Premium card, change its name/features and its `data-nvm-donate-idr`, and leave the PHP/USD spans empty — the JS fills them (and re-runs the bump for that section). Example: 100,000 Cash Coin = Rp10,000 = ₱40 = $2.

These are internal rates, not the market rate. On 17 Nov 2026 the market mid-rate was about $1 = Rp18,275 and ₱1 = Rp286, with a 30-day low of about $1 = Rp17,889 and ₱1 = Rp284. The PHP rate sits about 13% below market, and below the 30-day low, so the IDR amount actually received should still cover the IDR price after international transfer fees. The USD rate (Rp15,000) sits about 18% below the market mid-rate, which covers typical transfer fees; the per-section bump can push individual rows further below market (e.g. Armor Lv. 70 (D) Rp75,000 shows $11, about Rp6,800 per dollar) — that is the trade-off for dollar prices that never repeat inside a section.

Typical haircut when receiving money from abroad: PayPal international receiving is about 4.4% + $0.30 plus a 3–4% FX conversion markup; Wise is about 0.5–1% plus a small fixed fee; bank wires add a flat $15–45. For small donations the total is usually 5–10%. The 13–18% rate buffer covers that, plus FX spread and rounding.

Change a rate by editing the `data-*` attributes in `donatelist.html`; the calculator and fixed plans use the same values.
