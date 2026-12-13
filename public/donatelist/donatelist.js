(function () {
  "use strict";

  if (typeof window.nvmDonateDestroy === "function") {
    window.nvmDonateDestroy();
  }

  var root = document.getElementById("nvm-donatelist");
  if (!root) return;

  // Sticky mobile Topup bar: move it out of the section to <body> (live
  // fix 2026-12-02). The CKEditor wrapper on the live page has a CSS
  // transform, and position:fixed inside a transformed ancestor anchors
  // to that ancestor instead of the viewport — the bar scrolled away
  // with the page instead of staying pinned. On <body> it pins to the
  // viewport, like the tooltip div. Any bar moved by an earlier run is
  // removed first so a script re-run never leaves two bars.
  var oldSticky = document.querySelector("body > .nvm-donate__stickybar");
  if (oldSticky) oldSticky.remove();
  var stickyBar = root.querySelector(".nvm-donate__stickybar");
  if (stickyBar) document.body.appendChild(stickyBar);

  // Offer popup (owner 2026-12-13): "DON'T MISS THE OFFER!" Golden
  // Battlepass discount card, shown ~500ms after the page loads, every
  // load (same precedent as the site Discord popup). Moved to <body>
  // for the same transformed-wrapper reason as the sticky bar; styled
  // by the top-level body > .nvm-donate__popup rules. Closes via the
  // X, the overlay, Escape, or the "Not yet, I want to see the donate
  // list" link under the DONATE NOW button (which goes to the owner's
  // Discord). Any popup moved by an earlier run is removed first.
  var oldPopup = document.querySelector("body > .nvm-donate__popup");
  if (oldPopup) oldPopup.remove();
  var popup = root.querySelector(".nvm-donate__popup");
  if (popup) {
    document.body.appendChild(popup);
    var closePopup = function () {
      popup.classList.remove("is-open");
      window.setTimeout(function () { popup.hidden = true; }, 360);
      document.removeEventListener("keydown", onPopupKey);
    };
    var onPopupKey = function (event) {
      if (event.key === "Escape") closePopup();
    };
    popup.addEventListener("click", function (event) {
      // Overlay click (the card itself stops here via closest check),
      // the X, and the dismiss link all close the popup.
      if (event.target === popup ||
          event.target.closest(".nvm-donate__popup-close") ||
          event.target.closest(".nvm-donate__popup-dismiss")) {
        closePopup();
      }
    });
    window.setTimeout(function () {
      popup.hidden = false;
      // Next frame so the fade/scale transition actually runs; the
      // timeout fallback covers browsers that throttle rAF (the class
      // add is idempotent either way).
      var reveal = function () { popup.classList.add("is-open"); };
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(reveal);
      });
      window.setTimeout(reveal, 60);
      document.addEventListener("keydown", onPopupKey);
    }, 500);
  }

  // Internal rates, set on the section in donatelist.html.
  // $1 = Rp15,000 and ₱1 = Rp250: deliberately below the market rate
  // (about $1 = Rp18,275 and ₱1 = Rp286 on 17 Nov 2026) so the amount
  // received in IDR still covers the IDR price after international
  // transfer fees and FX spreads. The USD divisor is 15,000 (owner
  // decision 2026-11-19, back from 5,000). Because 15,000 collapses
  // neighbouring IDR prices into the same whole-dollar amount, the
  // USD price is then bumped up within each tier list so no two rows
  // in one section share the same $ price — see renderFixedPrices.
  var COIN_PER_IDR = Number(root.dataset.coinPerIdr) || 10;
  var PHP_RATE = Number(root.dataset.phpRate) || 250;
  var USD_RATE = Number(root.dataset.usdRate) || 15000;
  var METER_MAX = 100000000;

  var input = root.querySelector("#nvm-donate-coin-amount");
  var chips = Array.prototype.slice.call(root.querySelectorAll("[data-nvm-donate-coins]"));
  var meterFill = root.querySelector("[data-nvm-donate-meter-fill]");
  var meterLabel = root.querySelector("[data-nvm-donate-meter-label]");

  function formatWhole(value) {
    // Whole numbers only, no decimals. Thousands use "," like the
    // reference table (Rp 50,000), never a decimal comma.
    return new Intl.NumberFormat("en-US").format(value);
  }

  // Single source of truth: the IDR price.
  // PHP and USD are always derived from IDR, never written in the HTML.
  // Both are rounded UP to whole pesos / whole dollars, so the fee buffer
  // is paid by the buyer: $0.67 -> $1, $3.33 -> $4, $6.67 -> $7.
  // usdOverride (optional) replaces the derived USD value — used by
  // renderFixedPrices to bump a row's $ price up so no two rows in one
  // section share the same whole-dollar amount.
  function fillPrices(cell, idr, usdOverride) {
    if (!cell) return;
    var idrEl = cell.querySelector("[data-nvm-donate-price-idr]");
    var phpEl = cell.querySelector("[data-nvm-donate-price-php]");
    var usdEl = cell.querySelector("[data-nvm-donate-price-usd]");
    var php = idr > 0 ? Math.ceil(idr / PHP_RATE) : 0;
    var usd = typeof usdOverride === "number" ? usdOverride : (idr > 0 ? Math.ceil(idr / USD_RATE) : 0);
    if (idrEl) { idrEl.setAttribute("data-nvm-value", String(idr)); idrEl.textContent = formatWhole(idr); }
    if (phpEl) { phpEl.setAttribute("data-nvm-value", String(php)); phpEl.textContent = formatWhole(php); }
    if (usdEl) { usdEl.setAttribute("data-nvm-value", String(usd)); usdEl.textContent = formatWhole(usd); }
  }

  function renderFixedPrices() {
    // Every fixed plan only carries data-nvm-donate-idr="...".
    // To change a price, change that one IDR number in donatelist.html.
    // USD is derived as ceil(IDR / USD_RATE), then bumped up within
    // each tier list (Premium, Cash Coin, Weapon, Armor, Shield) so no
    // two rows in one section share the same whole-dollar price: rows
    // are sorted cheapest-first and each row's $ price is raised to at
    // least $1 above the previous row's. That way a player can always
    // see that a higher-tier item costs more dollars than the one
    // below it. PHP is NOT bumped — only USD gets the no-duplicates
    // treatment, per the owner's rule (2026-11-19).
    var lists = root.querySelectorAll(".nvm-donate__tiers");
    Array.prototype.forEach.call(lists, function (list) {
      var cells = list.querySelectorAll("[data-nvm-donate-price-cell][data-nvm-donate-idr]");
      var rows = Array.prototype.map.call(cells, function (cell) {
        var idr = Number(cell.dataset.nvmDonateIdr) || 0;
        return { cell: cell, idr: idr, usd: idr > 0 ? Math.ceil(idr / USD_RATE) : 0 };
      });
      rows.sort(function (a, b) { return a.idr - b.idr; });
      var prevUsd = 0;
      rows.forEach(function (row) {
        if (row.usd <= prevUsd) row.usd = prevUsd + 1;
        prevUsd = row.usd;
      });
      rows.forEach(function (row) {
        fillPrices(row.cell, row.idr, row.usd);
      });
    });
    // Per-day cost, derived from the same IDR price: ceil(IDR / days).
    var perDay = root.querySelectorAll("[data-nvm-donate-per-day]");
    Array.prototype.forEach.call(perDay, function (el) {
      var days = Number(el.dataset.nvmDonateDays) || 0;
      var idr = Number(el.dataset.nvmDonateIdr) || 0;
      if (days > 0 && idr > 0) el.textContent = "Rp" + formatWhole(Math.ceil(idr / days));
    });
  }

  function coinAmount() {
    return input ? Number(input.value.replace(/\D/g, "") || 0) : 0;
  }

  function syncChips(coins) {
    chips.forEach(function (chip) {
      chip.classList.toggle("is-active", Number(chip.dataset.nvmDonateCoins) === coins && coins > 0);
    });
  }

  function syncMeter(coins) {
    if (meterFill) meterFill.style.width = Math.min(coins / METER_MAX * 100, 100) + "%";
    if (meterLabel) meterLabel.textContent = formatWhole(coins);
  }

  // Live thousand separators while typing: 1000 -> 1,000, 10000 -> 10,000.
  // The input is type="text" (a number input cannot hold commas);
  // only digits are kept, the rest is stripped as the player types.
  function formatCoinInput() {
    if (!input) return;
    var caret = input.selectionStart || 0;
    var digitsBeforeCaret = (input.value.slice(0, caret).match(/\d/g) || []).length;
    var digits = input.value.replace(/\D/g, "");
    var formatted = digits ? formatWhole(Number(digits)) : "";
    if (formatted === input.value) return;
    input.value = formatted;
    var pos = 0;
    var counted = 0;
    while (pos < formatted.length && counted < digitsBeforeCaret) {
      if (/\d/.test(formatted.charAt(pos))) counted++;
      pos++;
    }
    try { input.setSelectionRange(pos, pos); } catch (e) { /* caret restore is best-effort */ }
  }

  function onCoinInput() {
    formatCoinInput();
    updateCoinPrices();
  }

  function updateCoinPrices() {
    var cell = input ? input.closest(".nvm-donate__coin").querySelector("[data-nvm-donate-price-cell]") : null;
    if (!cell) return;
    var coins = coinAmount();
    // Rate 1:10 — 10 Cash Coin per Rp1, so Rp10,000 = 100,000 Cash Coin.
    var idr = isFinite(coins) && coins > 0 ? Math.ceil(coins / COIN_PER_IDR) : 0;
    fillPrices(cell, idr);
    syncChips(coins);
    syncMeter(coins);
  }

  function onChipClick(event) {
    var coins = Number(event.currentTarget.dataset.nvmDonateCoins) || 0;
    if (!input) return;
    input.value = formatWhole(coins);
    updateCoinPrices();
    input.focus();
  }

  // Package rows are divs now (links cannot live inside a <button>),
  // so keyboard users get the same fill via Enter / Space.
  function onChipKey(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.currentTarget.click();
    }
  }

  window.nvmDonateDestroy = function () {
    if (input) input.removeEventListener("input", onCoinInput);
    chips.forEach(function (chip) {
      chip.removeEventListener("click", onChipClick);
      chip.removeEventListener("keydown", onChipKey);
    });
  };

  if (input) input.addEventListener("input", onCoinInput);
  chips.forEach(function (chip) {
    chip.addEventListener("click", onChipClick);
    chip.addEventListener("keydown", onChipKey);
  });
  // Section dropdowns behave like an accordion: opening one closes the others.
  var groups = root.querySelectorAll(".nvm-donate__group");
  Array.prototype.forEach.call(groups, function (group) {
    group.addEventListener("toggle", function () {
      if (!group.open) return;
      Array.prototype.forEach.call(groups, function (other) {
        if (other !== group && other.open) other.open = false;
      });
    });
  });
  // Clicking a buy link must not also fill the calculator.
  Array.prototype.forEach.call(root.querySelectorAll(".nvm-donate__row-buy-btn"), function (btn) {
    btn.addEventListener("click", function (event) { event.stopPropagation(); });
  });
  // Calculator starts at the minimum (250,000 CC) so "Your price" shows
  // real prices on load instead of 0 / 0 / 0. (Owner 2026-12-02.)
  if (input) input.value = formatWhole(250000);

  /* ---------- In-game tooltips on coupon items (owner 2026-12-02) ----------
     Same system as the combine guide (combine.js): tooltip-data.json is
     fetched once from raw GitHub; each coupon item with data-tt="<key>"
     renders the in-game tooltip with the same ttHtml, same hover-on-desktop
     + tap-on-touch behaviour, same small magnifier badge. Only resources
     are listed in coupons, so only the resource branch of combine's ttHtml
     is ported here (no weapon/armor rows). Class prefix is nvm-donate
     (not nvm-combine) so nothing clashes with the combine page. */
  var TT_DATA_URL = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/combine/tooltip-data.json";
  var TT_ICON_BASE = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/icons/";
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
  var TT_DATA = null, TT_LABELS = null, ttEl = null, ttKey = null;
  fetch(TT_DATA_URL).then(function (r) { return r.json(); }).then(function (d) {
    TT_DATA = d.items || {}; TT_LABELS = d.labels || {};
  }).catch(function () { TT_DATA = {}; TT_LABELS = {}; });
  function ttIconUrl(cat, n) { return TT_ICON_BASE + cat + "/" + n + ".png"; }
  function ttElGet() {
    if (ttEl) return ttEl;
    ttEl = document.createElement("div");
    ttEl.className = "nvm-donate__tooltip";
    ttEl.hidden = true;
    document.body.appendChild(ttEl);
    return ttEl;
  }
  function ttRow(label, valueHtml, valueRed, iconRow) {
    return '<div class="nvm-donate__tt-row' + (iconRow ? ' nvm-donate__tt-row--icon' : '') + '"><span class="nvm-donate__tt-label">' + label + '</span>'
      + '<span class="nvm-donate__tt-value' + (valueRed ? ' is-red' : '') + '">' + valueHtml + '</span></div>';
  }
  function ttHtml(key) {
    var d = TT_DATA && TT_DATA[key];
    if (!d) return null;
    var L = TT_LABELS || {};
    var h = '<div class="nvm-donate__tt-title" style="color:' + (d.titleColor || "#0099ff") + '">' + d.name + '</div>'
      + '<div class="nvm-donate__tt-icon"><img src="' + ttIconUrl(d.iconCat, d.icon) + '"></div>';
    var acts = ["exchange", "sell", "drop", "store"], a = "", j;
    for (j = 0; j < 4; j++) a += '<img class="nvm-donate__tt-action" src="' + TT_ICONS[acts[j] + (d.action[j] ? "-yes" : "-no")] + '">';
    /* REA resource tooltip (verified in-game 2 Dec: Newtalian + Mega Energy
       Core): Title, Type, Action, [Description]. The 64x64 icon sits on
       the Type/Action rows. Resources show no Required Level row. */
    h += ttRow(L.type || "Type", d.type, false, true);
    h += ttRow("Action", a, false, true);
    if (d.desc && d.desc.length) {
      h += '<div class="nvm-donate__tt-desc-label">' + (L.desc || "[Description]") + '</div><div class="nvm-donate__tt-desc">';
      d.desc.forEach(function (seg) { h += '<span style="color:' + seg[1] + '">' + seg[0] + '</span>'; });
      h += '</div>';
    }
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
  function ttShow(key, x, y) {
    var html = ttHtml(key);
    if (!html) return;
    var el = ttElGet();
    el.innerHTML = html;
    /* REA FUN_005eb660: the outer border is 1 px in the title/grade colour. */
    el.style.borderColor = (TT_DATA[key] && TT_DATA[key].titleColor) || "#0099ff";
    el.hidden = false;
    ttPlace(x, y);
  }
  function ttHide() { if (ttEl) ttEl.hidden = true; }
  /* Touch devices have no hover: tapping an item shows the same floating
     tooltip (owner 2026-12-02: back to the small magnifier badge, no bottom
     sheet — like the combine guide). Desktop hover behaviour is unchanged. */
  var IS_TOUCH = (window.matchMedia && window.matchMedia("(hover: none)").matches) || ("ontouchstart" in window);
  var ttTapOpen = false, ttTapEl = null; /* tooltip open from a tap, and which item opened it */
  document.addEventListener("mouseover", function (e) {
    if (IS_TOUCH) return; /* touch: the tap handler shows the tooltip */
    var t = e.target.closest ? e.target.closest("[data-tt]") : null;
    if (!t) return;
    var k = t.getAttribute("data-tt");
    if (k !== ttKey) { ttKey = k; ttShow(k, e.clientX, e.clientY); }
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
  /* Tap to preview (touch only — desktop clicks keep their current meaning).
     Tapping a coupon item shows the floating tooltip; tapping the same item
     again, or anywhere else, hides it. Capture phase: stopping a tap here
     keeps it from toggling the coupon <details> behind it. */
  document.addEventListener("click", function (e) {
    if (!IS_TOUCH) return;
    var t = e.target.closest ? e.target.closest("[data-tt]") : null;
    if (t) {
      var k = t.getAttribute("data-tt");
      if (!TT_DATA || !TT_DATA[k]) return;
      e.preventDefault();
      e.stopPropagation();
      if (ttTapOpen && ttTapEl === t && ttEl && !ttEl.hidden) {
        ttTapEl = null; ttTapOpen = false; ttKey = null; ttHide();
        return;
      }
      ttTapEl = t; ttTapOpen = true; ttKey = k; ttShow(k, e.clientX, e.clientY);
      return;
    }
    if (ttTapOpen) { ttTapEl = null; ttTapOpen = false; ttKey = null; ttHide(); }
  }, true);

  renderFixedPrices();
  updateCoinPrices();
})();
