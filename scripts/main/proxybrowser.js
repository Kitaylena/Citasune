(function () {
  if (!("serviceWorker" in navigator)) { location.href = "/index.html"; return; }
  if (typeof CS$dwKyisuKE3KfS4JY === "undefined") return;
  if (typeof CS$voKEE8zue8cdMi9JW === "undefined") return;

  // panic key also has to be caught inside the proxied iframes, since their
  // keydown events never reach this page. (main.js handles this page itself.)
  function onPanicKey(e) {
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    var key = null;
    try { key = localStorage.getItem("gnPanicKey"); } catch (er) {}
    if (key && e.key && e.key.toLowerCase() === key.toLowerCase()) {
      var url = "https://www.google.com";
      try { url = localStorage.getItem("gnPanicUrl") || url; } catch (er) {}
      (window.top || window).location.href = url;
    }
  }

  var TRANSPORT = "/libcurl/index.js";
  var EPOXY_TRANSPORT = "/epoxy/index.mjs";
  var currentTransport = window.CSProxyTransport && window.CSProxyTransport.get() === "epoxy"
    ? EPOXY_TRANSPORT : TRANSPORT;
  var FALLBACK_WISP = "wss://wisp.rhw.one/wisp/";
  var NEWTAB = "/pages/newtab.html";
  var DEFAULT_SEARCH = "https://duckduckgo.com/?q=%s";
  var F = window.CSProxyFeatures;
  var bookmarks = window.CSBookmarks || null;

  // servers to fall through when the configured one can't reach a site, ordered
  // most-reliable first so a dead primary lands on a working one quickly.
  var WISP_FALLBACKS = [
    "wss://wisp.chedar.dev/",
    "wss://wisp.chedar.dev/relay/",
    "wss://a.sngdu.com/m/",
    "wss://a.ixl.college/m/",
    "wss://d1xlxx9t2mhzk9.cloudfront.net/thing/",
    "wss://wisp.rhw.one/wisp/",
    "wss://fern.best/wisp/",
    "wss://glseries.net/wisp/",
    "wss://anura.pro/",
    "wss://eu-central.wisp.q13x.com/",
    "wss://probuildingsupplies.com/w/",
    "wss://schoolhelp.tozsugianto.com/w/",
    "wss://schoolrocks.lwledu.hk/w/",
    "wss://wisp.mercurywork.shop/",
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
    "wss://us-east.wisp.q13x.com/",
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
    "ws://78.154.103.8:17416/",
    "ws://78.154.103.36:14622/",
    "ws://78.154.103.12:17429/",
    "wss://schoolrocks.hemma.org/w/",
    "wss://xn--n8jzbybp1h1c1cu327a9sam41bm74i.lastarria.cl/w/",
    "wss://21baseballacademy.com/ws/",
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

  // proxywarm.js holds the configured wisp server (settings value, else the
  // default from main.js). currentServer is what we're actually using — the
  // configured one at first, or whatever a fallback has switched us to. it's
  // cached per session so a dead primary isn't re-tried on every navigation.
  var warm = window.CitaWisp;
  var currentServer = null;
  try { currentServer = sessionStorage.getItem("gnWispActive") || null; } catch (e) {}

  function wispUrl() {
    return currentServer || (warm && warm.server()) || FALLBACK_WISP;
  }

  var loaded = CS$dwKyisuKE3KfS4JY();
  var scramjet = new loaded.ScramjetController({
    prefix: "/net/",
    files: {
      all: "/vendor/net.core.js",
      sync: "/vendor/net.sync.js",
      wasm: "/vendor/net.data.wasm",
    },
    flags: {
      interceptDownloads: true,
    },
    codec: (function(){
      var key = 0x63;
      return {
        encode: function(u){
          if (!u) return u;
          try {
            var str = u.toString();
            var out = "";
            for (var i=0;i<str.length;i++) out += String.fromCharCode(str.charCodeAt(i) ^ key);
            return Array.from(new TextEncoder().encode(out)).map(function(b){ return b.toString(16).padStart(2,"0"); }).join("");
          } catch(e) { return encodeURIComponent(u); }
        },
        decode: function(u){
          if (!u) return u;
          try {
            var hex = u.toString();
            var bytes = new Uint8Array(hex.length/2);
            for (var i=0;i<hex.length;i+=2) bytes[i/2] = parseInt(hex.substr(i,2), 16);
            var raw = new TextDecoder().decode(bytes);
            var out = "";
            for (var j=0;j<raw.length;j++) out += String.fromCharCode(raw.charCodeAt(j) ^ key);
            return out;
          } catch(e) { return decodeURIComponent(u); }
        }
      };
    })()
  });

  var conn = new CS$voKEE8zue8cdMi9JW.CS$kuxwJuVFjyCFWwiV("/vendor/mux.worker.js");

  function downloadFilename(dl) {
    var name = "";
    if (dl && dl.filename) {
      name = String(dl.filename);
      try { name = decodeURIComponent(name); } catch (e) {}
    }
    if (!name && dl && dl.url) {
      try {
        var parts = new URL(dl.url).pathname.split("/").filter(Boolean);
        name = decodeURIComponent(parts[parts.length - 1] || "");
      } catch (e) {}
    }
    name = String(name || "download")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/[\\/:*?"<>|]/g, "_")
      .trim();
    return name || "download";
  }

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename || "download";
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  // Scramjet intercepts attachment/binary navigations in the service worker
  // and forwards the body here so the browser gets a real file download
  // instead of trying to render a raw proxied response inside the iframe.
  scramjet.addEventListener("download", function (event) {
    var dl = event && event.download;
    if (!dl) return;
    var type = dl.type || "application/octet-stream";
    var body = dl.body;
    var ready;
    if (body && typeof body.getReader === "function") {
      ready = new Response(body).arrayBuffer().then(function (buf) {
        return new Blob([buf], { type: type });
      });
    } else if (body && typeof body.arrayBuffer === "function") {
      ready = body.arrayBuffer().then(function (buf) {
        return new Blob([buf], { type: type });
      });
    } else {
      ready = Promise.resolve(new Blob([body || new Uint8Array(0)], { type: type }));
    }
    ready.then(function (blob) {
      saveBlob(blob, downloadFilename(dl));
    }).catch(function (error) {
      console.error("[proxy] download failed:", error);
    });
  });

  function useWisp(url) {
    // libcurl-transport rejects a wisp url with stray whitespace or without a
    // trailing slash, so normalize both here — the one place every server flows.
    url = (url || "").trim();
    if (url && !/\/$/.test(url)) url += "/";
    var transport = arguments[1] || currentTransport;
    if (!url) return Promise.reject(new Error("No Wisp server configured"));
    var options = transport === EPOXY_TRANSPORT ? [{ wisp: url }] : [{ websocket: url }];
    return withTimeout(conn.setTransport(transport, options), 8000).then(function () {
      currentServer = url;
      currentTransport = transport;
    });
  }

  // the transport isn't held here — it lives in the bare-mux SharedWorker, and
  // the browser tears that down whenever it likes: it dies with its last port,
  // and chrome reclaims it on its own besides. whatever replaces it starts empty,
  // so the service worker's next request fails with "there are no bare clients"
  // and keeps failing until someone sets a transport again. bare-mux broadcasts
  // refreshPort from every worker startup for exactly this, but only its
  // service-worker half listens, and all that half does is re-acquire a port. the
  // page that owns the transport is the only thing that can put it back.
  var bus = null;
  try {
    bus = new BroadcastChannel("bare-mux");
    bus.onmessage = function (e) {
      if (e.data && e.data.type === "refreshPort") {
        wispLive().catch(function (error) { console.error("[proxy] transport recovery failed:", error); });
      }
    };
  } catch (e) {}

  // a restart can also land mid-navigation, or on a worker we never heard start,
  // so a navigation re-checks rather than trusting the setup it did once. asking
  // costs one round trip and answers "is a transport there now" — a resolved
  // setTransport() only ever answered "was one there once". overlapping callers
  // share the check so a restart can't fan out into a transport per navigation.
  var live = null;

  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error("Transport timed out")); }, ms);
      Promise.resolve(p).then(function (value) {
        clearTimeout(timer);
        resolve(value);
      }, function (error) {
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  // after a SharedWorker restart our port is dead: getTransport() can hang and
  // setTransport() can post into the void. a fresh connection re-acquires a live
  // port to the current worker, so recreate it whenever the old one misbehaves.
  function freshConn() {
    try { conn = new CS$voKEE8zue8cdMi9JW.CS$kuxwJuVFjyCFWwiV("/vendor/mux.worker.js"); } catch (e) {}
  }

  function wispLive() {
    if (live) return live;
    live = (async function () {
      try {
        if (await withTimeout(conn.getTransport(), 1500)) return;
      } catch (e) { freshConn(); }
      try {
        await useWisp(wispUrl());
      } catch (e) {
        freshConn();
        await useWisp(wispUrl());
      }
    })();
    var clear = function () { live = null; };
    live.then(clear, clear);
    return live;
  }

  var RELOAD_FLAG = "gnSwReload";

  function reloadTried() {
    try { return sessionStorage.getItem(RELOAD_FLAG) === "1"; } catch (e) { return false; }
  }

  function markReload(on) {
    try {
      if (on) sessionStorage.setItem(RELOAD_FLAG, "1");
      else sessionStorage.removeItem(RELOAD_FLAG);
    } catch (e) {}
  }

  // every proxied request has to go through the service worker, so a page that
  // is registered but not *controlled* sends the scramjet url straight to the
  // static origin and gets a 404. serviceWorker.ready does not imply controlled
  // on a first visit, so wait for the controller, and if it still hasn't claimed
  // us, reload once — a fresh navigation is always controlled. the
  // sessionStorage flag keeps a broken worker from looping us forever.
  var swReady = (async function () {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;

    if (!navigator.serviceWorker.controller) {
      await new Promise(function (res) {
        var done = false;
        function fin() { if (!done) { done = true; res(); } }
        navigator.serviceWorker.addEventListener("controllerchange", fin, { once: true });
        if (navigator.serviceWorker.controller) fin();
        setTimeout(fin, 3000);
      });
    }

    if (navigator.serviceWorker.controller) {
      markReload(false);
      return;
    }

    if (reloadTried()) return;
    markReload(true);
    location.reload();
    // the reload isn't instant; nothing downstream should treat setup as done
    await new Promise(function () {});
  })();

  // init() writes the config to indexeddb and posts it to the service worker,
  // and the worker can't route a single proxied request until that lands. it
  // also needs a controller to exist or its postMessage is dropped — so this has
  // to run after swReady, and it has to be awaited.
  //
  // it throws on a database an older version of the site left without object
  // stores (see the long note in sw.js). the worker repairs that during its own
  // startup, so retrying picks the repair up on this load instead of leaving the
  // user with a tab that 404s until they clear site data.
  async function init() {
    for (var i = 0; ; i++) {
      try { return await scramjet.init(); }
      catch (e) {
        if (i >= 4) throw e;
        await new Promise(function (res) { setTimeout(res, 250); });
      }
    }
  }

  var sjReady = swReady.then(init);

  // needs neither the service worker nor scramjet, so it runs alongside them
  var wispReady = useWisp(wispUrl()).then(
    function () { console.log("[proxy] transport set:", wispUrl()); },
    function (e) { console.error("[proxy] setTransport failed:", e); throw e; }
  );

  var ready = Promise.all([sjReady, wispReady]);
  var isReady = false, failed = false;
  var elStatus = document.getElementById("sj-status");

  ready.then(function () { settle(true); }, function () { settle(false); });

  function settle(ok) {
    isReady = ok;
    failed = !ok;
    showStatus(!ok, "Proxy setup failed", "Reload or choose another Wisp server in settings.");
  }

  var CONNECTING_MSG = "connecting…";
  var SWITCHING_MSG = "switching servers to find one that is available to you..";

  function showStatus(on, msg, sub) {
    if (!elStatus) return;
    if (on) {
      elStatus.textContent = "";
      var m = document.createElement("div");
      m.textContent = msg || CONNECTING_MSG;
      elStatus.appendChild(m);
      if (sub) {
        var s = document.createElement("div");
        s.className = "sj-sub";
        s.textContent = sub;
        elStatus.appendChild(s);
      }
    }
    elStatus.classList.toggle("on", !!on);
  }

  function serverLabel(u) {
    return (u || "").replace(/^wss?:\/\//i, "").replace(/\/$/, "");
  }

  // Queue navigation until both Scramjet and the transport are ready. Surface
  // setup failures rather than navigating with an unavailable transport.
  function whenReady(fn) {
    var report = function (error) {
      console.error("[proxy] navigation setup failed:", error);
      showStatus(true, "Proxy setup failed", "Reload or choose another Wisp server in settings.");
    };
    var run = function () { return wispLive().then(fn).catch(report); };
    if (isReady) { run(); return; }
    if (failed) { report(new Error("Proxy initialization failed")); return; }
    showStatus(true);
    ready.then(run, report);
  }

  function searchTemplate() {
    try { return localStorage.getItem("gnSearch") || DEFAULT_SEARCH; } catch (e) { return DEFAULT_SEARCH; }
  }

  function toUrl(q) {
    q = q.trim();
    if (F && F.isViewSourceUrl(q)) {
      var vs = F.canonicalViewSource(q);
      if (vs) return vs;
    }
    try { return new URL(q).toString(); } catch (e) {}
    if (/^[^\s.]+\.[^\s]+$/.test(q)) {
      try {
        var u = new URL("https://" + q);
        if (u.hostname.includes(".")) return u.toString();
      } catch (e) {}
    }
    return searchTemplate().replace("%s", encodeURIComponent(q));
  }

  var elTabs = document.getElementById("sj-tabs");
  var elViews = document.getElementById("sj-views");
  var elAddr = document.getElementById("sj-addrinput");
  var addBtn = document.getElementById("sj-newtab");
  var tabs = [], activeId = null, seq = 0;

  function activeTab() {
    return tabs.find(function (x) { return x.id === activeId; }) || null;
  }

  var inspector = F && F.createInspector
    ? F.createInspector({
        getFrame: function () {
          var t = activeTab();
          return t ? t.iframe : null;
        },
        getUrl: function () {
          var t = activeTab();
          return t ? t.url : "";
        },
        navigate: function (url) { navigate(url); },
        openTab: function (url) { newTab(url); },
        resolveLinkUrl: function (url) {
          try {
            var prefix = location.origin + "/net/";
            var abs = url;
            if (abs.indexOf("/net/") === 0) abs = location.origin + abs;
            if (abs.indexOf(prefix) === 0 && scramjet && typeof scramjet.decodeUrl === "function") {
              var decoded = scramjet.decodeUrl(abs);
              if (decoded && typeof decoded === "string") return decoded;
            }
          } catch (e) {}
          return url;
        },
        viewSource: toggleViewSource,
        button: document.getElementById("sj-inspect"),
      })
    : null;

  if (bookmarks && bookmarks.attach) {
    bookmarks.attach({
      getUrl: function () {
        var t = activeTab();
        return t && !t.isNew ? t.url : "";
      },
      getTitle: function () {
        var t = activeTab();
        return t ? t.title || "" : "";
      },
      navigate: function (url) { navigate(url); },
      openTab: function (url) { newTab(url); },
    });
  }

  function syncBookmarks() {
    if (!bookmarks || !bookmarks.refresh) return;
    try { bookmarks.refresh(); } catch (e) {}
  }

  function goHome() { location.href = "/index.html"; }

  function withActive(fn) {
    var t = activeTab();
    if (t) fn(t);
  }

  function loadViewSource(tab, rawUrl) {
    if (!F) {
      tab.frame.go(rawUrl);
      return;
    }
    var canonical = F.canonicalViewSource(rawUrl) || rawUrl;
    var target = F.viewSourceTarget(canonical);
    tab.isNew = false;
    tab.url = canonical;
    if (tab.id === activeId) {
      elAddr.value = canonical;
      syncBookmarks();
    }
    recordHistory(tab, canonical);
    if (!target || !F.isValidHttpUrl(target)) {
      tab.iframe.srcdoc = F.renderSourceDocument({
        url: target || "",
        displayUrl: canonical,
        error: "Unsupported view-source URL.",
      });
      updateMeta(tab);
      if (tab.id === activeId) showStatus(false);
      return;
    }
    if (tab.id === activeId) showStatus(true, "viewing source…", target);
    var encoded = null;
    try { encoded = scramjet.encodeUrl(target); } catch (e) {}
    if (!encoded) {
      tab.iframe.srcdoc = F.renderSourceDocument({
        url: target,
        displayUrl: canonical,
        error: "Could not encode the page URL.",
      });
      updateMeta(tab);
      if (tab.id === activeId) showStatus(false);
      return;
    }
    fetch(encoded, { credentials: "omit" }).then(function (res) {
      if (tab.url !== canonical) return;
      var ct = res.headers.get("content-type") || "";
      return res.arrayBuffer().then(function (buf) {
        if (tab.url !== canonical) return;
        if (res.status === 500 && buf.byteLength === 0) {
          tab.iframe.srcdoc = F.renderSourceDocument({
            url: target,
            displayUrl: canonical,
            error: "Unable to load page source (HTTP 500).",
          });
        } else {
          tab.iframe.srcdoc = F.renderSourceDocument({
            url: target,
            displayUrl: canonical,
            text: F.decodeText(buf, ct),
            contentType: ct,
            status: res.status,
          });
        }
        updateMeta(tab);
        if (tab.id === activeId) showStatus(false);
      });
    }).catch(function (err) {
      if (tab.url !== canonical) return;
      tab.iframe.srcdoc = F.renderSourceDocument({
        url: target,
        displayUrl: canonical,
        error: String((err && err.message) || err),
      });
      updateMeta(tab);
      if (tab.id === activeId) showStatus(false);
    });
  }

  function loadTab(tab, url) {
    if (F && F.isViewSourceUrl(url)) {
      loadViewSource(tab, url);
      return;
    }
    // srcdoc takes precedence over src, so clear any source viewer before
    // asking the Scramjet frame to navigate normally.
    if (tab.iframe.hasAttribute("srcdoc")) tab.iframe.removeAttribute("srcdoc");
    tab.frame.go(url);
  }

  function navigateTab(tab, url) {
    whenReady(function () { loadTab(tab, url); });
  }

  function reloadTab(tab) {
    if (!tab) return;
    if (F && F.isViewSourceUrl(tab.url)) {
      whenReady(function () { loadViewSource(tab, tab.url); });
    } else {
      whenReady(function () { tab.frame.reload(); });
    }
  }

  function toggleViewSource() {
    if (!F) return;
    var t = activeTab();
    if (!t || !t.url) return;
    if (F.isViewSourceUrl(t.url)) {
      var target = F.viewSourceTarget(t.url);
      if (target && F.isValidHttpUrl(target)) navigate(toUrl(target));
      return;
    }
    if (/^https?:/i.test(t.url)) navigate(toUrl("view-source:" + t.url));
  }

  function onMessage(e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (d && d.__csf === 1) {
      if (d.type === "navigate" && d.url) {
        var vsTarget = toUrl(d.url);
        if (/^https?:/i.test(vsTarget) || (F && F.isViewSourceUrl(vsTarget))) {
          var vsTab = tabs.find(function (x) { return x.iframe.contentWindow === e.source; }) || activeTab();
          if (vsTab) activateTab(vsTab.id);
          navigate(vsTarget);
        }
      }
      return;
    }
    if (!d || d.type !== "sj:navigate" || !d.value) return;
    var url = toUrl(d.value);
    var t = tabs.find(function (x) { return x.iframe.contentWindow === e.source; });
    if (t) {
      activateTab(t.id);
      t.isNew = false;
      t.tried = null;
      t.url = url;
      elAddr.value = url;
      navigateTab(t, url);
    } else {
      navigate(url);
    }
  }

  function newTab(url) {
    var id = ++seq;
    var isNew = !url || url === NEWTAB || url === "about:blank";
    var frame = scramjet.createFrame();
    var iframe = frame.frame;
    elViews.appendChild(iframe);
    if (inspector) inspector.bindFrame(iframe);

    var tabEl = document.createElement("div");
    tabEl.className = "sj-tab";
    var favicon = document.createElement("img");
    favicon.alt = "";
    favicon.style.display = "none";
    var titleEl = document.createElement("span");
    titleEl.className = "sj-t";
    titleEl.textContent = "New Tab";
    var xEl = document.createElement("span");
    xEl.className = "sj-x";
    xEl.textContent = "✕";
    tabEl.append(favicon, titleEl, xEl);
    elTabs.insertBefore(tabEl, addBtn);

    var tab = { id: id, frame: frame, iframe: iframe, tabEl: tabEl, favicon: favicon, titleEl: titleEl, url: isNew ? "" : url, isNew: isNew, history: [], hpos: -1, navigatingHistory: false };
    tabs.push(tab);

    tabEl.addEventListener("click", function (e) {
      if (e.target === xEl) return;
      activateTab(id);
    });
    xEl.addEventListener("click", function (e) {
      e.stopPropagation();
      closeTab(id);
    });

    frame.addEventListener("urlchange", function (ev) {
      if (ev && ev.url) {
        tab.isNew = false;
        tab.url = ev.url;
        if (id === activeId) elAddr.value = ev.url;
        recordHistory(tab, ev.url);
      }
      updateMeta(tab);
    });
    iframe.addEventListener("load", function () {
      updateMeta(tab);
      try { tab.iframe.contentDocument.addEventListener("keydown", onPanicKey); } catch (e) {}
      maybeFallback(tab);
    });

    activateTab(id);
    if (isNew) iframe.src = NEWTAB;
    else navigateTab(tab, url);
    return tab;
  }

  function activateTab(id) {
    activeId = id;
    tabs.forEach(function (t) {
      var on = t.id === id;
      t.iframe.classList.toggle("active", on);
      t.tabEl.classList.toggle("active", on);
    });
    var t = activeTab();
    if (t) elAddr.value = t.isNew ? "" : t.url;
    if (inspector) inspector.activateFrame(t ? t.iframe : null);
    syncBookmarks();
  }

  function closeTab(id) {
    var i = tabs.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var t = tabs.splice(i, 1)[0];
    t.iframe.remove();
    t.tabEl.remove();
    if (!tabs.length) {
      if (inspector) inspector.activateFrame(null);
      goHome();
      return;
    }
    if (activeId === id) activateTab(tabs[Math.max(0, i - 1)].id);
  }

  function navigate(url) {
    var t = activeTab();
    if (!t) { newTab(url); return; }
    t.isNew = false;
    t.tried = null;
    t.url = url;
    elAddr.value = url;
    syncBookmarks();
    navigateTab(t, url);
  }

  // scramjet serves its "Uh oh" error page on our own origin, so we can read the
  // iframe and tell a proxy failure (dead wisp server) from a real page.
  function isErrorPage(iframe) {
    try {
      var doc = iframe.contentDocument;
      return !!(doc && doc.getElementById("errorTitle"));
    } catch (e) { return false; }
  }

  // every server the fallback may walk: the reliable ones first, then the whole
  // settings list (main.js wispServers), deduped and slash-normalized.
  function serverList() {
    var out = [];
    function add(u) {
      u = (u || "").trim();
      if (!u) return;
      if (!/\/$/.test(u)) u += "/";
      if (out.indexOf(u) === -1) out.push(u);
    }
    WISP_FALLBACKS.forEach(add);
    try {
      if (typeof wispServers !== "undefined" && wispServers.length) {
        wispServers.forEach(function (s) { add(s.url); });
      }
    } catch (e) {}
    return out;
  }

  // Retry failed document loads with the alternate transport before moving to
  // another server. Subresource/ad failures do not switch the shared transport.
  var switchingTransport = false;

  async function maybeFallback(tab) {
    // A background tab must not replace the shared transport used by the active tab.
    if (tab.isNew || !tab.url || tab.id !== activeId || switchingTransport) return;
    if (!isErrorPage(tab.iframe)) {
      if (tab.tried && tab.tried.length && currentServer) {
        console.log("[proxy] page loaded via " + serverLabel(currentServer) +
          " (" + (currentTransport === EPOXY_TRANSPORT ? "Epoxy" : "libcurl") + ")");
      }
      tab.tried = null;
      if (currentServer) { try { sessionStorage.setItem("gnWispActive", currentServer); } catch (e) {} }
      showStatus(false);
      return;
    }
    var url = tab.url;
    var initialServer = wispUrl().trim().replace(/\/?$/, "/");
    var list = [initialServer].concat(serverList()).filter(function (u, i, all) {
      return all.indexOf(u) === i;
    });
    var transports = currentTransport === EPOXY_TRANSPORT
      ? [EPOXY_TRANSPORT, TRANSPORT] : [TRANSPORT, EPOXY_TRANSPORT];
    var key = function (server, transport) { return transport + "|" + server; };
    if (!tab.tried) tab.tried = [];
    var failedKey = key(initialServer, currentTransport);
    if (tab.tried.indexOf(failedKey) === -1) tab.tried.push(failedKey);
    switchingTransport = true;
    try {
      for (var i = 0; i < list.length; i++) {
        for (var j = 0; j < transports.length; j++) {
          if (tab.id !== activeId || tabs.indexOf(tab) === -1 || tab.url !== url) return;
          var candidate = key(list[i], transports[j]);
          if (tab.tried.indexOf(candidate) !== -1) continue;
          tab.tried.push(candidate);
          var label = transports[j] === EPOXY_TRANSPORT ? "Epoxy" : "libcurl";
          showStatus(true, SWITCHING_MSG, serverLabel(list[i]) + " · " + label);
          console.log("[proxy] retrying " + serverLabel(list[i]) + " via " + label);
          try { sessionStorage.removeItem("gnWispActive"); } catch (e) {}
          try {
            await useWisp(list[i], transports[j]);
          } catch (error) {
            console.warn("[proxy] transport setup failed:", error);
            freshConn();
            continue;
          }
          if (tab.id === activeId && tabs.indexOf(tab) !== -1 && tab.url === url) loadTab(tab, url);
          return;
        }
      }
      console.warn("[proxy] no remaining server/transport combinations for " + url);
      showStatus(true, "Unable to load this page", "Choose another Wisp server in settings or try another site.");
    } catch (error) {
      console.error("[proxy] fallback failed:", error);
      showStatus(true, "Proxy retry failed", error.message);
    } finally {
      switchingTransport = false;
    }
  }

  // per-tab history so back/forward walk the proxied site, not the joint
  // session history (which could otherwise navigate this page instead).
  function recordHistory(tab, url) {
    if (tab.navigatingHistory) { tab.navigatingHistory = false; return; }
    if (tab.history[tab.hpos] === url) return;
    tab.history = tab.history.slice(0, tab.hpos + 1);
    tab.history.push(url);
    tab.hpos = tab.history.length - 1;
  }

  function back() {
    withActive(function (t) {
      if (t.hpos <= 0) return;
      t.hpos--;
      t.navigatingHistory = true;
      t.isNew = false;
      t.url = t.history[t.hpos];
      elAddr.value = t.url;
      navigateTab(t, t.url);
      syncBookmarks();
    });
  }

  function forward() {
    withActive(function (t) {
      if (t.hpos >= t.history.length - 1) return;
      t.hpos++;
      t.navigatingHistory = true;
      t.isNew = false;
      t.url = t.history[t.hpos];
      elAddr.value = t.url;
      navigateTab(t, t.url);
      syncBookmarks();
    });
  }

  function updateMeta(tab) {
    var title = "", icon = "", host = "";
    try { host = new URL(tab.url).hostname; } catch (e) {}
    try {
      var doc = tab.iframe.contentDocument;
      if (doc) {
        title = doc.title || "";
        var link = doc.querySelector("link[rel~='icon'],link[rel='shortcut icon']");
        if (link && link.href) icon = link.href;
      }
    } catch (e) {}
    if (!title) title = tab.isNew ? "New Tab" : host || "New Tab";
    if (!icon && host && !tab.isNew)
      icon = "https://www.google.com/s2/favicons?sz=32&domain=" + host;

    tab.title = title;
    tab.titleEl.textContent = title;
    tab.tabEl.title = title;
    if (icon) {
      tab.favicon.src = icon;
      tab.favicon.style.display = "";
    } else {
      tab.favicon.style.display = "none";
    }
    syncBookmarks();
  }

  document.getElementById("sj-back").addEventListener("click", back);
  document.getElementById("sj-fwd").addEventListener("click", forward);
  document.getElementById("sj-reload").addEventListener("click", function () {
    withActive(function (t) { reloadTab(t); });
  });
  document.getElementById("sj-home").addEventListener("click", goHome);
  addBtn.addEventListener("click", function () { newTab(NEWTAB); });
  // handle our privacy-shielded Enter via CustomEvent (and keep the browser
  // submit disabled). The extension's capture listener is blocked by
  // window-capture in privacyshield.js.
  document.getElementById("sj-addr").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = elAddr.value.trim();
    if (v) navigate(toUrl(v));
  });
  if (elAddr) {
    elAddr.addEventListener("citasune:submit", function (e) {
      var v = (e.detail && e.detail.value) != null ? e.detail.value : elAddr.value;
      v = String(v).trim();
      if (v) { elAddr.value = v; navigate(toUrl(v)); }
    }, true);
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.activeElement !== elAddr && !document.querySelector("dialog[open], #sj-transport-menu:not([hidden])")) goHome();
  });
  window.addEventListener("message", onMessage);

  // main.js calls this when the wisp server is changed in settings, so the new
  // one takes effect without a reload.
  window.__getProxyTransport = function () {
    return currentTransport === EPOXY_TRANSPORT ? "epoxy" : "libcurl";
  };

  window.__setProxyTransport = async function (value) {
    if (switchingTransport) throw new Error("A transport retry is in progress. Please try again shortly.");
    switchingTransport = true;
    try {
      await sjReady;
      await wispReady.catch(function () {});
      await useWisp(wispUrl(), value === "epoxy" ? EPOXY_TRANSPORT : TRANSPORT);
      tabs.forEach(function (tab) { tab.tried = null; });
      settle(true);
      withActive(function (tab) { if (!tab.isNew && tab.url) loadTab(tab, tab.url); });
    } finally {
      switchingTransport = false;
    }
  };

  window.__setProxyWisp = async function (url) {
    if (switchingTransport) throw new Error("A transport retry is in progress. Please try again shortly.");
    switchingTransport = true;
    try {
      await sjReady;
      await wispReady.catch(function () {});
      await useWisp(url, currentTransport);
      tabs.forEach(function (tab) { tab.tried = null; });
      settle(true);
      withActive(function (tab) { if (!tab.isNew && tab.url) loadTab(tab, tab.url); });
    } finally {
      switchingTransport = false;
    }
  };
  window.__setWisp = function (url) {
    return window.__setProxyWisp(url).catch(function (error) {
      console.warn("[proxy] Wisp selection failed:", error);
      return false;
    });
  };

  // teardown recovery isn't always announced — a SharedWorker restart can be
  // silent, or the refreshPort broadcast can be missed, and the sw then relays a
  // fresh empty worker to itself. so poll: if the transport has gone missing (or
  // the port died), wispLive() puts it back within a couple seconds, inside the
  // service worker's retry window, so an in-page click survives a teardown.
  setInterval(function () {
    if (!switchingTransport) wispLive().catch(function (error) {
      console.warn("[proxy] transport recovery failed:", error);
    });
  }, 2000);

  // the chrome and the local new tab page don't need the tunnel, so they go up
  // immediately; only the navigation itself waits.
  var q = null;
  try { q = sessionStorage.getItem("gnProxyQuery"); } catch (e) {}
  if (!q) {
    try {
      q = new URLSearchParams(location.search).get("q");
      if (q) history.replaceState({}, "", location.pathname);
    } catch (e) {}
  } else {
    try { sessionStorage.removeItem("gnProxyQuery"); } catch (e) {}
  }
  newTab(q ? toUrl(q) : NEWTAB);
})();
