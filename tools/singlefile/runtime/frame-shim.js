// Injected into every Citasune page that the single-file shell renders.
// Runs inside the page iframe and bridges navigation, file reads and the
// proxy back to the shell over postMessage.
(function () {
  "use strict";

  var cfg = window.__SF_CFG || {};
  var VIRT = String(cfg.virt || "https://citasune.invalid").replace(/\/$/, "");
  var ORIGIN = VIRT;
  var parentWin = window.parent;
  var seq = 0;
  var pending = Object.create(null);
  var blobCache = Object.create(null);

  function post(type, data, transfer) {
    var msg = { __sf: 1, type: type };
    if (data) for (var k in data) msg[k] = data[k];
    try {
      parentWin.postMessage(msg, "*", transfer || []);
    } catch (e) {}
  }

  function call(type, data, transfer) {
    return new Promise(function (resolve, reject) {
      var id = ++seq;
      pending[id] = { resolve: resolve, reject: reject };
      var msg = { __sf: 1, type: type, id: id };
      if (data) for (var k in data) msg[k] = data[k];
      try {
        parentWin.postMessage(msg, "*", transfer || []);
      } catch (e) {
        delete pending[id];
        reject(e);
        return;
      }
      setTimeout(function () {
        if (pending[id]) {
          delete pending[id];
          reject(new Error("single-file bridge timed out"));
        }
      }, 60000);
    });
  }

  window.addEventListener("message", function (event) {
    var d = event.data;
    if (!d || d.__sf !== 1 || d.type !== "sf:reply") return;
    var p = pending[d.id];
    if (!p) return;
    delete pending[d.id];
    if (d.error) p.reject(new Error(d.error));
    else p.resolve(d.result);
  });

  function absolute(url) {
    try {
      return new URL(String(url), VIRT + "/").href;
    } catch (e) {
      return String(url);
    }
  }

  function sitePath(url) {
    try {
      var u = new URL(String(url), VIRT + "/");
      if (u.origin !== ORIGIN) return null;
      return (u.pathname || "/") + (u.search || "") + (u.hash || "");
    } catch (e) {
      return null;
    }
  }

  function navTo(url) {
    var abs = absolute(url);
    var p = sitePath(abs);
    if (p !== null) post("sf:nav", { path: p });
    else post("sf:proxy", { url: abs });
  }

  function navReplace(url) {
    navTo(url);
  }

  function query(name) {
    return cfg.query && Object.prototype.hasOwnProperty.call(cfg.query, name)
      ? cfg.query[name]
      : null;
  }

  function href() {
    return cfg.href || VIRT + "/";
  }

  function fileCall(path) {
    return call("sf:file", { path: path });
  }

  function assetUrl(path) {
    path = sitePath(path) || path;
    if (blobCache[path]) return Promise.resolve(blobCache[path]);
    return fileCall(path).then(function (res) {
      if (!res || !res.body) return null;
      var url = URL.createObjectURL(new Blob([res.body], { type: res.type || "application/octet-stream" }));
      blobCache[path] = url;
      return url;
    });
  }

  // ---- intercept local URLs before the browser fetches them ---------------
  // Parsed markup is rewritten at build time, but site code also assigns local
  // paths at runtime (`img.src = siteURL(...)`). Those assignments must become
  // blob URLs before the network layer sees them.
  var nativeSetAttribute = Element.prototype.setAttribute;

  function localize(el, attr, value, apply) {
    if (el && el.tagName === "SCRIPT" && attr === "src") return false;
    var p = sitePath(value);
    if (p === null) return false;
    assetUrl(p).then(function (url) {
      if (url) apply(url);
    }, function () {});
    return true;
  }

  Element.prototype.setAttribute = function (name, value) {
    var lower = String(name).toLowerCase();
    if (lower === "src" || lower === "poster" || (lower === "href" && this.tagName === "LINK")) {
      var el = this;
      if (localize(el, lower, value, function (url) {
        nativeSetAttribute.call(el, name, url);
      })) {
        return;
      }
    }
    return nativeSetAttribute.call(this, name, value);
  };

  function hookProperty(proto, prop) {
    if (!proto) return;
    var desc = Object.getOwnPropertyDescriptor(proto, prop);
    if (!desc || typeof desc.set !== "function" || !desc.configurable) return;
    Object.defineProperty(proto, prop, {
      configurable: true,
      enumerable: desc.enumerable,
      get: desc.get,
      set: function (value) {
        var el = this;
        if (localize(el, prop, value, function (url) {
          desc.set.call(el, url);
        })) {
          return;
        }
        return desc.set.call(this, value);
      },
    });
  }

  if (window.HTMLImageElement) hookProperty(HTMLImageElement.prototype, "src");
  if (window.HTMLMediaElement) hookProperty(HTMLMediaElement.prototype, "src");
  if (window.HTMLSourceElement) hookProperty(HTMLSourceElement.prototype, "src");
  if (window.HTMLIFrameElement) hookProperty(HTMLIFrameElement.prototype, "src");
  if (window.HTMLEmbedElement) hookProperty(HTMLEmbedElement.prototype, "src");
  if (window.HTMLTrackElement) hookProperty(HTMLTrackElement.prototype, "src");
  if (window.HTMLVideoElement) hookProperty(HTMLVideoElement.prototype, "poster");
  if (window.HTMLLinkElement) hookProperty(HTMLLinkElement.prototype, "href");

  // ---- network shim -------------------------------------------------------
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input && input.url;
    var p = sitePath(url);
    if (p === null) return nativeFetch ? nativeFetch(input, init) : Promise.reject(new Error("fetch unavailable"));
    var method = (init && init.method) || (input && input.method) || "GET";
    return fileCall(p).then(function (res) {
      if (!res || res.status === 404) {
        return new Response("Not found: " + p, { status: 404, statusText: "Not Found" });
      }
      return new Response(res.body, {
        status: res.status || 200,
        statusText: res.statusText || "OK",
        headers: res.headers || { "content-type": res.type || "application/octet-stream" },
      });
    });
  };

  // ---- runtime images / media --------------------------------------------
  function fixAttr(el, attr) {
    if (!el.hasAttribute || !el.hasAttribute(attr)) return;
    if (el.tagName === "SCRIPT" && attr === "src") return;
    var p = sitePath(el.getAttribute(attr));
    if (p === null) return;
    assetUrl(p).then(function (url) {
      if (url && el.getAttribute(attr) !== url) el.setAttribute(attr, url);
    });
  }

  function fixElement(el) {
    if (!el || el.nodeType !== 1) return;
    fixAttr(el, "src");
    fixAttr(el, "poster");
    if (el.tagName === "OBJECT") fixAttr(el, "data");
    if (el.tagName === "LINK" && el.hasAttribute("href") && /icon/i.test(el.rel || "")) {
      var ip = sitePath(el.getAttribute("href"));
      if (ip !== null) {
        assetUrl(ip).then(function (url) {
          if (url && el.getAttribute("href") !== url) el.setAttribute("href", url);
        });
      }
    }
  }

  function scan(root) {
    fixElement(root);
    if (!root.querySelectorAll) return;
    var all = root.querySelectorAll("[src],[poster],object[data],link[rel]");
    for (var i = 0; i < all.length; i++) fixElement(all[i]);
  }

  if (window.MutationObserver) {
    var observer = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === "attributes") fixElement(r.target);
        else for (var j = 0; j < r.addedNodes.length; j++) scan(r.addedNodes[j]);
      }
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "poster", "data", "href"],
    });
  }

  // ---- links --------------------------------------------------------------
  document.addEventListener(
    "click",
    function (event) {
      var el = event.target;
      while (el && el.nodeType === 1 && el.tagName !== "A") el = el.parentNode;
      if (!el || el.tagName !== "A") return;
      var raw = el.getAttribute("href");
      if (!raw || raw.charAt(0) === "#" || /^(?:mailto|tel|javascript):/i.test(raw)) return;
      var abs = absolute(raw);
      var p = sitePath(abs);
      if (p !== null) {
        event.preventDefault();
        navTo(p);
      } else if (/^https?:/i.test(abs) && el.target !== "_blank") {
        event.preventDefault();
        post("sf:external", { url: abs });
      }
    },
    true
  );

  window.__sf = {
    navTo: navTo,
    navReplace: navReplace,
    query: query,
    href: href,
    pathname: function () {
      return (cfg.path || "/");
    },
    baseURI: function () {
      return VIRT + "/";
    },
    siteURL: function (p) {
      return absolute(p);
    },
    fetchFile: fileCall,
    assetUrl: assetUrl,
    prepareGame: function (html) {
      return call("sf:gameprep", { html: String(html) });
    },
    proxyFetch: function (req) {
      return call("sf:proxyfetch", { req: req });
    },
    blobFor: function (path) {
      return call("sf:bloburl", { path: path });
    },
    openExternal: function (url) {
      post("sf:external", { url: absolute(url) });
    },
  };

  scan(document.documentElement);
  post("sf:ready", { title: document.title || "" });
})();
