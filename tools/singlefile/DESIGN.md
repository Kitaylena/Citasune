# Single-file Citasune — design notes

Goal: one self-contained `.html` that opens from `file://` **or** any static host and runs the
whole Citasune site (games, apps, settings, the libcurl proxy) with zero network requests for
site code/assets.

## Output shape

```html
<!doctype html>
<html><head>…shared css, meta…</head>
<body>
  <div id="sf-root"></div>
  <script type="application/json" id="sf-boot">{"virt":"https://citasune.invalid", …}</script>
  <script type="application/x-sf-bundle" data-b="core">BASE64(GZIP(JSON))</script>
  <script type="application/x-sf-bundle" data-b="games/…">…</script>
  <script>/* ~5 KB bootstrapper: decompress core, eval runtime+app, mount route */</script>
</body></html>
```

* JSON bundles are `{ "<abs site path>": { "m": mime, "e": "gz"|"", "d": "<b64 of (gz) bytes>" } }`.
  Base64-of-gzip ~= raw bytes for already-compressed media, ~35 % for text.
* `core` bundle holds the site pages (as HTML strings), CSS, JS, fonts, site images, and the
  whole 2.1 MB libcurl ESM bundle.
* `games/<dir>` bundles are decoded lazily the first time a path under that dir is requested.
* Nothing is fetched from the network at boot. Remote CDNs (zones.json, covers, firebase)
  are used as before when online, because games/apps lists live there.

## Router

The site is served as an SPA over a hash route (`#/pages/g.html`), because there is no
real path/host. `__sf` provides:

* page map with body HTML + per-page `<style>` blocks + module list
* one cached container per page: navigation re-uses the DOM (listeners, scroll, state keep working)
* page styles toggled with `style.media = "not all"` so CSS from the proxy page can't leak
* `__sf.nav()`, `__sf.search()`, `__sf.pathname()`, `__sf.baseURI()`, `__sf.siteURL()`, `__sf.href()`
* a `fetch`/XHR shim that serves site files from the bundles at a *virtual origin*
  (`https://citasune.invalid`) so `fetch('/scripts/jsons/apps.json')` keeps working

Build-time patches to the site JS (exact strings, counted — build fails if a pattern disappears)
route `location.href = …`, `?g=` lookups, etc. through `__sf`.

## Proxy

A service worker cannot be registered from a `file://`/single-file context, and
`Scramjet`/`Epoxy` both need one. So single-file mode ships a **self-contained in-page
proxy** instead:

* `libcurl/index.mjs` (libcurl.js wasm, base64-embedded wasm) is embedded in the bundle and
  evaluated from a blob module. It is the transport for *every* request: no CORS, real TLS,
  request/response headers and bodies.
* The proxy page is the same tabbed UI; each tab hosts one srcdoc iframe.
* For HTML documents the page is rewritten before it enters the iframe:
  - all network-bearing attributes are moved to `data-sf-*` so the browser cannot load them
  - inline/remote scripts, styles, links, forms, frames are recorded (JSON) and executed in
    document order by the injected **frame shim**
  - the shim fetches subresources from the parent over `postMessage` (`asset`, `fetch`,
    `cookie`, `nav`, `history`), builds blob URLs locally and installs them
  - the shim also provides a `fetch`/XHR/WebSocket(`unsupported`)/Image/history/link-click
    bridge, per-origin cookie mirror, and an in-memory storage shim
* images/css/fonts are fetched by the parent through libcurl (binary safe) and answered as
  `ArrayBuffer`s; requests that would be cross-origin for the browser are therefore fine.
* A cookie jar per proxied origin (parent side) is injected on each navigation and updated from
  `Set-Cookie`.

Known limits (documented in the UI): no service-worker-scoped assets (so `<iframe sandbox>`,
blob-workers and some strict CSP sites misbehave), no WebSockets through the proxy, POST forms
from the page are limited, and remote sites that require prior browser-mediated redirects may
fail. Direct-network sites still work because the iframe origin is the file itself.

## Build tool

`node tools/singlefile/build.mjs` (no dependencies; Node 18+)

* walks pages `index.html`, `pages/*.html`, local games from `scripts/jsons/extragames.json`
* inlines `<link rel=stylesheet>`, `<script src>`, `<img>/<link rel=icon>/…`, `url()` in CSS and
  `@font-face` — rewriting to bundle refs / data URLs
* strips the per-page `<base>` writer, GTM, firebase CDN tags, and `sw.js`/service-worker paths
* gzip-compresses the payload with `node:zlib`, base64s it
* writes `dist/Citasune.html` + `dist/build-report.json`
* flags: `--lite` (skip game media over 2 MiB), `--no-games`, `--out=…`, `--check`
  (verify only). The default build embeds every local game asset so bundled games
  work offline.

`tools/singlefile/verify.mjs` re-reads the artifact and asserts the single-file invariants
(no external subresources, payloads decode, all script srcs resolved, size budget).
`.github/workflows/singlefile.yml` builds, verifies, uploads the artifact and attaches it to
tagged releases.
