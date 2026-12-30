#!/usr/bin/env node
// Verifies dist/Citasune.html is actually a single file: no external
// subresources, every bundle decodes, every page is present, and the boot
// manifest points at paths that exist.

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const artifact = path.resolve(ROOT, process.argv[2] || "dist/Citasune.html");

const problems = [];
const notes = [];

function fail(msg) {
  problems.push(msg);
}

if (!fs.existsSync(artifact)) {
  console.error("missing artifact: " + artifact);
  process.exit(1);
}

const html = fs.readFileSync(artifact, "utf8");
const size = Buffer.byteLength(html);

if (!/^<!doctype html>/i.test(html)) fail("artifact does not start with <!doctype html>");
if (!/<iframe id="sf-frame"/.test(html)) fail("missing shell iframe");
if (!/window\.__SF_FRAME_SHIM=/.test(html)) fail("missing frame shim");

const bootMatch = html.match(/<script type="application\/json" id="sf-boot">([\s\S]*?)<\/script>/);
if (!bootMatch) {
  fail("missing sf-boot manifest");
} else {
  let boot;
  try {
    boot = JSON.parse(bootMatch[1]);
  } catch (e) {
    fail("sf-boot is not valid JSON: " + e.message);
  }
  if (boot) {
    if (!boot.virt || !/^https?:\/\//.test(boot.virt)) fail("sf-boot.virt is not a url");
    if (!Array.isArray(boot.pages) || !boot.pages.length) fail("sf-boot.pages is empty");
    const index = boot.index || {};
    for (const page of boot.pages || []) {
      if (!index[page]) fail(`page ${page} is not in the bundle index`);
    }
    notes.push(`${(boot.pages || []).length} pages, ${Object.keys(index).length} indexed files`);
  }
}

const bundleRe = /<script type="application\/x-sf-bundle" data-b="([^"]+)">([\s\S]*?)<\/script>/g;
const bundles = new Map();
let m;
while ((m = bundleRe.exec(html))) {
  bundles.set(m[1], m[2].replace(/\s+/g, ""));
}
if (!bundles.size) fail("no bundles found");
if (!bundles.has("core")) fail("core bundle is missing");

for (const [name, b64] of bundles) {
  if (!/^[A-Za-z0-9+/=]+$/.test(b64)) {
    fail(`bundle ${name} is not base64`);
    continue;
  }
  let json;
  try {
    const gz = Buffer.from(b64, "base64");
    json = JSON.parse(zlib.gunzipSync(gz).toString("utf8"));
  } catch (e) {
    fail(`bundle ${name} does not gunzip/parse: ${e.message}`);
    continue;
  }
  let files = 0;
  let bytes = 0;
  for (const [p, item] of Object.entries(json)) {
    files++;
    if (!p.startsWith("/")) fail(`bundle ${name}: path ${p} is not absolute`);
    if (!item || typeof item.d !== "string") {
      fail(`bundle ${name}: ${p} has no data`);
      continue;
    }
    try {
      const raw = Buffer.from(item.d, "base64");
      bytes += raw.length;
      if (item.e === "gz") zlib.gunzipSync(raw);
    } catch (e) {
      fail(`bundle ${name}: ${p} data does not decode: ${e.message}`);
    }
  }
  notes.push(`bundle ${name}: ${files} files, ${(bytes / 1024 / 1024).toFixed(2)} MB raw`);
}

// Every embedded page's inline scripts must parse as JavaScript. A premature
// </body> or </script> splice silently breaks the whole proxy page otherwise.
const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const coreBundle = bundles.has("core")
  ? JSON.parse(
      zlib
        .gunzipSync(Buffer.from(bundles.get("core"), "base64"))
        .toString("utf8")
    )
  : {};

function decodeEmbedded(item) {
  const raw = Buffer.from(item.d, "base64");
  return (item.e === "gz" ? zlib.gunzipSync(raw) : raw).toString("utf8");
}

let checkedScripts = 0;
for (const [p, item] of Object.entries(coreBundle)) {
  if (!p.endsWith(".html")) continue;
  const pageHtml = decodeEmbedded(item);
  const tagRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let tag;
  let idx = 0;
  while ((tag = tagRe.exec(pageHtml))) {
    idx++;
    const attrs = tag[1] || "";
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = (attrs.match(/\btype\s*=\s*["']([^"']+)["']/i) || [])[1] || "";
    if (type && !/^(?:module|text\/javascript|application\/javascript)$/i.test(type)) continue;
    const src = tag[2];
    if (!src.trim()) continue;
    try {
      new vm.Script(src, { filename: `${p}#script${idx}` });
      checkedScripts++;
    } catch (e) {
      fail(`${p}: inline script ${idx} does not parse: ${e.message}`);
    }
  }
  if (p === "/pages/proxy.html") {
    for (const needle of [
      "window.CSProxyFeatures",
      "Single-file proxy. Replaces scramjet",
      "window.__sf\n      .proxyFetch",
    ]) {
      if (!pageHtml.includes(needle)) fail(`${p}: missing single-file proxy piece ${JSON.stringify(needle)}`);
    }
    const tailEnd = pageHtml.lastIndexOf("</body>");
    if (tailEnd < 0 || !/<\/html>\s*$/.test(pageHtml.slice(tailEnd))) {
      fail(`${p}: final </body> is not at the end of the document`);
    }
  }
}
if (!checkedScripts) fail("no inline page scripts were checked");
else notes.push(`${checkedScripts} inline page scripts parse`);

// external subresources in markup
const externalTag = /<(?:script|img|link|iframe|source|audio|video)\b[^>]*\b(?:src|href)\s*=\s*["'](https?:)?\/\//gi;
const external = html.match(externalTag) || [];
if (external.length) {
  fail(`${external.length} external subresource tag(s) found, e.g. ${external[0].slice(0, 120)}`);
}

// service worker / scramjet leftovers in the core bundle markup
for (const needle of ["serviceWorker.register", "net.core.js", "proxybrowser.js"]) {
  if (html.includes(needle)) notes.push(`contains site reference to ${needle} (inside inlined JS)`);
}

// the shell must not contain a literal closing tag inside its own script
const shellStart = html.indexOf("window.__SF_FRAME_SHIM=");
if (shellStart >= 0) {
  const shellEnd = html.indexOf("</script>", shellStart);
  if (shellEnd < 0) fail("shell script is not closed");
}

if (size > 400 * 1024 * 1024) {
  fail(`artifact is ${(size / 1024 / 1024).toFixed(1)} MB, over the 400 MB sanity budget`);
}

for (const note of notes) console.log("ok  " + note);

if (problems.length) {
  console.error("\nverify failed:");
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}

console.log(
  `\nverified ${path.relative(ROOT, artifact)} (${(size / 1024 / 1024).toFixed(2)} MB)`
);
