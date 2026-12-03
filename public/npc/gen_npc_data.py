#!/usr/bin/env python3
"""Generate the NPC shop page data (public/npc/npc-data.json,
npc-prices.json, npc-tooltip-data.json).

Sources (all local, read-only):
  - NPCharacter.xlsx, sheets storecli + StoreList: the v1 NPCs (Ore + Dragon
    Knight — NPC Boxes), their race, HQ map, and Item1..Item200 lists.
  - WeaponItem.xlsx / BoxItem.xlsx / baTteryItem.xlsx: item name + icon
    (Code = col A, Icon = col D, Name = col E).
  - Language.xlsx: tooltip labels (same serials as the combine guide).
  - 15decrypt / 15desc (baTteryItem.xlsx): battery descriptions.

RULES (same as the combine guide):
  - NO item codes are published: the public JSONs hold names + icons only.
    Codes are used here only as private lookup keys and never written out.
  - PRICES are COMPUTABLE (owner formula, verified numerically 2026-12-04):
    NPC price = float32(PriceSet x StdPrice x 1.01), displayed as an integer
    (round half away from zero). Proof: 9,900,990 x 300 = 2,970,297,000;
    x 1.01 = 2,999,999,970 in float64 — but as a 32-bit float that rounds to
    EXACTLY 3,000,000,000.0, matching the in-game Random Ore Box price.
    PriceSet comes from the NPC's storecli row; StdPrice from the item's
    Excel (BoxItem col 12, WeaponItem col 26, Battery col 9 — always read
    the header row, layouts differ per category). The generator asserts the
    worked checks (bxore01 = 3,000,000,000; Normal boxes = 3,000,000,000;
    Mining Tool = 10,000,000; Battery S/M/L = 10/20/30,000,000) and fails
    loudly if any mismatches. PriceSet = 0 would make every price 0 — no v1
    NPC has PriceSet 0 (all are 9900990); if one ever appears, its price is
    left null and a warning is printed, never a guessed number.
  - Race mapping (verified from item codes): storecli Race 0 = Bellato,
    1 = Cora, 2 = Accretia. MAPCode NeutralA = Accretia HQ,
    NeutralB = Bellato HQ, NeutralC = Cora HQ (S1 = second NPC, same HQ).

Tooltip keys:
  - Boxes reuse the combine guide's tooltip-data.json keys
    (b-box-ore, b-box-weapon, b-box-helmet, b-box-upper, b-box-lower,
    b-box-gloves, b-box-shoes, b-box-shield).
  - Mining Tool + batteries are not in the combine tooltip data, so they
    get entries here (npc-tooltip-data.json), built with the same
    tooltip_gen helpers as gen_tooltip_data.py (weapon shape) and the
    resource shape (batteries: Title / Type / Action / [Description]).

Usage: python3 gen_npc_data.py   (writes the three JSONs next to itself)
"""
import sys
import os
import re
import json
import math
import struct

sys.path.insert(0, os.path.expanduser('~/workspace/rea-work'))
from tooltip_gen import (
    load_language, load_weapon, parse_desc, grade_color_hex,
    TYPE_NAME_SERIAL, HAND_SERIAL, race_serial, SKILL_NAME_SERIAL,
    ammo_serial,
)

BASE = os.path.dirname(os.path.abspath(__file__))
REAW = os.path.expanduser('~/workspace/rea-work')

NPC_SHEET = os.path.join(REAW, 'NPCharacter.xlsx')
WEAPON_XLSX = os.path.join(REAW, 'WeaponItem.xlsx')
BOX_XLSX = os.path.join(REAW, 'BoxItem.xlsx')
BATTERY_XLSX = os.path.join(REAW, 'baTteryItem.xlsx')

# v1 scope: the combine-guide NPCs only.
SHOP_NAMES = ('Ore', 'Dragon Knight — NPC Boxes')
RACE = {0: 'bellato', 1: 'cora', 2: 'accretia'}
RACE_LABEL = {'bellato': 'Bellato', 'cora': 'Cora', 'accretia': 'Accretia'}

# Random Normal box piece -> combine tooltip key (BoxItem icon per README).
BOX_TT = {
    'wp': 'b-box-weapon', 'hm': 'b-box-helmet', 'tp': 'b-box-upper',
    'lw': 'b-box-lower', 'gl': 'b-box-gloves', 'sh': 'b-box-shoes',
    'df': 'b-box-shield',
}

# float32 rounding helper for the NPC price formula (see npc_price below).


def npc_price(priceset, stdprice):
    """NPC shop price = float32(PriceSet x StdPrice x 1.01), displayed as an
    integer (round half away from zero). Returns None when PriceSet is 0
    (price would be 0 — flag, never publish a 0 price as real)."""
    if priceset in (None, 0):
        return None
    f64 = priceset * stdprice * 1.01
    f32 = struct.unpack('f', struct.pack('f', f64))[0]
    return int(math.floor(f32 + 0.5)) if f32 >= 0 else -int(math.floor(-f32 + 0.5))


def load_stdprices(path, sheet):
    """Code -> StdPrice, reading the StdPrice column by header name (layouts
    differ per category: BoxItem col 12, WeaponItem col 26, Battery col 9)."""
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[1]  # row 0 = types, row 1 = header
    out = {}
    for row in rows[2:]:
        if row and isinstance(row[0], str):
            out[row[0]] = row[hdr.index('StdPrice')]
    return out


def rgb(c):
    return '#%02X%02X%02X' % c


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def load_items(path, sheet):
    """Code -> (name, icon) from an item Excel (Code col A, Icon col D,
    Name col E). Formulas are resolved by data_only reads of the main sheet
    (names/icons here are literal)."""
    import openpyxl
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb[sheet]
    out = {}
    rows = list(ws.iter_rows(values_only=True))
    for row in rows[2:]:  # row 0 = types, row 1 = header
        if row and isinstance(row[0], str) and row[0] and row[4]:
            out[row[0]] = (row[4], row[3])
    return out


def load_battery_descs():
    """itttt code -> description text (15decrypt Descript -> 15desc Count)."""
    import openpyxl
    wb = openpyxl.load_workbook(BATTERY_XLSX, read_only=True, data_only=True)
    descs = {}
    rows = list(wb['15desc'].iter_rows(values_only=True))
    for row in rows[1:]:  # row 0 = header
        if row and isinstance(row[0], int):
            descs[row[0]] = row[1] or ''
    out = {}
    rows = list(wb['15decrypt'].iter_rows(values_only=True))
    hdr = rows[1]  # row 0 = types, row 1 = header
    for row in rows[2:]:
        if row and isinstance(row[0], str):
            dc = row[hdr.index('Descript')]
            out[row[0]] = descs.get(dc, '')
    return out


def load_battery_rows():
    import openpyxl
    wb = openpyxl.load_workbook(BATTERY_XLSX, read_only=True, data_only=True)
    ws = wb['baTteryItem']
    rows = list(ws.iter_rows(values_only=True))
    hdr = rows[1]  # row 0 = types, row 1 = header
    out = {}
    for row in rows[2:]:
        if row and isinstance(row[0], str):
            out[row[0]] = dict(zip(hdr, row))
    return out


def weapon_tooltip_entry(lang, items, dec, descs, code):
    """One weapon tooltip entry, same shape as gen_tooltip_data.py."""
    it = items[code]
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
        'upgrade': 7,
        'action': [bool(it.get('IsExchange')), bool(it.get('IsSell')),
                   bool(it.get('IsGround')), bool(it.get('IsStore'))],
        'rental': rental,
        'desc': segs,
    }


def main():
    import openpyxl
    lang = load_language()
    weapons, dec, descs = load_weapon()
    box_items = load_items(BOX_XLSX, 'BoxItem')
    battery_items = load_items(BATTERY_XLSX, 'baTteryItem')
    battery_rows = load_battery_rows()
    battery_descs = load_battery_descs()

    wb = openpyxl.load_workbook(NPC_SHEET, read_only=True, data_only=True)
    storecli = list(wb['storecli'].iter_rows(values_only=True))
    hdr = storecli[1]
    idx = {name: hdr.index(name) for name in
           ('Code', 'Race', 'NPCMapName', 'NPCName', 'ListCount', 'Item1',
            'PriceSet')}
    box_std = load_stdprices(BOX_XLSX, 'BoxItem')
    battery_std = load_stdprices(BATTERY_XLSX, 'baTteryItem')
    # StoreList MAPCode, joined on Code (StoreList codes carry an 'sd' prefix).
    mapcode = {}
    sl = list(wb['StoreList'].iter_rows(values_only=True))
    sl_hdr = sl[1]
    for row in sl[2:]:
        if row and isinstance(row[0], str):
            mapcode[row[0][2:]] = row[sl_hdr.index('MAPCode')]

    missing = []
    npcs = []
    prices = {}
    for row in storecli[2:]:
        if not row or row[idx['NPCName']] not in SHOP_NAMES:
            continue
        code = row[idx['Code']]
        race = RACE.get(row[idx['Race']])
        mc = mapcode.get(code, '')
        if mc.startswith('NeutralA'):
            hq = 'Accretia HQ'
        elif mc.startswith('NeutralB'):
            hq = 'Bellato HQ'
        elif mc.startswith('NeutralC'):
            hq = 'Cora HQ'
        else:
            hq = mc or 'Unknown'
        map_name = row[idx['NPCMapName']]
        shop_name = row[idx['NPCName']]
        priceset = row[idx['PriceSet']]
        # id is unique by construction (same NPC name exists once per race).
        npc_id = slug(map_name) + '-' + race[:3]
        items = []
        npc_prices = {}
        for i in range(200):
            item_code = row[idx['Item1'] + i]
            if item_code in (None, '0', 0, ''):
                continue
            if item_code.startswith('bx'):
                name, icon = box_items.get(item_code, (None, None))
                stdprice = box_std.get(item_code)
                cat = 'box'
                if item_code == 'bxore01':
                    tt = 'b-box-ore'
                else:
                    piece = item_code[3:5]
                    tt = BOX_TT.get(piece)
            elif item_code.startswith('iwmt'):
                name, icon = (weapons.get(item_code) or {}).get('Name'), \
                    (weapons.get(item_code) or {}).get('Icon')
                if name is None:
                    name, icon = None, None
                stdprice = (weapons.get(item_code) or {}).get('StdPrice')
                cat = 'weapon'
                tt = 'n-mining-tool-' + race[:3]
            elif item_code.startswith('itttt'):
                name, icon = battery_items.get(item_code, (None, None))
                stdprice = battery_std.get(item_code)
                cat = 'battery'
                tt = 'n-battery-' + {'itttt01': 's', 'itttt02': 'm',
                                     'itttt03': 'l'}.get(item_code, '?')
            else:
                name, icon, cat, tt = None, None, None, None
                stdprice = None
            if name is None:
                missing.append((map_name, item_code))
                items.append({'name': None, 'iconCat': None, 'icon': None,
                              'tt': None})
                continue
            items.append({'name': name, 'iconCat': cat, 'icon': icon,
                          'tt': tt})
            price = npc_price(priceset, stdprice)
            if price is None:
                print(f"WARNING: PriceSet={priceset} for {map_name} — "
                      f"price left null for {name}")
            npc_prices[name] = price
        npcs.append({'id': npc_id, 'mapName': map_name, 'shopName': shop_name,
                     'race': race, 'hq': hq, 'items': items})
        prices[npc_id] = npc_prices

    # Sort: race Accretia / Bellato / Cora, then shop, then NPC name.
    order = {'accretia': 0, 'bellato': 1, 'cora': 2}
    npcs.sort(key=lambda n: (order[n['race']], n['shopName'], n['mapName']))

    # Worked checks (owner formula) — fail loudly on any mismatch.
    checks = [
        ('durba-bel', 'Random Ore Box', 3000000000),
        ('minohr-cor', 'Random Ore Box', 3000000000),
        ('nc-69800-acc', 'Random Ore Box', 3000000000),
        ('durba-bel', 'Mining Tool', 10000000),
        ('durba-bel', 'Mining Tool Battery [S]', 10000000),
        ('durba-bel', 'Mining Tool Battery [M]', 20000000),
        ('durba-bel', 'Mining Tool Battery [L]', 30000000),
        ('emperial-dragon-knight-acc',
         'Random Normal Weapon Box Lv. 65, 67, 70', 3000000000),
        ('emperial-dragon-knight-bel',
         'Random Normal Weapon Box Lv. 65, 67, 70', 3000000000),
        ('emperial-dragon-knight-cor',
         'Random Normal Weapon Box Lv. 65, 67, 70', 3000000000),
    ]
    for npc_id, item_name, want in checks:
        got = prices[npc_id][item_name]
        assert got == want, \
            f"price check failed: {npc_id}/{item_name}: got {got}, want {want}"
    print("price checks: all 10 worked checks PASS "
          "(Ore Box 3,000,000,000; DK box 3,000,000,000 x3; Mining Tool "
          "10,000,000; Battery S/M/L 10/20/30,000,000)")

    # Tooltip entries not covered by the combine guide's tooltip-data.json.
    labels = {
        'type': lang[880], 'level': lang[881], 'hand': lang[882],
        'race': lang[883], 'skill': lang[872], 'ammo': lang[44],
        'durability': lang[884], 'attack': lang[889], 'force': lang[890],
        'element': lang[891], 'special': lang[900], 'upgrade': lang[892],
        'rental': lang[2954], 'desc': lang[893],
    }
    tt_items = {}
    for code, key in (('iwmta01', 'n-mining-tool-acc'),
                      ('iwmtb01', 'n-mining-tool-bel'),
                      ('iwmtc01', 'n-mining-tool-cor')):
        tt_items[key] = weapon_tooltip_entry(lang, weapons, dec, descs, code)
    for code, key, size in (('itttt01', 'n-battery-s', 'S'),
                            ('itttt02', 'n-battery-m', 'M'),
                            ('itttt03', 'n-battery-l', 'L')):
        row = battery_rows[code]
        name, icon = battery_items[code]
        tt_items[key] = {
            'kind': 'resource',
            'name': name,
            'icon': icon, 'iconCat': 'battery',
            'titleColor': '#C8D9FF',
            'type': 'Battery',
            'action': [bool(row['IsExchange']), bool(row['IsSell']),
                       bool(row['IsGround']), bool(row['IsStore'])],
            'desc': [[battery_descs.get(code, ''), '#D1D1D1']],
        }

    with open(os.path.join(BASE, 'npc-data.json'), 'w') as f:
        json.dump({'npcs': npcs}, f, indent=1, ensure_ascii=False)
    with open(os.path.join(BASE, 'npc-prices.json'), 'w') as f:
        json.dump({'prices': prices}, f, indent=1, ensure_ascii=False)
    with open(os.path.join(BASE, 'npc-tooltip-data.json'), 'w') as f:
        json.dump({'labels': labels, 'items': tt_items}, f, indent=1,
                  ensure_ascii=False)
    n_items = sum(len(n['items']) for n in npcs)
    print(f"wrote npc-data.json: {len(npcs)} NPCs, {n_items} items")
    print(f"wrote npc-prices.json: {len(prices)} NPCs, "
          f"{sum(len(p) for p in prices.values())} computed prices "
          f"(PriceSet x StdPrice x 1.01, float32)")
    print(f"wrote npc-tooltip-data.json: {len(tt_items)} tooltip entries")
    if missing:
        print(f"MISSING ({len(missing)}):")
        for m in missing:
            print(f"  {m[0]} -> {m[1]!r}")
    else:
        print("MISSING: none — every item resolved from the Excels")


if __name__ == '__main__':
    main()
