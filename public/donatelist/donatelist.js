(function () {
  "use strict";
  // Donate List 2026-12-24: iframe auto-height + offer popup at
  // PARENT page level (owner: popup outside iframe, cover everything).
  // The iframe app (rfnvm-donate.pages.dev) suppresses its in-iframe
  // popup and postMessages {type:"rfnvm-donate-popup-show"} ~500ms
  // after load (repeated once at 2.5s; deduped here, once per page
  // load). This script moves the popup markup from the fragment to
  // <body>, shows it fixed inset:0 over the whole viewport incl.
  // site nav, closes via X / backdrop / Esc /
  // "Not yet". DONATE NOW keeps its original Discord target (_blank).
  if (typeof window.nvmDonateDestroy === "function") window.nvmDonateDestroy();

  var APP_ORIGIN = "https://rfnvm-donate.pages.dev";
  var popup = document.querySelector("#nvm-donatelist .nvm-donate__popup") ||
              document.querySelector("body > .nvm-donate__popup");
  var prevHtmlOverflow = "", prevBodyOverflow = "", locked = false;

  function lockScroll() {
    if (locked) return; locked = true;
    prevHtmlOverflow = document.documentElement.style.overflow;
    prevBodyOverflow = document.body ? document.body.style.overflow : "";
    document.documentElement.style.overflow = "hidden";
    if (document.body) document.body.style.overflow = "hidden";
  }
  function unlockScroll() {
    if (!locked) return; locked = false;
    document.documentElement.style.overflow = prevHtmlOverflow;
    if (document.body) document.body.style.overflow = prevBodyOverflow;
  }
  function closePopup() {
    if (!popup) return;
    popup.classList.remove("is-open");
    window.setTimeout(function () { if (popup) popup.hidden = true; }, 360);
    unlockScroll();
    document.removeEventListener("keydown", onKey);
  }
  function onKey(event) { if (event.key === "Escape") closePopup(); }
  function showPopup() {
    if (!popup || window.__nvmDonatePopupShown) return;
    window.__nvmDonatePopupShown = true;
    if (popup.parentNode !== document.body) document.body.appendChild(popup);
    popup.hidden = false;
    // No scroll lock (owner 2026-12-24): page behind CAN scroll,
    // popup is position:fixed so it stays centered in viewport.
    var reveal = function () { popup.classList.add("is-open"); };
    window.requestAnimationFrame(function () { window.requestAnimationFrame(reveal); });
    window.setTimeout(reveal, 60);
    document.addEventListener("keydown", onKey);
  }
  if (popup) {
    // Wheel/touch on the backdrop scrolls the page behind; the fixed
    // popup stays centered. Wheel/touch inside the card scrolls the
    // card itself (overflow-y:auto + overscroll-behavior:contain).
    popup.addEventListener("wheel", function (event) {
      if (event.target === popup) {
        event.preventDefault();
        window.scrollBy(event.deltaX, event.deltaY);
      }
    }, { passive: false });
    var touchY = null;
    popup.addEventListener("touchstart", function (event) {
      touchY = event.target === popup && event.touches.length === 1
        ? event.touches[0].clientY : null;
    }, { passive: true });
    popup.addEventListener("touchmove", function (event) {
      if (touchY === null || event.touches.length !== 1) return;
      var y = event.touches[0].clientY;
      window.scrollBy(0, touchY - y);
      touchY = y;
      event.preventDefault();
    }, { passive: false });
    popup.addEventListener("click", function (event) {
      if (event.target === popup ||
          (event.target.closest && (event.target.closest(".nvm-donate__popup-close") ||
                                    event.target.closest(".nvm-donate__popup-dismiss")))) {
        closePopup();
      }
    });
  }
  /* Relic gallery + global damage preview (owner 2026-12-24).
     Bonus received +0 Slot 7; +1..+7 buttons preview only, applied to
     ALL 17 weapons. Ignorance cumulative % on Attack AND Force Attack
     (in-game Divine Core +6 Force 6412-9631 x2.35 = 15068-22632).
     Tooltip rows exact in-game DB truth. */
  if (popup) {
    var IGN = [0,5,13,25,50,80,135,200];
    var selTile = popup.querySelector(".nvm-relic__tile.is-sel");
    var plus = 0;
    var fmtN = function (n) { return n.toLocaleString("en-US"); };
    var scale = function (lo, hi) {
      var f = 1 + IGN[plus] / 100;
      return [Math.floor(lo * f), Math.floor(hi * f)];
    };
    var tt = document.createElement("div");
    tt.className = "nvm-relic__tt"; tt.hidden = true; tt.setAttribute("role", "tooltip");
    document.body.appendChild(tt);
    var esc = function (s) { return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); };
    function renderRelic() {
      var pct = IGN[plus];
      popup.querySelectorAll(".nvm-relic__tile").forEach(function (tile) {
        var d = scale(+tile.dataset.lo, +tile.dataset.hi);
        var badge = tile.querySelector(".nvm-relic__badge");
        badge.hidden = plus === 0; badge.textContent = "+" + plus;
        tile.querySelector(".nvm-relic__fam").textContent = tile.dataset.family + " +" + plus;
        var dmg = tile.querySelector(".nvm-relic__tile-dmg");
        dmg.textContent = fmtN(d[0]) + "\u2013" + fmtN(d[1]);
        dmg.classList.toggle("is-up", plus > 0);
        tile.setAttribute("aria-label", tile.dataset.name + " +" + plus + " Slot 7 " + tile.dataset.family + " Lv70");
      });
      var note = popup.querySelector(".nvm-relic__plus-note");
      if (note) note.textContent = plus === 0
        ? "All 17 relics at +0 Slot 7 \u2014 exactly what you receive."
        : "Preview only: all 17 relics shown at +" + plus + " Slot 7 (+" + pct + "% damage). Bonus received is +0.";
      if (!selTile) return;
      var atk = scale(+selTile.dataset.atklo, +selTile.dataset.atkhi);
      var force = scale(+selTile.dataset.forcelo, +selTile.dataset.forcehi);
      var isForce = +selTile.dataset.forcehi > 0;
      var prim = isForce ? force : atk;
      popup.querySelector(".nvm-relic__sel-icon").src = selTile.querySelector("img").src;
      popup.querySelector(".nvm-relic__sel-name").textContent = selTile.dataset.name + " +" + plus;
      var selMeta = popup.querySelector(".nvm-relic__sel-meta");
      if (selMeta) selMeta.textContent =
        selTile.dataset.family + " \u00b7 Lv70 \u00b7 " + selTile.dataset.race + " \u00b7 Slot 7";
      var selBase = popup.querySelector(".nvm-relic__sel-base");
      if (selBase) selBase.textContent =
        "Attack " + fmtN(atk[0]) + " \u2013 " + fmtN(atk[1]) +
        (isForce ? " \u00b7 Force Attack " + fmtN(force[0]) + " \u2013 " + fmtN(force[1]) : "");
      popup.querySelector(".nvm-relic__dmg-label").textContent =
        selTile.dataset.kind + " at +" + plus + (pct ? " \u00b7 +" + pct + "% preview" : " \u00b7 bonus +0");
      popup.querySelector(".nvm-relic__dmg").textContent = fmtN(prim[0]) + " \u2013 " + fmtN(prim[1]);
    }
    function showTT(tile) {
      var atk = scale(+tile.dataset.atklo, +tile.dataset.atkhi);
      var force = scale(+tile.dataset.forcelo, +tile.dataset.forcehi);
      var up = plus > 0;
      var rows = [["Type", tile.dataset.family],
        ["Required Level", '<span class="nvm-relic__tt-red">70</span>'],
        ["Hand(s) Used", tile.dataset.hand], ["Race", tile.dataset.race],
        ["Required Skill", tile.dataset.skill]];
      if (tile.dataset.ammo) rows.push(["Ammo", tile.dataset.ammo]);
      rows.push(["Durability", "No limitation"]);
      if (+tile.dataset.atkhi > 0) rows.push(["Attack",
        (up ? '<span class="nvm-relic__tt-green">' : "") + fmtN(atk[0]) + " - " + fmtN(atk[1]) + (up ? "</span>" : "")]);
      if (+tile.dataset.forcehi > 0) rows.push(["Force Attack",
        (up ? '<span class="nvm-relic__tt-green">' : "") + fmtN(force[0]) + " - " + fmtN(force[1]) + (up ? "</span>" : "")]);
      rows.push(["Element", "None"],
        ["Cast", '<span class="nvm-relic__tt-green">' + esc(tile.dataset.cast) + "</span>"],
        ["Special Effects", tile.dataset.special]);
      var feathers = "";
      for (var i = 0; i < 7; i++) {
        feathers += '<img class="nvm-relic__tt-talic' + (i < plus ? "" : " is-empty") +
          '" src="https://rfnvm-donate.pages.dev/bp/' + (i < plus ? "talic-ignorance" : "feather") + '.png" alt="">';
      }
      rows.push(["Upgrade", feathers]);
      if (up) rows.push(["", "Attack ability increased " + IGN[plus] + "%"]);
      var acts = ["exchange-no","sell-yes","drop-no","store-yes"].map(function (a) {
        return '<img class="nvm-relic__tt-action" src="https://rfnvm-donate.pages.dev/bp/' + a + '.png" alt="">';
      }).join("");
      rows.push(["Action", acts]);
      var desc = esc(tile.dataset.desc).replace("[Limited Item] [No Trade]",
        '<span class="nvm-relic__tt-red">[Limited Item] [No Trade]</span>');
      tt.innerHTML =
        '<div class="nvm-relic__tt-title">' + esc(tile.dataset.name) + "</div>" +
        '<div class="nvm-relic__tt-icon"><img src="' + tile.querySelector("img").src + '" alt=""></div>' +
        rows.map(function (r, i) {
          return '<div class="nvm-relic__tt-row' + (i < 3 ? " is-icon" : "") +
            '"><span class="nvm-relic__tt-label">' + r[0] +
            '</span><span class="nvm-relic__tt-value">' + r[1] + "</span></div>";
        }).join("") +
        '<p class="nvm-relic__tt-desc"><b>[Description]</b><br>' + desc + "</p>";
      tt.hidden = false;
      var r = tile.getBoundingClientRect();
      var x = Math.min(Math.max(8, r.left + r.width / 2 - 170), window.innerWidth - 348);
      var y = r.top - tt.offsetHeight - 10;
      if (y < 8) y = r.bottom + 10;
      y = Math.min(Math.max(8, y), Math.max(8, window.innerHeight - tt.offsetHeight - 8));
      tt.style.left = x + "px"; tt.style.top = y + "px";
    }
    popup.addEventListener("click", function (event) {
      var tile = event.target.closest && event.target.closest(".nvm-relic__tile");
      if (tile) {
        popup.querySelectorAll(".nvm-relic__tile").forEach(function (t) { t.classList.remove("is-sel"); });
        tile.classList.add("is-sel"); selTile = tile; renderRelic(); showTT(tile); return;
      }
      var pb = event.target.closest && event.target.closest(".nvm-relic__plus");
      if (pb) {
        plus = +pb.dataset.plus;
        popup.querySelectorAll(".nvm-relic__plus").forEach(function (t) { t.classList.remove("is-sel"); });
        pb.classList.add("is-sel"); renderRelic();
        if (!tt.hidden && selTile) showTT(selTile);
      }
    });
    popup.addEventListener("mouseover", function (event) {
      var tile = event.target.closest && event.target.closest(".nvm-relic__tile");
      if (tile) showTT(tile);
    });
    popup.addEventListener("mouseout", function (event) {
      if (event.target.closest && event.target.closest(".nvm-relic__tile")) tt.hidden = true;
    });
    popup.querySelector(".nvm-donate__popup-card")
      .addEventListener("scroll", function () { tt.hidden = true; }, { passive: true });
    renderRelic();
  }
  window.nvmDonateShowPopup = showPopup;
  /* Sticky offer bar at parent level (fixed inside full-height iframe
     would be invisible). Shows after short delay, dismissible. */
  var sticky = document.querySelector("#nvm-donatelist .nvm-donate__sticky") ||
               document.querySelector("body > .nvm-donate__sticky");
  if (sticky) {
    if (sticky.parentNode !== document.body) document.body.appendChild(sticky);
    var onStickyScroll = function () {
      /* Only past hero+chips, hide again back at top so it never
         overlaps hero CTA / anchor chips (owner audit 09:32). */
      try { if (sessionStorage.getItem("nvm-donate-sticky-x")) { sticky.hidden = true; return; } } catch (e) {}
      sticky.hidden = window.scrollY <= 760;
    };
    window.addEventListener("scroll", onStickyScroll, { passive: true });
    onStickyScroll();
    sticky.addEventListener("click", function (event) {
      if (event.target.closest && event.target.closest(".nvm-donate__sticky-close")) {
        sticky.hidden = true;
        try { sessionStorage.setItem("nvm-donate-sticky-x", "1"); } catch (e) {}
      }
    });
  }

  function onMessage(e) {
    if (!e.data || e.origin !== APP_ORIGIN) return;
    if (e.data.type === "rfnvm-donate-height" && e.data.height) {
      var frame = document.getElementById("nvm-donate-frame");
      if (frame) frame.style.height = e.data.height + "px";
    } else if (e.data.type === "rfnvm-donate-popup-show") {
      showPopup();
    } else if (e.data.type === "rfnvm-donate-scroll" &&
               typeof e.data.offsetTop === "number") {
      // In-page anchor clicked inside iframe: scroll PARENT window to
      // iframe top + target offset inside app (-80 site nav).
      var fr = document.getElementById("nvm-donate-frame");
      if (fr) {
        var top = fr.getBoundingClientRect().top + window.scrollY +
                  e.data.offsetTop - 80;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
    }
  }
  window.addEventListener("message", onMessage);
  window.nvmDonateDestroy = function () {
    window.removeEventListener("message", onMessage);
    document.removeEventListener("keydown", onKey);
    unlockScroll();
    var moved = document.querySelector("body > .nvm-donate__popup");
    if (moved) moved.remove();
    var movedSticky = document.querySelector("body > .nvm-donate__sticky");
    if (movedSticky) movedSticky.remove();
    var rtt = document.querySelector(".nvm-relic__tt");
    if (rtt) rtt.remove();
    if (window.nvmDonateShowPopup === showPopup) delete window.nvmDonateShowPopup;
  };
})();
