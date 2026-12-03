# site-popup — Discord join popup (news-post loader)

## Constraint (owner, 3 Dec 2026): he can ONLY write in news (CKEditor)

No template access. The loader MUST live inside a news-post body, so it
has to survive the homepage teaser: the homepage truncates every post body
to ~1,500 chars of raw HTML (measured 2026-12-03: 1,486 chars survived from
`<div class="post-body">`, both panes identical) and appends `&hellip;`.
The first, readable loader (3,303 chars) was cut mid-comment on the
homepage → 2x `SyntaxError: Invalid or unexpected token` → no popup.

## The fix: a minified loader + a short post body

`loader.html` is the minified, paste-ready snippet (859 chars). The whole
news-post body must stay under ~1,400 chars:

| piece | chars |
|---|---|
| image HTML (owner's CKEditor pattern + Blogger URL) | 491 |
| `loader.html` (minified) | 859 |
| **total** | **1,350** (136 chars of margin) |

NO `<h2>` in the body: the site template already renders the post title
above the body, so a body h2 showed the title TWICE (owner 2026-12-03
17:05: "textnya jadi banyak harusnya news image doang"). Body = image +
loader only.

The owner changes the news image by editing the `<img src>` in CKEditor —
the loader does not carry an image URL anymore (no news injector in
`popup.js` since 2026-12-03: the owner posts GPACK news himself, injecting
it again would duplicate the item).

## Scope limit (be honest about it)

The popup only runs on pages where the GPACK post renders: the homepage
(AllPost + news tabs) and the post page itself (read/37). Other pages
(donate, combine guide, …) do NOT get the popup — that needs template
access the owner does not have.

## Editing the loader

`loader.html` is minified on purpose. Readable source:

```js
(function () {
  var d = document.getElementById("n");
  if (!d || d.dataset.l) return;          // double-run guard (two panes)
  d.dataset.l = 1;
  var B = "https://raw.githubusercontent.com/rizqunbw/webnvm/main/public/site-popup/";
  function g(f, required) {               // fetch as TEXT (raw serves text/plain + nosniff)
    return fetch(B + f + "?v=" + Date.now())  // unique ?v= busts the cache
      .then(function (e) { if (!e.ok) throw 0; return e.text(); })
      .catch(function () { if (required) throw 0; return null; });
  }
  g("popup.html", 1).then(function (h) {
    var v = document.createElement("div");
    v.innerHTML = h;
    if (!v.querySelector("#nvm-discord-popup")) throw 0;
    document.body.appendChild(v.firstElementChild);
    g("popup.css").then(function (c) {
      if (c) { var s = document.createElement("style"); s.id = "nvm-discord-popup-style"; s.textContent = c; document.head.appendChild(s); }
    });
    g("popup.js").then(function (j) {
      if (j) { var s = document.createElement("script"); s.textContent = j; document.head.appendChild(s); }
    });
  }).catch(function () {});               // never break the page
})();
```

After editing, re-minify, re-count the whole post body (must stay ≤1,400
chars), and re-run `~/workspace/rea-work/verify_site_popup_min.js`.
