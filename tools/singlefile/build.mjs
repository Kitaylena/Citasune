#!/usr/bin/env node
// Citasune single-file builder.
//
//   pnpm build:singlefile          -> dist/Citasune.html (all local assets)
//   pnpm build:singlefile -- --lite -> skip game media over 2 MiB
//   node tools/singlefile/build.mjs --no-games --out=dist/Citasune-lite.html
//
// No runtime dependencies. Node 20+.

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const RUNTIME = path.join(HERE, "runtime");

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(name + "="));
  return hit ? hit.slice(name.length + 1) : fallback;
};

const LITE = flag("--lite");
const FULL = !LITE;
const NO_GAMES = flag("--no-games");
const CHECK = flag("--check");
const OUT = path.resolve(ROOT, opt("--out", "dist/Citasune.html"));
const REPORT = path.join(path.dirname(OUT), "build-report.json");
const VIRT = "https://citasune.invalid";
const MEDIA_CAP = LITE ? 2 * 1024 * 1024 : Infinity;
const TRANSPARENT =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

const mimeOf = (p) => MIME[path.extname(p).toLowerCase()] || "application/octet-stream";

const PAGES = [
  "/index.html",
  "/pages/a.html",
  "/pages/g.html",
  "/pages/display.html",
  "/pages/proxy.html",
  "/pages/newtab.html",
];

// Scripts that only exist to make the multi-file site work and are replaced in
// single-file mode.
const PROXY_DROP = new Set([
  "/scripts/main/proxybrowser.js",
  "/scripts/main/proxywarm.js",
  "/scripts/main/proxytransport-ui.js",
  "/vendor/mux.js",
  "/vendor/net.core.js",
  "/vendor/net.sync.js",
]);
const GLOBAL_DROP = new Set(["/scripts/main/proxywarm.js"]);

const failures = [];
const warnings = [];
const report = {
  generatedAt: new Date().toISOString(),
  full: FULL,
  noGames: NO_GAMES,
  pages: [],
  bundles: {},
  skipped: [],
  warnings,
  failures,
};

function fail(message) {
  failures.push(message);
}

function read(file) {
  return fs.readFileSync(path.join(ROOT, file));
}

function readText(file) {
  return fs.readFileSync(path.join(ROOT, file), "utf8");
}

function exists(file) {
  try {
    return fs.statSync(path.join(ROOT, file)).isFile();
  } catch {
    return false;
  }
}

function rel(file) {
  return "/" + path.relative(ROOT, file).split(path.sep).join("/");
}

function fromRoot(p) {
  return path.join(ROOT, p.replace(/^\/+/, ""));
}

function cleanPath(p) {
  let out = String(p).replace(/\\/g, "/");
  const q = out.search(/[?#]/);
  if (q >= 0) out = out.slice(0, q);
  try {
    out = decodeURIComponent(out);
  } catch {}
  out = path.posix.normalize("/" + out.replace(/^\/+/, ""));
  if (out.endsWith("/")) out += "index.html";
  return out;
}

function resolveRef(ref, basePath) {
  ref = String(ref || "").trim();
  if (!ref || ref.startsWith("#") || ref.startsWith("data:") || ref.startsWith("blob:")) return null;
  if (/^(?:https?:)?\/\//i.test(ref) || /^(?:mailto|javascript|tel|about):/i.test(ref)) return null;
  if (ref.startsWith("/")) return cleanPath(ref);
  return cleanPath(path.posix.join(path.posix.dirname(basePath), ref));
}

function dataUrl(file, bytes, mime) {
  return "data:" + (mime || mimeOf(file)) + ";base64," + bytes.toString("base64");
}

function inlineCssUrls(css, cssPath) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, quote, ref) => {
    const target = resolveRef(ref, cssPath);
    if (!target) return whole;
    if (!exists(target)) return "url(" + TRANSPARENT + ")";
    return "url(" + dataUrl(target, read(target)) + ")";
  });
}

function patchScript(source, file) {
  let out = source;
  const patches = PATCHES.filter((p) => p.file === file);
  for (const patch of patches) {
    const count = out.split(patch.find).length - 1;
    if (count !== patch.count) {
      fail(
        `${file}: expected ${patch.count} occurrence(s) of ${JSON.stringify(
          patch.find.slice(0, 60)
        )}, found ${count}. Site code changed; update tools/singlefile/build.mjs.`
      );
      continue;
    }
    out = out.split(patch.find).join(patch.replace);
  }
  return out;
}

const PATCHES = [
  {
    file: "/scripts/main/main.js",
    find: "  window.location.href = siteURL(url);",
    replace: "  __sf.navTo(siteURL(url));",
    count: 1,
  },
  {
    file: "/scripts/main/main.js",
    find: "  const url = window.location.href;",
    replace: "  const url = __sf.href();",
    count: 1,
  },
  {
    file: "/scripts/main/main.js",
    find: "function maybeAutoBlank() {\n  try {",
    replace: "function maybeAutoBlank() {\n  if (window.__sf) return;\n  try {",
    count: 1,
  },
  {
    file: "/scripts/main/main.js",
    find: '  window.location.replace("https://www.google.com");',
    replace: '  __sf.navReplace("https://www.google.com");',
    count: 1,
  },
  {
    file: "/scripts/main/games.js",
    find: `    const response = await fetch(zonesURL + "?t=" + Date.now());
    const json = await response.json();`,
    replace: `    let json;
    if (window.__sf) {
      json = await (await fetch("/scripts/jsons/zones.json")).json();
    } else {
      const response = await fetch(zonesURL + "?t=" + Date.now());
      json = await response.json();
    }`,
    count: 1,
  },
  {
    file: "/scripts/main/display.js",
    find: `    const response = await fetch(zonesURL + "?t=" + Date.now());
    let zones = await response.json();`,
    replace: `    let zones;
    if (window.__sf) {
      zones = await (await fetch("/scripts/jsons/zones.json")).json();
    } else {
      const response = await fetch(zonesURL + "?t=" + Date.now());
      zones = await response.json();
    }`,
    count: 1,
  },
  {
    file: "/scripts/main/games.js",
    find: '    window.location.href = siteURL("pages/display.html?g=" + file.id);',
    replace: '    __sf.navTo(siteURL("pages/display.html?g=" + file.id));',
    count: 1,
  },
  {
    file: "/scripts/main/apps.js",
    find: '    if (p.startsWith("/")) return new URL(p, location.origin).href;',
    replace: '    if (p.startsWith("/")) return new URL(p, document.baseURI).href;',
    count: 1,
  },
  {
    file: "/scripts/main/apps.js",
    find:
      '      window.location.href = siteURL(\n        "/pages/proxy.html?q=" + encodeURIComponent(file.url)\n      );',
    replace:
      '      __sf.navTo(siteURL("/pages/proxy.html?q=" + encodeURIComponent(file.url)));',
    count: 1,
  },
  {
    file: "/scripts/main/apps.js",
    find: '      window.location.href = siteURL("/pages/display.html?a=" + file.id);',
    replace: '      __sf.navTo(siteURL("/pages/display.html?a=" + file.id));',
    count: 1,
  },
  {
    file: "/scripts/main/display.js",
    find: '  window.location.href = siteURL("pages/g.html");',
    replace: '  __sf.navTo(siteURL("pages/g.html"));',
    count: 1,
  },
  {
    file: "/scripts/main/display.js",
    find: "    window.location.href = file.url;",
    replace: "    __sf.navTo(file.url);",
    count: 1,
  },
  {
    file: "/scripts/main/display.js",
    find: '  const id = new URLSearchParams(window.location.search).get("g");',
    replace: '  const id = __sf.query("g");',
    count: 1,
  },
  {
    file: "/scripts/main/display.js",
    find: `function writeToFrame(html) {
  const frame = document.getElementById("zoneFrame");
  frame.style.display = "";
  frame.contentDocument.open();
  frame.contentDocument.write(html);
  frame.contentDocument.close();
}`,
    replace: `function writeToFrame(html) {
  const frame = document.getElementById("zoneFrame");
  frame.style.display = "";
  __sf.prepareGame(html).then(function (out) {
    frame.contentDocument.open();
    frame.contentDocument.write(out);
    frame.contentDocument.close();
  }, function () {
    frame.contentDocument.open();
    frame.contentDocument.write(html);
    frame.contentDocument.close();
  });
}`,
    count: 1,
  },
  {
    file: "/scripts/main/proxy.js",
    find: '    location.href = "pages/proxy.html";',
    replace: '    __sf.navTo("pages/proxy.html?q=" + encodeURIComponent(q));',
    count: 2,
  },
];

function removeTag(html, re) {
  return html.replace(re, "");
}

function processPage(pagePath) {
  const file = fromRoot(pagePath);
  if (!fs.existsSync(file)) {
    fail(`missing page ${pagePath}`);
    return "";
  }
  let html = fs.readFileSync(file, "utf8");

  // the original <base> writer cannot run in a srcdoc document; the shell
  // injects a virtual-origin base instead.
  html = removeTag(
    html,
    /<script>\(function\(\)\{var r=location\.href[\s\S]*?<\/script>/i
  );

  // analytics and the firebase CDN. Both are optional: the site code checks
  // for firebase before using it, so the single file stays usable offline.
  html = removeTag(
    html,
    /<script\s+async\s+src="https:\/\/www\.googletagmanager\.com\/gtag\/js[^"]*"\s*><\/script>/gi
  );
  html = removeTag(html, /<script>\s*window\.dataLayer[\s\S]*?<\/script>/gi);
  html = removeTag(
    html,
    /<script\s+src="https:\/\/www\.gstatic\.com\/firebasejs\/[^"]*"\s*><\/script>/gi
  );

  // stylesheet -> inline style with fonts/images as data urls
  html = html.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi,
    (tag) => {
      const m = tag.match(/href\s*=\s*["']([^"']+)["']/i);
      if (!m) return tag;
      const target = resolveRef(m[1], "/index.html");
      if (!target || !exists(target)) return tag;
      const css = inlineCssUrls(fs.readFileSync(fromRoot(target), "utf8"), target);
      return "<style>\n" + css + "\n</style>";
    }
  );

  // inline icon so a file:// open still has one
  html = html.replace(/<link\b[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*>/gi, (tag) => {
    const m = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (!m) return tag;
    const target = resolveRef(m[1], "/index.html");
    if (!target || !exists(target)) return tag;
    return `<link rel="icon" href="${dataUrl(target, read(target))}">`;
  });

  // static images: inline what exists, and neutralise references to files that
  // are missing in the repo so a srcdoc page never hits the virtual origin.
  html = html.replace(/<img\b[^>]*>/gi, (tag) => {
    const m = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (!m) return tag;
    const target = resolveRef(m[1], "/index.html");
    if (!target) return tag;
    if (!exists(target)) return tag.replace(m[0], `src="${TRANSPARENT}"`);
    const bytes = read(target);
    if (bytes.length > 2 * 1024 * 1024) return tag;
    return tag.replace(m[0], `src="${dataUrl(target, bytes)}"`);
  });

  // inline style url(...) -> data urls (page-level @font-face etc.)
  html = html.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, quote, ref) => {
    const target = resolveRef(ref, "/index.html");
    if (!target) return whole;
    if (!exists(target)) return "url(" + TRANSPARENT + ")";
    const bytes = read(target);
    if (bytes.length > 2 * 1024 * 1024) return whole;
    return "url(" + dataUrl(target, bytes) + ")";
  });

  // script src -> inline, in document order
  html = html.replace(
    /<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)><\/script>/gi,
    (tag, before, src, after) => {
      const target = resolveRef(src, "/index.html");
      if (!target) return tag;
      const drop = GLOBAL_DROP.has(target) || (pagePath === "/pages/proxy.html" && PROXY_DROP.has(target));
      if (drop) return "";
      if (!exists(target)) {
        warnings.push(`${pagePath}: script ${src} not found, left as external tag`);
        return tag;
      }
      let js = fs.readFileSync(fromRoot(target), "utf8");
      if (target.endsWith(".js") || target.endsWith(".mjs")) js = patchScript(js, target);
      return "<script>\n" + js.replace(/<\/script/gi, "<\\/script") + "\n</script>";
    }
  );

  // The single-file proxy replaces scramjet + bare-mux + the service worker.
  // Match the final </body> only: earlier occurrences can live inside inlined
  // script strings (e.g. proxyfeatures.js builds view-source documents).
  if (pagePath === "/pages/proxy.html") {
    const sfproxy = fs.readFileSync(path.join(ROOT, "scripts/main/sfproxy.js"), "utf8");
    const tag = "<script>\n" + sfproxy.replace(/<\/script/gi, "<\\/script") + "\n</script>\n";
    const bodyRe = /<\/body>/gi;
    let lastBody = null;
    let bodyMatch;
    while ((bodyMatch = bodyRe.exec(html))) lastBody = bodyMatch;
    if (lastBody) {
      html = html.slice(0, lastBody.index) + tag + html.slice(lastBody.index);
    } else {
      html += tag;
    }
  }

  return html;
}

function collectStaticCore() {
  const files = new Map();

  const add = (p, bytes, mime) => {
    const key = cleanPath(p);
    if (files.has(key)) return;
    files.set(key, { bytes, mime: mime || mimeOf(key) });
  };

  for (const page of PAGES) {
    const html = processPage(page);
    if (html) add(page, Buffer.from(html, "utf8"), MIME[".html"]);
  }

  for (const json of ["/scripts/jsons/extragames.json", "/scripts/jsons/apps.json"]) {
    if (exists(json)) add(json, read(json), MIME[".json"]);
  }

  // The live games list lives on a CDN. Single-file builds carry a snapshot so
  // the games grid works offline; the remote list is still used by the normal
  // multi-file site.
  const zonesSnapshot = path.join(HERE, "data", "zones.json");
  if (fs.existsSync(zonesSnapshot)) {
    add("/scripts/jsons/zones.json", fs.readFileSync(zonesSnapshot), MIME[".json"]);
  } else {
    warnings.push("tools/singlefile/data/zones.json is missing; games list will be local only");
  }

  // loaded lazily by the element inspector's Eruda mode; must be part of the
  // core bundle so single-file builds can fetch and inject it into a page.
  if (exists("/vendor/eruda.min.js")) {
    add("/vendor/eruda.min.js", read("/vendor/eruda.min.js"), MIME[".js"]);
  }

  // libcurl.js ships its wasm inline as a data uri, so the module is enough.
  // Export the low-level API too: the bundled client constructs its session
  // before the wasm has finished loading unless the caller waits on load_wasm.
  let libcurl = readText("/libcurl/index.mjs");
  const libcurlExport = "export {\n  LibcurlClient as default\n};";
  if (libcurl.includes(libcurlExport)) {
    libcurl = libcurl.replace(
      libcurlExport,
      "export {\n  LibcurlClient as default,\n  libcurl\n};"
    );
  } else {
    warnings.push("libcurl export shape changed; proxy may need an explicit wasm wait");
  }
  add("/libcurl/index.mjs", Buffer.from(libcurl, "utf8"), MIME[".mjs"]);

  // game covers + placeholders are loaded as <img src> at runtime
  for (const dir of ["/assets/gameicons", "/assets/imageassets", "/assets/otherstuff"]) {
    if (!fs.existsSync(fromRoot(dir))) continue;
    for (const entry of fs.readdirSync(fromRoot(dir))) {
      const p = dir + "/" + entry;
      if (exists(p) && fs.statSync(fromRoot(p)).isFile()) add(p, read(p));
    }
  }

  return files;
}

function collectGames() {
  const bundles = new Map();
  if (NO_GAMES) return bundles;

  let list = [];
  try {
    list = JSON.parse(readText("/scripts/jsons/extragames.json"));
  } catch (e) {
    fail("could not read scripts/jsons/extragames.json: " + e.message);
    return bundles;
  }

  for (const game of list) {
    const url = String(game.url || "");
    if (/^https?:/i.test(url)) continue;
    const entry = cleanPath(url);
    if (!entry.startsWith("/games/")) continue;

    const parts = entry.split("/");
    const bundleName = parts.length > 3 ? "games/" + parts[2] : "games";
    const bundle = bundles.get(bundleName) || new Map();
    bundles.set(bundleName, bundle);

    const add = (p) => {
      const key = cleanPath(p);
      if (bundle.has(key) || !exists(key)) return;
      const bytes = read(key);
      if (bytes.length > MEDIA_CAP) {
        report.skipped.push({ path: key, bytes: bytes.length, reason: "over media cap" });
        return;
      }
      bundle.set(key, { bytes, mime: mimeOf(key) });
    };

    add(entry);

    // A game that lives in its own directory needs its siblings. Games that
    // only carry a <base> to a CDN keep their assets remote, as before.
    const dir = path.posix.dirname(entry);
    if (dir !== "/games") {
      const walk = (p) => {
        const abs = fromRoot(p);
        for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
          const child = p + "/" + entry.name;
          if (entry.isDirectory()) walk(child);
          else add(child);
        }
      };
      try {
        walk(dir);
      } catch (e) {
        warnings.push(`could not walk ${dir}: ${e.message}`);
      }
    }
  }

  return bundles;
}

function packBundle(files) {
  const obj = {};
  for (const [p, item] of files) {
    const gz = zlib.gzipSync(item.bytes, { level: 9 });
    obj[p] = { m: item.mime, e: "gz", d: gz.toString("base64") };
  }
  const json = Buffer.from(JSON.stringify(obj), "utf8");
  const packed = zlib.gzipSync(json, { level: 9 });
  return packed.toString("base64");
}

function escapeAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function main() {
  if (!fs.existsSync(path.join(RUNTIME, "shell.js"))) {
    fail("runtime/shell.js is missing");
  }

  const core = collectStaticCore();
  const gameBundles = collectGames();

  const bundleFiles = new Map([["core", core]]);
  for (const [name, files] of gameBundles) {
    if (files.size) bundleFiles.set(name, files);
  }

  const index = {};
  for (const [name, files] of bundleFiles) {
    for (const p of files.keys()) index[p] = name;
  }

  const boot = {
    virt: VIRT,
    entry: "/index.html",
    pages: PAGES.filter((p) => core.has(p)),
    index,
    built: new Date().toISOString(),
    full: FULL,
  };

  const shell = fs.readFileSync(path.join(RUNTIME, "shell.js"), "utf8");
  const shim = fs.readFileSync(path.join(RUNTIME, "frame-shim.js"), "utf8");
  const splashFont = dataUrl("style/Questrial-Regular.ttf", read("style/Questrial-Regular.ttf"));

  if (CHECK) {
    if (!core.size) fail("core bundle is empty");
    for (const page of PAGES) if (!core.has(page)) fail(`page missing from core: ${page}`);
  }

  let out = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Citasune</title>
<meta name="theme-color" content="#0b0c0d">
<style>
html,body{margin:0;padding:0;height:100%;background:#0b0c0d;overflow:hidden}
#sf-frame{display:block;border:0;width:100%;height:100%;background:#0b0c0d}
@font-face{font-family:'thenormalfontorsmth';src:url('${splashFont}') format('truetype');font-weight:normal;font-style:normal}
#sf-splash{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;color:#eee;font:600 14px 'thenormalfontorsmth',sans-serif;letter-spacing:.18em;text-transform:lowercase;background:#0b0c0d;z-index:2;transition:opacity .25s ease}
#sf-splash.gone{opacity:0;pointer-events:none}
#sf-boot-error{position:fixed;inset:0;display:none;align-items:center;justify-content:center;padding:2rem;color:#ffb8b0;background:#0b0c0d;font:14px/1.5 ui-monospace,monospace;white-space:pre-wrap;z-index:3}
</style>
</head>
<body>
<iframe id="sf-frame" title="Citasune" allow="fullscreen; autoplay; clipboard-write; gamepad"></iframe>
<div id="sf-splash">citasune</div>
<div id="sf-boot-error"></div>
<script type="application/json" id="sf-boot">${JSON.stringify(boot).replace(/</g, "\\u003c")}</script>
`;

  for (const [name, files] of bundleFiles) {
    out += `<script type="application/x-sf-bundle" data-b="${escapeAttr(name)}">${packBundle(
      files
    )}</script>\n`;
  }

  out += `<script>window.__SF_FRAME_SHIM=${JSON.stringify(shim).replace(/</g, "\\u003c")};</script>\n`;
  out += `<script>\n${shell.replace(/<\/script/gi, "<\\/script")}\n</script>\n`;
  out += `</body>\n</html>\n`;

  report.pages = PAGES.filter((p) => core.has(p));
  report.output = OUT;
  report.bytes = Buffer.byteLength(out);
  report.bundles = Object.fromEntries(
    [...bundleFiles].map(([name, files]) => [
      name,
      { files: files.size, bytes: [...files.values()].reduce((n, f) => n + f.bytes.length, 0) },
    ])
  );
  report.embeddedBytes = Object.values(report.bundles).reduce((n, b) => n + b.bytes, 0);

  if (failures.length) {
    console.error("build failed:");
    for (const f of failures) console.error("  - " + f);
    process.exitCode = 1;
    return;
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, out);
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + "\n");

  const mb = (n) => (n / 1024 / 1024).toFixed(2) + " MB";
  console.log(`wrote ${path.relative(ROOT, OUT)} (${mb(report.bytes)})`);
  console.log(
    `embedded ${report.bundles ? Object.keys(report.bundles).length : 0} bundle(s), ` +
      `${report.embeddedBytes ? mb(report.embeddedBytes) : "0 MB"} of source`
  );
  for (const [name, b] of Object.entries(report.bundles || {})) {
    console.log(`  ${name.padEnd(22)} ${String(b.files).padStart(4)} files  ${mb(b.bytes)}`);
  }
  if (report.skipped.length) {
    console.log(`skipped ${report.skipped.length} file(s) over the media cap (--lite build)`);
  }
  if (warnings.length) {
    for (const w of warnings) console.log("warning: " + w);
  }
  console.log("report: " + path.relative(ROOT, REPORT));
}

main();
