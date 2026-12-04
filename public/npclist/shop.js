/* RF NEVERMIND — NPC Shops (public/npclist/shop.js)
   Recreates the in-game Trade > Purchase window for the web, opened from
   the NPC List directory (a "View shop" button on each shop NPC's card).
   The window frame is the REAL extracted sprite (shop.spr, shop-frame.png
   228x424) and the tabs are the real button sprites (btn-active.png /
   btn.png, 92x22). Element placement follows REA FUN_006b7360
   (npc-spr-mapping.md §3) as verified against the owner's in-game
   screenshot (Trade window, Ore NPC Minohr):
     grid 5x4 = 20 slots/page, cell 34x34, pitch 38, origin (win+22, win+63);
     tabs Purchase/Sell at (18,31)/(120,31); page row at y 223; Total label
     y 261, 6 currency rows (race currency, Gold, PVP, Process, Hunting, GP) with
     value boxes 15px tall at pitch 29 from y 295; OK button ("Confirm",
     serial 1029) at (76,466). The window is a 228x512 coordinate space
     rendered at 2x (456px); positions are emitted as % of 228x512 so the
     layout scales with the container (cqw fonts in shop.css).
   Prices: NPC price = PriceSet x StdPrice x 1.01 in 32-bit float (owner
   formula, verified: Random Ore Box 3,000,000,000 Disena). Computed by
   gen_shop_data.py into shop-prices.json; this file only displays them.
   Prices are ARRAYS aligned with each NPC's item list (not name-keyed:
   names repeat, e.g. "Speed Potion" twice in Buffer).
   Currency is PER ITEM (owner fix 2, 2026-12-04; Language serials 10
   Dalant, 11 Disena, 12 CP): Bellato items Dalant, Cora items Disena,
   Accretia items CP. Each shop-data.json item carries its race; all-
   races items fall back to the shop variant's race, Sette all-races
   items to Disena. The Total first row and the tooltip "[Price info]"
   line use that currency; the other Total rows stay Gold/PVP/Process/
   Hunting/GP. Price NUMBERS never change.
   Tooltips: the Action icon row (4 hvn.spr icons) is rendered for EVERY
   item kind (owner fix 5 — the display path injects it; REA B.3). The
   Trade row (serial 1157, "Possibility") is builder-only and filtered
   by the display layer in-game — it is NEVER rendered here. The
   Upgrade row appears only when the item's Upgrade value is > 0
   (owner fix 6 — Mining Tool has none; Bone Knife has 7 feathers).
   Prices: NPC price = PriceSet x StdPrice x 1.01 in 32-bit float (owner
   formula, verified: Random Ore Box 3,000,000,000 Disena). Computed by
   gen_shop_data.py into shop-prices.json; this file only displays them.
   Prices are ARRAYS aligned with each NPC's item list (not name-keyed:
   names repeat, e.g. "Speed Potion" twice in Buffer).
   Data: shop-data.json (groups + NPC variants + items, names + icons only
   — no item codes), shop-prices.json (per-NPC price arrays),
   shop-tooltip-data.json (weapon/armor/resource tooltips); box tooltips
   come from the combine guide's tooltip-data.json. The tooltip rendering
   is the combine guide's in-game-style tooltip plus the "[Price info]
   Purchase Price X <race currency>" line (FUN_005fab50, serials 875/876).
   Shop data is LAZY-LOADED on the first "View shop" click so the
   directory page itself stays light. Groups with one NPC per race show
   race pills in the nameplate area to switch races.
   The shop modal is created on <body> by this file (same rule as the
   combine modal: inside the article an ancestor transform breaks
   position:fixed), so the directory loader's re-renders never destroy it.
*/
(function () {
  "use strict";
  if (window.__nvmShopLoaded) return; window.__nvmShopLoaded = true;
  var IS_LOCAL = location.hostname === "127.0.0.1" || location.hostname === "localhost" || location.protocol === "file:";
  var DATA_BASE = IS_LOCAL ? "" : "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/";
  var ICON_BASE = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/icons/";
  var URLS = {
    data: DATA_BASE + "npclist/shop-data.json",
    prices: DATA_BASE + "npclist/shop-prices.json",
    ttNpc: DATA_BASE + "npclist/shop-tooltip-data.json",
    ttCombine: DATA_BASE + "combine/tooltip-data.json"
  };
  var PAGE_SIZE = 20; /* in-game: 20 slots per page (owner 2026-12-04;
     the frame draws 4 slot rows; REA's 15-slot finding is superseded) */
  /* Race currency (Language serials 10/11/12): the Total first row and
     the tooltip [Price info] line use the ITEM's race; all-races items
     fall back to the shop variant's race, Sette all-races to Disena. */
  var RACE_CURRENCY = { bellato: "Dalant", cora: "Disena", accretia: "CP" };
  /* Race flags: the three race emblems from pvp.spr group 2 (55x55 tiles),
     extracted to public/npclist/flags/<race>.png. Mapping INFERRED from
     the emblem art + race colours (red gear = Accretia machine empire,
     purple circles = Cora, green star = Bellato) — NOT proven from code;
     if the owner says a flag is wrong, swap the PNG contents, no code
     change. Branch-pinned raw URL: the flags never change, so the ~300s
     raw cache after a push does not matter. */
  var FLAG_BASE = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/npclist/flags/";
  function itemCurrency(item, npc) {
    if (item && RACE_CURRENCY[item.race]) return RACE_CURRENCY[item.race];
    if (npc && RACE_CURRENCY[npc.race]) return RACE_CURRENCY[npc.race];
    return "Disena";
  }

  var TT_ICONS = {
    'feather': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAAWCAYAAADwza0nAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAqtJREFUeNqMU0tvkkEUvXwMrwIttMgjoU2TzxUQN5gmdkGiG7VbE000McaYdOWPcG+66rpqfOxMbFz4A1jUuPIRkLQkUEtjaQELBUpbWjxnEkhFmzrJhJlv7rn3nHsulunpaRles7OzEovFxO12i8Vi0fvk5ER6vR7PllKpdFMNgxiUyWT0mWCr1SojIyNSKBSkWq2KYRgep9N5/S9gH4yAQTXubrcrjUaDLC6jctWQcxbpcR0dHUm73WbCGVx/Gf8Dwgqi6n3otI+Pj1+q1+vv1Hkgu93u39nZeZbNZue8Xu8d0DW3trZCZwKpSyll7u7uLhaLxRtMNDY2Nre+vk6d984EgtZMPp9/Uy6XTXRRgsGggKLwjCR19S+KsCCJJrwEJZPBrVZL+xgOhyUQCMjm5uY35XA4BgBu6LiaSqWWV1dXvZVKRQ4PD2V/f197yViAyviWVy6Xa6CJGxmvwWwN4uTwnVbQ12g0Si9fw5YvitPBSqQAKo/S6fQ8suok1MVp6XQ6Mjo6StAGGvSCI2n0KWI/WFlZWcTjBd5ZoVar6c07gaFQ6Mfx8fHXXC4nil2y2WxhNOLJ3t6eg5pYDQEC/3Q10kUl2d7efgudnPOeQhaBnruYxcjExIQGsJMcbibhJmX8ZtbW1pYIYk/UwcHBRXj1EIE2BhFAmh6PR9vAxpim2UbCpxi3et82BfGpZrMZJyW2nSB6honRwMnJSVrxAayeAzjw20DGGDXRXOoliP8Cgnw+n8Tj8Y9I8rifsL8NVGzxI+jqRoC6bo7f75dkMvkJXt6G/p/8dtpvA+1/Dz0lgjDUejoikUgvkUgs4H4LujdOg/rLilZXYL5ramrqCh4UziV4Ng/QAt4bpA+b/gDp5qBbXXTyO86voJfmf0bQMisPB59evwUYADsyhRpdSCe9AAAAAElFTkSuQmCC",
    'exchange-no': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAADj0lEQVR4nLWVXWhbZRjHf22y7HS1b06aLqNLY9POagqKUzLCpLUyLHUVitCNInQKrZQpLBe2YBziheAupDfNvIj4AdoO64UXDibugzLshE0yuw2hOsGWNicZwSzpSdOmadJ4kY/ltKluF/3DA+d93uf9/5/nPM95TwU7hz2PErg5WCqxcjjTJtfcBU7otwkwA57uOvNrj1dJFt+icht4ERjqMMnvlQZmspnMtVj8LHAWeKVNrvG+b29oAXj11izlBMzA9U8dTz7RXWdmKhaDRWUCGDpps352fJ9FE5xMJ5mOqd5rMfVUmyxa2mUBwHRMBdgqIOm5OeV8rhFgMhzi9N35YeB3t836i8somE2omnhdBRySBYdk0QIQS+f8KxnKCvz4YbO9EeDq/Sgf/T3/MXC9QL4dwqlU8VlUGjR7pQJjnmb70ZdqTQXycWDCJWoulZLX784RhNZSPAwKAmOeZru7/QH5z8CZDpP80xv76m2aEv+JAtBdZyK0liKxsaEhFJVbBdoG9lvdDYYq5paTGCorSKYZA17vNJsaV0uCfQsB/GrcAdh2beguO4UgSVJDGM33YDnfg0rgQJnK3gQufaOEz/uXVPxLKr6FwJRfjR8GjgI2X1Dp9atqmaNbK1jb7Bx1NPWM/DHHnXjikzvxxGTePQe89YWjddCvqviCSq8vqHSewHL5WVH9nwJlMepo6rmtJnpml1enAJxGccRpFJAGpxCchO99QWVgPBjuAsvFbUSq9UC21JNMP3h2GWVekOUjhXVkLUUik3u57bWCaDbz1Xehe/3jwXCXSWe96DKKYg9m4irAb5t6rkVsfR11PVO0Uvy5skqP2YTbZp0A9noXla4bS7mefKkEbs7E4y7g1wqgb2C/dfJ5kZv15IZ2vjOa+ihW8NSeqqLvxpKKd1Hpzy87gHeANOSmqCxkgwFJpyuuG6oNNFQbiuTnI9H7o4HQLYD8h3gMOAcMFcgh32SLAZqk3AX1zGOimJXLKMgnzLdKOAqY3rbmLrvwaiI7G4t/MLyS6K/fvetl4N1yiWoqKNyE+ZK93oXAXwCdtWauRCNciUb6RucDEYARe4P5sFzz9b3U+umZ+MpecmNcFn0euzV74WBr9sLB1qzbZs0Cpwqbkp4RSc8PeUOCAxJMS/C5BMPbkZYV8Ni15HkBrfH/v7PN6D33dDHzwYc880gYdImaHSMHsADOnSLfcfwLr9xYfeeCmCoAAAAASUVORK5CYII=",
    'exchange-yes': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAADuklEQVR4nLWUX0xbZRjGf90OzUEIipUzjpSsHVCNIeoZBLINWYKaCRdqnQnOIBohGE1GnH+mWbicS9aoydguNJnGPxi4W8IFcVuCf1LGqKNHDWYLamiWNqdpcmxXazisrfXitNADJWQxPMl7cd73+Z7nfb/vO5+N7cNdd0JcTxaLohROSS2OReAlYROCA3i/rqv22YpdorQ4HvoF6ASGpDbpPQszm83G5vWzwFngKanFMdr8mqcJYHpollIGDuBq20ml0fm4jPadBuOhMWDIc8T1qbN7j5VtLBO7po/G5vWjUoujSWp1ABC7pgNsNBArmVdG2nbLB51oP4SZPaG+DSw0eN0z7m43/+jL1gHS4GiVkTqcTQBk8gXBDsJGg6licfVk4APgaoPXPdPodZfcy53iTrJGlqyRBcBeabfUiw3OtI0o3UXiXwNjDV73pWLxqrpyAJIR6ySbYUeR+LCzUy6I/wicqu2s+7bR664vXnD9gsb1C9qq0VYQgA7lmDJ838MyRgKMaBrD4Axw5KG+R3aLlWvkudNBIjPRB4H6mnrxsrNDJn4zZREU8xe3TAAy5gQNxQS5TQZ4GbgUPBecDPs1wn6NudPB6chMdB/QDdQHfOrhsF9DPuDccoKV9cmer3qenuqfIhqI+qJXohP59BIw+Nxkz0DYrxHwqYcDPvXJZDh5ee+77Wgz4ZIGNuAF5ZgyLu+TzUxmragFNGI/adMAdQfkLmeHvFrLm7x6j0uM1O6vu1gwKb937d5MvTj9uoBALr2SxkgZAORWTAex3I57v4zcJXcVFiRvLWPoJs/pdWO/X/zc/+ZsXyL056FyZ9VFuUNebTD4YRAguINNYCzfJq6nSN2Mr8btW8ZqPTanIbXLKMeVMaBG9amHNL9WEJ+PXom2AwEbAr3NQ80TUqsEwHLCer/LrP8N/2as31V7qtH8GqpP7cunDgJvFDZ70wkKSCcN0kmzc/vda49nLKD9tXBO/Vnza8jm2TwPfAMMUXSSAhlIpVKUJcrMzLoOxVpT9Lfzi3Gg2vOKBwD9j79ziZAxsvDJQt/S1NITwFulGiw5QfzXOOpxdXRpbOl3PWi+inpQRw/qvYvnF3UAz6DH4djr+DKdTJ9ILCRqMK/xBtiAXle/a6L60WpTPBgnNBYaxnzfQeQd4LE8/xkyNABfADeAG2T4qJRwMXpd/a6c8rGSc/W7csBR6x6tC2FdbAEByNh22Yh8HyE2GRsEPrMwjJLr7ggDFQ9U5ICB/y9VGhLQul3i247/AIzCcovtPS2bAAAAAElFTkSuQmCC",
    'sell-no': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAADqklEQVR4nJ2WXUhkZRjHf7ozcnQ+PEen+UgpR7ScdlVcLCNmC4YNY5e62HApti5qDaoLg1oWiSi2m2Jbkja2iGpvFmTDoItYVFiGNacoMAV3E1dNB1GnZmc8bzrjHHVcunBmPHNy/egPL7zP8z7v83+fr8MpYJ+QDLK2i71pvwRAlUH+B1DvZVywR6cngZN+2XbogeJiN1CaPZhNpRLAaEgs3wS6gZ/2Q3DYL9u6/bL94SOyHYDUgQN5BsUbG7n9oFji8nz09+j6+nPAwm4E5QFF/uObgz4XQF8sDkCpKZ8gcXeLoLLEggQcHxoZAQ4DFO5A0BZQZFdfLJ5zvhvmVpIAdFZXNQF1sHORe96bDj8ibRYwkdFZNahosduaW0rtjS2ldipLLDnHWYRUsZrd3ytFR4CDABLUAkXAGpDQIEImv0DzabfceaLSa85G0BOJElLFCeCH7Qieb7LK531Wqdpn3ex4l7kod5jc2CCaXgfg6kL0V+CziKbNN9hsPzba7FxZmO/W4GfgdmYt6wneb3M5z73gKQdgLJHazElhflGdJVuEt5aSdE3Pfgm8mYm6vlmRXwfqQ6p4FBjKEvjaXM6xNpeT2yuJPIcFhiCTuq45ZLdwI7rElYX5J4EXL9T53vBaJT76c+ZmSBUN8P8meTvUN9hs9QDHh0Z6gNNbD9zC153VVe2OoiLD3fU8qRBznvzu1MRvwOPAY0CNliYNtAKfAOP6OXjt4+nw2WAsvqem74/FeXt84ivgWEZVA3RcqPF+97Lb+aoxAp9fkYMhVXwqwTDgBaqB6odsFo/Ob2x0OXkHGGKzXT2SiXbg4lOy3PFBlbflFyE4MzVzmUya9DVwX2tuOn8pPBsPxuLXgevA9OhyMm14vAlobnWUP9vqKL9fS6/xYTjMgBCcC8/QHxNvAReNEQA80+qQe89WeXOKwUUVkc6vQaVkJlCmABBcVDkzEe4APgeykUb09nkEABI84Vfkdr8iewBqS4rzCCJrKYKqiARV0Qv0amlUYMzo2EhQ0+qQJ4HJgZjo0hl7MGHV2a8Af+vkV0653ce+nfsrG8V/kK3BFDDZVeetjWh8MbioElLFcEgVw2x+g5KABbAEFPk+oCmgyJ5AmcKluQjA99s510cAUOEsMl9758GKxqfLlZxSMo5ipuR9cZX+uJjrXxQvAQN7IcjiKHDqaJlcDzRI+ZO1un6XO/2L4hZwNbNWt/GxI4EeLgkUvUKD8V3u7Itg378pRvwLVyo6Bg78jw4AAAAASUVORK5CYII=",
    'sell-yes': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAADm0lEQVR4nL2VXUxbZRjHfxuUYBgV8s7DOR62UMbCQDpGh62BTZQYNSYaZdnM1AuNXCgXeKNx8WKGW0xmnNFp/LisJhO9WAxZXFhq1KwI7dyQsMFcRGqPZztSW3DlQNGLntOddqz4Ef0nb/K8z8f//7zPm/Me+I+x4R/U1BXsfwPm/63AAeCA8IkWd22FDNxqB5JziwvAOSNinAeCwJd/R8AnfCIofKJR+AQAt5SV5CVcMzM524gYzA7Njqfn048AP68nIORO+fvmpxtq8rzLmbyteW01Z7u3VJDZ4OLkwZNRwAewsYjAfqVTqSkSvwHJnxYB2LZvWxuwA6C0SP7x6GC0mVLmgQXLtwlQpV2iXWoTrVKbwL2lIkfswJJt3GxEe4E7yLawHSgDTEsojjVfoN3zmOdQ036Pyy68MPQjl4Yu9QCfrSWwr6qlalA0VtWLxmo276jGXIISF2SWYXUZ/jBN4qM62qh+BngjMZeIqR3qCYDYN7Egab4GLlgr5RQ47D/sH9jcsClP0Vy6bpe4wEyYKAEJgHhY5/Shr44BfdapvVv3bn0O8M5+MXsnMGZfcpPapQ7U3lN7k4llkVkmRxwP6ygBCf+L/uct8oM9n/a8tWdwjxc4D4xlJ2xB7VKLkq8Dr9qhegGCbcHjwLN2wDmi97qD3b3lpeX5pel0UebvPpgMx0LaXYAfaABWgAeA14Cpwkt+Sb5bflnxK0LxK0UF4t/qRI9NvMsKrwC/Ak+oXXJ/4+PNAT2iM/H+RJNToEkKSCN6WD9CORHAA9QD9fJOSXHwXtUi+hWy840Ditop98ZC2lG1S+4PvOoLJKbSjPSNfGiPyfmhyd3B7sHJdyYNbVQ7BZwCftBG9ZW81kspBdrldulhX1/L7Vdn5omFNGIhjfBAhFhIewE4aqc7R/RgXW/dcP391xvWzxhQUZbHX9lUmbONMYOLRy72A28CdmHcmZ8nYHXYIQVErxQQ2YICAXPRxBg34sa4MQwMs8A8MFlIXCjQUOWrmgamE+cSrzuSFbLvj43fKecXx/4Z+V75Ie2EZp/iBth3MANMe3o925dnFt/WwwZARA8bEbJv0CJQYa3bxG7RJnYLRbQLLn90GeCTtcidJwBQXe6Nn0uPKq3uXe6cM7Oa//6XWD+cZDRJMpqcS51NPQWE/oqAjfuAJytbK73AzrKaMpcjtmTq5pXU2dQE8LG1ltbgKCrgRA1QXeCbWqfm/8WfpU4z2WRGTPsAAAAASUVORK5CYII=",
    'drop-no': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACp0lEQVR4nK2VzUsUcRjHP/vaiM3sbIgkq7V4EJY0zENDy3argwQRRCAIEXjJix2EoL8gCTwYhJdeEDNBsBeKOtQtMVbEQ0WQpG7gkpS54264g+7udNiddR1nZ6eXLwzz/J6X73ee39u4cA4f0AF4gQ9A1kmRyyF5V0wWX8RkqQk3zKTS6zOpzDlg7n8I+GKy+PVGuLkJKH4/cHNpdX0mlTlCjU7cDgQ6YrLUZHbGglIDxSmzhdeBQJ2ah2+50qj0VncAqK9V7KSDH38ZcyzwT6g2RedxcRKd70CrTX0/sIiLBnQWgCfmBKtd1DPQEppUAhLxzTSNB/wIbutGtUKBXwW9PB5aTlwBxipzrCpFw1ACErLPVyarfIBy7PSh4L5auw4A7g60hPqUgMSKplVJKeKELPN2I8XQcmIcuOxUoCxyPCCxVkXksCDwZStblbyWAMDoYDh0NSpLzKppADylgCJLxNU0txLJx8DFagS1tmn/cCI5NqumicpS2WmQ304kJ+3IzWgE5hRJ/ARETbH7g+GQPt0Z0ac7I/r1cEgX4KGwN6dLkcV5YAEIWZE/enCsTZ9oj+glETPuDYZDBvm4AJgE5ic6I/pEe0QHpgwR46DVK5J41O/yIHjB7eYg4Ae2Kwj6hhPJeYrTesesfkoWgwKgeUGRxda4mhEqBaywbeEbtcm3hN0i+/+UzApGByvxdGaF0uJGZanlnZp5CnwUXO46OwJNL2wC7VFZKt9ZcTWzbBYAePl5K9vb0xhk1Z9lpC3cDXR7PB7skM/ny3ZEEHj+MwXwCliC/QdtaqQtfOns7t1S+5eU2zVfb6S4tph4BlwwfPtOsuBl6ExQ7gWaAfwuny3/tr5jmGtvUuq4luN6ZdxKwEAHgICQN+dUQkMzKt4DaLm98d8ia9CCaHvfsQAAAABJRU5ErkJggg==",
    'drop-yes': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACmklEQVR4nK2V70sTcRzHX3M/mCzl4uRAdi3xQQ9KkTY4MYRkPgwiFkFYROSD8h/okT0I96B/ICSpRKwJPugH9DQw3KNDB6b1wCBLJsRyeFnimNuuB9vNu3neZvmGg7vPfT7v1/fX585F4/IC3YAHWAZ2GylyNWgeliLiOykitgNkFrObmcXsJUA9DoBXiojfu+6eaTcHV56sbmYWsyHqzKSpAUC3MXKzpIjYRnnJHNUIoJkSUKhcVgWOA/DzH981DPgveQ6JX8aFgk4G6HSoHwFWcdGGTgp4XZtgd4qu98eVGeOh6HMDEBD8lqQdLQeAu+SuxpKjydsUmDLn2S1RC0BoUAZA6hAOmBtAqUOgnBuy1NabAcDT/rgyHBqUySxvHZJSlnS+nfX36yRHk9PArdqT5tRoZYgik/lmD5E6TrKeyuybw4GjXK+Tx5Ux5Z48IJOeS1sq5Isy6Q9p1FH1FXD1MIN6x3REfahOpefSyANyNVg1j6szTua1kqSIqEq90mfgQjXqATw8V8YUPTYf02PzMV2JKzp+XmDd+7DUKy1IETEFBA+YA4noRJ8eTUT1CsQMAA/PlDHFMJ/GDzWAhWgiqkcn+nRg1oAYjRYQeoTTW39y+As5inv5E4APyJs2bVh9oC5QXtbHtSMUw8LJXW2LXA6EHqFTW9L8ZoCd8jaxcYd8Wzltsu+oZnYyZrCmLWlrVDZXDAunsintDbDS5G1qdjIo7ZV+AV1iWKh+s7Ql7atxb+6DoeDN4MvWs9aBF3O64wjdfmsrbX/JszG5cQeYrAUAzAaHpGutXfv/kaMAtld22Ehk3gJX7GZQlodHLecCNwAZwCd4HQF5bc+4/fH70840Be6b39sBDJX/twWKjgRPteJjJd+iv+ytyuN0LDb1AAAAAElFTkSuQmCC",
    'store-no': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACoUlEQVR4nM2VT0gUURzHP+vO6qy6s2OLWzq7gQjmkgWFooQHEaFrf/BQl6IFWQgsOml1Cqkgig4eDIQ6FB4k61RIHdxjJEZgGJEolVi7LU7jyk4623RYR2bX1XaloC88eD9+7/f9/t7vvfd78J/BvT4KRkmRAn3A5WJFCsGpZo/n7XBjyBxuCpnNkucdcLqQQMcf/J2ywJVwrdJ5WJIAEIWM4/WPFYY+xyZUQ78OvChWoBq40RtUwq1eKcthCVh4tBBjLJ54APQDXwsRuNAqeW727g2IuY7z72dGQSQS9He3eCsASK2lARiLJdbG4ok+4I49xn7IHQ1u8WNvULmbj3xK0wCeA0/yJMUJv8/1cH/D7VB5xRzQlbsDX3uV/L2/vo65pJ4vHoDppAZAU6W05ZpQpci12TmiS2otsChsuTIPtiMuBMeAx+2yZ2mwMWRGAoopC7yUBeZtdlQWiEYCijnYGDJlgXlZYNyy22WPSqaE3Rap/QyeAienk8tR2ChHFzBgW9OzPiwMAEenk5qZiVl+BRwHRvMJAKCDwyc4UUQ3OkiqgVM1dAJiKapBlWpQhiNzXVUDrw4ootvhE5zoYObyFdsq8mHbtvE3BLbFPxfYfE0NVn+RpsblAgMNSPoFl+VdEMGwshJhUURM6WmTfZUuRMSfOtnvKN878Nvmt4CDNvsq4LTZYeCAza7OJbP3ojLg3sWgcqbF1uBWjHRWQIngzLK11dUs+9KH2RHgHGS2YgmUNXsqJiKKv80tZLehYgQ6dklMJXWGPn15M6ktHwF0q0SBunKxLRzcw7O4mkUg5xDmokYo3Zgv6jrhGpnxeOzQpEYdMGMv0f3u3b6z9e5NjbQozKZ0Rr8lRlj/8XL/g3rACxg75BeAFDCz4wyLxW9hhMjjILkRyQAAAABJRU5ErkJggg==",
    'store-yes': "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACuUlEQVR4nM2VT0gUURzHP7qzOraWI22DZEjLhltE1oKxIbLFEATBRhEKeahI8Fp0sn8gIhlE0inIg4gXDxKGHiIKcjsEUqQRYVqxIk3KsINSuzqua9NB153ZxHYrog88mN/7vff9vvfmzW/gP6NotWVNfo4GzcDVXE2y4Yy0R3rjv+E3/a1+U9orvQMaspmY94u8IhaL1yrP7lTcB0ptiejoLBM9k0NGzLgJPMnVYBvQ7glVNHpC5RuuIDKoEhmc6gauADPZGFz0hCpueUIV4kq4vJZ4cXmkD6Cmw1+XHu5YNZpaigxONQMdVjHrSz4i7ZI+Kp21d9PiaaKjswCPgP7VZxueUIVT6ay9I/mkCHA0vQMBgK3lh8ujgZYARmTONjEWS649q89UitxFyAfltb7kfNI23r3fzXDLMGpY3Q5M53RNA60Bm3h2CGvtJAIPyoLls8d7FNN/qcqkWHwqusXJ4L2gGbwXNEW3GJar5bDSpZhKl2LK1fKkWCY+9tZ7zYa3Daa33juHQD8CdSld6w4eAqdnXuthS99RoM0SN2mvtCbtpQaA9kprA44BJoD6XB0GTgF96fXbjxARI89ZvImEbiBibDGiOASWADCiRikC884iEIsBgRJiIBYW5MU/zEEMM1Mv11KxHhuWjb9hsCFZG2iv9d8yENbpS2jo6KoO8BWBmPZZBxkQUBFIxpMJZo0FEJhGMBb0aY0tSCAYi9kYWC/6baDKEl8nVRtWaAT2WeJtmWLWWlQI3N/dXHnOtoKMQ0zE7HG+yx6/b5/oBS4AhtWg0OVzDckn5EOFDqdtQq4Gi8kltAFtJD4erwGM1BHtcPnEQy6fk8SXhF2QDDLK4PeMtGt7AS6f6I+Pxz3AWMrgkzagdwPnl78t8yc4NjvQBvReYAx+/h94gRLI/B6zRgAWUuL/hB8yJd4ZErgJOwAAAABJRU5ErkJggg==",
  };

  var NPCS = [], PRICES = {}, GROUPS = {}, TT_DATA = {}, TT_LABELS = {};
  var currentGroup = null, currentGroupId = null, currentNpc = null, currentPage = 1, currentTab = "purchase";
  var selected = null; /* index into the current NPC's items, or null */
  var dataPromise = null; /* lazy-load promise for the shop JSONs */

  function $(id) { return document.getElementById(id); }
  function iconUrl(cat, n) { return ICON_BASE + cat + "/" + n + ".png"; }
  function money(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---------- hover tooltip (in-game style, copied from combine.js) ---------- */
  var ttEl = null, ttKey = null;
  function ttElGet() {
    if (ttEl) return ttEl;
    ttEl = document.createElement("div");
    ttEl.className = "nvm-shop__tooltip";
    ttEl.hidden = true;
    document.body.appendChild(ttEl);
    return ttEl;
  }
  function ttRow(label, valueHtml, valueRed, iconRow) {
    return '<div class="nvm-shop__tt-row' + (iconRow ? ' nvm-shop__tt-row--icon' : '') + '"><span class="nvm-shop__tt-label">' + label + '</span>'
      + '<span class="nvm-shop__tt-value' + (valueRed ? ' is-red' : '') + '">' + valueHtml + '</span></div>';
  }
  function ttHtml(key, price, currency) {
    var d = TT_DATA && TT_DATA[key];
    if (!d) return null;
    var L = TT_LABELS || {};
    var h = '<div class="nvm-shop__tt-title" style="color:' + (d.titleColor || "#0099ff") + '">' + esc(d.name) + '</div>'
      + '<div class="nvm-shop__tt-icon"><img src="' + iconUrl(d.iconCat, d.icon) + '"></div>';
    var acts = ["exchange", "sell", "drop", "store"], a = "", j;
    /* Action icons are injected by the display path for EVERY tooltip
       (REA B.3) — the generator supplies 'action' for every kind, so
       this row is always rendered; the Trade row is never rendered. */
    if (Array.isArray(d.action)) {
      for (j = 0; j < 4; j++) a += '<img class="nvm-shop__tt-action" src="' + TT_ICONS[acts[j] + (d.action[j] ? "-yes" : "-no")] + '">';
    }
    if (d.kind === "resource" || d.kind === "box") {
      h += ttRow(L.type || "Type", d.type, false, true);
      if (d.kind === "box") h += ttRow(L.level || "Required Level", d.reqLevel, false, true);
      h += ttRow("Action", a, false, true);
    } else if (d.kind === "armor") {
      h += ttRow(L.type || "Type", d.type, false, true);
      h += ttRow(L.level || "Required Level", d.level, d.levelRed, true);
      if (d.hand) h += ttRow(L.hand || "Hand(s) Used", d.hand, false, true);
      h += ttRow(L.race || "Race", d.race);
      if (d.division) h += ttRow(L.division || "Division", d.division);
      h += ttRow(L.skill || "Required Skill", d.skill);
      h += ttRow(L.durability || "Durability", d.durability);
      if (d.avgDefPwr != null) h += ttRow(L.avgDefPwr || "Avg. Def. Pwr.", d.avgDefPwr);
      if (d.avgDefRange != null) h += ttRow(L.avgDefRange || "Avg. Def. Range", d.avgDefRange);
      if (d.defSuccessRate != null) h += ttRow(L.defSuccessRate || "Defense Success Rate", d.defSuccessRate);
      h += ttRow(L.element || "Element", d.element);
      if (Array.isArray(d.special)) {
        d.special.forEach(function (s, i) { h += ttRow(i === 0 ? (L.special || "Special Effects") : "", s); });
      } else {
        h += ttRow(L.special || "Special Effects", d.special);
      }
      if (d.upgrade) {
        var f = "", i;
        for (i = 0; i < d.upgrade; i++) f += '<img class="nvm-shop__tt-feather" src="' + TT_ICONS.feather + '">';
        h += ttRow(L.upgrade || "Upgrade", f);
      }
      h += ttRow("Action", a);
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
    } else if (d.kind === "accessory") {
      /* REA FUN_005fd720 (NOT the armor builder): no Hand, Division,
         Required Skill, Durability, Avg. Def., Defense Success Rate
         or Upgrade rows. Row order: Level, Type, Race, Special
         Effects, Element, Rental, Action (display-path icons). The
         Trade row is builder-only and filtered in-game (REA B.3) —
         never rendered. */
      h += ttRow(L.level || "Required Level", d.level, d.levelRed, true);
      h += ttRow(L.type || "Type", d.type, false, true);
      h += ttRow(L.race || "Race", d.race, false, true);
      if (Array.isArray(d.special)) {
        d.special.forEach(function (s2, i2) { h += ttRow(i2 === 0 ? (L.special || "Special Effects") : "", s2); });
      } else {
        h += ttRow(L.special || "Special Effects", d.special);
      }
      h += ttRow(L.element || "Element", d.element);
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
      h += ttRow("Action", a);
    } else if (d.kind === "potion") {
      /* REA FUN_005fd180: no Quantity (live count), no Special Effects
         rows (unresolved, report §6.5). Row order: Level (only if
         UpLevelLim != -1), Type, Race, Target, Rental, Cast Delay,
         Use Status, Action (display-path icons). The Trade row is
         builder-only and filtered in-game (REA B.3) — never rendered. */
      if (d.level != null) h += ttRow(L.level || "Required Level", d.level, d.levelRed, true);
      h += ttRow(L.type || "Type", d.type, false, true);
      h += ttRow(L.race || "Race", d.race, false, true);
      if (Array.isArray(d.target)) {
        d.target.forEach(function (t, i3) { h += ttRow(i3 === 0 ? (L.target || "Target") : "", t); });
      }
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
      h += ttRow(L.castDelay || "Cast Delay", d.castDelay);
      h += ttRow(L.useStatus || "Use Status", d.useStatus);
      h += ttRow("Action", a);
    } else if (d.kind === "trap") {
      /* REA FUN_005fe1d0: Quantity is a live count (blank on the
         website); the second blank line is the Action-icon slot. No
         combat stats are ever shown. The Trade row is builder-only
         and filtered in-game (REA B.3) — never rendered. */
      h += ttRow(L.type || "Type", d.type, false, true);
      if (d.level != null) h += ttRow(L.level || "Required Level", d.level, d.levelRed, true);
      h += '<div>&nbsp;</div>';
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
      h += ttRow("Action", a);
    } else if (d.kind === "tower") {
      /* REA FUN_005fe6a0: no Required Level row, no Race row, no Rental
         row, no stats. The material rows are unresolved (report §6.6)
         and omitted; the '[requried material]' header (typo verbatim)
         is still shown. The Trade row is builder-only and filtered
         in-game (REA B.3) — never rendered. */
      h += ttRow(L.type || "Type", d.type, false, true);
      h += '<div>&nbsp;</div>';
      h += '<div class="nvm-shop__tt-desc-label">' + (L.material || "[requried material]") + '</div>';
      h += ttRow("Action", a);
    } else {
      h += ttRow(L.type || "Type", d.type, false, true);
      h += ttRow(L.level || "Required Level", d.level, d.levelRed, true);
      h += ttRow(L.hand || "Hand(s) Used", d.hand, false, true);
      h += ttRow(L.race || "Race", d.race);
      h += ttRow(L.skill || "Required Skill", d.skill);
      if (d.ammo) h += ttRow(L.ammo || "Ammo", Array.isArray(d.ammo) ? d.ammo.join("<br>") : d.ammo);
      h += ttRow(L.durability || "Durability", d.durability);
      h += ttRow(L.attack || "Attack:", d.attack);
      h += ttRow(L.force || "Force Attack", d.force);
      h += ttRow(L.element || "Element", d.element);
      h += ttRow(L.special || "Special Effects", d.special);
      if (d.upgrade) {
        var f2 = "", i2;
        for (i2 = 0; i2 < d.upgrade; i2++) f2 += '<img class="nvm-shop__tt-feather" src="' + TT_ICONS.feather + '">';
        h += ttRow(L.upgrade || "Upgrade", f2);
      }
      h += ttRow("Action", a);
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
    }
    if (d.desc && d.desc.length) {
      h += '<div class="nvm-shop__tt-desc-label">' + (L.desc || "[Description]") + '</div><div class="nvm-shop__tt-desc">';
      d.desc.forEach(function (seg) { h += '<span style="color:' + seg[1] + '">' + esc(seg[0]) + '</span>'; });
      h += '</div>';
    }
    /* [Price info] (FUN_005fab50, serials 875/876) — in-game it follows the
       description: "Purchase Price 3,000,000,000 Disena". The currency
       is the ITEM's race currency (owner fix 2: Dalant / Disena / CP). */
    h += '<div class="nvm-shop__tt-desc-label">[Price info]</div>'
      + '<div class="nvm-shop__tt-row"><span class="nvm-shop__tt-label">Purchase Price</span>'
      + '<span class="nvm-shop__tt-value' + (price == null ? '' : ' nvm-shop__tt-price') + '">'
      + (price == null ? '—' : money(price) + ' ' + (currency || 'Disena')) + '</span></div>';
    return h;
  }
  function ttPlace(x, y) {
    var el = ttElGet();
    var w = el.offsetWidth, hgt = el.offsetHeight;
    var left = x + 18, top = y + 18;
    if (left + w > window.innerWidth - 8) left = x - w - 18;
    if (top + hgt > window.innerHeight - 8) top = y - hgt - 18;
    if (left < 8) left = 8;
    if (top < 8) top = 8;
    el.style.left = left + "px";
    el.style.top = top + "px";
  }
  function ttShow(key, price, currency, x, y) {
    var html = ttHtml(key, price, currency);
    if (!html) return;
    var el = ttElGet();
    el.innerHTML = html;
    el.style.borderColor = (TT_DATA[key] && TT_DATA[key].titleColor) || "#0099ff";
    el.hidden = false;
    ttPlace(x, y);
  }
  function ttHide() { if (ttEl) ttEl.hidden = true; }
  function previewImg(imgHtml, ttKeyArg, price, currency) {
    if (!ttKeyArg) return imgHtml;
    return '<span class="nvm-shop__img-wrap" data-tt="' + ttKeyArg + '" data-price="' + (price == null ? '' : price) + '" data-cur="' + (currency || 'Disena') + '">' + imgHtml
      + '<span class="nvm-shop__preview-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="6" height="6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><line x1="15.5" y1="15.5" x2="21" y2="21" /></svg></span></span>';
  }
  var IS_TOUCH = (window.matchMedia && window.matchMedia("(hover: none)").matches) || ("ontouchstart" in window);
  var ttTapOpen = false, ttTapEl = null;
  document.addEventListener("mouseover", function (e) {
    if (IS_TOUCH) return;
    var t = e.target.closest ? e.target.closest("[data-tt]") : null;
    if (!t) return;
    var k = t.getAttribute("data-tt");
    if (k !== ttKey) {
      ttKey = k;
      var p = t.getAttribute("data-price");
      ttShow(k, p === "" ? null : Number(p), t.getAttribute("data-cur"), e.clientX, e.clientY);
    }
  });
  document.addEventListener("mousemove", function (e) {
    if (ttEl && !ttEl.hidden) ttPlace(e.clientX, e.clientY);
  });
  document.addEventListener("mouseout", function (e) {
    var t = e.target.closest ? e.target.closest("[data-tt]") : null;
    if (!t) return;
    var rel = e.relatedTarget;
    if (rel && rel.closest && rel.closest("[data-tt]") === t) return;
    ttKey = null; ttHide();
  });
  window.addEventListener("scroll", function () { ttKey = null; ttHide(); }, true);
  /* Touch: tapping a shop slot shows the floating tooltip (same pattern as
     the combine guide — inside the shop window only). Tapping the same icon
     again, or anywhere else, hides it. */
  document.addEventListener("click", function (e) {
    if (!IS_TOUCH) return;
    var t = e.target.closest ? e.target.closest("[data-tt]") : null;
    if (t && !(t.closest && t.closest("#nvm-shop"))) return;
    if (t) {
      var k = t.getAttribute("data-tt");
      if (!TT_DATA || !TT_DATA[k]) return;
      e.preventDefault();
      e.stopPropagation();
      if (ttTapOpen && ttTapEl === t && ttEl && !ttEl.hidden) {
        ttTapEl = null; ttTapOpen = false; ttKey = null; ttHide();
        return;
      }
      var p = t.getAttribute("data-price");
      ttTapEl = t; ttTapOpen = true; ttKey = k;
      ttShow(k, p === "" ? null : Number(p), t.getAttribute("data-cur"), e.clientX, e.clientY);
      return;
    }
    if (ttTapOpen) { ttTapEl = null; ttTapOpen = false; ttKey = null; ttHide(); }
  }, true);

  /* ---------- directory groups ---------- */
  function raceLabel(r) {
    return r === "accretia" ? "Accretia" : r === "bellato" ? "Bellato" : r === "cora" ? "Cora" : r;
  }
  function groupVariants(groupId) {
    var g = GROUPS[groupId];
    if (!g) return [];
    return g.npcs.map(function (id) {
      for (var i = 0; i < NPCS.length; i++) if (NPCS[i].id === id) return NPCS[i];
      return null;
    }).filter(Boolean);
  }
  /* The shop modal is created on <body> on first use (never inside the
     directory markup, so the loader's re-renders cannot destroy it). */
  function ensureShopDom() {
    if ($("nvm-shop")) return;
    var shop = document.createElement("div");
    shop.id = "nvm-shop";
    shop.setAttribute("role", "dialog");
    shop.setAttribute("aria-modal", "true");
    shop.setAttribute("aria-label", "NPC shop");
    shop.hidden = true;
    shop.innerHTML = '<div class="nvm-shop__shop-inner">'
      + '<button type="button" id="nvm-shop-close" class="nvm-shop__close" aria-label="Close">\u00d7</button>'
      + '<div id="nvm-shop-nameplate" class="nvm-shop__nameplate"></div>'
      + '<div id="nvm-shop-body"></div>'
      + '<p class="nvm-shop__note" id="nvm-shop-note">Select an item to see its total. Prices are the in-game purchase prices.</p>'
      + '</div>';
    document.body.appendChild(shop);
  }
  function renderNameplate() {
    var npc = currentNpc;
    if (!npc) return;
    var html = '<span class="nvm-shop__np-shop">' + esc(npc.shopName) + '</span>'
      + '<span class="nvm-shop__np-name">' + esc(npc.mapName) + ' &middot; ' + esc(npc.hq) + ' &middot; ' + raceLabel(npc.race) + '</span>';
    var variants = currentGroupId ? groupVariants(currentGroupId) : [];
    if (variants.length > 1) {
      html += '<span class="nvm-shop__race-pills">' + variants.map(function (v) {
        return '<button type="button" class="nvm-shop__race-pill' + (v.id === npc.id ? ' is-active' : '') + '" data-shop-race="' + v.id + '">' + raceLabel(v.race) + '</button>';
      }).join("") + '</span>';
    }
    $("nvm-shop-nameplate").innerHTML = html;
  }
  function switchVariant(npcId) {
    var npc = null;
    NPCS.forEach(function (n) { if (n.id === npcId) npc = n; });
    if (!npc) return;
    currentNpc = npc; currentPage = 1; selected = null;
    $("nvm-shop-note").textContent = "Select an item to see its total. Prices are the in-game purchase prices.";
    renderNameplate();
    renderShop();
  }

  /* ---------- shop window (REA positions, 228x512 space) ---------- */
  function pctX(x) { return (x / 228 * 100).toFixed(2) + "%"; }
  function pctY(y) { return (y / 512 * 100).toFixed(2) + "%"; }
  /* Prices are ARRAYS aligned with the NPC's item list (names repeat). */
  function itemPrice(npc, gi) {
    var arr = PRICES[npc.id] || [];
    return (arr[gi] == null ? null : arr[gi]);
  }
  function totalPages(npc) { return Math.max(1, Math.ceil(npc.items.length / PAGE_SIZE)); }
  /* Total rows: value boxes 15px tall at pitch 29 from y 295 (owner's
     screenshot — the client draws them taller than the frame's baked-in
     14px rows). Tops as % of the panel (y 275..460, height 185). */
  var TOTAL_ROW_TOPS = [10.81, 26.49, 42.16, 57.84, 73.51, 88.65];
  function renderShop() {
    var npc = currentNpc;
    if (!npc) return;
    var pages = totalPages(npc);
    if (currentPage > pages) currentPage = pages;
    var start = (currentPage - 1) * PAGE_SIZE;
    var pageItems = npc.items.slice(start, start + PAGE_SIZE);
    var body = '<div class="nvm-shop__window">'
      + '<h3 class="nvm-shop__win-title">Trade</h3>'
      + '<button type="button" class="nvm-shop__win-tab' + (currentTab === "purchase" ? ' is-active' : '') + '" data-tab="purchase">Purchase</button>'
      + '<button type="button" class="nvm-shop__win-tab' + (currentTab === "sell" ? ' is-active' : '') + '" data-tab="sell">Sell</button>';
    if (currentTab === "sell") {
      body += '<div class="nvm-shop__slot-sell-empty">Your inventory is not available on the website.<br>Sell items in-game.</div>';
    } else {
      /* 20 slots/page (5x4): the 4th frame row is populated with items
         in-game (owner 2026-12-04), at y 177 = 63 + 3*38. */
      for (var i = 0; i < pageItems.length; i++) {
        var item = pageItems[i];
        var col = i % 5, row = Math.floor(i / 5);
        var gi = start + i;
        var price = itemPrice(npc, gi);
        var img = '<img src="' + iconUrl(item.iconCat, item.icon) + '">';
        body += '<button type="button" class="nvm-shop__slot' + (selected === gi ? ' is-selected' : '') + '" data-slot="' + gi + '" aria-label="' + esc(item.name) + '" style="left:' + pctX(22 + col * 38) + ';top:' + pctY(63 + row * 38) + '">'
          + previewImg(img, item.tt, price, itemCurrency(item, npc)) + '</button>';
      }
    }
    body += '<button type="button" class="nvm-shop__page-btn" data-page="prev"' + (currentPage <= 1 ? ' disabled' : '') + '>&#9664; Back</button>'
      + '<span class="nvm-shop__page-label">' + currentPage + ' / ' + pages + '</span>'
      + '<button type="button" class="nvm-shop__page-btn" data-page="next"' + (currentPage >= pages ? ' disabled' : '') + '>Next &#9654;</button>';
    var selItem = (selected != null && npc.items[selected]) ? npc.items[selected] : null;
    var selPrice = selItem ? itemPrice(npc, selected) : null;
    /* Total first row: the SELECTED item's race currency (Dalant /
       Disena / CP); with nothing selected, the shop variant's race
       currency (Sette shops: Disena). The other rows never change. */
    var firstCur = itemCurrency(selItem, npc);
    var totalCurs = [firstCur, "Gold", "PVP", "Process", "Hunting", "GP"];
    body += '<h4 class="nvm-shop__total-label">Total</h4><div class="nvm-shop__total">';
    totalCurs.forEach(function (c, ci) {
      body += '<div class="nvm-shop__total-row" style="top:' + TOTAL_ROW_TOPS[ci] + '%"><span class="nvm-shop__total-val">' + money(ci === 0 ? (selPrice == null ? 0 : selPrice) : 0) + '</span><span class="nvm-shop__total-cur">' + c + '</span></div>';
    });
    body += '</div>'
      + '<button type="button" class="nvm-shop__win-ok" id="nvm-shop-confirm"' + (selected == null ? ' disabled' : '') + '>OK</button>'
      + '</div>';
    $("nvm-shop-body").innerHTML = body;
  }
  function openShop(groupId, race) {
    ensureShopDom();
    ensureData().then(function () {
      var group = GROUPS[groupId];
      if (!group) return;
      currentGroup = group; currentGroupId = groupId;
      var variants = groupVariants(groupId);
      if (!variants.length) return;
      /* A race button opens THAT race's shop directly; no race (Sette
         shops, or the old single "View shop" path) opens the first
         variant. The nameplate race pills still switch afterwards. */
      currentNpc = variants[0];
      if (race) {
        for (var i = 0; i < variants.length; i++) {
          if (variants[i].race === race) { currentNpc = variants[i]; break; }
        }
      }
      currentPage = 1; currentTab = "purchase"; selected = null;
      /* The NPC nameplate floats above the window in-game (shop name over
         NPC name); the Trade window itself carries no NPC name. */
      renderNameplate();
      $("nvm-shop-note").textContent = "Select an item to see its total. Prices are the in-game purchase prices.";
      renderShop();
      $("nvm-shop").hidden = false;
    }).catch(function (err) {
      ensureShopDom();
      $("nvm-shop-nameplate").innerHTML = '<span class="nvm-shop__np-shop">NPC shop</span>';
      $("nvm-shop-note").textContent = "Could not load the shop data. Please try again later.";
      $("nvm-shop-body").innerHTML = "";
      $("nvm-shop").hidden = false;
      if (window.console) console.error("[nvm-shop]", err);
    });
  }
  function closeShop() {
    var shop = $("nvm-shop");
    if (shop) shop.hidden = true;
    currentNpc = null; selected = null; ttKey = null; ttHide();
  }

  /* ---------- events (delegated) ---------- */
  document.addEventListener("click", function (e) {
    var raceBtn = e.target.closest ? e.target.closest("[data-shop-race]") : null;
    if (raceBtn) { switchVariant(raceBtn.getAttribute("data-shop-race")); return; }
    var shopBtn = e.target.closest ? e.target.closest("[data-shop]") : null;
    if (shopBtn) { openShop(shopBtn.getAttribute("data-shop"), shopBtn.getAttribute("data-race")); return; }
    if (e.target.closest && e.target.closest("#nvm-shop-close")) { closeShop(); return; }
    var tab = e.target.closest ? e.target.closest("[data-tab]") : null;
    if (tab) {
      currentTab = tab.getAttribute("data-tab");
      renderShop();
      return;
    }
    var pg = e.target.closest ? e.target.closest("[data-page]") : null;
    if (pg) {
      var pages = totalPages(currentNpc);
      if (pg.getAttribute("data-page") === "prev" && currentPage > 1) currentPage--;
      if (pg.getAttribute("data-page") === "next" && currentPage < pages) currentPage++;
      renderShop();
      return;
    }
    var slot = e.target.closest ? e.target.closest("[data-slot]") : null;
    if (slot) {
      if (IS_TOUCH) return; /* touch: the tap handler owns the tooltip; selection follows on second tap via click below */
      var gi = Number(slot.getAttribute("data-slot"));
      selected = (selected === gi ? null : gi);
      renderShop();
      return;
    }
    if (e.target.closest && e.target.closest("#nvm-shop-confirm")) {
      var item = currentNpc && selected != null ? currentNpc.items[selected] : null;
      if (item) {
        $("nvm-shop-note").innerHTML = "This is a catalogue — buy <strong>" + esc(item.name) + "</strong> in-game from " + esc(currentNpc.mapName) + " (" + esc(currentNpc.hq) + ").";
      }
      return;
    }
    if (e.target === $("nvm-shop")) { closeShop(); return; }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeShop();
  });
  /* Touch selection: after the tooltip tap handler runs (capture phase), a
     second tap on the same slot selects it. The capture handler above calls
     stopPropagation on the first tap, so this delegated handler only fires
     on taps that did not just toggle the tooltip — i.e. the second tap. */
  document.addEventListener("click", function (e) {
    if (!IS_TOUCH) return;
    var slot = e.target.closest ? e.target.closest("[data-slot]") : null;
    if (!slot) return;
    var gi = Number(slot.getAttribute("data-slot"));
    selected = (selected === gi ? null : gi);
    renderShop();
  });

  /* ---------- directory list (simple rows, HQ + Sette) ----------
     Owner 2026-12-04: the directory is just name + open buttons, no
     extra info. The loader (pasted in the news post, NOT in this repo
     flow) still renders the old cards from the same JSON — this
     renderer replaces them with the simple list. It observes the
     loader container, so every loader re-render (commit poll, search
     typing) is followed by a list re-render before paint. No loader
     change is needed, so the live page picks this up with no re-paste.
     Sections in fixed order: HQ first, then Sette. Rows keep the JSON
     order. HQ shop rows get one button per race (flag icon + "Open
     NPC" text — owner 2026-12-04: the text is "Open NPC", the flag
     alone marks the race); Sette shop rows get one "Open NPC" button;
     no-shop NPCs get a "No shop" marker and are never dropped. */
  var dirBusy = false;
  function dirEmpty(results, title, text) {
    results.innerHTML = '<div class="nvm-npc__empty nvm-npc__empty--dir"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><div><strong>' + esc(title) + '</strong><p>' + esc(text) + '</p></div></div>';
  }
  function renderDirectory() {
    if (dirBusy) return;
    var dataNode = document.getElementById("nvm-npc-data");
    var results = document.getElementById("nvm-npc-results");
    if (!dataNode || !results) return;
    var data;
    try {
      data = JSON.parse(dataNode.textContent);
      if (!Array.isArray(data)) throw new Error("Not an array");
    } catch (e) {
      dirBusy = true;
      dirEmpty(results, "Directory data error", "Check the JSON array in npclist.html.");
      dirBusy = false;
      return;
    }
    var search = document.getElementById("nvm-npc-search");
    var term = search ? search.value.trim().toLowerCase() : "";
    var valid = data.filter(function (n) { return n && typeof n.name === "string" && n.name.trim(); });
    if (!valid.length) {
      dirBusy = true;
      dirEmpty(results, "NPC directory is being prepared", "NPC names and shops will be published here once verified.");
      dirBusy = false;
      return;
    }
    var filtered = valid.filter(function (n) {
      return (n.name + " " + (n.location || "")).toLowerCase().indexOf(term) !== -1;
    });
    dirBusy = true;
    results.className = "nvm-npc__results nvm-npc__results--list";
    results.textContent = "";
    if (!filtered.length) {
      dirEmpty(results, "No NPCs found", "Try a different search.");
      dirBusy = false;
      return;
    }
    ["HQ", "Sette"].forEach(function (section) {
      var rows = filtered.filter(function (n) { return (n.location || "HQ") === section; });
      if (!rows.length) return;
      var h = document.createElement("h3");
      h.className = "nvm-npc__list-heading";
      h.textContent = section;
      results.appendChild(h);
      var list = document.createElement("ul");
      list.className = "nvm-npc__list";
      rows.forEach(function (n) {
        var li = document.createElement("li");
        li.className = "nvm-npc__row";
        var name = document.createElement("span");
        name.className = "nvm-npc__row-name";
        name.textContent = n.name;
        li.appendChild(name);
        var btns = document.createElement("span");
        btns.className = "nvm-npc__row-btns";
        if (typeof n.shop === "string" && n.shop.trim()) {
          var races = Array.isArray(n.races) && n.races.length ? n.races : [null];
          races.forEach(function (race) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("data-shop", n.shop);
            if (race) {
              btn.className = "nvm-npc__race-btn";
              btn.setAttribute("data-race", race);
              var flag = document.createElement("img");
              flag.src = FLAG_BASE + race + ".png";
              flag.setAttribute("aria-hidden", "true");
              btn.appendChild(flag);
              btn.appendChild(document.createTextNode("Open NPC"));
            } else {
              btn.className = "nvm-npc__open-btn";
              btn.appendChild(document.createTextNode("Open NPC"));
            }
            btns.appendChild(btn);
          });
        } else {
          var no = document.createElement("span");
          no.className = "nvm-npc__no-shop";
          no.textContent = "No shop";
          btns.appendChild(no);
        }
        li.appendChild(btns);
        list.appendChild(li);
      });
      results.appendChild(list);
    });
    dirBusy = false;
  }
  function observeDirectory() {
    var target = document.getElementById("nvm-npclist-loader") || document.body;
    if (!("MutationObserver" in window)) { renderDirectory(); return; }
    var obs = new MutationObserver(function () {
      var results = document.getElementById("nvm-npc-results");
      if (!results) return;
      /* The loader just rendered the old cards (or the static
         placeholder): replace with the list. Our own re-render already
         has the list / our empty block — skip it, so we never loop on
         our own mutations. The loader's own empty block (no --dir
         marker) is replaced too. */
      if (results.querySelector(".nvm-npc__list") || results.querySelector(".nvm-npc__empty--dir")) return;
      renderDirectory();
    });
    obs.observe(target, { childList: true, subtree: true });
    renderDirectory();
  }
  observeDirectory();

  /* ---------- lazy load (first "View shop" click only) ---------- */
  function fetchJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " -> " + r.status);
      return r.json();
    });
  }
  function ensureData() {
    if (dataPromise) return dataPromise;
    dataPromise = Promise.all([
      fetchJson(URLS.data), fetchJson(URLS.prices),
      fetchJson(URLS.ttNpc), fetchJson(URLS.ttCombine)
    ]).then(function (res) {
      NPCS = (res[0].npcs || []);
      GROUPS = res[0].groups || {};
      PRICES = res[1].prices || {};
      var npcTT = res[2];
      var combTT = res[3];
      TT_DATA = Object.assign({}, combTT.items || {}, npcTT.items || {});
      /* Combine labels win on shared keys; the shop labels add the
         potion/trap/tower/accessory rows (target, castDelay, useStatus,
         material). */
      TT_LABELS = Object.assign({}, npcTT.labels || {}, combTT.labels || {});
      return true;
    }).catch(function (err) {
      dataPromise = null; /* allow a later retry */
      throw err;
    });
    return dataPromise;
  }
})();
