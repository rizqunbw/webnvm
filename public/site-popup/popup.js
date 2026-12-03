/* RF NEVERMIND — Discord join popup
   (public/site-popup/popup.js)
   Loaded by loader.html (fetch as text, injected into a <script>).
   - Popup: shows 1.2s after load, on EVERY load (owner decision 2026-12-03:
     refresh always brings it back; dismiss only closes the current view).
   No item codes or secrets are published here.
   (News injector removed 2026-12-03: the owner posts GPACK news himself
   via CKEditor, so injecting it again would duplicate the item.) */
(function () {
  "use strict";

  var INVITE_URL = "https://discord.gg/gNxWnfUe55";
  var INVITE_API = "https://discord.com/api/v10/invites/gNxWnfUe55?with_counts=true";

  /* ---------- Discord popup ---------- */

  var root = document.getElementById("nvm-discord-popup");
  if (!root) return;

  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function dismiss() {
    /* Closes the popup for THIS page view only — owner decision 2026-12-03:
       the popup comes back on every refresh/load, it is never remembered. */
    root.classList.remove("is-visible");
    window.setTimeout(function () {
      if (root.parentNode) root.parentNode.removeChild(root);
    }, 260);
  }

  function show() {
    root.hidden = false;
    window.requestAnimationFrame(function () { root.classList.add("is-visible"); });
    /* Live member count (total members, not just online). */
    var countEl = document.getElementById("nvm-discord-count");
    var line = root.querySelector(".nvm-discord-popup__members");
    fetch(INVITE_API).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (data) {
      if (data && typeof data.approximate_member_count === "number" && countEl) {
        countEl.textContent = fmt(data.approximate_member_count);
      } else if (line) {
        line.style.display = "none";
      }
    }).catch(function () {
      if (line) line.style.display = "none";
    });
  }

  var copyBtn = document.getElementById("nvm-discord-copy");
  function copyLink() {
    if (!copyBtn) return;
    function done() {
      copyBtn.textContent = "Copied!";
      copyBtn.classList.add("is-copied");
      window.setTimeout(function () {
        copyBtn.textContent = "Copy";
        copyBtn.classList.remove("is-copied");
      }, 2000);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = INVITE_URL;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
      done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(INVITE_URL).then(done, fallback);
    } else {
      fallback();
    }
  }

  if (copyBtn) copyBtn.addEventListener("click", copyLink);

  var joinBtn = root.querySelector(".nvm-discord-popup__join");
  if (joinBtn) joinBtn.addEventListener("click", dismiss);

  var alreadyBtn = document.getElementById("nvm-discord-already");
  if (alreadyBtn) alreadyBtn.addEventListener("click", dismiss);

  var closers = root.querySelectorAll("[data-nvm-discord-close]");
  for (var i = 0; i < closers.length; i++) {
    closers[i].addEventListener("click", dismiss);
  }

  window.setTimeout(show, 1200);
})();
