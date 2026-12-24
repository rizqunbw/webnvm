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
    if (window.nvmDonateShowPopup === showPopup) delete window.nvmDonateShowPopup;
  };
})();
