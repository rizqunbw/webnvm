#!/usr/bin/env python3
"""Generate the NPC shop data for public/npclist/ (shop-data.json,
shop-prices.json, shop-tooltip-data.json).

The directory page (npclist.html) lists
15 NPCs; every NPC that has a shop gets a "View shop" button that opens
the in-game Trade window with that NPC's items and prices.

Sources (all local, read-only):
  - NPCharacter.xlsx, sheets storecli + StoreList: shop rows (NPCName =
    shop name, MAPCode, Item1..Item200, PriceSet in storecli).
  - Item Excels in ~/workspace/rea-work: WeaponItem, BoxItem,
    baTteryItem, PotionItem, Helmet/Upper/Lower/Gauntlet/Shoe/Shield,
    AmuletItem, rIngItem, TrapItem, GuardTowerItem.
  - Language.xlsx: tooltip labels (same serials as the combine guide).
  - TimerItem.xlsx (via tooltip_gen.load_timer): rental durations.

SHOP RESOLUTION (from StoreList, verified 2026-12-04 — see report):
  - NPC Buffer -> 'NPC Buffer' (CouponMan, PriceSet 1055841): 3/3/1
    potions per race (ipbuf01-03 Bel, ipbuf04-06 Cora, ipbuf07 Acc).
  - One directory entry per StoreList shop row (owner fix 1, 2026-12-04):
    Weapon Type N [35—60] (63/63/68), Armor Type N [35—50] (120x3),
    Armor Type N [53—60] (45x3), Shield Type N [35—60] (12x3),
    Weapon Type A [35—40] (192x3), Weapon Type A [45—50] (192x3),
    Shield Type A [35—50] (96x3, previously excluded — now its own
    entry), Weapon Type B [35—55] (54/54/59), Armor Type B [35—55]
    (150x3), Shield Type B [35—55] (10x3). PriceSets: N 30, A 60,
    B weapon 90 / armor+shield 54.
  - NPC Dragon Knight -> 'Dragon Knight — NPC Boxes' (PriceSet 9900990):
    7 Random Normal boxes/race, 3,000,000,000 each (v1, verified).
  - Ore NPCs -> ONE entry 'Ore' (owner fix 4: the 6 Ore NPCs sell the
    identical 5 items, so one entry with race pills; variants kept are
    Durba/Bellato, Minohr/Cora, NC-69800/Accretia — Brook, Hoder and
    NC-13567 are dropped as exact duplicates). PriceSet 9900990.
  - NPC Elemental High -> 'NPC Elemental High' (Baffrium, Sette,
    PriceSet 2970297030, race -1): 17 accessories (8 amulet + 9 ring),
    3,000,000,000 each.
  - NPC Trap & Tower (Lv. 45-65) -> 'NPC Trap & Tower [45—65]'
    (SnaryHorn, Sette, PriceSet 9900991, race -1): 9 traps + 24 guard
    towers. Prices are ODD (10,000,001 for StdPrice 1) — that is what
    float32(9900991 x StdPrice x 1.01) gives; not a bug, not rounded.
  - NPC Dark Ambassador: 9 storecli rows, ListCount 0, ZERO items — an
    exchange NPC, not a shop. NO shop button.
  - Quest NPC: 2 rows (Crodiam Sette, Q-83A5 Elan), ListCount 0, ZERO
    items — a quest giver, not a shop. NO shop button.
  - Entry + nameplate names are the StoreList NPCName VERBATIM (owner
    fix 7): 'Dark Ambassador' (no 'NPC ' prefix), 'Dragon Knight —
    NPC Boxes', 'NPC Trap & Tower [45—65]' (brackets + em-dash).

RULES (same as the combine guide + v1 shop):
  - NO item codes are published: the public JSONs hold names + icons
    only. Codes are used here only as private lookup keys and never
    written out (tooltip keys are name slugs, never codes).
  - PRICES are COMPUTABLE (owner formula, verified numerically):
    NPC price = float32(PriceSet x StdPrice x 1.01), displayed as an
    integer (round half away from zero). StdPrice is read by header name
    (layouts differ per category). The generator asserts the worked
    checks and fails loudly on any mismatch. PriceSet = 0 would make
    every price 0 — no shop NPC here has PriceSet 0; if one ever
    appears, its price is left null and a warning is printed.
  - Prices are stored as ARRAYS aligned with each NPC's item list
    (not keyed by name: names repeat, e.g. 'Speed Potion' twice in
    Buffer, 'Epochal Guard Tower [Lv.45]' three times in Trap&Tower).
  - NEVER use StorePrice (it is the BANK storage fee, not the NPC price).
  - Race mapping (verified from item codes): storecli Race 0 = Bellato,
    1 = Cora, 2 = Accretia, -1 = all races. MAPCode NeutralA = Accretia
    HQ, NeutralB = Bellato HQ, NeutralC = Cora HQ, Sette = Sette.
  - RACE CURRENCY (owner fix 2, 2026-12-04; Language serials 10 Dalant,
    11 Disena, 12 CP): the currency is PER ITEM, from the item's race
    (Civil bitfield via race_serial: 6 Bellato -> Dalant, 7 Cora ->
    Disena, 8 Accretia -> CP). The Excel 'Money' column is NOT the
    price-type — it does not correlate with race (all 17 elemental
    items are Money 0 across all three races). All-races / multi-race
    items fall back to the shop variant's race; Sette shops (race -1)
    with an all-races item fall back to Disena. Price NUMBERS never
    change. Each shop-data.json item carries 'race' (bellato / cora /
    accretia / all) for the shop.js currency lookup.
  - UPGRADE (owner fix 6, 2026-12-04): the Upgrade row comes FROM THE
    DATA, never hardcoded. ItemUpCode (StoreList col 22 / storecli col
    224) observed values: '7F000000' on weapon shops, '7F555555' on
    armor/shield shops, 'FFFFFFFF' (-1) on shops whose items are not
    upgradeable (Ore, Buffer, Dragon Knight, Elemental, Trap&Tower).
    The low bits encode TALICS per upgrade level (owner: "slot 7, +6
    igno talic, ada favor talic") — the exact bit layout is pending a
    binary REA pass and is NOT claimed here; talics appear in the
    upgrade window, not the shop tooltip, so they do not affect the
    feather rule. The item Excel 'Upgrade' column is cross-checked
    against ItemUpCode per shop (7F shops: every item Upgrade == 7;
    FFFFFFFF shops: Upgrade 0 or no column); any disagreement is
    reported, never guessed. Upgrade 0 (Mining Tool iwmtb01, Ore shop
    FFFFFFFF) -> NO Upgrade row at all; 7 (Bone Knife iwkna35, Weapon
    Type N) -> 7 feathers.

TOOLTIP KEYS:
  - Boxes reuse the combine guide's tooltip-data.json keys (b-box-*).
  - Mining Tool + batteries reuse the v1 keys (n-mining-tool-*,
    n-battery-s/m/l).
  - Everything else gets a name-slug key ('n-<slug>'), deduplicated by
    content: identical tooltip content reuses the key; a colliding slug
    with different content gets '-i<icon>' (then '-2', ...).
  - Potion / trap / guard tower / amulet / ring tooltips follow the REA
    builders in ~/workspace/rea-work/tooltip-potion-trap-tower.md
    (2026-12-04): potion FUN_005fd180, trap FUN_005fe1d0, guard tower
    FUN_005fe6a0, amulet/ring FUN_005fd720 (NOT the armor builder — no
    Hand/Division/Skill/Durability/Def/Upgrade/Action rows). The Eff
    formatter is FUN_00600bb0 + FUN_00602cb0 (full 1-35 table, verified
    against the raw disassembly). Known gaps, never invented: potion
    Special Effects strings (EffCode 365 lives in PotionItemEffect data,
    report §6.5) and guard tower material rows (5 EDF slots, mapping
    unresolved, §6.6) are omitted; potion Type uses the KindClt-200
    hypothesis (§6.1); the Trade flag's Excel source is unresolved
    (§6.9) — every shop item here has IsExchange=1 and IsSell=1, so all
    render 'Possibility'.

Usage: python3 gen_shop_data.py   (writes the three JSONs next to itself)
"""
import sys
import os
import re
import json
import math
import struct

sys.path.insert(0, os.path.expanduser('~/workspace/rea-work'))
from tooltip_gen import (
    load_language, load_weapon, load_timer, parse_desc, grade_color_hex,
    TYPE_NAME_SERIAL, HAND_SERIAL, race_serial, SKILL_NAME_SERIAL,
    ammo_serial, fmt_duration,
)
import gen_armor_tooltip_data as gat

BASE = os.path.dirname(os.path.abspath(__file__))
REAW = os.path.expanduser('~/workspace/rea-work')

NPC_SHEET = os.path.join(REAW, 'NPCharacter.xlsx')
WEAPON_XLSX = os.path.join(REAW, 'WeaponItem.xlsx')
BOX_XLSX = os.path.join(REAW, 'BoxItem.xlsx')
BATTERY_XLSX = os.path.join(REAW, 'baTteryItem.xlsx')
POTION_XLSX = os.path.join(REAW, 'PotionItem.xlsx')
AMULET_XLSX = os.path.join(REAW, 'AmuletItem.xlsx')
RING_XLSX = os.path.join(REAW, 'rIngItem.xlsx')
TRAP_XLSX = os.path.join(REAW, 'TrapItem.xlsx')
TOWER_XLSX = os.path.join(REAW, 'GuardTowerItem.xlsx')

# Directory group -> (directory name, StoreList NPCName). One group per
# StoreList shop row (owner fix 1); the directory name IS the StoreList
# NPCName verbatim (owner fix 7). Every group has exactly one shop name.
GROUPS = {
    'buffer': ('NPC Buffer', 'NPC Buffer'),
    'weapon-n': ('Weapon Type N [35—60]', 'Weapon Type N [35—60]'),
    'armor-n-35-50': ('Armor Type N [35—50]', 'Armor Type N [35—50]'),
    'armor-n-53-60': ('Armor Type N [53—60]', 'Armor Type N [53—60]'),
    'shield-n': ('Shield Type N [35—60]', 'Shield Type N [35—60]'),
    'weapon-a-35-40': ('Weapon Type A [35—40]', 'Weapon Type A [35—40]'),
    'weapon-a-45-50': ('Weapon Type A [45—50]', 'Weapon Type A [45—50]'),
    'shield-a': ('Shield Type A [35—50]', 'Shield Type A [35—50]'),
    'weapon-b': ('Weapon Type B [35—55]', 'Weapon Type B [35—55]'),
    'armor-b': ('Armor Type B [35—55]', 'Armor Type B [35—55]'),
    'shield-b': ('Shield Type B [35—55]', 'Shield Type B [35—55]'),
    'dragon-knight': ('Dragon Knight — NPC Boxes',
                      'Dragon Knight — NPC Boxes'),
    'ore': ('Ore', 'Ore'),
    'elemental-high': ('NPC Elemental High', 'NPC Elemental High'),
    'trap-tower': ('NPC Trap & Tower [45—65]',
                   'NPC Trap & Tower [45—65]'),
}
# Ore: one group, one variant per race (owner fix 4 — the 6 Ore NPCs sell
# identical shops). Brook / Hoder / NC-13567 are dropped as exact
# duplicates of Durba / Minohr / NC-69800.
ORE_PICK = {'bellato': 'Durba', 'cora': 'Minohr', 'accretia': 'NC-69800'}

RACE = {0: 'bellato', 1: 'cora', 2: 'accretia', -1: 'all'}
RACE_LABEL = {'bellato': 'Bellato', 'cora': 'Cora',
              'accretia': 'Accretia', 'all': 'All races'}

BOX_TT = {
    'wp': 'b-box-weapon', 'hm': 'b-box-helmet', 'tp': 'b-box-upper',
    'lw': 'b-box-lower', 'gl': 'b-box-gloves', 'sh': 'b-box-shoes',
    'df': 'b-box-shield',
}

# Item code prefix -> (Excel file, main sheet, icon category, tooltip kind).
# Tooltip kinds: weapon / armor / box / battery / accessory / potion / trap / tower.
CATS = {
    'iw': (WEAPON_XLSX, 'WeaponItem', 'weapon', 'weapon'),
    'bx': (BOX_XLSX, 'BoxItem', 'box', 'box'),
    'it': (BATTERY_XLSX, 'baTteryItem', 'battery', 'battery'),
    'ip': (POTION_XLSX, 'PotionItem', 'potion', 'potion'),
    'ih': (None, 'helmet', 'helmet', 'armor'),
    'iu': (None, 'upper', 'upper', 'armor'),
    'il': (None, 'lower', 'lower', 'armor'),
    'ig': (None, 'gauntlet', 'gauntlet', 'armor'),
    'is': (None, 'shoe', 'shoe', 'armor'),
    'id': (None, 'shield', 'shield', 'armor'),
    'ia': (AMULET_XLSX, 'AmuletItem', 'amulet', 'accessory'),
    'ii': (RING_XLSX, 'rIngItem', 'ring', 'accessory'),
    'tr': (TRAP_XLSX, 'TrapItem', 'trap', 'trap'),
    'gt': (TOWER_XLSX, 'GuardTowerItem', 'guardtower', 'tower'),
}


def npc_price(priceset, stdprice):
    """NPC shop price = float32(PriceSet x StdPrice x 1.01), displayed as
    an integer (round half away from zero). Returns None when PriceSet
    is 0 (price would be 0 — flag, never publish a 0 price as real)."""
    if priceset in (None, 0):
        return None
    f64 = priceset * stdprice * 1.01
    f32 = struct.unpack('f', struct.pack('f', f64))[0]
    return int(math.floor(f32 + 0.5)) if f32 >= 0 else -int(math.floor(-f32 + 0.5))


def rgb(c):
    return '#%02X%02X%02X' % c


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def load_generic(path, sheet):
    """Code -> full row dict for a simple item Excel (header row 1)."""
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[1]
    out = {}
    for row in rows[2:]:
        if row and isinstance(row[0], str) and row[0]:
            out[row[0]] = dict(zip(hdr, row))
    return out


def load_descs(path, dec_sheet, desc_sheet):
    """Code -> description text (decrypt ListID/Descript -> desc Count)."""
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[desc_sheet]
    descs = {}
    for row in ws.iter_rows(values_only=True):
        if row and isinstance(row[0], int):
            descs[row[0]] = row[1] or ''
    ws = wb[dec_sheet]
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[1]
    keycol = ('Descript' if 'Descript' in hdr else
              'Descripton' if 'Descripton' in hdr else
              'Description' if 'Description' in hdr else
              'ListID' if 'ListID' in hdr else None)
    # NOTE: 'ListID' is the decrypt row's own category number (13 potion,
    # 26 trap, 25 tower, 10 amulet, 9 ring, 15 battery) — NOT a desc
    # pointer. Using it as the key returned the wrong text (e.g. the
    # Bellato Speed Potion got "Potion exclusive for Cora", the Bellato
    # guard tower got the Cora tower text, batteries got an empty desc).
    # The desc pointer is always Descript/Descripton/Description.
    out = {}
    for row in rows[2:]:
        if row and isinstance(row[0], str):
            dc = row[hdr.index(keycol)] if keycol else None
            out[row[0]] = descs.get(dc, '') if dc is not None else ''
    return out


def weapon_tooltip_entry(lang, weapons, dec, descs, timer, code):
    """One weapon tooltip entry, same shape as gen_tooltip_data.py."""
    it = weapons[code]
    exp1 = it.get('ExpertID1')
    if exp1 is None or exp1 == -1:
        skill = lang[103]
    else:
        sk_name = lang[SKILL_NAME_SERIAL.get(exp1, 866)]
        if it.get('ExpertLim1', 99) >= 99:
            skill = lang[873] % sk_name
        else:
            skill = lang[874] % (sk_name, it['ExpertLim1'])
    lvl = it['LevelLim']
    uplvl = it.get('UpLevelLim')
    lvl_txt = f"{lvl} - {uplvl}" if uplvl not in (None, -1) else f"{lvl}"
    d = dec.get(code, {})
    dc = d.get('Description')
    desc_text = descs.get(dc, '') if dc is not None else ''
    segs = [[t, rgb(col)] for t, col in parse_desc(desc_text)]
    rental = None
    if it.get('IsTime'):
        secs = timer.get(it['ToolTip'])
        if secs is not None:
            rental = fmt_duration(secs)
    am = ammo_serial(it)
    ammo = None
    if am is not None:
        ammo = [lang[s] for s in am] if isinstance(am, list) else lang[am]
    rs = race_serial(it.get('Civil'))
    return {
        'name': it['Name'],
        'icon': it['Icon'], 'iconCat': 'weapon',
        'titleColor': grade_color_hex(it.get('Grade')),
        'type': lang[TYPE_NAME_SERIAL.get(it.get('Type'), 18)],
        'level': lvl_txt, 'levelRed': False,
        'hand': lang[HAND_SERIAL.get(it.get('FixPart'), 82)],
        'race': lang[rs] if isinstance(rs, int) else rs,
        'skill': skill,
        'ammo': ammo,
        'durability': lang[888] if not it.get('DurUnit') else f"{it['DurUnit']} / {it['DurUnit']}",
        'attack': f"{it['GAMinAF']} - {it['GAMaxAF']}",
        'force': f"{it['MAMinAF']} - {it['MAMaxAF']}",
        'element': lang[103], 'special': lang[103],
        'upgrade': int(it.get('Upgrade') or 0),
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'rental': rental,
        'desc': segs,
    }


def armor_tooltip_entry(lang, cat, items, dec, descs, code):
    """One armor/shield tooltip entry (REA FUN_005fc6e0), same shape as
    gen_armor_tooltip_data.py."""
    it = items[code]
    exp1 = it.get('ExpertID1')
    if exp1 is None or exp1 == -1:
        skill = lang[103]
    else:
        sk_name = lang[gat.SKILL_SERIAL.get(exp1, 866)]
        if it.get('ExpertLim1', 99) >= 99:
            skill = lang[873] % sk_name
        else:
            skill = lang[874] % (sk_name, it['ExpertLim1'])
    lvl = it['LevelLim']
    uplvl = it.get('UpLevelLim')
    lvl_txt = f"{lvl} - {uplvl}" if uplvl not in (None, -1) else f"{lvl}"
    d = dec.get(code, {})
    dc = d.get('Descripton')
    desc_text = descs.get(dc, '') if dc is not None else ''
    segs = [[t, rgb(col)] for t, col in parse_desc(desc_text)]
    tol = [it.get('FireTol') or 0, it.get('WaterTol') or 0,
           it.get('SoilTol') or 0, it.get('WindTol') or 0]
    names_e = ['Fire', 'Water', 'Earth', 'Wind']
    parts = [f"{n} {int(v)}" for n, v in zip(names_e, tol) if v]
    element = ', '.join(parts) if parts else lang[103]
    effects = []
    for k in range(1, 5):
        code_e = it.get(f'Eff{k}Code')
        if code_e:
            effects.append(fmt_effect_full(lang, code_e,
                                           it.get(f'Eff{k}Unit') or 0))
    special = effects if effects else lang[103]
    rs = race_serial(it.get('Civil'))
    division = None if str(it.get('Civil')) == '00001000' else lang[865]
    return {
        'kind': 'armor',
        'name': it['Name'],
        'icon': it['IconID'], 'iconCat': cat,
        'titleColor': grade_color_hex(it.get('ItemGrade')),
        'type': lang[gat.ARMOR_TYPE_SERIAL[it.get('KindClt')]],
        'level': lvl_txt, 'levelRed': False,
        'hand': lang[83] if it.get('KindClt') == 7 else None,
        'race': lang[rs] if isinstance(rs, int) else rs,
        'division': division,
        'skill': skill,
        'durability': lang[888] if not it.get('DurUnit') else f"{it['DurUnit']} / {it['DurUnit']}",
        'avgDefPwr': int(it['DefFc']),
        'avgDefRange': f"{float(it['DefGap']) * 10:.2f}",
        'defSuccessRate': gat.def_success_rate(it),
        'element': element,
        'special': special,
        'upgrade': int(it.get('Upgrade') or 0),
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'rental': None,
        'desc': segs,
    }


def fmt_cast_delay(lang, ms):
    """FUN_005fa060 (ms -> text): minutes = int(ms/60000.0), seconds =
    (ms - minutes*60000)/1000.0; renders '%s%.1fsecs' (3316) with the
    minutes part '%d minutes' (2045) when > 0."""
    ms = float(ms or 0)
    minutes = int(ms / 60000.0)
    seconds = (ms - minutes * 60000.0) / 1000.0
    prefix = (lang[2045] % minutes + ' ') if minutes else ''
    return lang[3316] % (prefix, seconds)


def accessory_tooltip_entry(lang, cat, items, descs, timer, code):
    """One amulet/ring tooltip entry (REA FUN_005fd720 — NOT the armor
    builder; report §4). Rows: Title / Required Level (always) / Type
    (39 Amulet / 40 Ring) / Race / Special Effects (up to 4, 'None'
    fallback) / Element / Rental (timed only) / Action (display-path
    icons — owner fix 5: ALWAYS shown, the Trade row is builder-only
    and filtered by the display layer, REA B.3) / [Description] /
    [Price info]. Confirmed ABSENT: Hand, Division, Required Skill,
    Durability, Avg. Def. Pwr./Range, Defense Success Rate, Upgrade.
    Tolerances use the lowercase fire/water/soil/wind columns."""
    it = items[code]
    lvl = it['LvLim']
    uplvl = it.get('UpLevelLim')
    lvl_txt = f"{lvl} - {uplvl}" if uplvl not in (None, -1) else f"{lvl}"
    desc_text = descs.get(code, '')
    segs = [[t, rgb(col)] for t, col in parse_desc(desc_text)]
    tol = [it.get('fire') or 0, it.get('water') or 0,
           it.get('soil') or 0, it.get('wind') or 0]
    names_e = ['Fire', 'Water', 'Earth', 'Wind']
    parts = [f"{n} {int(v)}" for n, v in zip(names_e, tol) if v]
    element = ', '.join(parts) if parts else lang[103]
    effects = []
    for k in range(1, 5):
        code_e = it.get(f'EffCode{k}')
        if code_e:
            effects.append(fmt_effect_full(lang, code_e,
                                           it.get(f'EffUnit{k}') or 0))
    special = effects if effects else lang[103]
    rs = race_serial(it.get('Civil'))
    rental = None
    if it.get('IsTime'):
        secs = timer.get(it.get('ToolTip'))
        if secs is not None:
            rental = fmt_duration(secs)
    return {
        'kind': 'accessory',
        'name': it['Name'],
        'icon': it['IconID'], 'iconCat': cat,
        'titleColor': grade_color_hex(it.get('ItemGrade')),
        'type': lang[gat.ARMOR_TYPE_SERIAL[it.get('KindClt')]],
        'level': lvl_txt, 'levelRed': False,
        'race': lang[rs] if isinstance(rs, int) else rs,
        'special': special,
        'element': element,
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'rental': rental,
        'desc': segs,
    }


# Potion Type (group-2 table, FUN_005ca9f0): index -> Language serial.
POTION_TYPE_SERIAL = [41, 42, 43, 44, 45, 46, 1736, 1737]
# Potion Target bytes (DAT_00b12b28) and Use Status (DAT_00b00e28).
POTION_TARGET_SERIAL = [3315, 2997, 1283, 851, 58]
POTION_USE_STATUS_SERIAL = [3546, 3548, 3547, 3604]


def potion_tooltip_entry(lang, items, descs, timer, code):
    """One potion tooltip entry (REA FUN_005fd180; report §1). Rows:
    Title / Required Level (only if UpLevelLim != -1) / Type (group 2) /
    Race / Target rows / Cast Delay (always) / Use Status / Action
    (display-path icons — owner fix 5; the Trade row is builder-only
    and filtered, REA B.3) / [Description] / [Price info]. NO Quantity
    (live stack count), NO Special Effects rows — the potion effect
    strings come from PotionItemEffect data via FUN_006021d0 (EffCode
    365 is outside the 1-35 table) and cannot be computed from
    PotionItem.xlsx alone (report §6.5), so they are omitted, never
    invented. Type index is the KindClt-200 hypothesis (§6.1); Race /
    Target / Cast Delay / Use Status are derived per §6.2-6.4."""
    it = items[code]
    idx = (it.get('KindClt') or 0) - 200
    type_txt = (lang[POTION_TYPE_SERIAL[idx]] if 0 <= idx < 8
                else lang[1654])
    target = [lang[s] for s, ch in zip(POTION_TARGET_SERIAL,
                                       str(it.get('ActTarget') or '')[:5])
              if ch == '1']
    uplvl = it.get('UpLevelLim')
    lvl_txt = None
    if uplvl not in (None, -1):
        lvl_txt = f"{it.get('LevelLim')} - {uplvl}"
    desc_text = descs.get(code, '')
    segs = [[t, rgb(col)] for t, col in parse_desc(desc_text)]
    rs = race_serial(it.get('Civil'))
    rental = None
    if it.get('IsTime'):
        secs = timer.get(it.get('ToolTip'))
        if secs is not None:
            rental = fmt_duration(secs)
    use = it.get('UseState') or 0
    use_txt = (lang[POTION_USE_STATUS_SERIAL[use]] if 0 <= use < 4
               else lang[3546])
    return {
        'kind': 'potion',
        'name': it['Name'],
        'icon': it['IconID'], 'iconCat': 'potion',
        'titleColor': grade_color_hex(it.get('ItemGrade')),
        'type': type_txt,
        'level': lvl_txt, 'levelRed': False,
        'race': lang[rs] if isinstance(rs, int) else rs,
        'target': target,
        'castDelay': fmt_cast_delay(lang, it.get('ActDelay')),
        'useStatus': use_txt,
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'rental': rental,
        'desc': segs,
    }


def trap_tooltip_entry(lang, items, descs, timer, code):
    """One trap tooltip entry (REA FUN_005fe1d0; report §2). Rows: Title /
    Type ('Trap' 62; 'Nuclear Bomb' 3317 when Type == 1 — the Excel
    column behind the flag is unproven, §6.8) / Required Level (only if
    LvLim != 0) / Quantity-or-blank (live count; blank on the website) /
    Rental (timed only) / Action (display-path icons in the second blank
    line's slot — owner fix 5) / [Description] / [Price info]. No combat
    stats are ever shown. The Trade row is builder-only and filtered
    (REA B.3) — never rendered."""
    it = items[code]
    desc_text = descs.get(code, '')
    segs = [[t, rgb(col)] for t, col in parse_desc(desc_text)]
    lvl = it.get('LvLim')
    rental = None
    if it.get('IsTime'):
        secs = timer.get(it.get('ToolTip'))
        if secs is not None:
            rental = fmt_duration(secs)
    return {
        'kind': 'trap',
        'name': it['Name'],
        'icon': it['Icon'], 'iconCat': 'trap',
        'titleColor': grade_color_hex(it.get('ItemGrade')),
        'type': lang[3317] if it.get('Type') == 1 else lang[62],
        'level': f"{lvl}" if lvl else None, 'levelRed': False,
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'rental': rental,
        'desc': segs,
    }


def tower_tooltip_entry(lang, items, descs, timer, code):
    """One guard tower tooltip entry (REA FUN_005fe6a0; report §3). Rows:
    Title / Type ('Guard Tower' 61) / blank / '[requried material]'
    (typo verbatim, serial 905) / material rows / Action (display-path
    icons — owner fix 5) / [Description] / [Price info]. The material
    rows come from 5 EDF slots whose Excel mapping is unresolved (§6.6),
    so they are omitted, never guessed. No Required Level row, no Race
    row, no stats; the builder emits no Rental row either. The Trade
    row is builder-only and filtered (REA B.3) — never rendered."""
    it = items[code]
    desc_text = descs.get(code, '')
    segs = [[t, rgb(col)] for t, col in parse_desc(desc_text)]
    return {
        'kind': 'tower',
        'name': it['Name'],
        'icon': it['Icon'], 'iconCat': 'guardtower',
        'titleColor': grade_color_hex(it.get('ItemGrade')),
        'type': lang[61],
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'desc': segs,
    }


class TTKeys:
    """Name-slug tooltip keys, deduplicated by content (never codes)."""

    def __init__(self):
        self.entries = {}
        self.by_key = {}

    def add(self, base, entry):
        key = 'n-' + slug(base)
        if key in self.by_key:
            if self.by_key[key] == entry:
                return key
            cand = key + '-i' + str(entry['icon'])
            if cand in self.by_key:
                if self.by_key[cand] == entry:
                    return cand
                n = 2
                while f"{cand}-{n}" in self.by_key:
                    if self.by_key[f"{cand}-{n}"] == entry:
                        return f"{cand}-{n}"
                    n += 1
                cand = f"{cand}-{n}"
            key = cand
        self.by_key[key] = entry
        self.entries[key] = entry
        return key
def fmt_effect_full(lang, code, unit):
    """Special-Effects formatter for ALL Eff codes 1-35 (REA
    FUN_00600bb0 + FUN_00602cb0 — tooltip-potion-trap-tower.md §5,
    verified against the raw disassembly in /tmp/fmt_600bb0.txt and the
    decomp of 0x602cb0). flagA indexes the number-format table
    ['%d','%.2f','','%%%%'], flagB the suffix table ['','%%%%','X'];
    the sign word is 'Increase' unless the scaled unit is <= 0
    ('Decrease', value shown as its absolute value). The value string
    is substituted into the template's %s — so code 6 renders
    'Increase 20% Increase of all attack' (the doubled 'Increase' is
    what the binary produces: the raw call sequence at 0x600c3f-0x600c5a
    pushes the whole value string as the %s argument, and §5.3's
    negative example agrees; the report's §4 sample drops it).
    Codes 9/10/11/13 render the template verbatim; 17/18 use
    sprintf(template, unit*100.0) and the template's '%.1f%%%%' renders
    as a literal '%%'. The unit is a float32, the scale a double
    (fmull); %d truncates toward zero like the binary's float->int."""
    scale, flag_a, flag_b, serial = EFF_SPEC[code]
    tmpl = lang[serial]
    if scale == 'special1f':
        v = struct.unpack('f', struct.pack('f', float(unit)))[0] * 100.0
        # C renders the template's '%%%%' as '%%'; Python's '%.1f%%%%'
        # does the same, so the final string keeps the literal '%%'.
        return tmpl.replace('%.1f%%%%', '%.1f%%%%' % v)
    if scale is None:
        return tmpl  # 9/10/11/13: template verbatim, unit ignored
    v = struct.unpack('f', struct.pack('f', float(unit)))[0] * scale
    decrease = v <= 0
    av = abs(v)
    sign = lang[2619] if decrease else lang[2618]
    # Value string, built directly (same result as the C two-sprintf
    # chain): number + suffix + ' ' + sign word. flagA 0 -> int
    # (truncation, like the binary's float->int); flagA 1 -> %.2f.
    if flag_a == 0:
        num = str(int(av))
    elif flag_a == 1:
        num = '%.2f' % av
    elif flag_a == 2:
        num = ''
    else:  # flagA 3: the stored '%%%%' renders as '%%'
        num = '%%'
    suffix = '' if flag_b == 0 else ('%' if flag_b == 1 else 'X')
    if flag_b == 2:
        val = 'X' + num + ' ' + sign
    else:
        val = num + suffix + ' ' + sign
    return tmpl % val


# REA FUN_00600bb0 jump table: Eff code -> (scale, flagA, flagB, template
# serial). Scales/flags from tooltip-potion-trap-tower.md §5.2, verified
# against the raw disassembly (fmull 0xb00db0 = 100.0; push order
# (flagA, flagB) confirmed per case block). Corrections vs the earlier
# table: Eff 7 is (x100, 0, 1) not (x100, 1, 0); Eff 25 is (x100, 1, 0)
# not (x0.001, 0, 1); Eff 21 shares template 264 with 7 at (x100, 0, 1).
EFF_SPEC = {
    1: (100.0, 0, 1, 270), 2: (100.0, 0, 1, 271),
    3: (1.0, 0, 0, 2029), 4: (1.0, 0, 0, 269),
    5: (100.0, 0, 1, 274), 6: (100.0, 0, 1, 275),
    7: (100.0, 0, 1, 264), 8: (1.0, 0, 0, 276),
    9: (None, None, None, 206), 10: (None, None, None, 277),
    11: (None, None, None, 278), 12: (1.0, 1, 0, 1728),
    13: (None, None, None, 280), 14: (1.0, 0, 1, 1767),
    15: (100.0, 0, 1, 282), 16: (100.0, 0, 1, 283),
    17: ('special1f', None, None, 1472),
    18: ('special1f', None, None, 1473),
    19: (1.0, 1, 0, 1474), 20: (1.0, 0, 0, 1475),
    21: (100.0, 0, 1, 264), 22: (100.0, 0, 1, 1476),
    23: (100.0, 0, 1, 1768), 24: (1.0, 0, 0, 1766),
    25: (100.0, 1, 0, 2030), 26: (1.0, 0, 0, 2031),
    27: (100.0, 0, 1, 2032), 28: (1.0, 0, 1, 2052),
    29: (1.0, 0, 0, 2560), 30: (100.0, 0, 1, 2561),
    31: (100.0, 0, 1, 2562), 32: (1.0, 0, 1, 2620),
    33: (100.0, 1, 0, 2621), 34: (100.0, 1, 0, 2622),
    35: (100.0, 1, 0, 2623),
}


def main():
    import openpyxl
    lang = load_language()
    weapons, wdec, wdescs = load_weapon()
    timer = load_timer()
    armor = gat.load_armor()
    box_items = load_generic(BOX_XLSX, 'BoxItem')
    battery_items = load_generic(BATTERY_XLSX, 'baTteryItem')
    potion_items = load_generic(POTION_XLSX, 'PotionItem')
    amulet_items = load_generic(AMULET_XLSX, 'AmuletItem')
    ring_items = load_generic(RING_XLSX, 'rIngItem')
    trap_items = load_generic(TRAP_XLSX, 'TrapItem')
    tower_items = load_generic(TOWER_XLSX, 'GuardTowerItem')
    amulet_descs = load_descs(AMULET_XLSX, '10decrypt', '10desc')
    ring_descs = load_descs(RING_XLSX, '9decrypt', '9desc')
    potion_descs = load_descs(POTION_XLSX, '13decrypt', '13desc')
    trap_descs = load_descs(TRAP_XLSX, '26decrypt', '26desc')
    tower_descs = load_descs(TOWER_XLSX, '25decrypt', '25desc')
    generic = {
        'bx': box_items, 'it': battery_items, 'ip': potion_items,
        'ia': amulet_items, 'ii': ring_items,
        'tr': trap_items, 'gt': tower_items,
    }
    armor_cats = {'ih': 'helmet', 'iu': 'upper', 'il': 'lower',
                  'ig': 'gauntlet', 'is': 'shoe', 'id': 'shield'}

    wb = openpyxl.load_workbook(NPC_SHEET, read_only=True, data_only=True)
    storecli = list(wb['storecli'].iter_rows(values_only=True))
    hdr = storecli[1]
    idx = {n: hdr.index(n) for n in
           ('Code', 'Race', 'NPCMapName', 'NPCName', 'ListCount',
            'PriceSet', 'ItemUpCode')}
    sl = list(wb['StoreList'].iter_rows(values_only=True))
    sl_hdr = sl[1]
    item1 = sl_hdr.index('Item1')
    mapcode = {}
    sl_items = {}
    for row in sl[2:]:
        if row and isinstance(row[0], str):
            code = row[0][2:]
            mapcode[code] = row[sl_hdr.index('MAPCode')]
            sl_items[code] = [row[item1 + i] for i in range(200)
                              if row[item1 + i] not in (None, '0', 0, '')]

    def hq_of(code):
        mc = mapcode.get(code, '')
        if mc.startswith('NeutralA'):
            return 'Accretia HQ'
        if mc.startswith('NeutralB'):
            return 'Bellato HQ'
        if mc.startswith('NeutralC'):
            return 'Cora HQ'
        return mc or 'Unknown'

    ttkeys = TTKeys()
    # v1 tooltip entries that are reused verbatim.
    labels = {
        'type': lang[880], 'level': lang[881], 'hand': lang[882],
        'race': lang[883], 'skill': lang[872], 'ammo': lang[44],
        'durability': lang[884], 'attack': lang[889], 'force': lang[890],
        'element': lang[891], 'special': lang[900], 'upgrade': lang[892],
        'rental': lang[2954], 'desc': lang[893],
        'division': lang[894], 'avgDefPwr': lang[895],
        'avgDefRange': lang[2074], 'defSuccessRate': lang[2075],
        'target': lang[1284], 'castDelay': lang[915],
        'useStatus': lang[3545],
        'material': lang[905],
    }
    for code, key in (('iwmta01', 'n-mining-tool-acc'),
                      ('iwmtb01', 'n-mining-tool-bel'),
                      ('iwmtc01', 'n-mining-tool-cor')):
        ttkeys.by_key[key] = weapon_tooltip_entry(lang, weapons, wdec,
                                                  wdescs, timer, code)
        ttkeys.entries[key] = ttkeys.by_key[key]
    battery_rows = load_generic(BATTERY_XLSX, 'baTteryItem')
    battery_descs = load_descs(BATTERY_XLSX, '15decrypt', '15desc')
    for code, key in (('itttt01', 'n-battery-s'),
                      ('itttt02', 'n-battery-m'),
                      ('itttt03', 'n-battery-l')):
        row = battery_rows[code]
        ttkeys.by_key[key] = {
            'kind': 'resource',
            'name': row['Name'],
            'icon': row['Icon'], 'iconCat': 'battery',
            'titleColor': '#C8D9FF',
            'type': 'Battery',
            'action': [bool(row['IsExchange']), bool(row['IsSell']),
                       bool(row['IsGround']), bool(row['IsStore'])],
            'desc': [[battery_descs.get(code, ''), '#D1D1D1']],
        }
        ttkeys.entries[key] = ttkeys.by_key[key]

    def item_race_for(code):
        """Item race for the currency lookup (owner fix 2): Civil
        bitfield -> bellato / cora / accretia; anything else (all
        races, multi-race, missing) -> 'all' (shop.js falls back to
        the shop variant's race, then Disena). The Excel 'Money'
        column is NOT the price-type — it does not correlate with race
        (all 17 elemental items are Money 0 across all three races)."""
        p = code[:2]
        if p == 'iw':
            d = weapons.get(code)
        elif p in armor_cats:
            d = armor[armor_cats[p]][0].get(code)
        else:
            d = generic.get(p, {}).get(code)
        if not d:
            return 'all'
        rs = race_serial(d.get('Civil'))
        return {6: 'bellato', 7: 'cora', 8: 'accretia'}.get(rs, 'all')

    missing = []
    no_tt = []
    disagreements = []
    npcs = []
    prices = {}
    groups = {}
    for group_id, (dir_name, shop_name) in GROUPS.items():
        # storecli rows for this group, per race, in definition order.
        per_race = {}
        for row in storecli[2:]:
            if not row or row[idx['NPCName']] != shop_name:
                continue
            race = RACE.get(row[idx['Race']])
            if race is None:
                print(f"WARNING: unknown race {row[idx['Race']]} for "
                      f"{row[idx['NPCMapName']]}")
                continue
            if group_id == 'ore' and row[idx['NPCMapName']] != ORE_PICK[race]:
                continue
            per_race.setdefault(race, []).append(row)
        group_npc_ids = []
        # Race order for the variant list (and the shop's default variant):
        # Bellato, Cora, Accretia.
        for race, rows in sorted(per_race.items(), key=lambda kv: {'all': 0, 'bellato': 1, 'cora': 2, 'accretia': 3}[kv[0]]):
            npc_id = group_id if race == 'all' else f"{group_id}-{race[:3]}"
            map_name = rows[0][idx['NPCMapName']]
            shop_name_npc = dir_name
            code0 = rows[0][idx['Code']]
            hq = hq_of(code0)
            items = []
            npc_prices = []
            seen_codes = set()
            upgrades = []  # (code, item Upgrade) for the ItemUpCode check
            for row in rows:
                priceset = row[idx['PriceSet']]
                for item_code in sl_items.get(row[idx['Code']], []):
                    if item_code in seen_codes:
                        continue
                    seen_codes.add(item_code)
                    prefix = item_code[:2]
                    cat = CATS.get(prefix)
                    if cat is None:
                        missing.append((map_name, item_code))
                        items.append({'name': None, 'iconCat': None,
                                      'icon': None, 'tt': None,
                                      'race': 'all'})
                        npc_prices.append(None)
                        continue
                    _path, _sheet, icon_cat, kind = cat
                    name = icon = stdprice = None
                    tt = None
                    if prefix == 'iw':
                        it = weapons.get(item_code)
                        if it:
                            name, icon = it['Name'], it['Icon']
                            stdprice = it.get('StdPrice')
                            upgrades.append((item_code, it.get('Upgrade')))
                            if item_code.startswith('iwmt'):
                                tt = 'n-mining-tool-' + race[:3]
                            else:
                                tt = ttkeys.add(
                                    name, weapon_tooltip_entry(
                                        lang, weapons, wdec, wdescs,
                                        timer, item_code))
                    elif prefix == 'bx':
                        rowd = box_items.get(item_code)
                        if rowd:
                            name, icon = rowd['Name'], rowd['Icon']
                            stdprice = rowd.get('StdPrice')
                            tt = ('b-box-ore' if item_code == 'bxore01'
                                  else BOX_TT.get(item_code[3:5]))
                    elif prefix == 'it':
                        rowd = battery_items.get(item_code)
                        if rowd:
                            name, icon = rowd['Name'], rowd['Icon']
                            stdprice = rowd.get('StdPrice')
                            tt = {'itttt01': 'n-battery-s',
                                  'itttt02': 'n-battery-m',
                                  'itttt03': 'n-battery-l'}.get(item_code)
                            if tt is None:
                                no_tt.append((map_name, item_code))
                    elif prefix in armor_cats:
                        acat = armor_cats[prefix]
                        ait, adec, adescs = armor[acat]
                        it = ait.get(item_code)
                        if it:
                            name, icon = it['Name'], it['IconID']
                            stdprice = it.get('StdPrice')
                            upgrades.append((item_code, it.get('Upgrade')))
                            tt = ttkeys.add(
                                name, armor_tooltip_entry(
                                    lang, acat, ait, adec, adescs,
                                    item_code))
                    elif prefix in ('ia', 'ii'):
                        rowd = generic[prefix].get(item_code)
                        if rowd:
                            name, icon = rowd['Name'], rowd['IconID']
                            stdprice = rowd.get('StdPrice')
                            descs = (amulet_descs if prefix == 'ia'
                                     else ring_descs)
                            tt = ttkeys.add(
                                name, accessory_tooltip_entry(
                                    lang, icon_cat, generic[prefix],
                                    descs, timer, item_code))
                    elif prefix == 'ip':
                        rowd = generic[prefix].get(item_code)
                        if rowd:
                            name = rowd['Name']
                            icon = rowd.get('IconID', rowd.get('Icon'))
                            stdprice = rowd.get('StdPrice')
                            tt = ttkeys.add(
                                name, potion_tooltip_entry(
                                    lang, generic[prefix], potion_descs,
                                    timer, item_code))
                    elif prefix == 'tr':
                        rowd = generic[prefix].get(item_code)
                        if rowd:
                            name = rowd['Name']
                            icon = rowd.get('IconID', rowd.get('Icon'))
                            stdprice = rowd.get('StdPrice')
                            tt = ttkeys.add(
                                name, trap_tooltip_entry(
                                    lang, generic[prefix], trap_descs,
                                    timer, item_code))
                    elif prefix == 'gt':
                        rowd = generic[prefix].get(item_code)
                        if rowd:
                            name = rowd['Name']
                            icon = rowd.get('IconID', rowd.get('Icon'))
                            stdprice = rowd.get('StdPrice')
                            tt = ttkeys.add(
                                name, tower_tooltip_entry(
                                    lang, generic[prefix], tower_descs,
                                    timer, item_code))
                    if name is None:
                        missing.append((map_name, item_code))
                        items.append({'name': None, 'iconCat': None,
                                      'icon': None, 'tt': None,
                                      'race': 'all'})
                        npc_prices.append(None)
                        continue
                    items.append({'name': name, 'iconCat': icon_cat,
                                  'icon': icon, 'tt': tt,
                                  'race': item_race_for(item_code)})
                    price = npc_price(priceset, stdprice)
                    if price is None:
                        print(f"WARNING: PriceSet={priceset} for "
                              f"{map_name} — price left null for {name}")
                    npc_prices.append(price)
            # ItemUpCode cross-check (owner fix 6): the shop-side upgrade
            # code must agree with the item Excel 'Upgrade' column.
            upcodes = {r[idx['ItemUpCode']] for r in rows}
            if len(upcodes) != 1:
                disagreements.append((npc_id, 'inconsistent ItemUpCode '
                                     f"in group: {sorted(upcodes)}", []))
            upcode = next(iter(upcodes)) if upcodes else None
            if upcode in ('7F000000', '7F555555'):
                bad = [(c, u) for c, u in upgrades if u != 7]
                if bad:
                    disagreements.append(
                        (npc_id, f"ItemUpCode {upcode} but item Upgrade "
                         "!= 7", bad[:5]))
            elif upcode == 'FFFFFFFF':
                bad = [(c, u) for c, u in upgrades
                       if u not in (0, None)]
                if bad:
                    disagreements.append(
                        (npc_id, "ItemUpCode FFFFFFFF (not upgradeable) "
                         "but item Upgrade != 0", bad[:5]))
            npcs.append({'id': npc_id, 'mapName': map_name,
                         'shopName': shop_name_npc, 'race': race, 'hq': hq,
                         'group': group_id, 'grouped': race != 'all',
                         'items': items})
            prices[npc_id] = npc_prices
            group_npc_ids.append(npc_id)
        groups[group_id] = {'dirName': dir_name, 'npcs': group_npc_ids}

    # Sort NPCs: Accretia / Bellato / Cora / all, then group, then name.
    order = {'accretia': 0, 'bellato': 1, 'cora': 2, 'all': 3}
    npcs.sort(key=lambda n: (order[n['race']], n['group'], n['mapName']))

    # Worked checks (owner formula) — fail loudly on any mismatch.
    by_id = {n['id']: n for n in npcs}

    def price_of(npc_id, item_name):
        npc = by_id[npc_id]
        for i, it in enumerate(npc['items']):
            if it['name'] == item_name:
                return prices[npc_id][i]
        raise AssertionError(f"{item_name} not in {npc_id}")

    # Upgrade ground truths (owner fix 6): Mining Tool must have NO
    # Upgrade row (Upgrade 0); Bone Knife must have 7 feathers.
    for _k in ('n-mining-tool-bel', 'n-mining-tool-cor',
               'n-mining-tool-acc'):
        assert ttkeys.by_key[_k].get('upgrade', 0) == 0, \
            f"mining tool {_k} has upgrade != 0"
    assert weapon_tooltip_entry(lang, weapons, wdec, wdescs, timer,
                                'iwkna35')['upgrade'] == 7, \
        "Bone Knife upgrade != 7"
    print("upgrade ground truths PASS (Mining Tool 0, Bone Knife 7)")
    if disagreements:
        print(f"ITEMUPCODE DISAGREEMENTS ({len(disagreements)}):")
        for npc_id, why, bad in disagreements:
            print(f"  {npc_id}: {why} {bad}")
    else:
        print("ItemUpCode cross-check: no disagreements "
              "(7F000000/7F555555 shops all Upgrade 7; FFFFFFFF shops "
              "Upgrade 0 or no column)")

    checks = [
        ('ore-bel', 'Random Ore Box', 3000000000),
        ('ore-cor', 'Random Ore Box', 3000000000),
        ('ore-acc', 'Random Ore Box', 3000000000),
        ('ore-bel', 'Mining Tool', 10000000),
        ('ore-bel', 'Mining Tool Battery [S]', 10000000),
        ('ore-bel', 'Mining Tool Battery [M]', 20000000),
        ('ore-bel', 'Mining Tool Battery [L]', 30000000),
        ('dragon-knight-acc',
         'Random Normal Weapon Box Lv. 65, 67, 70', 3000000000),
        ('dragon-knight-bel',
         'Random Normal Weapon Box Lv. 65, 67, 70', 3000000000),
        ('dragon-knight-cor',
         'Random Normal Weapon Box Lv. 65, 67, 70', 3000000000),
        ('buffer-bel', 'Speed Potion', 15995991),
        ('armor-n-35-50-bel', 'NobleHora Shoes', 3001973),
        ('elemental-high', 'Elemental Spirit Appendix', 3000000000),
        ('trap-tower', 'Epochal Blasting Powder [Lv.45]', 10000001),
        ('trap-tower', 'Epochal Guard Tower [Lv.45]', 100000008),
    ]
    for npc_id, item_name, want in checks:
        got = price_of(npc_id, item_name)
        assert got == want, \
            f"price check failed: {npc_id}/{item_name}: got {got}, want {want}"
    print(f"price checks: all {len(checks)} worked checks PASS")
    counts = {n['id']: len(n['items']) for n in npcs}
    for npc_id, want in (('buffer-bel', 3), ('buffer-cor', 3),
                         ('buffer-acc', 1),
                         ('weapon-n-bel', 63), ('weapon-n-cor', 63),
                         ('weapon-n-acc', 68),
                         ('armor-n-35-50-bel', 120),
                         ('armor-n-35-50-cor', 120),
                         ('armor-n-35-50-acc', 120),
                         ('armor-n-53-60-bel', 45),
                         ('armor-n-53-60-cor', 45),
                         ('armor-n-53-60-acc', 45),
                         ('shield-n-bel', 12), ('shield-n-cor', 12),
                         ('shield-n-acc', 12),
                         ('weapon-a-35-40-bel', 192),
                         ('weapon-a-35-40-cor', 192),
                         ('weapon-a-35-40-acc', 192),
                         ('weapon-a-45-50-bel', 192),
                         ('weapon-a-45-50-cor', 192),
                         ('weapon-a-45-50-acc', 192),
                         ('shield-a-bel', 96), ('shield-a-cor', 96),
                         ('shield-a-acc', 96),
                         ('weapon-b-bel', 54), ('weapon-b-cor', 54),
                         ('weapon-b-acc', 59),
                         ('armor-b-bel', 150), ('armor-b-cor', 150),
                         ('armor-b-acc', 150),
                         ('shield-b-bel', 10), ('shield-b-cor', 10),
                         ('shield-b-acc', 10),
                         ('dragon-knight-bel', 7),
                         ('dragon-knight-cor', 7),
                         ('dragon-knight-acc', 7),
                         ('ore-bel', 5), ('ore-cor', 5), ('ore-acc', 5),
                         ('elemental-high', 17), ('trap-tower', 33)):
        assert counts[npc_id] == want, \
            f"count check failed: {npc_id}: got {counts[npc_id]}, want {want}"
    print("count checks: all 42 PASS "
          "(Buffer 3/3/1, Weapon N 63/63/68, Armor N 120x3 + 45x3, "
          "Shield N 12x3, Weapon A 192x3 + 192x3, Shield A 96x3, "
          "Weapon B 54/54/59, Armor B 150x3, Shield B 10x3, DK 7x3, "
          "Ore 5x3, Elemental 17, Trap&Tower 33)")
    assert len(npcs) == 41, f"expected 41 shop NPC variants, got {len(npcs)}"

    with open(os.path.join(BASE, 'shop-data.json'), 'w') as f:
        json.dump({'npcs': npcs, 'groups': groups}, f, indent=1,
                  ensure_ascii=False)
    with open(os.path.join(BASE, 'shop-prices.json'), 'w') as f:
        json.dump({'prices': prices}, f, indent=1, ensure_ascii=False)
    with open(os.path.join(BASE, 'shop-tooltip-data.json'), 'w') as f:
        json.dump({'labels': labels, 'items': ttkeys.entries}, f, indent=1,
                  ensure_ascii=False)
    n_items = sum(len(n['items']) for n in npcs)
    n_prices = sum(len(p) for p in prices.values())
    print(f"wrote shop-data.json: {len(npcs)} NPC variants, {n_items} "
          f"items, {len(groups)} directory groups")
    print(f"wrote shop-prices.json: {len(prices)} NPCs, {n_prices} "
          f"computed prices (PriceSet x StdPrice x 1.01, float32)")
    print(f"wrote shop-tooltip-data.json: {len(ttkeys.entries)} tooltip "
          f"entries")
    # Distinct icons (for the bulk GitHub existence check).
    icons = sorted({(it['iconCat'], it['icon']) for n in npcs
                    for it in n['items'] if it['icon'] is not None})
    print(f"distinct icons: {len(icons)}")
    with open(os.path.join(BASE, 'shop-icons.txt'), 'w') as f:
        for cat, num in icons:
            f.write(f"{cat}/{num}\n")
    if missing:
        print(f"MISSING ({len(missing)}):")
        for m in missing:
            print(f"  {m[0]} -> {m[1]!r}")
    else:
        print("MISSING: none — every item resolved from the Excels")
    if no_tt:
        from collections import Counter
        print(f"NO TOOLTIP YET ({len(no_tt)} items, tt=null — shape "
              f"pending REA, see tooltip-potion-trap-tower.md):")
        for k, v in sorted(Counter(m for m, _ in no_tt).items()):
            print(f"  {k}: {v}")
    else:
        print("NO TOOLTIP YET: none")


if __name__ == '__main__':
    main()
