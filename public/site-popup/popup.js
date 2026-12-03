/* RF NEVERMIND — Discord join popup + GPACK news injector
   (public/site-popup/popup.js)
   Loaded by loader.html (fetch as text, injected into a <script>).
   - Popup: shows 1.2s after load, once per visitor (localStorage).
     Member count comes live from the public Discord invite API.
   - News: prepends the GPACK Guild flyer as the top news item in the
     homepage #AllPost and #news panes, mirroring the site's own markup.
   No item codes or secrets are published here. */
(function () {
  "use strict";

  var INVITE_URL = "https://discord.gg/gNxWnfUe55";
  var INVITE_API = "https://discord.com/api/v10/invites/gNxWnfUe55?with_counts=true";
  /* News image URL: set in the loader snippet (window.NVM_NEWS_IMAGE)
     so the owner can swap it in the template without a GitHub push.
     Falls back to the flyer in the repo. */
  var FLYER_URL = window.NVM_NEWS_IMAGE || "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/news/flyer-gpack-guild.png";
  var STORAGE_KEY = "nvm-discord-popup";

  /* ---------- GPACK news injector (runs immediately, any page) ---------- */

  function newsItemHTML(prefix) {
    var hId = "h" + prefix + "0";
    var pId = prefix + "0";
    return '<div class="omg" role="tab" id="' + hId + '" data-toggle="collapse" data-parent="#' + prefix + '" href="#' + pId + '" aria-controls="' + pId + '" role="button">' +
      '<a>[NEWS] GPACK GUILD IS OPEN!</a> <font class="pull-right"> [03-12-2026]</font></div>' +
      '<div id="' + pId + '" class="panel-collapse collapse in" role="tabpanel" aria-labelledby="' + hId + '">' +
      '<article class="post">' +
      '<div class="post-date-wrapper"><div class="post-date"><div class="day">03</div><div class="month">December 2026</div></div>' +
      '<div class="post-type"><i class="fa fa-newspaper"> </i></div></div>' +
      '<div class="post-body"><h2>GPACK GUILD IS OPEN!</h2>' +
      '<p style="text-align:center"><span style="font-size:18px"><span style="font-family:Lucida Sans Unicode,Lucida Grande,sans-serif"><a href="https://discord.gg/gNxWnfUe55" target="_blank"><img src="' + FLYER_URL + '" /></a></span></span></p>' +
      '<div class="post-info"><span>Posted by: Bocinista</span></div>' +
      '</div></article></div>';
  }

  function injectInto(pane, prefix, oldPanelId) {
    var tmp = document.createElement("div");
    tmp.innerHTML = newsItemHTML(prefix);
    var frag = document.createDocumentFragment();
    while (tmp.firstChild) frag.appendChild(tmp.firstChild);
    pane.insertBefore(frag, pane.firstChild);
    /* Close the previously-open first item so only the new one is open. */
    var old = document.getElementById(oldPanelId);
    if (old) old.classList.remove("in");
  }

  function injectNews() {
    var all = document.getElementById("AllPost");
    if (!all) return; /* not the homepage — skip silently */
    if (all.dataset.nvmNewsInjected === "1") return;
    all.dataset.nvmNewsInjected = "1";
    injectInto(all, "AllPost", "AllPost1");
    var news = document.getElementById("news");
    if (news) injectInto(news, "news", "news1");
  }

  injectNews();

  /* ---------- Discord popup ---------- */

  var root = document.getElementById("nvm-discord-popup");
  if (!root) return;

  function storageGet() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function storageSet(value) {
    try { window.localStorage.setItem(STORAGE_KEY, value); } catch (e) { /* private mode — ignore */ }
  }

  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function dismiss() {
    storageSet("dismissed");
    root.classList.remove("is-visible");
    window.setTimeout(function () {
      if (root.parentNode) root.parentNode.removeChild(root);
    }, 260);
  }

  function show() {
    if (storageGet() === "dismissed") return;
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
