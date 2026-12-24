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
  /* Relic gallery + damage preview (owner 2026-12-24). Formula from
     ResourceItem ItemUpgrade: Ignorance/Keen cumulative % attack,
     Destruction % force attack. Tooltip = DB truth rows. */
  if (popup) {
    var IGN = [0,5,13,25,50,80,135,200], DES = [0,10,20,30,45,60,75,100];
    var selTile = popup.querySelector(".nvm-relic__tile.is-sel");
    var plus = 7;
    var fmtN = function (n) { return n.toLocaleString("en-US"); };
    var tt = document.createElement("div");
    tt.className = "nvm-relic__tt"; tt.hidden = true; tt.setAttribute("role", "tooltip");
    document.body.appendChild(tt);
    var esc = function (s) { return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); };
    function renderRelic() {
      if (!selTile) return;
      var force = selTile.dataset.kind === "Force Attack";
      var pcts = force ? DES : IGN, pct = pcts[plus];
      var lo = Math.round(+selTile.dataset.lo * (1 + pct / 100));
      var hi = Math.round(+selTile.dataset.hi * (1 + pct / 100));
      popup.querySelector(".nvm-relic__sel-icon").src =
        selTile.querySelector("img").src;
      popup.querySelector(".nvm-relic__sel-name").textContent = selTile.dataset.name;
      popup.querySelector(".nvm-relic__sel-meta").textContent =
        selTile.dataset.family + " · Lv70 · " + selTile.dataset.race + " · Slot 7";
      popup.querySelector(".nvm-relic__sel-base").textContent =
        selTile.dataset.kind + " +0: " + fmtN(+selTile.dataset.lo) + " – " + fmtN(+selTile.dataset.hi) +
        " · " + (force ? "Destruction" : "Ignorance") + " talics " +
        pcts.slice(1).map(function (p) { return "+" + p + "%"; }).join(" / ") + " cumulative";
      popup.querySelector(".nvm-relic__dmg-label").textContent =
        selTile.dataset.kind + " at +" + plus + (pct ? " · +" + pct + "%" : " · base");
      popup.querySelector(".nvm-relic__dmg").textContent = fmtN(lo) + " – " + fmtN(hi);
    }
    function showTT(tile) {
      tt.innerHTML =
        '<div class="nvm-relic__tt-title">' + esc(tile.dataset.name) + "</div>" +
        [["Type", tile.dataset.family], ["Required Level", "70"], ["Race", tile.dataset.race],
         [tile.dataset.kind, fmtN(+tile.dataset.lo) + " - " + fmtN(+tile.dataset.hi)],
         ["Durability", "No limitation"], ["Element", "None"], ["Quantity", "1"]]
        .map(function (r) {
          return '<div class="nvm-relic__tt-row"><span class="nvm-relic__tt-label">' + r[0] +
            '</span><span class="nvm-relic__tt-value">' + esc(r[1]) + "</span></div>";
        }).join("") +
        '<p class="nvm-relic__tt-desc"><b>[Description]</b><br>' + esc(tile.dataset.desc) + "</p>";
      tt.hidden = false;
      var r = tile.getBoundingClientRect();
      var x = Math.min(Math.max(8, r.left + r.width / 2 - 170), window.innerWidth - 348);
      var y = r.top - tt.offsetHeight - 10;
      if (y < 8) y = r.bottom + 10;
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

  function onMessage(e) {
    if (!e.data || e.origin !== APP_ORIGIN) return;
    if (e.data.type === "rfnvm-donate-height" && e.data.height) {
      var frame = document.getElementById("nvm-donate-frame");
      if (frame) frame.style.height = e.data.height + "px";
    } else if (e.data.type === "rfnvm-donate-popup-show") {
      showPopup();
    }
  }
  window.addEventListener("message", onMessage);
  window.nvmDonateDestroy = function () {
    window.removeEventListener("message", onMessage);
    document.removeEventListener("keydown", onKey);
    unlockScroll();
    var moved = document.querySelector("body > .nvm-donate__popup");
    if (moved) moved.remove();
    var rtt = document.querySelector(".nvm-relic__tt");
    if (rtt) rtt.remove();
    if (window.nvmDonateShowPopup === showPopup) delete window.nvmDonateShowPopup;
  };
})();
