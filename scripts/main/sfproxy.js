// Single-file proxy. Replaces scramjet + bare-mux + the service worker with an
// in-page proxy whose transport is libcurl.js (owned by the shell).
//
// Each tab is a srcdoc iframe. HTML is rewritten before it enters the frame:
// network-bearing attributes are parked in data-sf-* slots and the injected
// frame shim fetches them through the parent over postMessage.
(function () {
  "use strict";

  if (!window.__sf) return;

  var F = window.CSProxyFeatures;
  var views = document.getElementById("sj-views");
  var tabsEl = document.getElementById("sj-tabs");
  var addBtn = document.getElementById("sj-newtab");
  var addr = document.getElementById("sj-addrinput");
  var addrForm = document.getElementById("sj-addr");
  var statusEl = document.getElementById("sj-status");
  if (!views || !tabsEl) return;

  var DEFAULT_SEARCH = "https://duckduckgo.com/?q=%s";
  var bookmarks = window.CSBookmarks || null;
  var seq = 0;
  var tabs = [];
  var activeId = null;
  var jar = Object.create(null);

  function searchTemplate() {
    try {
      return localStorage.getItem("gnSearch") || DEFAULT_SEARCH;
    } catch (e) {
      return DEFAULT_SEARCH;
    }
  }

  function toUrl(q) {
    q = String(q || "").trim();
    if (!q) return "";
    if (F && F.isViewSourceUrl(q)) {
      var vs = F.canonicalViewSource(q);
      if (vs) return vs;
    }
    try {
      return new URL(q).href;
    } catch (e) {}
    if (/^[^\s.]+\.[^\s]+$/.test(q)) {
      try {
        var u = new URL("https://" + q);
        if (u.hostname.indexOf(".") >= 0) return u.href;
      } catch (e) {}
    }
    return searchTemplate().replace("%s", encodeURIComponent(q));
  }

  function hget(headers, name) {
    if (!headers) return "";
    var lower = name.toLowerCase();
    for (var k in headers) {
      if (k.toLowerCase() === lower) {
        var v = headers[k];
        return Array.isArray(v) ? v.join(", ") : String(v);
      }
    }
    return "";
  }

  function cookieHeader(url) {
    try {
      var host = new URL(url).hostname;
      var store = jar[host];
      if (!store) return "";
      return Object.keys(store)
        .map(function (k) {
          return k + "=" + store[k];
        })
        .join("; ");
    } catch (e) {
      return "";
    }
  }

  function storeCookies(url, headers) {
    if (!headers) return;
    var raw = headers["set-cookie"] || headers["Set-Cookie"];
    if (!raw) return;
    var host;
    try {
      host = new URL(url).hostname;
    } catch (e) {
      return;
    }
    var store = jar[host] || (jar[host] = Object.create(null));
    (Array.isArray(raw) ? raw : [raw]).forEach(function (line) {
      var first = String(line).split(";")[0];
      var i = first.indexOf("=");
      if (i > 0) store[first.slice(0, i).trim()] = first.slice(i + 1).trim();
    });
  }

  function request(url, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.headers) for (var k in opts.headers) headers[k] = opts.headers[k];
    var cookie = cookieHeader(url);
    if (cookie) headers.cookie = cookie;
    if (!hget(headers, "user-agent")) headers["user-agent"] = navigator.userAgent;
    return window.__sf
      .proxyFetch({
        url: url,
        method: opts.method || "GET",
        headers: headers,
        body: opts.body || null,
      })
      .then(function (res) {
        storeCookies(url, res.headers);
        return res;
      });
  }

  function follow(url, opts, depth) {
    depth = depth || 0;
    return request(url, opts).then(function (res) {
      if ([301, 302, 303, 307, 308].indexOf(res.status) >= 0 && depth < 8) {
        var loc = hget(res.headers, "location");
        if (loc) {
          var next = new URL(loc, url).href;
          var method = res.status === 303 ? "GET" : opts.method || "GET";
          var body = res.status === 303 ? null : opts.body;
          return follow(next, { method: method, headers: opts.headers, body: body }, depth + 1);
        }
      }
      return { res: res, url: url };
    });
  }

  function decode(res) {
    var ct = hget(res.headers, "content-type");
    var m = ct.match(/charset=([^;]+)/i);
    var enc = m ? m[1].trim().toLowerCase() : "utf-8";
    try {
      return new TextDecoder(enc).decode(new Uint8Array(res.body));
    } catch (e) {
      return new TextDecoder().decode(new Uint8Array(res.body));
    }
  }

  function decodeFilenameStar(value) {
    var m = String(value || "").trim().match(/^([^']*)'[^']*'(.*)$/);
    var charset = m ? m[1].toLowerCase() : "utf-8";
    var encoded = m ? m[2] : String(value || "").trim();
    var bytes = encoded.replace(/%([0-9a-f]{2})/gi, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    });
    try {
      var arr = new Uint8Array(bytes.length);
      for (var i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      return new TextDecoder(charset || "utf-8").decode(arr);
    } catch (e) {
      try {
        return decodeURIComponent(encoded);
      } catch (err) {
        return encoded;
      }
    }
  }

  function parseContentDisposition(value) {
    var out = { attachment: false, filename: "" };
    if (!value) return out;
    value = String(value);
    out.attachment = /^\s*attachment\b/i.test(value);
    var star = value.match(/(?:^|;)\s*filename\*\s*=\s*([^;]+)/i);
    if (star) out.filename = decodeFilenameStar(star[1]);
    if (!out.filename) {
      var plain = value.match(/(?:^|;)\s*filename\s*=\s*(?:"((?:\\.|[^"])*)"|([^;]+))/i);
      if (plain) {
        out.filename = plain[1] != null
          ? plain[1].replace(/\\(.)/g, "$1")
          : plain[2].trim();
      }
    }
    return out;
  }

  function filenameFromUrl(url) {
    try {
      var parts = new URL(url).pathname.split("/").filter(Boolean);
      return decodeURIComponent(parts[parts.length - 1] || "");
    } catch (e) {
      return "";
    }
  }

  function safeFilename(name, fallbackUrl) {
    if (!name && fallbackUrl) name = filenameFromUrl(fallbackUrl);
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
    a.download = safeFilename(filename);
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  function responseBlob(res) {
    var type = hget(res.headers, "content-type") || "application/octet-stream";
    return new Blob([res.body], { type: type });
  }

  function saveResponse(res, url, explicitName) {
    var disp = parseContentDisposition(hget(res.headers, "content-disposition"));
    var filename = safeFilename(explicitName || disp.filename, url);
    saveBlob(responseBlob(res), filename);
    return filename;
  }

  function setStatus(on, message, sub) {
    if (!statusEl) return;
    statusEl.textContent = "";
    if (on) {
      var m = document.createElement("div");
      m.textContent = message || "connecting…";
      statusEl.appendChild(m);
      if (sub) {
        var s = document.createElement("div");
        s.className = "sj-sub";
        s.textContent = sub;
        statusEl.appendChild(s);
      }
    }
    statusEl.classList.toggle("on", !!on);
  }

  function activeTab() {
    for (var i = 0; i < tabs.length; i++) if (tabs[i].id === activeId) return tabs[i];
    return null;
  }

  function tabForSource(source) {
    for (var i = 0; i < tabs.length; i++) {
      try {
        if (tabs[i].iframe.contentWindow === source) return tabs[i];
      } catch (e) {}
    }
    return null;
  }

  function setAddr(url) {
    if (addr && document.activeElement !== addr) addr.value = url || "";
    syncBookmarks();
  }

  function updateMeta(tab) {
    var title = tab.title || "New Tab";
    var icon = tab.icon || "";
    try {
      var doc = tab.iframe.contentDocument;
      if (doc) {
        if (doc.title) title = doc.title;
        var link = doc.querySelector("link[rel~='icon'],link[rel='shortcut icon']");
        if (link && link.href && link.href.indexOf("blob:") === 0) icon = link.href;
      }
    } catch (e) {}
    if (!title) {
      try {
        title = new URL(tab.url).hostname;
      } catch (e) {
        title = "New Tab";
      }
    }
    tab.title = title;
    tab.titleEl.textContent = title;
    tab.tabEl.title = title;
    if (icon) {
      tab.favicon.src = icon;
      tab.favicon.style.display = "";
    }
    syncBookmarks();
  }

  function recordHistory(tab, url) {
    if (tab.navigatingHistory) {
      tab.navigatingHistory = false;
      return;
    }
    if (tab.history[tab.hpos] === url) return;
    tab.history = tab.history.slice(0, tab.hpos + 1);
    tab.history.push(url);
    tab.hpos = tab.history.length - 1;
  }

  function createTab(url) {
    var id = ++seq;
    var iframe = document.createElement("iframe");
    iframe.title = "proxy tab";
    views.appendChild(iframe);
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
    tabsEl.insertBefore(tabEl, addBtn);

    var tab = {
      id: id,
      iframe: iframe,
      tabEl: tabEl,
      favicon: favicon,
      titleEl: titleEl,
      url: "",
      title: "New Tab",
      icon: "",
      history: [],
      hpos: -1,
      navigatingHistory: false,
    };
    tabs.push(tab);

    tabEl.addEventListener("click", function (e) {
      if (e.target === xEl) return;
      activate(id);
    });
    xEl.addEventListener("click", function (e) {
      e.stopPropagation();
      close(id);
    });
    iframe.addEventListener("load", function () {
      updateMeta(tab);
    });

    activate(id);
    if (url) navigate(url);
    else startPage(tab);
    return tab;
  }

  function activate(id) {
    activeId = id;
    tabs.forEach(function (t) {
      var on = t.id === id;
      t.iframe.classList.toggle("active", on);
      t.tabEl.classList.toggle("active", on);
    });
    var t = activeTab();
    setAddr(t ? t.url : "");
    if (inspector) inspector.activateFrame(t ? t.iframe : null);
  }

  function close(id) {
    var i = tabs.findIndex(function (t) {
      return t.id === id;
    });
    if (i < 0) return;
    var t = tabs.splice(i, 1)[0];
    t.iframe.remove();
    t.tabEl.remove();
    if (!tabs.length) {
      if (inspector) inspector.activateFrame(null);
      window.__sf.navTo("/index.html");
      return;
    }
    if (activeId === id) activate(tabs[Math.max(0, i - 1)].id);
  }

  // ---- start page ---------------------------------------------------------
  var START = [
    '<!doctype html><html><head><meta charset="utf-8">',
    '<style>html,body{height:100%;margin:0}body{background:#0b0c0d;color:#eee;font:14px system-ui,sans-serif;display:flex;align-items:center;justify-content:center}',
    "form{width:min(560px,86vw);text-align:center}h1{font-weight:600;letter-spacing:.04em;margin:0 0 1.1rem}",
    "input{width:100%;box-sizing:border-box;padding:13px 16px;border-radius:10px;border:1px solid #333;background:#111214;color:#eee;font:15px system-ui,sans-serif;outline:none}",
    "input:focus{border-color:#666}p{color:#8b9096;margin-top:.9rem;font-size:.82rem}</style></head><body>",
    '<form id="f"><h1>citasune proxy</h1><input id="q" autocomplete="off" spellcheck="false" placeholder="enter a url or search…"><p>libcurl transport · in-page proxy · no service worker</p></form>',
    "<script>document.getElementById('f').addEventListener('submit',function(e){e.preventDefault();var v=document.getElementById('q').value.trim();if(v)parent.postMessage({__pf:1,type:'pf:start',value:v},'*')});document.getElementById('q').focus();</script>",
    "</body></html>",
  ].join("");

  function startPage(tab) {
    tab.url = "";
    tab.title = "New Tab";
    tab.titleEl.textContent = "New Tab";
    setAddr("");
    tab.iframe.srcdoc = START;
  }

  // ---- HTML rewriting -----------------------------------------------------
  function rewriteCss(css, base, assets) {
    return String(css || "").replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (whole, quote, ref) {
      if (!ref || /^(?:data|blob):/i.test(ref) || ref.charAt(0) === "#") return whole;
      var abs;
      try {
        abs = new URL(ref, base).href;
      } catch (e) {
        return whole;
      }
      if (!/^https?:/i.test(abs)) return whole;
      var index = assets.length;
      assets.push(abs);
      return "url(__SFASSET" + index + "__)";
    });
  }

  function rewriteDoc(html, baseUrl) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var assets = [];
    var scripts = [];
    var styles = [];

    doc.querySelectorAll('meta[http-equiv="Content-Security-Policy" i]').forEach(function (m) {
      m.remove();
    });
    doc.querySelectorAll("base").forEach(function (b) {
      b.remove();
    });

    doc.querySelectorAll("script").forEach(function (s) {
      var type = (s.getAttribute("type") || "").toLowerCase();
      var src = s.getAttribute("src");
      if (type && type !== "module" && type !== "text/javascript" && type !== "application/javascript") {
        return; // import maps, json data blocks, templates
      }
      if (src) {
        try {
          scripts.push({ src: new URL(src, baseUrl).href, module: type === "module" });
        } catch (e) {}
      } else if (s.textContent) {
        scripts.push({ text: s.textContent, module: type === "module" });
      }
      s.remove();
    });

    doc.querySelectorAll('link[rel~="stylesheet"][href]').forEach(function (l) {
      try {
        styles.push(new URL(l.getAttribute("href"), baseUrl).href);
      } catch (e) {}
      l.remove();
    });

    var assetTags = "img,source,video,audio,track,input,embed,object,iframe";
    doc.querySelectorAll(assetTags).forEach(function (el) {
      ["src", "poster", "data"].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (!value) return;
        var abs;
        try {
          abs = new URL(value, baseUrl).href;
        } catch (e) {
          return;
        }
        if (!/^https?:/i.test(abs)) return;
        el.setAttribute("data-sf-asset", String(assets.length));
        assets.push(abs);
        el.removeAttribute(attr);
      });
      el.removeAttribute("srcset");
    });

    doc.querySelectorAll("a[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(?:mailto|tel|javascript):/i.test(href)) return;
      try {
        var abs = new URL(href, baseUrl).href;
        if (F && F.isViewSourceUrl(abs)) {
          var canonical = F.canonicalViewSource(abs);
          if (!canonical) return;
          a.setAttribute("data-sf-href", canonical);
          a.setAttribute("href", "#");
          return;
        }
        if (!/^https?:/i.test(abs)) return; // keep blob:/data: downloads native
        a.setAttribute("data-sf-href", abs);
        a.setAttribute("href", "#");
      } catch (e) {}
    });

    doc.querySelectorAll("form").forEach(function (f) {
      var action = f.getAttribute("action") || baseUrl;
      try {
        f.setAttribute("data-sf-action", new URL(action, baseUrl).href);
        f.setAttribute("data-sf-method", (f.getAttribute("method") || "GET").toUpperCase());
        f.removeAttribute("action");
      } catch (e) {}
    });

    doc.querySelectorAll("style").forEach(function (s) {
      s.textContent = rewriteCss(s.textContent, baseUrl, assets);
    });
    doc.querySelectorAll("[style]").forEach(function (el) {
      el.setAttribute("style", rewriteCss(el.getAttribute("style"), baseUrl, assets));
    });
    doc.querySelectorAll('link[rel~="icon"][href]').forEach(function (l) {
      var abs;
      try {
        abs = new URL(l.getAttribute("href"), baseUrl).href;
      } catch (e) {
        return;
      }
      if (!/^https?:/i.test(abs)) return;
      l.setAttribute("data-sf-asset", String(assets.length));
      assets.push(abs);
      l.removeAttribute("href");
    });

    var cfg = { base: baseUrl, assets: assets, scripts: scripts, styles: styles };
    var shim = document.createElement("script");
    shim.textContent = "window.__SF_PROXY_CFG=" + JSON.stringify(cfg).replace(/</g, "\\u003c") + ";\n" + PROXY_FRAME_SHIM;
    var head = doc.head || doc.documentElement;
    var baseTag = doc.createElement("base");
    baseTag.setAttribute("href", baseUrl);
    head.insertBefore(baseTag, head.firstChild);
    head.appendChild(shim);

    return "<!doctype html>\n" + doc.documentElement.outerHTML;
  }

  // ---- proxied frame shim -------------------------------------------------
  var PROXY_FRAME_SHIM = [
    "(function(){",
    '"use strict";',
    "var cfg=window.__SF_PROXY_CFG||{assets:[],scripts:[],styles:[]};",
    "var seq=0,pending={};",
    "function call(type,data){return new Promise(function(res,rej){var id=++seq;pending[id]={res:res,rej:rej};var m={__pf:1,type:type,id:id};if(data)for(var k in data)m[k]=data[k];parent.postMessage(m,'*');setTimeout(function(){if(pending[id]){delete pending[id];rej(new Error('proxy bridge timeout'))}},60000)})}",
    "window.addEventListener('message',function(e){var d=e.data;if(!d||d.__pf!==1||d.type!=='pf:reply')return;var p=pending[d.id];if(!p)return;delete pending[d.id];if(d.error)p.rej(new Error(d.error));else p.res(d.result)});",
    "var nativeFetch=window.fetch?window.fetch.bind(window):null;",
    "var blobCache={};",
    "function assetBlob(url){if(blobCache[url])return Promise.resolve(blobCache[url]);return call('pf:asset',{url:url}).then(function(r){var b=new Blob([r.body],{type:r.type||'application/octet-stream'});var u=URL.createObjectURL(b);blobCache[url]=u;return u})}",
    "function bodyBytes(body){if(body==null)return Promise.resolve([null,null]);try{var req=new Request('',{method:'POST',body:body,duplex:'half'});var ct=req.headers.get('content-type');return req.arrayBuffer().then(function(b){return [new Uint8Array(b),ct]})}catch(e){return Promise.resolve([null,null])}}",
    "window.fetch=function(input,init){var url=typeof input==='string'?input:(input&&input.url);var abs;try{abs=new URL(url,document.baseURI).href}catch(e){return nativeFetch(input,init)};if(!/^https?:/i.test(abs))return nativeFetch(input,init);init=init||{};var method=(init.method||(input&&input.method)||'GET').toUpperCase();var headers={};try{new Headers(init.headers||(input&&input.headers)||{}).forEach(function(v,k){headers[k]=v})}catch(e){}return bodyBytes(init.body).then(function(pair){return call('pf:fetch',{url:abs,method:method,headers:headers,body:pair[0],contentType:pair[1]})}).then(function(r){return new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers})})};",
    "var NativeXHR=window.XMLHttpRequest;",
    "function SFXHR(){var self=this;this.readyState=0;this.status=0;this.statusText='';this.response='';this.responseText='';this.responseType='';this.onload=null;this.onerror=null;this.onreadystatechange=null;this._h={};this.open=function(m,u){self._m=m;self._u=u};this.setRequestHeader=function(k,v){self._h[k]=v};this.getResponseHeader=function(k){return self._rh?(self._rh[String(k).toLowerCase()]||null):null};this.getAllResponseHeaders=function(){var s='';if(self._rh)for(var k in self._rh)s+=k+': '+self._rh[k]+'\\r\\n';return s};this.send=function(body){var abs;try{abs=new URL(self._u,document.baseURI).href}catch(e){abs=self._u}if(!/^https?:/i.test(abs)){var x=new NativeXHR();x.open(self._m,self._u,true);for(var h in self._h)x.setRequestHeader(h,self._h[h]);x.onload=function(){self.status=x.status;self.statusText=x.statusText;self.response=x.response;self.responseText=x.responseText;self.readyState=4;self.onreadystatechange&&self.onreadystatechange();self.onload&&self.onload()};x.onerror=function(e){self.onerror&&self.onerror(e)};x.send(body);return}bodyBytes(body).then(function(pair){return call('pf:fetch',{url:abs,method:(self._m||'GET').toUpperCase(),headers:self._h,body:pair[0],contentType:pair[1]})}).then(function(r){self.status=r.status;self.statusText=r.statusText;self._rh={};for(var k in r.headers)self._rh[k.toLowerCase()]=r.headers[k];return r.body}).then(function(b){if(self.responseType==='arraybuffer')self.response=b;else if(self.responseType==='blob')self.response=new Blob([b]);else{self.responseText=new TextDecoder().decode(new Uint8Array(b));self.response=self.responseText}self.readyState=4;self.onreadystatechange&&self.onreadystatechange();self.onload&&self.onload()}).catch(function(e){self.status=0;self.onerror&&self.onerror(e)})}}",
    "window.XMLHttpRequest=SFXHR;",
    "document.addEventListener('click',function(e){var el=e.target;while(el&&el.nodeType===1&&el.tagName!=='A')el=el.parentNode;if(!el||el.tagName!=='A')return;var href=el.getAttribute('data-sf-href')||el.getAttribute('href');if(!href||href.charAt(0)==='#')return;var abs;try{abs=new URL(href,document.baseURI).href}catch(x){return}if(!/^https?:/i.test(abs)&&!/^view-source:/i.test(abs))return;e.preventDefault();if(el.hasAttribute('download')){parent.postMessage({__pf:1,type:'pf:download',url:abs,filename:el.getAttribute('download')||''},'*');return}if(el.target==='_blank')parent.postMessage({__pf:1,type:'pf:open',url:abs},'*');else parent.postMessage({__pf:1,type:'pf:nav',url:abs},'*')},true);",
    "document.addEventListener('submit',function(e){var f=e.target;if(!f||f.tagName!=='FORM')return;var action=f.getAttribute('data-sf-action')||document.baseURI;var method=(f.getAttribute('data-sf-method')||'GET').toUpperCase();e.preventDefault();var fd=new FormData(f);if(method==='GET'){var u=new URL(action);fd.forEach(function(v,k){u.searchParams.append(k,v)});parent.postMessage({__pf:1,type:'pf:nav',url:u.href},'*');return}var req=new Request('',{method:'POST',body:fd,duplex:'half'});var ct=req.headers.get('content-type');req.arrayBuffer().then(function(b){parent.postMessage({__pf:1,type:'pf:form',url:action,method:method,body:b,contentType:ct},'*',[b])})},true);",
    "var nativeOpen=window.open;window.open=function(u){if(!u)return nativeOpen.apply(window,arguments);var abs;try{abs=new URL(u,document.baseURI).href}catch(e){return nativeOpen.apply(window,arguments)};if(/^https?:/i.test(abs)){parent.postMessage({__pf:1,type:'pf:open',url:abs},'*');return null}return nativeOpen.apply(window,arguments)};",
    "function hookHistory(name){var orig=history[name];history[name]=function(s,t,u){try{if(u){var abs=new URL(u,document.baseURI).href;parent.postMessage({__pf:1,type:'pf:history',url:abs},'*')}}catch(e){}return orig.apply(history,arguments)}}hookHistory('pushState');hookHistory('replaceState');",
    "var cookies={};try{cfg.cookies&&Object.keys(cfg.cookies).forEach(function(k){cookies[k]=cfg.cookies[k]})}catch(e){}",
    "try{Object.defineProperty(document,'cookie',{configurable:true,get:function(){return Object.keys(cookies).map(function(k){return k+'='+cookies[k]}).join('; ')},set:function(v){var first=String(v).split(';')[0];var i=first.indexOf('=');if(i>0)cookies[first.slice(0,i).trim()]=first.slice(i+1).trim();parent.postMessage({__pf:1,type:'pf:cookie',url:document.baseURI,value:String(v)},'*')}})}catch(e){}",
    "function applyAssets(){var nodes=document.querySelectorAll('[data-sf-asset]');var jobs=[];for(var i=0;i<nodes.length;i++){(function(el){var idx=+el.getAttribute('data-sf-asset');var url=cfg.assets[idx];if(!url)return;jobs.push(assetBlob(url).then(function(b){if(el.tagName==='LINK')el.setAttribute('href',b);else if(el.hasAttribute('poster'))el.setAttribute('poster',b);else if(el.hasAttribute('data'))el.setAttribute('data',b);else el.setAttribute('src',b);el.removeAttribute('data-sf-asset')}))})(nodes[i])}return Promise.all(jobs)}",
    "function replaceTokens(root,map){if(!root)return;var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);var n;while(n=walker.nextNode()){if(n.nodeType===3){if(n.nodeValue.indexOf('__SFASSET')>=0)n.nodeValue=n.nodeValue.replace(/__SFASSET(\\d+)__/g,function(m,i){return map[+i]||m})}else if(n.nodeType===1&&n.hasAttribute&&n.hasAttribute('style')){var s=n.getAttribute('style');if(s.indexOf('__SFASSET')>=0)n.setAttribute('style',s.replace(/__SFASSET(\\d+)__/g,function(m,i){return map[+i]||m}))}}}",
    "function loadStyles(map){return Promise.all(cfg.styles.map(function(href){return call('pf:text',{url:href}).then(function(css){return rewriteCssRuntime(css,href,map)}).then(function(css){var st=document.createElement('style');st.textContent=css;document.head.appendChild(st)}).catch(function(){})}))}",
    "function rewriteCssRuntime(css,base,map){var jobs=[];var out=String(css||'').replace(/url\\(\\s*(['\"]?)([^'\")]+)\\1\\s*\\)/g,function(whole,q,ref){if(!ref||/^(?:data|blob):/i.test(ref)||ref.charAt(0)==='#')return whole;var abs;try{abs=new URL(ref,base).href}catch(e){return whole}if(!/^https?:/i.test(abs))return whole;var i=jobs.length;jobs.push(abs);return 'url(__SFCSS'+i+'__)'});return Promise.all(jobs.map(assetBlob)).then(function(urls){return out.replace(/__SFCSS(\\d+)__/g,function(m,i){return urls[+i]||m})})}",
    "function runScripts(){var i=0;function next(){if(i>=cfg.scripts.length)return Promise.resolve();var s=cfg.scripts[i++];var el=document.createElement('script');if(s.module)el.type='module';if(s.text){el.textContent=s.text;document.head.appendChild(el);return next()}return call('pf:text',{url:s.src}).then(function(text){if(s.module){var u=URL.createObjectURL(new Blob([text],{type:'text/javascript'}));el.src=u}else{el.textContent=text}document.head.appendChild(el)}).catch(function(){}).then(next)}return next()}",
    "function boot(){var map={};Promise.all(cfg.assets.map(function(url,i){return assetBlob(url).then(function(b){map[i]=b}).catch(function(){})})).then(function(){replaceTokens(document.documentElement,map);return applyAssets()}).then(function(){return loadStyles(map)}).then(runScripts)}",
    "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();",
    "})();",
  ].join("\n");

  // ---- tab loading --------------------------------------------------------
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderBytes(tab, res, url, contentType, disposition) {
    var type = contentType || "application/octet-stream";
    var blob = responseBlob(res);
    var objectUrl = URL.createObjectURL(blob);
    var downloadName = safeFilename(disposition && disposition.filename, url);
    var body;
    var autoDownload = false;
    if (disposition && disposition.attachment) {
      autoDownload = true;
      body =
        '<p style="padding:2rem;color:#ddd">' +
        escapeHtml(downloadName) +
        ' — <a style="color:#9cf" href="' +
        objectUrl +
        '" download="' +
        escapeHtml(downloadName) +
        '">download</a></p>';
    } else if (/^image\//i.test(type)) {
      body = '<img src="' + objectUrl + '" style="max-width:100%;height:auto;display:block;margin:0 auto">';
    } else if (/^text\/|json|xml|javascript/i.test(type)) {
      body =
        '<pre style="white-space:pre-wrap;word-break:break-word;padding:1.2rem;font:12px/1.5 ui-monospace,monospace;color:#ddd">' +
        escapeHtml(new TextDecoder().decode(new Uint8Array(res.body))) +
        "</pre>";
    } else {
      autoDownload = true;
      body =
        '<p style="padding:2rem;color:#ddd">' +
        escapeHtml(type) +
        ' — <a style="color:#9cf" href="' +
        objectUrl +
        '" download="' +
        escapeHtml(downloadName) +
        '">download</a></p>';
    }
    tab.iframe.srcdoc =
      '<!doctype html><html><head><meta charset="utf-8"><base href="' +
      escapeHtml(url) +
      '"><style>html,body{margin:0;background:#fff}</style></head><body>' +
      body +
      "</body></html>";
    tab.url = url;
    recordHistory(tab, url);
    setAddr(url);
    setStatus(false);
    if (autoDownload) saveBlob(blob, downloadName);
  }

  function finishResponse(tab, r) {
    var ct = hget(r.res.headers, "content-type");
    var disp = parseContentDisposition(hget(r.res.headers, "content-disposition"));
    tab.url = r.url;
    setAddr(r.url);
    recordHistory(tab, r.url);
    if (disp.attachment) {
      renderBytes(tab, r.res, r.url, ct, disp);
      return;
    }
    var text = null;
    if (!ct || /html|xhtml/i.test(ct)) {
      text = decode(r.res);
      if (!ct && !/^\s*(?:<!doctype|<html)/i.test(text)) text = null;
    }
    if (text != null) {
      tab.iframe.srcdoc = rewriteDoc(text, r.url);
      setStatus(false);
    } else {
      renderBytes(tab, r.res, r.url, ct, disp);
    }
  }

  function loadViewSource(tab, rawUrl) {
    if (!F) {
      tab.iframe.srcdoc =
        '<!doctype html><meta charset="utf-8"><p style="padding:2rem;color:#ddd">view-source is unavailable.</p>';
      setStatus(false);
      return;
    }
    var canonical = F.canonicalViewSource(rawUrl) || rawUrl;
    var target = F.viewSourceTarget(canonical);
    tab.url = canonical;
    if (tab.id === activeId) setAddr(canonical);
    recordHistory(tab, canonical);
    if (!target || !F.isValidHttpUrl(target)) {
      tab.iframe.srcdoc = F.renderSourceDocument({
        url: target || "",
        displayUrl: canonical,
        error: "Unsupported view-source URL.",
      });
      setStatus(false);
      return;
    }
    setStatus(true, "viewing source…", target);
    follow(target, { method: "GET" }).then(
      function (r) {
        if (tab !== activeTab() || tab.url !== canonical) return;
        var ct = hget(r.res.headers, "content-type");
        tab.iframe.srcdoc = F.renderSourceDocument({
          url: target,
          displayUrl: canonical,
          text: F.decodeText(r.res.body, ct),
          contentType: ct,
          status: r.res.status,
        });
        setStatus(false);
      },
      function (err) {
        if (tab !== activeTab() || tab.url !== canonical) return;
        tab.iframe.srcdoc = F.renderSourceDocument({
          url: target,
          displayUrl: canonical,
          error: String((err && err.message) || err),
        });
        setStatus(false);
      }
    );
  }

  function toggleViewSource() {
    if (!F) return;
    var tab = activeTab();
    if (!tab || !tab.url) return;
    if (F.isViewSourceUrl(tab.url)) {
      var target = F.viewSourceTarget(tab.url);
      if (target && F.isValidHttpUrl(target)) navigate(toUrl(target));
      return;
    }
    if (/^https?:/i.test(tab.url)) navigate(toUrl("view-source:" + tab.url));
  }

  function load(tab, url) {
    if (F && F.isViewSourceUrl(url)) {
      loadViewSource(tab, url);
      return;
    }
    setStatus(true, "connecting…", url);
    follow(url, { method: "GET" })
      .then(function (r) {
        if (tab !== activeTab() || tab.url !== url) return;
        finishResponse(tab, r);
      })
      .catch(function (err) {
        if (tab !== activeTab() || tab.url !== url) return;
        setStatus(true, "Unable to load this page", String((err && err.message) || err));
      });
  }

  function navigate(url) {
    url = String(url || "").trim();
    if (!url) return;
    var tab = activeTab();
    if (!tab) {
      createTab(url);
      return;
    }
    tab.url = url;
    setAddr(url);
    load(tab, url);
  }

  function submitForm(tab, data) {
    setStatus(true, "submitting…", data.url);
    follow(data.url, {
      method: data.method || "POST",
      headers: data.contentType ? { "content-type": data.contentType } : {},
      body: data.body ? new Uint8Array(data.body) : null,
    })
      .then(function (r) {
        if (tab !== activeTab()) return;
        finishResponse(tab, r);
      })
      .catch(function (err) {
        setStatus(true, "Unable to submit", String((err && err.message) || err));
      });
  }

  // ---- messages from proxied frames --------------------------------------
  window.addEventListener("message", function (event) {
    var d = event.data;
    var source = event.source;
    if (d && d.__csf === 1) {
      if (d.type === "navigate" && d.url) {
        var csfTarget = toUrl(d.url);
        if (/^https?:/i.test(csfTarget) || (F && F.isViewSourceUrl(csfTarget))) {
          var csfTab = tabForSource(source);
          if (csfTab && csfTab.id !== activeId) activate(csfTab.id);
          navigate(csfTarget);
        }
      }
      return;
    }
    if (!d || d.__pf !== 1) return;
    function done(result, error, transfer) {
      var msg = { __pf: 1, type: "pf:reply", id: d.id, result: result };
      if (error) msg.error = String((error && error.message) || error);
      try {
        source.postMessage(msg, "*", transfer || []);
      } catch (e) {}
    }

    if (d.type === "pf:start") {
      navigate(toUrl(d.value));
      return;
    }
    if (d.type === "pf:nav") {
      var nextUrl = toUrl(d.url);
      if (!/^https?:/i.test(nextUrl) && !(F && F.isViewSourceUrl(nextUrl))) return;
      var sourceTab = tabForSource(source);
      if (sourceTab && sourceTab.id !== activeId) activate(sourceTab.id);
      navigate(nextUrl);
      return;
    }
    if (d.type === "pf:open") {
      createTab(d.url);
      return;
    }
    if (d.type === "pf:history") {
      var t = tabForSource(source) || activeTab();
      if (t) {
        t.url = d.url;
        if (t.id === activeId) setAddr(d.url);
      }
      return;
    }
    if (d.type === "pf:cookie") {
      var host;
      try {
        host = new URL(d.url).hostname;
      } catch (e) {
        return;
      }
      var store = jar[host] || (jar[host] = Object.create(null));
      var first = String(d.value).split(";")[0];
      var i = first.indexOf("=");
      if (i > 0) store[first.slice(0, i).trim()] = first.slice(i + 1).trim();
      return;
    }
    if (d.type === "pf:form") {
      var tab = tabForSource(source) || activeTab();
      if (tab) submitForm(tab, d);
      return;
    }
    if (d.type === "pf:download") {
      follow(d.url, { method: "GET" }).then(
        function (r) {
          var filename = saveResponse(r.res, r.url, d.filename);
          done({ filename: filename });
        },
        function (err) {
          done(null, err);
        }
      );
      return;
    }

    if (d.type === "pf:asset" || d.type === "pf:text") {
      request(d.url, { method: "GET" }).then(
        function (res) {
          if (d.type === "pf:text") {
            done(decode(res));
          } else {
            var body = res.body.buffer.slice(res.body.byteOffset, res.body.byteOffset + res.body.byteLength);
            done({ body: body, type: hget(res.headers, "content-type") || "application/octet-stream" }, null, [body]);
          }
        },
        function (err) {
          done(null, err);
        }
      );
      return;
    }

    if (d.type === "pf:fetch") {
      var headers = d.headers || {};
      if (d.contentType && !hget(headers, "content-type")) headers["content-type"] = d.contentType;
      follow(d.url, {
        method: d.method || "GET",
        headers: headers,
        body: d.body ? new Uint8Array(d.body) : null,
      }).then(
        function (r) {
          var body = r.res.body.buffer.slice(r.res.body.byteOffset, r.res.body.byteOffset + r.res.body.byteLength);
          var outHeaders = {};
          for (var k in r.res.headers) outHeaders[k] = r.res.headers[k];
          done(
            { status: r.res.status, statusText: r.res.statusText, headers: outHeaders, body: body, url: r.url },
            null,
            [body]
          );
        },
        function (err) {
          done(null, err);
        }
      );
      return;
    }
  });

  // ---- chrome -------------------------------------------------------------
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
        openTab: function (url) { createTab(url); },
        viewSource: toggleViewSource,
        button: document.getElementById("sj-inspect"),
      })
    : null;

  if (bookmarks && bookmarks.attach) {
    bookmarks.attach({
      getUrl: function () {
        var t = activeTab();
        return t ? t.url || "" : "";
      },
      getTitle: function () {
        var t = activeTab();
        return t ? t.title || "" : "";
      },
      navigate: function (url) { navigate(url); },
      openTab: function (url) { createTab(url); },
    });
  }

  function syncBookmarks() {
    if (!bookmarks || !bookmarks.refresh) return;
    try { bookmarks.refresh(); } catch (e) {}
  }

  function back() {
    var t = activeTab();
    if (!t || t.hpos <= 0) return;
    t.hpos--;
    t.navigatingHistory = true;
    navigate(t.history[t.hpos]);
  }

  function forward() {
    var t = activeTab();
    if (!t || t.hpos >= t.history.length - 1) return;
    t.hpos++;
    t.navigatingHistory = true;
    navigate(t.history[t.hpos]);
  }

  function reload() {
    var t = activeTab();
    if (!t) return;
    if (t.url) load(t, t.url);
    else startPage(t);
  }

  var backBtn = document.getElementById("sj-back");
  var fwdBtn = document.getElementById("sj-fwd");
  var reloadBtn = document.getElementById("sj-reload");
  var homeBtn = document.getElementById("sj-home");
  if (backBtn) backBtn.addEventListener("click", back);
  if (fwdBtn) fwdBtn.addEventListener("click", forward);
  if (reloadBtn) reloadBtn.addEventListener("click", reload);
  if (homeBtn) homeBtn.addEventListener("click", function () { window.__sf.navTo("/index.html"); });
  if (addBtn) addBtn.addEventListener("click", function () { createTab(""); });

  if (addrForm) {
    addrForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = addr.value.trim();
      if (v) navigate(toUrl(v));
    });
  }
  if (addr) {
    addr.addEventListener("citasune:submit", function (e) {
      var v = (e.detail && e.detail.value) != null ? e.detail.value : addr.value;
      v = String(v).trim();
      if (v) {
        addr.value = v;
        navigate(toUrl(v));
      }
    }, true);
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.activeElement !== addr) window.__sf.navTo("/index.html");
  });

  // main.js / the settings page still ask the shared transport API.
  window.__getProxyTransport = function () {
    return "libcurl";
  };
  window.__setProxyTransport = function () {
    return Promise.resolve();
  };
  window.__setWisp = function (url) {
    try {
      parent.postMessage({ __sf: 1, type: "sf:wisp", url: String(url || "") }, "*");
    } catch (e) {}
  };

  var settingsBtn = document.getElementById("sj-settings");
  if (settingsBtn && typeof openSettings === "function") {
    settingsBtn.addEventListener("click", function () {
      openSettings();
    });
  }

  var initial = "";
  try {
    initial = window.__sf.query("q") || "";
  } catch (e) {}
  if (initial) createTab(toUrl(initial));
  else createTab("");
})();
