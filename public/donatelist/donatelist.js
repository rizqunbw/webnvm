(function () {
  "use strict";
  // Donate List redesign 2026-12-24: auto-height for the Next.js iframe.
  if (typeof window.nvmDonateDestroy === "function") window.nvmDonateDestroy();
  function onMessage(e) {
    if (e.data && e.data.type === "rfnvm-donate-height" && e.data.height) {
      var frame = document.getElementById("nvm-donate-frame");
      if (frame) frame.style.height = e.data.height + "px";
    }
  }
  window.addEventListener("message", onMessage);
  window.nvmDonateDestroy = function () { window.removeEventListener("message", onMessage); };
})();
