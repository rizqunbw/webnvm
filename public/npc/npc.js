/* RF NEVERMIND — NPC Shops (public/npc/npc.js)
   Recreates the in-game Trade > Purchase window for the web.
   The window frame is the REAL extracted sprite (shop.spr, shop-frame.png
   228x424) and the tabs are the real button sprites (btn-active.png /
   btn.png, 92x22). Element placement follows REA FUN_006b7360
   (npc-spr-mapping.md §3) as verified against the owner's in-game
   screenshot (Trade window, Ore NPC Minohr):
     grid 5x3 = 15 slots/page, cell 34x34, pitch 38, origin (win+22, win+63);
     tabs Purchase/Sell at (18,31)/(120,31); page row at y 223; Total label
     y 261, 6 currency rows (Disena, Gold, PVP, Process, Hunting, GP) with
     value boxes 15px tall at pitch 29 from y 295; OK button ("Confirm",
     serial 1029) at (76,466). The window is a 228x512 coordinate space
     rendered at 2x (456px); positions are emitted as % of 228x512 so the
     layout scales with the container (cqw fonts in npc.css).
   Prices: NPC price = PriceSet x StdPrice x 1.01 in 32-bit float (owner
   formula, verified: Random Ore Box 3,000,000,000 Disena). Computed by
   gen_npc_data.py into npc-prices.json; this file only displays them.
   Data: npc-data.json (NPCs + items, names + icons only — no item codes),
   npc-prices.json (per-NPC item prices), npc-tooltip-data.json (Mining Tool
   + battery tooltips); box tooltips come from the combine guide's
   tooltip-data.json. The tooltip rendering is the combine guide's
   in-game-style tooltip plus the "[Price info] Purchase Price X Disena"
   line (FUN_005fab50, serials 875/876).
   The shop window is moved to <body> on open (same rule as the combine
   modal: inside the article an ancestor transform breaks position:fixed).
*/
(function () {
  "use strict";
  var IS_LOCAL = location.hostname === "127.0.0.1" || location.hostname === "localhost" || location.protocol === "file:";
  var DATA_BASE = IS_LOCAL ? "" : "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/";
  var ICON_BASE = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/icons/";
  var URLS = {
    data: DATA_BASE + "npc/npc-data.json",
    prices: DATA_BASE + "npc/npc-prices.json",
    ttNpc: DATA_BASE + "npc/npc-tooltip-data.json",
    ttCombine: DATA_BASE + "combine/tooltip-data.json"
  };
  var PAGE_SIZE = 15; /* REA: 15 slots per page */
  var CURRENCIES = ["Disena", "Gold", "PVP", "Process", "Hunting", "GP"];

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

  var NPCS = [], PRICES = {}, TT_DATA = {}, TT_LABELS = {};
  var raceFilter = "all", currentNpc = null, currentPage = 1, currentTab = "purchase";
  var selected = null; /* index into the current NPC's items, or null */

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
    ttEl.className = "nvm-npc__tooltip";
    ttEl.hidden = true;
    document.body.appendChild(ttEl);
    return ttEl;
  }
  function ttRow(label, valueHtml, valueRed, iconRow) {
    return '<div class="nvm-npc__tt-row' + (iconRow ? ' nvm-npc__tt-row--icon' : '') + '"><span class="nvm-npc__tt-label">' + label + '</span>'
      + '<span class="nvm-npc__tt-value' + (valueRed ? ' is-red' : '') + '">' + valueHtml + '</span></div>';
  }
  function ttHtml(key, price) {
    var d = TT_DATA && TT_DATA[key];
    if (!d) return null;
    var L = TT_LABELS || {};
    var h = '<div class="nvm-npc__tt-title" style="color:' + (d.titleColor || "#0099ff") + '">' + esc(d.name) + '</div>'
      + '<div class="nvm-npc__tt-icon"><img src="' + iconUrl(d.iconCat, d.icon) + '"></div>';
    var acts = ["exchange", "sell", "drop", "store"], a = "", j;
    for (j = 0; j < 4; j++) a += '<img class="nvm-npc__tt-action" src="' + TT_ICONS[acts[j] + (d.action[j] ? "-yes" : "-no")] + '">';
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
      h += ttRow(L.avgDefPwr || "Avg. Def. Pwr.", d.avgDefPwr);
      h += ttRow(L.avgDefRange || "Avg. Def. Range", d.avgDefRange);
      h += ttRow(L.defSuccessRate || "Defense Success Rate", d.defSuccessRate);
      h += ttRow(L.element || "Element", d.element);
      if (Array.isArray(d.special)) {
        d.special.forEach(function (s, i) { h += ttRow(i === 0 ? (L.special || "Special Effects") : "", s); });
      } else {
        h += ttRow(L.special || "Special Effects", d.special);
      }
      var f = "", i;
      for (i = 0; i < d.upgrade; i++) f += '<img class="nvm-npc__tt-feather" src="' + TT_ICONS.feather + '">';
      h += ttRow(L.upgrade || "Upgrade", f);
      h += ttRow("Action", a);
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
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
      var f2 = "", i2;
      for (i2 = 0; i2 < d.upgrade; i2++) f2 += '<img class="nvm-npc__tt-feather" src="' + TT_ICONS.feather + '">';
      h += ttRow(L.upgrade || "Upgrade", f2);
      h += ttRow("Action", a);
      if (d.rental) h += ttRow(L.rental || "Rental period", d.rental);
    }
    if (d.desc && d.desc.length) {
      h += '<div class="nvm-npc__tt-desc-label">' + (L.desc || "[Description]") + '</div><div class="nvm-npc__tt-desc">';
      d.desc.forEach(function (seg) { h += '<span style="color:' + seg[1] + '">' + esc(seg[0]) + '</span>'; });
      h += '</div>';
    }
    /* [Price info] (FUN_005fab50, serials 875/876) — in-game it follows the
       description: "Purchase Price 3,000,000,000 Disena". */
    h += '<div class="nvm-npc__tt-desc-label">[Price info]</div>'
      + '<div class="nvm-npc__tt-row"><span class="nvm-npc__tt-label">Purchase Price</span>'
      + '<span class="nvm-npc__tt-value' + (price == null ? '' : ' nvm-npc__tt-price') + '">'
      + (price == null ? '—' : money(price) + ' Disena') + '</span></div>';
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
  function ttShow(key, price, x, y) {
    var html = ttHtml(key, price);
    if (!html) return;
    var el = ttElGet();
    el.innerHTML = html;
    el.style.borderColor = (TT_DATA[key] && TT_DATA[key].titleColor) || "#0099ff";
    el.hidden = false;
    ttPlace(x, y);
  }
  function ttHide() { if (ttEl) ttEl.hidden = true; }
  function previewImg(imgHtml, ttKeyArg, price) {
    if (!ttKeyArg) return imgHtml;
    return '<span class="nvm-npc__img-wrap" data-tt="' + ttKeyArg + '" data-price="' + (price == null ? '' : price) + '">' + imgHtml
      + '<span class="nvm-npc__preview-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="6" height="6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><line x1="15.5" y1="15.5" x2="21" y2="21" /></svg></span></span>';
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
      ttShow(k, p === "" ? null : Number(p), e.clientX, e.clientY);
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
    if (t && !(t.closest && t.closest("#nvm-npc-shop"))) return;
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
      ttShow(k, p === "" ? null : Number(p), e.clientX, e.clientY);
      return;
    }
    if (ttTapOpen) { ttTapEl = null; ttTapOpen = false; ttKey = null; ttHide(); }
  }, true);

  /* ---------- NPC picker ---------- */
  function raceLabel(r) {
    return r === "accretia" ? "Accretia" : r === "bellato" ? "Bellato" : r === "cora" ? "Cora" : r;
  }
  function filteredNpcs() {
    if (raceFilter === "all") return NPCS;
    return NPCS.filter(function (n) { return n.race === raceFilter; });
  }
  function renderPicker() {
    var list = filteredNpcs();
    var grid = $("nvm-npc-grid");
    $("nvm-npc-meta").textContent = list.length + (list.length === 1 ? " NPC" : " NPCs") + " — click one to open its shop";
    $("nvm-npc-empty").hidden = list.length > 0;
    grid.innerHTML = list.map(function (n) {
      return '<article class="nvm-npc__card" tabindex="0" role="button" data-npc="' + n.id + '">'
        + '<span class="nvm-npc__card-shop">' + esc(n.shopName) + '</span>'
        + '<span class="nvm-npc__card-name">' + esc(n.mapName) + '</span>'
        + '<span class="nvm-npc__card-tags"><span class="nvm-npc__card-hq">' + esc(n.hq) + '</span>'
        + '<span class="nvm-npc__card-race">' + raceLabel(n.race) + '</span></span>'
        + '<span class="nvm-npc__card-count">' + n.items.length + ' items</span>'
        + '</article>';
    }).join("");
  }

  /* ---------- shop window (REA positions, 228x512 space) ---------- */
  function pctX(x) { return (x / 228 * 100).toFixed(2) + "%"; }
  function pctY(y) { return (y / 512 * 100).toFixed(2) + "%"; }
  function npcPrices(npc) { return PRICES[npc.id] || {}; }
  function itemPrice(npc, item) {
    var p = npcPrices(npc)[item.name];
    return (p == null ? null : p);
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
    var body = '<div class="nvm-npc__window">'
      + '<h3 class="nvm-npc__win-title">Trade</h3>'
      + '<button type="button" class="nvm-npc__win-tab' + (currentTab === "purchase" ? ' is-active' : '') + '" data-tab="purchase">Purchase</button>'
      + '<button type="button" class="nvm-npc__win-tab' + (currentTab === "sell" ? ' is-active' : '') + '" data-tab="sell">Sell</button>';
    if (currentTab === "sell") {
      body += '<div class="nvm-npc__slot-sell-empty">Your inventory is not available on the website.<br>Sell items in-game.</div>';
    } else {
      /* Only items on this page get a slot button; empty slots are the
         frame's baked-in slot boxes showing through (in-game the 4th frame
         row is likewise drawn but never populated — REA: 15 slots/page). */
      for (var i = 0; i < pageItems.length; i++) {
        var item = pageItems[i];
        var col = i % 5, row = Math.floor(i / 5);
        var gi = start + i;
        var price = itemPrice(npc, item);
        var img = '<img src="' + iconUrl(item.iconCat, item.icon) + '">';
        body += '<button type="button" class="nvm-npc__slot' + (selected === gi ? ' is-selected' : '') + '" data-slot="' + gi + '" aria-label="' + esc(item.name) + '" style="left:' + pctX(22 + col * 38) + ';top:' + pctY(63 + row * 38) + '">'
          + previewImg(img, item.tt, price) + '</button>';
      }
    }
    body += '<button type="button" class="nvm-npc__page-btn" data-page="prev"' + (currentPage <= 1 ? ' disabled' : '') + '>&#9664; Back</button>'
      + '<span class="nvm-npc__page-label">' + currentPage + ' / ' + pages + '</span>'
      + '<button type="button" class="nvm-npc__page-btn" data-page="next"' + (currentPage >= pages ? ' disabled' : '') + '>Next &#9654;</button>';
    var disena = 0;
    if (selected != null && npc.items[selected]) {
      var sp = itemPrice(npc, npc.items[selected]);
      disena = sp == null ? 0 : sp;
    }
    body += '<h4 class="nvm-npc__total-label">Total</h4><div class="nvm-npc__total">';
    CURRENCIES.forEach(function (c, ci) {
      body += '<div class="nvm-npc__total-row" style="top:' + TOTAL_ROW_TOPS[ci] + '%"><span class="nvm-npc__total-val">' + money(c === "Disena" ? disena : 0) + '</span><span class="nvm-npc__total-cur">' + c + '</span></div>';
    });
    body += '</div>'
      + '<button type="button" class="nvm-npc__win-ok" id="nvm-npc-confirm"' + (selected == null ? ' disabled' : '') + '>OK</button>'
      + '</div>';
    $("nvm-npc-shop-body").innerHTML = body;
  }
  function openShop(id) {
    var npc = null;
    NPCS.forEach(function (n) { if (n.id === id) npc = n; });
    if (!npc) return;
    currentNpc = npc; currentPage = 1; currentTab = "purchase"; selected = null;
    /* The NPC nameplate floats above the window in-game (shop name over
       NPC name); the Trade window itself carries no NPC name. */
    $("nvm-npc-nameplate").innerHTML = '<span class="nvm-npc__np-shop">' + esc(npc.shopName) + '</span>'
      + '<span class="nvm-npc__np-name">' + esc(npc.mapName) + ' &middot; ' + esc(npc.hq) + ' &middot; ' + raceLabel(npc.race) + '</span>';
    $("nvm-npc-note").textContent = "Select an item to see its total. Prices are the in-game purchase prices.";
    var shop = $("nvm-npc-shop");
    if (shop.parentNode !== document.body) document.body.appendChild(shop);
    renderShop();
    shop.hidden = false;
  }
  function closeShop() {
    $("nvm-npc-shop").hidden = true;
    currentNpc = null; selected = null; ttKey = null; ttHide();
  }

  /* ---------- events (delegated) ---------- */
  document.addEventListener("click", function (e) {
    var pill = e.target.closest ? e.target.closest("[data-nvm-npc-race]") : null;
    if (pill) {
      raceFilter = pill.getAttribute("data-nvm-npc-race");
      document.querySelectorAll("[data-nvm-npc-race]").forEach(function (b) {
        b.classList.toggle("is-active", b === pill);
      });
      renderPicker();
      return;
    }
    var card = e.target.closest ? e.target.closest("[data-npc]") : null;
    if (card) { openShop(card.getAttribute("data-npc")); return; }
    if (e.target.closest && e.target.closest("#nvm-npc-shop-close")) { closeShop(); return; }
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
    if (e.target.closest && e.target.closest("#nvm-npc-confirm")) {
      var item = currentNpc && selected != null ? currentNpc.items[selected] : null;
      if (item) {
        $("nvm-npc-note").innerHTML = "This is a catalogue — buy <strong>" + esc(item.name) + "</strong> in-game from " + esc(currentNpc.mapName) + " (" + esc(currentNpc.hq) + ").";
      }
      return;
    }
    if (e.target === $("nvm-npc-shop")) { closeShop(); return; }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeShop();
    if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("[data-npc]")) {
      e.preventDefault();
      openShop(e.target.closest("[data-npc]").getAttribute("data-npc"));
    }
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

  /* ---------- load ---------- */
  function fetchJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " -> " + r.status);
      return r.json();
    });
  }
  Promise.all([
    fetchJson(URLS.data), fetchJson(URLS.prices),
    fetchJson(URLS.ttNpc), fetchJson(URLS.ttCombine)
  ]).then(function (res) {
    NPCS = (res[0].npcs || []);
    PRICES = res[1].prices || {};
    var npcTT = res[2];
    var combTT = res[3];
    TT_DATA = Object.assign({}, combTT.items || {}, npcTT.items || {});
    TT_LABELS = combTT.labels || npcTT.labels || {};
    renderPicker();
  }).catch(function (err) {
    $("nvm-npc-meta").textContent = "Could not load the NPC data. Please try again later.";
    if (window.console) console.error("[nvm-npc]", err);
  });
})();
