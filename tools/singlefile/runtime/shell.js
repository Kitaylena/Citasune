// Single-file shell. Decodes the embedded bundles, routes hash URLs into the
// site iframe, and owns the libcurl.js connection used by the proxy page.
(function () {
  "use strict";

  var bootEl = document.getElementById("sf-boot");
  var boot = bootEl ? JSON.parse(bootEl.textContent) : { virt: "https://citasune.invalid", entry: "/index.html", index: {} };
  var VIRT = String(boot.virt || "https://citasune.invalid").replace(/\/$/, "");
  var VIRT_ORIGIN = VIRT;
  var frame = document.getElementById("sf-frame");
  var splash = document.getElementById("sf-splash");
  var errorBox = document.getElementById("sf-boot-error");
  var files = Object.create(null);
  var loadedBundles = Object.create(null);
  var loadingBundles = Object.create(null);

  function showError(err) {
    if (!errorBox) return;
    errorBox.style.display = "flex";
    errorBox.textContent =
      "Citasune single-file could not start.\n\n" +
      (err && (err.stack || err.message || String(err))) +
      "\n\nThis build needs a browser with DecompressionStream (Chrome 80+, Firefox 113+, Safari 16.4+).";
    if (splash) splash.classList.add("gone");
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function gunzip(bytes) {
    if (typeof DecompressionStream === "undefined") {
      return Promise.reject(new Error("DecompressionStream is not available"));
    }
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).arrayBuffer().then(function (buf) {
      return new Uint8Array(buf);
    });
  }

  function bundleElement(name) {
    var els = document.querySelectorAll('script[type="application/x-sf-bundle"]');
    for (var i = 0; i < els.length; i++) {
      if (els[i].getAttribute("data-b") === name) return els[i];
    }
    return null;
  }

  function loadBundle(name) {
    if (loadedBundles[name]) return Promise.resolve();
    if (loadingBundles[name]) return loadingBundles[name];
    var el = bundleElement(name);
    if (!el) return Promise.reject(new Error("missing bundle: " + name));
    var raw = el.textContent.replace(/\s+/g, "");
    loadingBundles[name] = gunzip(b64ToBytes(raw))
      .then(function (jsonBytes) {
        var obj = JSON.parse(new TextDecoder().decode(jsonBytes));
        var jobs = [];
        Object.keys(obj).forEach(function (p) {
          var item = obj[p];
          var bytes = b64ToBytes(item.d);
          if (item.e === "gz") {
            jobs.push(
              gunzip(bytes).then(function (raw) {
                files[p] = { m: item.m || "application/octet-stream", d: raw };
              })
            );
          } else {
            files[p] = { m: item.m || "application/octet-stream", d: bytes };
          }
        });
        return Promise.all(jobs).then(function () {
          loadedBundles[name] = true;
          delete loadingBundles[name];
          try {
            el.remove();
          } catch (e) {}
        });
      })
      .catch(function (err) {
        delete loadingBundles[name];
        throw err;
      });
    return loadingBundles[name];
  }

  function cleanPath(p) {
    var out = String(p || "").replace(/\\/g, "/");
    var q = out.search(/[?#]/);
    if (q >= 0) out = out.slice(0, q);
    try {
      out = decodeURIComponent(out);
    } catch (e) {}
    out = out.replace(/^\/+/, "/");
    var parts = [];
    out.split("/").forEach(function (part) {
      if (!part || part === ".") return;
      if (part === "..") parts.pop();
      else parts.push(part);
    });
    out = "/" + parts.join("/");
    if (out === "/") return "/";
    if (out.endsWith("/")) out += "index.html";
    return out;
  }

  function getFile(p) {
    p = cleanPath(p);
    var name = boot.index && boot.index[p];
    if (!name) {
      // directory request -> index.html
      if (!p.endsWith(".html") && boot.index) {
        var alt = p.replace(/\/$/, "") + "/index.html";
        if (boot.index[alt]) {
          p = alt;
          name = boot.index[alt];
        }
      }
      if (!name) return Promise.resolve(null);
    }
    return loadBundle(name).then(function () {
      return files[p] || null;
    });
  }

  function getText(p) {
    return getFile(p).then(function (f) {
      return f ? new TextDecoder().decode(f.d) : null;
    });
  }

  function parseQuery(search) {
    var out = Object.create(null);
    if (!search) return out;
    var params = new URLSearchParams(search.charAt(0) === "?" ? search.slice(1) : search);
    params.forEach(function (value, key) {
      out[key] = value;
    });
    return out;
  }

  function parseRoute() {
    var raw = location.hash.replace(/^#/, "");
    if (!raw) raw = boot.entry || "/index.html";
    if (raw.charAt(0) !== "/") raw = "/" + raw;
    var q = raw.indexOf("?");
    var path = cleanPath(q < 0 ? raw : raw.slice(0, q));
    var search = q < 0 ? "" : raw.slice(q);
    if (path === "/") path = boot.entry || "/index.html";
    return { path: path, search: search, href: VIRT + path + search };
  }

  var currentRoute = null;

  function render() {
    var route = parseRoute();
    currentRoute = route;
    getFile(route.path)
      .then(function (page) {
        if (!page) {
          if (route.path !== (boot.entry || "/index.html")) {
            location.hash = "#" + (boot.entry || "/index.html");
            return;
          }
          throw new Error("missing entry page " + route.path);
        }
        var html = new TextDecoder().decode(page.d);
        var cfg = {
          virt: VIRT,
          path: route.path,
          search: route.search,
          href: route.href,
          query: parseQuery(route.search),
        };
        var inject =
          '<base href="' + VIRT + '/">' +
          "<script>window.__SF_CFG=" +
          JSON.stringify(cfg).replace(/</g, "\\u003c") +
          ";<" + "/script>" +
          "<script>" +
          (window.__SF_FRAME_SHIM || "") +
          "<" + "/script>";

        // the page's own base-writer script is removed at build time, so the
        // injected virtual-origin base is the only one. Do not strip <base>
        // tags here: the pages are already inlined JS that may contain the
        // literal text "<base ...>" inside strings and regexes.
        if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, function (m) { return m + inject; });
        else html = inject + html;

        frame.srcdoc = html;
        if (splash) splash.classList.add("gone");
      })
      .catch(function (err) {
        showError(err);
      });
  }

  window.addEventListener("hashchange", render);

  // ---- libcurl ------------------------------------------------------------
  var libcurlPromise = null;
  var client = null;
  var clientPromise = null;
  var activeWisp = null;

  var WISP_FALLBACKS = [
    "wss://gay.ajswags.xyz/",
    "wss://wisp.rhw.one/wisp/",
    "wss://us-east.wisp.q13x.com/",
    "wss://eu-central.wisp.q13x.com/",
    "wss://anura.pro/",
    "wss://fern.best/wisp/",
    "wss://glseries.net/wisp/",
    "ws://78.154.103.8:17416/",
    "ws://78.154.103.36:14622/",
    "ws://78.154.103.12:17429/",
    "wss://wisp.mercurywork.shop/",
    "wss://schoolhelp.tozsugianto.com/w/",
    "wss://probuildingsupplies.com/w/",
    "wss://schoolrocks.lwledu.hk/w/",
    "wss://schoolrocks.hemma.org/w/",
    "wss://xn--n8jzbybp1h1c1cu327a9sam41bm74i.lastarria.cl/w/",
    "wss://21baseballacademy.com/ws/",
    "wss://incog.works/wisp/",
    "wss://lunarrr.eminescusm.ro/w/",
    "wss://dash.goip.de/wisp/",
    "wss://admin.proxy.hydrovolter.com/scramjet/wisp/",
    "wss://invisiproxy.com/wisp/",
    "wss://scram.owoellen.rocks/wisp/",
    "wss://seminar.drama.english.assignment.literature.homebrewer.org/wisp/",
    "wss://wispserver.dev/wisp/",
    "wss://cracking-your.dad/",
    "wss://luna.loan/wisp/",
    "wss://degloved.net/",
    "wss://g.cirsius.net/",
    "wss://g.eaglymc.online/",
    "wss://g.tuffis.online/",
    "wss://g.imgeeked.lol/",
    "wss://jrdn.calculra.store/wisp/",
    "wss://gointospace.app/wisp/",
    "wss://lucideon.top/ws/",
    "wss://stellite.games/wisp/",
    "wss://wisp.run/",
    "wss://wisp.terbiumon.top/wisp/",
    "wss://nebulaproxy.io/wisp/",
    "wss://celestial.press/wisp/",
    "wss://learnmath.themathdoctors.org/w/",
    "wss://streamamethyst.org/w/",
    "wss://ishotupa.school/w/",
    "wss://arctic.lat/wisp/",
    "wss://v2.quest/cdn-cgi/p/",
    "wss://math.2805hammandrive.shop/cdn-cgi/p/",
    "wss://math.akanesucks.cfd/cdn-cgi/p/",
    "wss://math.bellschedule.lol/cdn-cgi/p/",
    "wss://math.cloudmoon.cfd/cdn-cgi/p/",
    "wss://math.deltarune.cfd/cdn-cgi/p/",
    "wss://math.diddy.men/cdn-cgi/p/",
    "wss://math.diddy.mom/cdn-cgi/p/",
    "wss://math.dylanis.online/cdn-cgi/p/",
    "wss://math.dylanmcisass.cfd/cdn-cgi/p/",
    "wss://math.frogette.cfd/cdn-cgi/p/",
    "wss://math.frogiee1.cfd/cdn-cgi/p/",
    "wss://math.frogiesrcade.cfd/cdn-cgi/p/",
    "wss://math.fucksolo.cfd/cdn-cgi/p/",
    "wss://math.fucksolo.shop/cdn-cgi/p/",
    "wss://math.genizy.cfd/cdn-cgi/p/",
    "wss://math.gn-math.best/cdn-cgi/p/",
    "wss://math.gn-math.cc/cdn-cgi/p/",
    "wss://math.gn-math.cfd/cdn-cgi/p/",
    "wss://math.gn-math.works/cdn-cgi/p/",
    "wss://math.goguardiansucks.cfd/cdn-cgi/p/",
    "wss://math.goguardiansucks.shop/cdn-cgi/p/",
    "wss://math.gooningfor.life/cdn-cgi/p/",
    "wss://math.hiluminal.cfd/cdn-cgi/p/",
    "wss://math.hi-ms-sailer.lol/cdn-cgi/p/",
    "wss://math.hpsschools.org/cdn-cgi/p/",
    "wss://math.kalaniis.gay/cdn-cgi/p/",
    "wss://math.lightspeedisass.shop/cdn-cgi/p/",
    "wss://math.lightspeedisgay.cfd/cdn-cgi/p/",
    "wss://math.luminalos.com/cdn-cgi/p/",
    "wss://math.merrychristmas.cfd/cdn-cgi/p/",
    "wss://math.recat.cfd/cdn-cgi/p/",
    "wss://math.recat.life/cdn-cgi/p/",
    "wss://math.recat.shop/cdn-cgi/p/",
    "wss://math.sealiesarcade.cfd/cdn-cgi/p/",
    "wss://math.thewhitedoveschools.org/cdn-cgi/p/",
    "wss://math.v2.quest/cdn-cgi/p/",
    "wss://math.dylanwuzhere.cfd/cdn-cgi/p/",
    "wss://math.fasterspeeds.cfd/cdn-cgi/p/",
    "wss://math.luminalv2when.cfd/cdn-cgi/p/",
    "wss://math.omniman.cfd/cdn-cgi/p/",
    "wss://math.scramsoon.cfd/cdn-cgi/p/",
    "wss://math.scramupdate.cfd/cdn-cgi/p/",
    "wss://math.815moniquelane.cfd/cdn-cgi/p/",
    "wss://math.allofthisisfortheotherclassmatesbtw.cfd/cdn-cgi/p/",
    "wss://math.app-design.cfd/cdn-cgi/p/",
    "wss://math.betterthancbmagic.life/cdn-cgi/p/",
    "wss://math.bigdih.cfd/cdn-cgi/p/",
    "wss://math.bigdih.shop/cdn-cgi/p/",
    "wss://math.bog-bot.cfd/cdn-cgi/p/",
    "wss://math.bogbot.shop/cdn-cgi/p/",
    "wss://math.boydingles.cfd/cdn-cgi/p/",
    "wss://math.cbmagicisfullofskids.buzz/cdn-cgi/p/",
    "wss://math.cbmagicisfullofskids.cfd/cdn-cgi/p/",
    "wss://math.dih.hair/cdn-cgi/p/",
    "wss://math.educationpinata.com/cdn-cgi/p/",
    "wss://math.englishtutoring.cfd/cdn-cgi/p/",
    "wss://math.finalexam.shop/cdn-cgi/p/",
    "wss://math.freemathpracticetest.com/cdn-cgi/p/",
    "wss://math.frogieelikesboys.cfd/cdn-cgi/p/",
    "wss://math.frogsareamazing.shop/cdn-cgi/p/",
    "wss://math.frogseducation.com/cdn-cgi/p/",
    "wss://math.frogseducation.life/cdn-cgi/p/",
    "wss://math.goon.hair/cdn-cgi/p/",
    "wss://math.has-a-small-dih.cfd/cdn-cgi/p/",
    "wss://math.hitthestarlightsoutofhim.shop/cdn-cgi/p/",
    "wss://math.ilovesupxr.cfd/cdn-cgi/p/",
    "wss://math.ilovewydrob.cfd/cdn-cgi/p/",
    "wss://math.ithinkimgoinginsane.shop/cdn-cgi/p/",
    "wss://math.jollyliteracy123.com/cdn-cgi/p/",
    "wss://math.larperschools.com/cdn-cgi/p/",
    "wss://math.linewizeisass.life/cdn-cgi/p/",
    "wss://math.luminalontop.cfd/cdn-cgi/p/",
    "wss://math.luminal.store/cdn-cgi/p/",
    "wss://math.mathematicaloffice.com/cdn-cgi/p/",
    "wss://math.mathtutoring.cfd/cdn-cgi/p/",
    "wss://math.mrphonk.life/cdn-cgi/p/",
    "wss://math.mydih.shop/cdn-cgi/p/",
    "wss://math.myslaves.shop/cdn-cgi/p/",
    "wss://math.mysweat.shop/cdn-cgi/p/",
    "wss://math.nowgg.cfd/cdn-cgi/p/",
    "wss://math.nowgg.shop/cdn-cgi/p/",
    "wss://math.onlyforschoolnerds.shop/cdn-cgi/p/",
    "wss://math.ownserver.cfd/cdn-cgi/p/",
    "wss://math.riversideacademy.shop/cdn-cgi/p/",
    "wss://math.sealieeistuff.cfd/cdn-cgi/p/",
    "wss://math.sealieeon.top/cdn-cgi/p/",
    "wss://math.sealieestopstalking.me/cdn-cgi/p/",
    "wss://math.soloandszvyarediddybluds.shop/cdn-cgi/p/",
    "wss://math.steveniskinda.gay/cdn-cgi/p/",
    "wss://math.teachings.life/cdn-cgi/p/",
    "wss://math.theultimatetest.life/cdn-cgi/p/",
    "wss://math.turxngadvxsory.cfd/cdn-cgi/p/",
    "wss://math.whatislovequestionmark.cfd/cdn-cgi/p/",
    "wss://math.dylanisdead.cfd/cdn-cgi/p/",
    "wss://math.dylanwantspay.cfd/cdn-cgi/p/",
    "wss://math.gimmemoney.online/cdn-cgi/p/",
    "wss://math.goguardian.cfd/cdn-cgi/p/",
    "wss://math.lightspeedsucks.cfd/cdn-cgi/p/",
    "wss://math.linewize.cfd/cdn-cgi/p/",
    "wss://math.luminal.cfd/cdn-cgi/p/",
    "wss://math.luminal.click/cdn-cgi/p/",
    "wss://math.luminal.lol/cdn-cgi/p/",
    "wss://math.luminalos.cfd/cdn-cgi/p/",
    "wss://math.luminalos.click/cdn-cgi/p/",
    "wss://math.luminalos.shop/cdn-cgi/p/",
    "wss://math.luminal.shop/cdn-cgi/p/",
    "wss://math.mathsjunction.in/cdn-cgi/p/",
    "wss://math.renmin.site/cdn-cgi/p/",
    "wss://math.sealiee.click/cdn-cgi/p/",
    "wss://math.sealiee.shop/cdn-cgi/p/",
    "wss://math.vacte.org/cdn-cgi/p/",
    "wss://0.catclass.net/wisp/",
    "wss://55gms.com/wisp/",
    "wss://anura.pro/api/wisp/",
    "wss://anura.pro/w/",
    "wss://anura.pro/wisp/",
    "wss://app-dry-waterfall-5636.fly.dev/wisp/",
    "wss://arsenic.smartfoloo.space/api/wisp/",
    "wss://arsenic.smartfoloo.space/wisp/",
    "wss://bare-server.fly.dev/api/wisp/",
    "wss://bare-server.fly.dev/wisp/",
    "wss://browserjs-production.up.railway.app/wisp/",
    "wss://budsin-wisp.onrender.com/",
    "wss://budsin-wisp.onrender.com/api/wisp/",
    "wss://budsin-wisp.onrender.com/w/",
    "wss://budsin-wisp.onrender.com/wisp/",
    "wss://catclass.net/wisp/",
    "wss://charityschools.a2zrealty.biz/api/wisp/",
    "wss://charityschools.a2zrealty.biz/wisp/",
    "wss://civil.quartinal.me/api/wisp/",
    "wss://civil.quartinal.me/wisp/",
    "wss://daydreamx.pro/api/wisp/",
    "wss://daydreamx.pro/wisp/",
    "wss://definitelyscience.com/api/wisp/",
    "wss://definitelyscience.com/wisp/",
    "wss://girlspreples.org/wi/",
    "wss://gointospace.app/api/wisp/",
    "wss://holyunb.locker/api/wisp/",
    "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/",
    "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/api/wisp/",
    "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/w/",
    "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/wisp/",
    "wss://inkmath.adijaya.id/wisp/",
    "wss://invisiproxy.com/api/wisp/",
    "wss://lichology.com/api/wisp/",
    "wss://lichology.com/wisp/",
    "wss://linuxontab-net.fly.dev/wisp/",
    "wss://lunarrr.eminescusm.ro/wisp/",
    "wss://mages.io/api/wisp/",
    "wss://mages.io/wisp/",
    "wss://nocturne.lol/",
    "wss://nocturne.lol/api/wisp/",
    "wss://nocturne.lol/cdn-cgi/p/",
    "wss://nocturne.lol/w/",
    "wss://nocturne.lol/wisp/",
    "wss://onyxv1.ai.studio/",
    "wss://onyxv1.ai.studio/api/wisp/",
    "wss://onyxv1.ai.studio/cdn-cgi/p/",
    "wss://onyxv1.ai.studio/w/",
    "wss://onyxv1.ai.studio/wisp/",
    "wss://petezahgames.com/wisp/",
    "wss://phantom.lol/api/wisp/",
    "wss://phantom.lol/wisp/",
    "wss://phosphur.etcherfx.dev/api/wisp/",
    "wss://phosphur.etcherfx.dev/wisp/",
    "wss://puter.cafe/",
    "wss://puter.cafe/api/wisp/",
    "wss://puter.cafe/cdn-cgi/p/",
    "wss://puter.cafe/w/",
    "wss://puter.cafe/wisp/",
    "wss://shadow-3.swanndvr.net/api/wisp/",
    "wss://shadow-3.swanndvr.net/wisp/",
    "wss://shadow.curesoutpost.com/api/wisp/",
    "wss://shadow.curesoutpost.com/wisp/",
    "wss://terbiumon.top/api/wisp/",
    "wss://terbiumon.top/wisp/",
    "wss://wisp-js-0nma.onrender.com/",
    "wss://wisp-js-0nma.onrender.com/api/wisp/",
    "wss://wisp-js-0nma.onrender.com/w/",
    "wss://wisp-js-0nma.onrender.com/wisp/",
    "wss://wisp.classroom.lat/",
    "wss://wisp.classroom.lat/api/wisp/",
    "wss://wisp.classroom.lat/w/",
    "wss://wisp.classroom.lat/wisp/",
    "wss://wisp.englishrevision.site/",
    "wss://wisp.englishrevision.site/api/wisp/",
    "wss://wisp.englishrevision.site/cdn-cgi/p/",
    "wss://wisp.englishrevision.site/w/",
    "wss://wisp.englishrevision.site/wisp/",
    "wss://wisp.frostcatcher.com/wisp/",
    "wss://wisp.galxy.it.com/",
    "wss://wisp.galxy.it.com/api/wisp/",
    "wss://wisp.galxy.it.com/cdn-cgi/p/",
    "wss://wisp.galxy.it.com/w/",
    "wss://wisp.galxy.it.com/wisp/",
    "wss://wisp.mercurywork.shop/api/wisp/",
    "wss://wisp.mercurywork.shop/w/",
    "wss://wisp.mercurywork.shop/wisp/",
    "wss://wisp.waved.site/",
    "wss://wisp.waved.site/api/wisp/",
    "wss://wisp.waved.site/w/",
    "wss://wisp.waved.site/wisp/",
    "wss://wisp.webmc.fun/",
    "wss://wisp.webmc.fun/api/wisp/",
    "wss://wisp.webmc.fun/w/",
    "wss://wisp.webmc.fun/wisp/",
    "wss://wisp.zaka.qzz.io/api/wisp/",
    "wss://wisp.zaka.qzz.io/wisp/",
    "wss://wispy.thewellnessconference.org/wisp/",
  ];

  function normalizeWisp(url) {
    url = String(url || "").trim();
    if (!url) {
      try {
        url = localStorage.getItem("gnWisp") || "";
      } catch (e) {}
    }
    if (!url) url = WISP_FALLBACKS[0];
    if (!/^wss?:\/\//i.test(url)) url = "wss://" + url;
    if (!/\/$/.test(url)) url += "/";
    return url;
  }

  function withTimeout(promise, ms, label) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        reject(new Error((label || "operation") + " timed out"));
      }, ms);
      Promise.resolve(promise).then(
        function (value) {
          clearTimeout(timer);
          resolve(value);
        },
        function (err) {
          clearTimeout(timer);
          reject(err);
        }
      );
    });
  }

  function loadLibcurl() {
    if (libcurlPromise) return libcurlPromise;
    libcurlPromise = getFile("/libcurl/index.mjs").then(function (f) {
      if (!f) throw new Error("libcurl bundle missing");
      var text = new TextDecoder().decode(f.d);
      var url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
      return import(url);
    });
    return libcurlPromise;
  }

  function waitForWasm(mod) {
    var api = mod && mod.libcurl;
    if (!api) return Promise.resolve();
    if (api.ready) return Promise.resolve();
    // The ESM bundle starts its embedded wasm during module evaluation, but the
    // client constructor builds an HTTPSession immediately, which throws until
    // that load has completed.
    return withTimeout(api.load_wasm(), 30000, "libcurl wasm load");
  }

  function probeWisp(url, timeout) {
    return new Promise(function (resolve) {
      var ws;
      var done = false;
      var timer = setTimeout(function () {
        finish(false);
      }, timeout || 3500);
      function finish(ok) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try {
          if (ws) ws.close();
        } catch (e) {}
        resolve(ok);
      }
      try {
        ws = new WebSocket(url);
      } catch (e) {
        finish(false);
        return;
      }
      ws.onopen = function () {
        finish(true);
      };
      ws.onerror = function () {
        finish(false);
      };
      ws.onclose = function () {
        finish(false);
      };
    });
  }

  function pickWisp(list) {
    var i = 0;
    function next() {
      if (i >= list.length) return Promise.resolve(null);
      var url = list[i++];
      return probeWisp(url).then(function (ok) {
        return ok ? url : next();
      });
    }
    return next();
  }

  function getClient() {
    if (client && client.ready) return Promise.resolve(client);
    if (clientPromise) return clientPromise;
    clientPromise = loadLibcurl()
      .then(function (mod) {
        return waitForWasm(mod).then(function () {
          var LibcurlClient = mod.default || mod.LibcurlClient;
          if (!LibcurlClient) throw new Error("libcurl module did not export a client");
          var primary = normalizeWisp();
          var list = [primary].concat(
            WISP_FALLBACKS.filter(function (w) {
              return w !== primary;
            })
          );
          return pickWisp(list).then(function (chosen) {
            var wisp = chosen || primary;
            var instance;
            try {
              instance = new LibcurlClient({ wisp: wisp });
            } catch (err) {
              throw err;
            }
            return withTimeout(instance.init(), 15000, "libcurl init").then(function () {
              client = instance;
              activeWisp = wisp;
              try {
                localStorage.setItem("gnWispActive", wisp);
              } catch (e) {}
              return instance;
            });
          });
        });
      })
      .finally(function () {
        clientPromise = null;
      });
    return clientPromise;
  }

  function bodyBytes(body) {
    if (!body) return Promise.resolve(new Uint8Array(0));
    if (body instanceof Uint8Array) return Promise.resolve(body);
    if (body instanceof ArrayBuffer) return Promise.resolve(new Uint8Array(body));
    if (typeof body.getReader === "function") {
      return new Response(body).arrayBuffer().then(function (buf) {
        return new Uint8Array(buf);
      });
    }
    try {
      return Promise.resolve(new Uint8Array(body));
    } catch (e) {
      return Promise.resolve(new Uint8Array(0));
    }
  }

  function proxyRequest(req) {
    return getClient().then(function (c) {
      var headers = {};
      if (req && req.headers) {
        for (var k in req.headers) if (req.headers[k] != null) headers[k] = req.headers[k];
      }
      var body;
      if (req && req.body) {
        body = req.body instanceof Uint8Array ? req.body : new Uint8Array(req.body);
      }
      return c.request(new URL(req.url), (req.method || "GET").toUpperCase(), body, headers).then(function (res) {
        return bodyBytes(res.body).then(function (bytes) {
          return {
            status: res.status,
            statusText: res.statusText,
            headers: res.headers || {},
            body: bytes,
          };
        });
      });
    });
  }

  // ---- game preparation ---------------------------------------------------
  var blobCache = Object.create(null);
  var moduleCache = Object.create(null);
  var importMap = Object.create(null);

  function blobFor(p) {
    p = cleanPath(p);
    if (blobCache[p]) return Promise.resolve(blobCache[p]);
    return getFile(p).then(function (f) {
      if (!f) return null;
      var url = URL.createObjectURL(new Blob([f.d], { type: f.m }));
      blobCache[p] = url;
      return url;
    });
  }

  // Module graphs can contain cycles (app -> scene -> button -> app). Blob URLs
  // cannot reference a blob that does not exist yet, so modules are rewritten to
  // absolute virtual URLs and an import map points every virtual URL at its
  // blob. That lets each module be built independently, in any order.
  function rewriteModuleSource(text, base) {
    var deps = [];
    var re = /(\b(?:import|export)\s+(?:[^'";]*?\s+from\s+)?|\bimport\s*\(\s*)(["'])([^"']+)\2/g;
    var source = text.replace(re, function (whole, lead, quote, spec) {
      var abs;
      try {
        abs = new URL(spec, base).href;
      } catch (e) {
        return whole;
      }
      if (abs.indexOf(VIRT_ORIGIN) !== 0) return whole;
      var p = cleanPath(abs.slice(VIRT.length) || "/");
      if (deps.indexOf(p) < 0) deps.push(p);
      return lead + quote + VIRT + p + quote;
    });
    return { source: source, deps: deps };
  }

  function buildModules(roots) {
    var queue = [];
    var seen = Object.create(null);
    function enqueue(p) {
      p = cleanPath(p);
      if (!seen[p] && queue.indexOf(p) < 0) queue.push(p);
    }
    roots.forEach(enqueue);
    function next() {
      var p = queue.shift();
      if (!p) return Promise.resolve();
      seen[p] = true;
      return getText(p)
        .then(function (text) {
          if (text == null) return;
          var rewritten = rewriteModuleSource(text, new URL(p, VIRT).href);
          moduleCache[p] = URL.createObjectURL(new Blob([rewritten.source], { type: "text/javascript" }));
          importMap[VIRT + p] = moduleCache[p];
          rewritten.deps.forEach(enqueue);
        })
        .then(next);
    }
    return next();
  }

  function rewriteCss(css, base) {
    var jobs = [];
    var out = String(css || "").replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (whole, quote, ref) {
      var abs;
      try {
        abs = new URL(ref, base).href;
      } catch (e) {
        return whole;
      }
      if (abs.indexOf(VIRT_ORIGIN) !== 0) return whole;
      var p = abs.slice(VIRT.length) || "/";
      var index = jobs.length;
      jobs.push(p);
      return "url(__SFCSS" + index + "__)";
    });
    return Promise.all(
      jobs.map(function (p) {
        return blobFor(p);
      })
    ).then(function (urls) {
      return out.replace(/__SFCSS(\d+)__/g, function (m, i) {
        return urls[+i] || "about:blank";
      });
    });
  }

  var GAME_SHIM = [
    "(function(){",
    '"use strict";',
    "var nativeFetch=window.fetch?window.fetch.bind(window):null;",
    "function abs(u){try{return new URL(u,document.baseURI).href}catch(e){return String(u)}}",
    "function sitePath(u){try{var x=new URL(u,document.baseURI);if(x.origin===window.__SF_GAME_ORIGIN)return x.pathname+x.search}catch(e){}return null}",
    "function blobFor(p){try{if(window.parent&&window.parent.__sf)return window.parent.__sf.blobFor(p)}catch(e){}return Promise.reject(new Error('no single-file bridge'))}",
    "if(nativeFetch){window.fetch=function(input,init){var u=typeof input==='string'?input:(input&&input.url);var p=sitePath(u);if(p===null)return nativeFetch(input,init);return blobFor(p).then(function(b){if(!b)return nativeFetch(input,init);return nativeFetch(b,init)})}}",
    "var NativeFontFace=window.FontFace;",
    "if(NativeFontFace){window.FontFace=function(family,source,descriptors){this.family=family;this.load=function(){var s=String(source);var i=s.indexOf('url(');var p=null;if(i>=0){var j=s.indexOf(')',i+4);if(j<0)j=s.length;var u=s.slice(i+4,j).trim();var c=u.charCodeAt(0);if(c===34||c===39)u=u.slice(1);c=u.charCodeAt(u.length-1);if(c===34||c===39)u=u.slice(0,-1);p=sitePath(u)}if(p===null)return new NativeFontFace(family,source,descriptors).load();return blobFor(p).then(function(b){if(!b)throw new Error('missing font '+p);return new NativeFontFace(family,'url('+b+')',descriptors).load()})}}}",
    "var NativeAudio=window.Audio;",
    "if(NativeAudio){window.Audio=function(src){var a=new NativeAudio();var play=a.play.bind(a);var ready=Promise.resolve();function setSrc(v){var p=sitePath(v);if(p===null){a.src=v;ready=Promise.resolve();return}ready=blobFor(p).then(function(b){if(b)a.src=b})}if(src)setSrc(src);a.play=function(){return ready.then(function(){return play()})};return a};window.Audio.prototype=NativeAudio.prototype}",
    "function hookProp(proto,prop){var d=Object.getOwnPropertyDescriptor(proto,prop);if(!d||!d.set||!d.configurable)return;Object.defineProperty(proto,prop,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){var el=this;var p=sitePath(v);if(p===null)return d.set.call(el,v);blobFor(p).then(function(b){if(b)d.set.call(el,b)})}})}",
    "if(window.HTMLImageElement)hookProp(HTMLImageElement.prototype,'src');",
    "if(window.HTMLMediaElement)hookProp(HTMLMediaElement.prototype,'src');",
    "if(window.HTMLSourceElement)hookProp(HTMLSourceElement.prototype,'src');",
    "if(window.HTMLVideoElement)hookProp(HTMLVideoElement.prototype,'poster');",
    "var bgDesc=window.CSSStyleDeclaration&&Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype,'backgroundImage');",
    "if(bgDesc&&bgDesc.set){Object.defineProperty(CSSStyleDeclaration.prototype,'backgroundImage',{configurable:true,enumerable:bgDesc.enumerable,get:bgDesc.get,set:function(v){var el=this;var s=String(v||'');var i=s.indexOf('url(');var p=null;if(i>=0){var j=s.indexOf(')',i+4);if(j<0)j=s.length;var u=s.slice(i+4,j).trim();var c=u.charCodeAt(0);if(c===34||c===39)u=u.slice(1);c=u.charCodeAt(u.length-1);if(c===34||c===39)u=u.slice(0,-1);p=sitePath(u)}if(p===null){bgDesc.set.call(el,v);return}blobFor(p).then(function(b){if(b)bgDesc.set.call(el,'url('+String.fromCharCode(34)+b+String.fromCharCode(34)+')')})}})}",
    "var nativeOpen=window.open;window.open=function(u){if(u){var p=sitePath(u);if(p!==null){blobFor(p).then(function(b){if(b)nativeOpen(b,'_blank')});return null}}return nativeOpen.apply(window,arguments)};",
    "var NativeXHR=window.XMLHttpRequest;",
    "if(NativeXHR){",
    "function SFXHR(){",
    "var self=this;",
    "this.readyState=0;this.status=0;this.statusText='';this.response='';this.responseText='';this.responseType='';this.responseURL='';this.timeout=0;this.withCredentials=false;",
    "this.onload=null;this.onerror=null;this.onabort=null;this.onprogress=null;this.onreadystatechange=null;this.onloadend=null;",
    "this._headers={};this._listeners={};this._aborted=false;",
    "this.addEventListener=function(t,fn){if(!fn)return;(self._listeners[t]||(self._listeners[t]=[])).push(fn)};",
    "this.removeEventListener=function(t,fn){var a=self._listeners[t];if(!a)return;var i=a.indexOf(fn);if(i>=0)a.splice(i,1)};",
    "this._emit=function(t,e){var a=self._listeners[t];if(a)for(var i=0;i<a.length;i++){try{a[i].call(self,e||{type:t,target:self})}catch(err){}}var h=self['on'+t];if(typeof h==='function'){try{h.call(self,e||{type:t,target:self})}catch(err){}}};",
    "this._done=function(){self.readyState=4;self._emit('readystatechange');self._emit('load');self._emit('loadend')};",
    "this._fail=function(e){self.readyState=4;self.status=0;self._emit('readystatechange');self._emit('error',e);self._emit('loadend')};",
    "this.open=function(m,u){self._method=m;self._url=u;self.readyState=1;self._emit('readystatechange')};",
    "this.setRequestHeader=function(k,v){self._headers[k]=v};",
    "this.getResponseHeader=function(k){return self._rh?(self._rh[String(k).toLowerCase()]||null):null};",
    "this.getAllResponseHeaders=function(){var s='';if(self._rh)for(var k in self._rh)s+=k+': '+self._rh[k]+'\\r\\n';return s};",
    "this.overrideMimeType=function(){};",
    "this.abort=function(){self._aborted=true;self._fail({type:'abort',target:self})};",
    "this.send=function(body){",
    "var p=sitePath(self._url);",
    "if(p===null){",
    "var x=new NativeXHR();",
    "try{x.open(self._method,self._url,true)}catch(e){self._fail(e);return}",
    "x.responseType=(self.responseType==='json'?'':self.responseType)||'';",
    "for(var h in self._headers)x.setRequestHeader(h,self._headers[h]);",
    "x.onload=function(){self.status=x.status;self.statusText=x.statusText;self.responseURL=x.responseURL||'';self._rh={};try{x.getAllResponseHeaders().split(/\\r?\\n/).forEach(function(l){var i=l.indexOf(':');if(i>0)self._rh[l.slice(0,i).trim().toLowerCase()]=l.slice(i+1).trim()})}catch(e){}self.response=x.response;self.responseText=(self.responseType==='arraybuffer'||self.responseType==='blob')?'':(x.responseText||'');self._done()};",
    "x.onerror=function(e){self._fail(e)};",
    "x.onprogress=function(e){self._emit('progress',e)};",
    "x.send(body);return}",
    "blobFor(p).then(function(b){",
    "if(!b)throw new Error('missing file '+p);",
    "return nativeFetch(b,{method:self._method||'GET',headers:self._headers,body:body})",
    "}).then(function(res){",
    "self.status=res.status;self.statusText=res.statusText;self.responseURL=res.url||'';self._rh={};res.headers.forEach(function(v,k){self._rh[k]=v});",
    "self.readyState=3;self._emit('readystatechange');",
    "var rt=(self.responseType||'').toLowerCase();",
    "if(rt==='arraybuffer')return res.arrayBuffer().then(function(v){self.response=v;self.responseText=''});",
    "if(rt==='blob')return res.blob().then(function(v){self.response=v;self.responseText=''});",
    "if(rt==='json')return res.json().then(function(v){self.response=v;self.responseText=JSON.stringify(v)});",
    "return res.text().then(function(t){self.responseText=t;self.response=t})",
    "}).then(function(){self._done()},function(e){self._fail(e)})",
    "}}",
    "window.XMLHttpRequest=SFXHR}",
    "})();",
  ].join("\n");

  function prepareGame(html) {
    return new Promise(function (resolve) {
      var doc = new DOMParser().parseFromString(String(html || ""), "text/html");
      var baseEl = doc.querySelector("base[href]");
      var baseHref;
      try {
        baseHref = baseEl ? new URL(baseEl.getAttribute("href"), VIRT + "/").href : VIRT + "/";
      } catch (e) {
        baseHref = VIRT + "/";
      }
      if (!baseEl) {
        baseEl = doc.createElement("base");
        baseEl.setAttribute("href", baseHref);
        (doc.head || doc.documentElement).insertBefore(baseEl, (doc.head || doc.documentElement).firstChild);
      }

      function localOf(ref) {
        try {
          var u = new URL(ref, baseHref);
          if (u.origin === VIRT_ORIGIN) return u.pathname + u.search;
        } catch (e) {}
        return null;
      }

      var jobs = [];

      var links = Array.prototype.slice.call(doc.querySelectorAll('link[rel~="stylesheet"][href]'));
      links.forEach(function (link) {
        var p = localOf(link.getAttribute("href"));
        if (!p) return;
        jobs.push(
          getText(p).then(function (css) {
            if (css == null) return;
            return rewriteCss(css, new URL(p, VIRT).href).then(function (out) {
              var style = doc.createElement("style");
              style.textContent = out;
              if (link.parentNode) link.parentNode.replaceChild(style, link);
            });
          })
        );
      });

      Array.prototype.slice.call(doc.querySelectorAll('link[rel~="modulepreload"]')).forEach(function (link) {
        if (link.parentNode) link.parentNode.removeChild(link);
      });

      var moduleRoots = [];
      var moduleScripts = [];
      var scripts = Array.prototype.slice.call(doc.querySelectorAll("script"));
      scripts.forEach(function (script) {
        var src = script.getAttribute("src");
        var type = (script.getAttribute("type") || "").toLowerCase();
        if (src) {
          var p = localOf(src);
          if (!p) return;
          if (type === "module") {
            moduleScripts.push({ script: script, path: p });
            moduleRoots.push(p);
          } else {
            jobs.push(
              blobFor(p).then(function (url) {
                if (url) script.setAttribute("src", url);
              })
            );
          }
        } else if (type === "module" && script.textContent) {
          var rewritten = rewriteModuleSource(script.textContent, baseHref);
          script.textContent = rewritten.source;
          rewritten.deps.forEach(function (dep) {
            moduleRoots.push(dep);
          });
        }
      });

      var attrEls = Array.prototype.slice.call(doc.querySelectorAll("[src],[poster],[data]"));
      attrEls.forEach(function (el) {
        if (el.tagName === "SCRIPT") return;
        ["src", "poster", "data"].forEach(function (attr) {
          if (!el.hasAttribute(attr)) return;
          var p = localOf(el.getAttribute(attr));
          if (!p) return;
          jobs.push(
            blobFor(p).then(function (url) {
              if (url) el.setAttribute(attr, url);
            })
          );
        });
      });

      Array.prototype.slice.call(doc.querySelectorAll("[srcset]")).forEach(function (el) {
        var value = el.getAttribute("srcset");
        if (!value) return;
        jobs.push(
          Promise.all(
            value.split(",").map(function (part) {
              var bits = part.trim().split(/\s+/);
              var p = localOf(bits[0]);
              if (!p) return part;
              return blobFor(p).then(function (url) {
                if (!url) return part;
                bits[0] = url;
                return bits.join(" ");
              });
            })
          ).then(function (parts) {
            el.setAttribute("srcset", parts.join(", "));
          })
        );
      });

      Array.prototype.slice.call(doc.querySelectorAll("style")).forEach(function (style) {
        jobs.push(
          rewriteCss(style.textContent || "", baseHref).then(function (out) {
            style.textContent = out;
          })
        );
      });

      Array.prototype.slice.call(doc.querySelectorAll("[style]")).forEach(function (el) {
        jobs.push(
          rewriteCss(el.getAttribute("style") || "", baseHref).then(function (out) {
            el.setAttribute("style", out);
          })
        );
      });

      var shim = doc.createElement("script");
      shim.textContent = "window.__SF_GAME_ORIGIN=" + JSON.stringify(VIRT_ORIGIN) + ";\n" + GAME_SHIM;
      (doc.head || doc.documentElement).appendChild(shim);

      if (moduleRoots.length) {
        jobs.push(
          buildModules(moduleRoots).then(function () {
            moduleScripts.forEach(function (item) {
              var url = moduleCache[item.path];
              if (url) item.script.setAttribute("src", url);
            });
            var head = doc.head || doc.documentElement;
            var map = doc.createElement("script");
            map.setAttribute("type", "importmap");
            map.textContent = JSON.stringify({ imports: importMap });
            var anchor = baseEl && baseEl.parentNode === head ? baseEl.nextSibling : head.firstChild;
            head.insertBefore(map, anchor || null);
          })
        );
      }

      Promise.all(jobs).then(function () {
        resolve("<!doctype html>\n" + doc.documentElement.outerHTML);
      }, function () {
        resolve("<!doctype html>\n" + doc.documentElement.outerHTML);
      });
    });
  }

  // ---- message bridge -----------------------------------------------------
  function reply(source, id, result, error, transfer) {
    var msg = { __sf: 1, type: "sf:reply", id: id, result: result };
    if (error) msg.error = String((error && error.message) || error);
    try {
      source.postMessage(msg, "*", transfer || []);
    } catch (e) {}
  }

  window.addEventListener("message", function (event) {
    var d = event.data;
    if (!d || d.__sf !== 1 || d.type === "sf:reply") return;
    var source = event.source;

    if (d.type === "sf:nav") {
      location.hash = "#" + String(d.path || "/");
      return;
    }
    if (d.type === "sf:proxy") {
      location.hash = "#/pages/proxy.html?q=" + encodeURIComponent(String(d.url || ""));
      return;
    }
    if (d.type === "sf:external") {
      window.open(String(d.url || ""), "_blank", "noopener,noreferrer");
      return;
    }
    if (d.type === "sf:wisp") {
      client = null;
      clientPromise = null;
      activeWisp = null;
      try {
        localStorage.setItem("gnWisp", String(d.url || ""));
      } catch (e) {}
      return;
    }

    if (d.type === "sf:file") {
      getFile(d.path).then(
        function (f) {
          if (!f) {
            var body = new TextEncoder().encode("Not found: " + d.path).buffer;
            reply(source, d.id, {
              status: 404,
              statusText: "Not Found",
              type: "text/plain; charset=utf-8",
              headers: { "content-type": "text/plain; charset=utf-8" },
              body: body,
            }, null, [body]);
            return;
          }
          var out = f.d.buffer.slice(f.d.byteOffset, f.d.byteOffset + f.d.byteLength);
          reply(source, d.id, {
            status: 200,
            statusText: "OK",
            type: f.m,
            headers: { "content-type": f.m },
            body: out,
          }, null, [out]);
        },
        function (err) {
          reply(source, d.id, null, err);
        }
      );
      return;
    }

    if (d.type === "sf:bloburl") {
      blobFor(d.path).then(
        function (url) {
          reply(source, d.id, url);
        },
        function (err) {
          reply(source, d.id, null, err);
        }
      );
      return;
    }

    if (d.type === "sf:gameprep") {
      prepareGame(d.html).then(
        function (out) {
          reply(source, d.id, out);
        },
        function (err) {
          reply(source, d.id, null, err);
        }
      );
      return;
    }

    if (d.type === "sf:proxyfetch") {
      proxyRequest(d.req).then(
        function (res) {
          var body = res.body.buffer.slice(res.body.byteOffset, res.body.byteOffset + res.body.byteLength);
          reply(source, d.id, {
            status: res.status,
            statusText: res.statusText,
            headers: res.headers,
            body: body,
          }, null, [body]);
        },
        function (err) {
          reply(source, d.id, null, err);
        }
      );
      return;
    }
  });

  render();
})();
