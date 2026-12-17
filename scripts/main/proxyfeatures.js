// Shared proxy browser features: view-source: rendering and a lightweight
// in-page element inspector. Loaded by pages/proxy.html for both the service
// worker proxy (proxybrowser.js) and the single-file in-page proxy (sfproxy.js).
(function () {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---- view-source: helpers ------------------------------------------------

  function isViewSourceUrl(url) {
    return /^\s*view-source:/i.test(String(url || ""));
  }

  // Returns null when input is not a view-source: address, otherwise the
  // normalized target (or the raw target if it isn't an http(s) URL).
  function viewSourceTarget(input) {
    if (!isViewSourceUrl(input)) return null;
    var target = String(input).trim().replace(/^view-source:/i, "").trim();
    if (!target) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      if (/^[^\s/?#]+\.[^\s/?#]+/.test(target) || /^localhost(?::\d+)?(?:[/?#]|$)/i.test(target)) {
        target = "https://" + target;
      } else {
        return target;
      }
    }
    try {
      var u = new URL(target);
      if (u.protocol === "http:" || u.protocol === "https:") return u.href;
    } catch (e) {}
    return target;
  }

  function canonicalViewSource(input) {
    var target = viewSourceTarget(input);
    if (target === null) return null;
    return "view-source:" + target;
  }

  function isValidHttpUrl(url) {
    try {
      var u = new URL(url);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  function decodeText(buffer, contentType) {
    var enc = "utf-8";
    var m = /charset\s*=\s*["']?([^;"'\s]+)/i.exec(String(contentType || ""));
    if (m) enc = m[1].trim().toLowerCase();
    var bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer || 0);
    try {
      return new TextDecoder(enc).decode(bytes);
    } catch (e) {
      return new TextDecoder().decode(bytes);
    }
  }

  function highlightHtml(source) {
    source = String(source == null ? "" : source);
    var out = "";
    var last = 0;
    var re = /\x3c!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<\/?[a-zA-Z][^>]*>/g;
    var m;
    while ((m = re.exec(source))) {
      if (m.index > last) out += escapeHtml(source.slice(last, m.index));
      var tok = m[0];
      if (tok.indexOf("\x3c!--") === 0) {
        out += '<span class="cs-html-comment">' + escapeHtml(tok) + "</span>";
      } else if (tok.indexOf("<!") === 0) {
        out += '<span class="cs-html-tag">' + escapeHtml(tok) + "</span>";
      } else {
        out += highlightTag(tok);
      }
      last = m.index + tok.length;
    }
    if (last < source.length) out += escapeHtml(source.slice(last));
    return out;
  }

  function highlightTag(tok) {
    var m = tok.match(/^(<\/?)([a-zA-Z][\w:-]*)([\s\S]*?)(\/?>)$/);
    if (!m) return '<span class="cs-html-tag">' + escapeHtml(tok) + "</span>";
    var html =
      '<span class="cs-html-tag">' + escapeHtml(m[1]) + "</span>" +
      '<span class="cs-html-tag">' + escapeHtml(m[2]) + "</span>";
    var rest = m[3];
    var re = /(\s+)([^\s=\/>]+)(?:(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+))?/g;
    var last = 0;
    var am;
    while ((am = re.exec(rest))) {
      if (am.index > last) html += escapeHtml(rest.slice(last, am.index));
      html += escapeHtml(am[1]) + '<span class="cs-html-attr">' + escapeHtml(am[2]) + "</span>";
      if (am[3]) {
        html += escapeHtml(am[3]) + '<span class="cs-html-val">' + escapeHtml(am[4] || "") + "</span>";
      }
      last = am.index + am[0].length;
    }
    if (last < rest.length) html += escapeHtml(rest.slice(last));
    html += '<span class="cs-html-tag">' + escapeHtml(m[4]) + "</span>";
    return html;
  }

  function renderSourceDocument(opts) {
    opts = opts || {};
    var target = String(opts.url || "");
    var displayUrl = String(opts.displayUrl || ("view-source:" + target));
    var title = displayUrl;
    var metaBits = [];
    if (opts.status) metaBits.push("HTTP " + opts.status);
    if (opts.contentType) metaBits.push(String(opts.contentType));
    if (opts.error) metaBits.push("error");
    var meta = metaBits.join(" \u00b7 ");
    var targetJson = JSON.stringify(target).replace(/</g, "\\u003c");
    var canOpen = isValidHttpUrl(target);

    var content = "";
    if (opts.error) {
      content =
        '<div class="cs-src-error"><strong>Unable to view source</strong><br>' +
        escapeHtml(opts.error) +
        "</div>";
    } else {
      var text = String(opts.text == null ? "" : opts.text);
      var lines = text.split(/\r\n|\r|\n/);
      var rows = [];
      for (var i = 0; i < lines.length; i++) {
        rows.push(
          '<div class="cs-l"><span class="cs-n">' + (i + 1) +
            '</span><span class="cs-c">' + escapeHtml(lines[i]) + "</span></div>"
        );
      }
      content = '<div class="cs-code">' + rows.join("") + "</div>";
    }

    var script = [
      "(function(){",
      "  var body=document.body;",
      "  var wrap=document.getElementById('cs-wrap');",
      "  var copy=document.getElementById('cs-copy');",
      "  var open=document.getElementById('cs-open');",
      "  function lines(){var nodes=document.querySelectorAll('.cs-l .cs-c');var out=[];for(var i=0;i<nodes.length;i++)out.push(nodes[i].textContent);return out.join('\\n');}",
      "  if(wrap)wrap.addEventListener('click',function(){body.classList.toggle('cs-wrap');wrap.textContent=body.classList.contains('cs-wrap')?'no wrap':'wrap';});",
      "  if(copy)copy.addEventListener('click',function(){",
      "    var text=lines();",
      "    function ok(){copy.textContent='copied';setTimeout(function(){copy.textContent='copy';},1200);}",
      "    function fallback(){var ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}ta.remove();ok();}",
      "    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(ok,fallback);else fallback();",
      "  });",
      "  if(open)open.addEventListener('click',function(){parent.postMessage({__csf:1,type:'navigate',url:" + targetJson + "},'*');});",
      "})();",
    ].join("\n");

    return [
      "<!doctype html>",
      '<html><head><meta charset="utf-8"><title>' + escapeHtml(title) + "</title>",
      "<style>",
      "*{box-sizing:border-box}",
      "html,body{margin:0;height:100%}",
      "body{background:#0f1012;color:#d8dde3;font:13px/1.5 system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden}",
      ".cs-bar{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:7px 10px;background:#181a1e;border-bottom:1px solid #2a2d33;font-size:12px;min-width:0}",
      ".cs-label{color:#f0c36b;font-weight:600;white-space:nowrap}",
      ".cs-url{color:#9cc4ee;font-family:ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}",
      ".cs-meta{color:#7a828d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cs-spacer{flex:1 1 auto}",
      ".cs-bar button{flex:0 0 auto;background:#262a30;color:#dfe4ea;border:1px solid #3b4048;border-radius:5px;padding:3px 8px;font:11px system-ui,sans-serif;cursor:pointer}",
      ".cs-bar button:hover{background:#323840}",
      ".cs-wrap{flex:1 1 auto;min-height:0;overflow:auto}",
      ".cs-code{padding:8px 0 16px;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;min-width:max-content}",
      "body.cs-wrap .cs-code{min-width:0}",
      "body.cs-wrap .cs-l{width:100%}",
      ".cs-l{display:flex;align-items:flex-start}",
      ".cs-n{flex:0 0 4.8em;padding-right:12px;text-align:right;color:#565d68;user-select:none;-webkit-user-select:none;white-space:nowrap}",
      ".cs-c{flex:1 1 auto;padding-right:16px;white-space:pre;color:#d8dde3}",
      "body.cs-wrap .cs-c{white-space:pre-wrap;word-break:break-word}",
      ".cs-l:hover{background:#171a1f}",
      ".cs-src-error{padding:2rem;color:#ffb8b0;line-height:1.7}",
      "</style></head><body>",
      '<div class="cs-bar"><span class="cs-label">view-source</span><span class="cs-url">' + escapeHtml(target || "(none)") + "</span>",
      meta ? '<span class="cs-meta">' + escapeHtml(meta) + "</span>" : "",
      '<span class="cs-spacer"></span>',
      canOpen ? '<button type="button" id="cs-open">open page</button>' : "",
      opts.error ? "" : '<button type="button" id="cs-wrap">wrap</button><button type="button" id="cs-copy">copy</button>',
      "</div>",
      '<div class="cs-wrap">' + content + "</div>",
      "\x3cscript>" + script + "<\/script>",
      "</body></html>",
    ].join("\n");
  }

  // ---- element inspector ---------------------------------------------------

  var erudaSrcPromise = null;

  function loadErudaSource() {
    if (!erudaSrcPromise) {
      erudaSrcPromise = fetch("/vendor/eruda.min.js", { credentials: "same-origin" })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.text();
        })
        .then(function (text) {
          if (!text || text.length < 1000) throw new Error("Eruda source is empty.");
          return text;
        })
        .catch(function (err) {
          erudaSrcPromise = null;
          throw err;
        });
    }
    return erudaSrcPromise;
  }

  function injectInspectorStyle() {
    if (document.getElementById("cs-inspector-style")) return;
    var style = document.createElement("style");
    style.id = "cs-inspector-style";
    style.textContent = [
      "#cs-inspector{position:absolute;top:0;right:0;bottom:0;width:min(520px,96%);z-index:10010;display:flex;flex-direction:column;background:#202124;color:#e8eaed;border-left:1px solid #3c4043;box-shadow:-10px 0 28px rgba(0,0,0,.5);font:12px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:left;overflow:hidden}",
      "#cs-inspector[hidden]{display:none!important}",
      "#cs-inspector *{box-sizing:border-box}",
      "#cs-inspector .cs-i-head{flex:0 0 auto;display:flex;align-items:center;gap:2px;height:34px;padding:0 6px;background:#292a2d;border-bottom:1px solid #3c4043}",
      "#cs-inspector .cs-i-brand{display:flex;align-items:center;gap:7px;padding:0 8px;color:#e8eaed;font-weight:500;font-size:12px;white-space:nowrap;letter-spacing:.01em}",
      "#cs-inspector .cs-i-brand .cs-dot{width:8px;height:8px;border-radius:2px;background:#8ab4f8;box-shadow:0 0 0 1px rgba(138,180,248,.35)}",
      "#cs-inspector .cs-i-actions{margin-left:auto;display:flex;align-items:center;gap:2px}",
      "#cs-inspector .cs-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:27px;height:27px;padding:0;border:1px solid transparent;border-radius:4px;background:transparent;color:#9aa0a6;cursor:pointer;font:12px system-ui,sans-serif}",
      "#cs-inspector .cs-icon-btn:hover{background:#3c4043;color:#e8eaed}",
      "#cs-inspector .cs-icon-btn.cs-active{background:#1a73e8;color:#fff}",
      "#cs-inspector .cs-icon-btn svg{display:block;width:15px;height:15px}",
      "#cs-inspector .cs-btn{display:inline-flex;align-items:center;gap:5px;height:24px;margin-right:4px;padding:0 8px;border:1px solid #5f6368;border-radius:4px;background:transparent;color:#e8eaed;font:11px system-ui,sans-serif;line-height:1;cursor:pointer;white-space:nowrap}",
      "#cs-inspector .cs-btn:hover{background:#3c4043}",
      "#cs-inspector .cs-btn.cs-active{background:#1a73e8;border-color:#1a73e8;color:#fff}",
      "#cs-inspector .cs-tree-tools{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:5px 8px;background:#202124;border-bottom:1px solid #2b2c2f}",
      "#cs-inspector .cs-tree-filter{flex:1 1 auto;height:24px;background:#292a2d;color:#e8eaed;border:1px solid #3c4043;border-radius:4px;padding:0 8px;font:11px system-ui,sans-serif;outline:none}",
      "#cs-inspector .cs-tree-filter::placeholder{color:#80868b}",
      "#cs-inspector .cs-tree-filter:focus{border-color:#8ab4f8}",
      "#cs-inspector .cs-tree{flex:0 0 40%;min-height:90px;overflow:auto;padding:3px 0;background:#202124;border-bottom:1px solid #3c4043;font:12px/20px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
      "#cs-inspector .cs-tree-empty{padding:8px 10px;color:#9aa0a6;font:italic 12px system-ui,sans-serif}",
      "#cs-inspector .cs-tree-row{display:flex;align-items:center;gap:1px;height:20px;padding-right:8px;white-space:nowrap;cursor:default;user-select:none;-webkit-user-select:none}",
      "#cs-inspector .cs-tree-row:hover{background:#35363a}",
      "#cs-inspector .cs-tree-row.cs-selected{background:#0b57d0;color:#fff}",
      "#cs-inspector .cs-toggle{flex:0 0 14px;width:14px;text-align:center;color:#9aa0a6;font-size:10px;cursor:pointer}",
      "#cs-inspector .cs-tree-row.cs-selected .cs-toggle{color:#d2e3fc}",
      "#cs-inspector .cs-tree-tag{color:#7cc4ff}",
      "#cs-inspector .cs-tree-id{color:#f0c36b}",
      "#cs-inspector .cs-tree-cls{color:#b5e08c}",
      "#cs-inspector .cs-tree-row.cs-selected .cs-tree-tag,#cs-inspector .cs-tree-row.cs-selected .cs-tree-id,#cs-inspector .cs-tree-row.cs-selected .cs-tree-cls{color:#fff}",
      "#cs-inspector .cs-crumbs{flex:0 0 auto;display:flex;align-items:center;gap:1px;min-height:24px;padding:3px 8px;background:#292a2d;border-bottom:1px solid #3c4043;overflow-x:auto;white-space:nowrap;font:11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
      "#cs-inspector .cs-crumb-btn{background:none;border:0;padding:1px 4px;color:#8ab4f8;cursor:pointer;font:inherit;border-radius:3px}",
      "#cs-inspector .cs-crumb-btn:hover{background:#3c4043;color:#fff}",
      "#cs-inspector .cs-crumb-sep{color:#5f6368}",
      "#cs-inspector .cs-crumb-empty{color:#9aa0a6;font:italic 11px system-ui,sans-serif}",
      "#cs-inspector .cs-tabs{flex:0 0 auto;display:flex;align-items:stretch;height:30px;padding:0 6px;background:#292a2d;border-bottom:1px solid #3c4043}",
      "#cs-inspector .cs-tabs button{position:relative;background:transparent;border:0;padding:0 10px;color:#9aa0a6;font:12px system-ui,sans-serif;cursor:pointer;white-space:nowrap}",
      "#cs-inspector .cs-tabs button:hover{color:#e8eaed}",
      "#cs-inspector .cs-tabs button.active{color:#8ab4f8}",
      "#cs-inspector .cs-tabs button.active::after{content:'';position:absolute;left:8px;right:8px;bottom:0;height:2px;border-radius:2px 2px 0 0;background:#8ab4f8}",
      "#cs-inspector .cs-panes{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;background:#202124}",
      "#cs-inspector .cs-pane{flex:1 1 auto;min-height:0;overflow:auto}",
      "#cs-inspector .cs-pane[hidden]{display:none!important}",
      "#cs-inspector .cs-sel-info{padding:6px 10px;border-bottom:1px solid #2b2c2f;color:#9aa0a6;font:11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;word-break:break-all}",
      "#cs-inspector .cs-sel-info strong{color:#f0c36b;font-weight:600}",
      "#cs-inspector .cs-html{margin:0;padding:8px 10px;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;color:#e8eaed}",
      "#cs-inspector .cs-html-comment{color:#80868b;font-style:italic}",
      "#cs-inspector .cs-html-tag{color:#7cc4ff}",
      "#cs-inspector .cs-html-attr{color:#f0c36b}",
      "#cs-inspector .cs-html-val{color:#b5e08c}",
      "#cs-inspector .cs-style-tools{position:sticky;top:0;z-index:1;padding:6px 8px;background:#202124;border-bottom:1px solid #2b2c2f}",
      "#cs-inspector .cs-style-filter{width:100%;height:24px;background:#292a2d;color:#e8eaed;border:1px solid #3c4043;border-radius:4px;padding:0 8px;font:11px system-ui,sans-serif;outline:none}",
      "#cs-inspector .cs-style-filter::placeholder{color:#80868b}",
      "#cs-inspector .cs-style-filter:focus{border-color:#8ab4f8}",
      "#cs-inspector .cs-styles{padding:4px 0 10px}",
      "#cs-inspector .cs-style-row{display:flex;gap:8px;align-items:baseline;padding:1px 10px;font:11px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
      "#cs-inspector .cs-style-row:hover{background:#292a2d}",
      "#cs-inspector .cs-style-name{flex:0 0 42%;color:#9cdcfe;word-break:break-word}",
      "#cs-inspector .cs-style-val{flex:1 1 auto;color:#e8eaed;word-break:break-word;display:flex;align-items:baseline;gap:5px}",
      "#cs-inspector .cs-swatch{flex:0 0 10px;width:10px;height:10px;border:1px solid #5f6368;border-radius:2px;display:inline-block}",
      "#cs-inspector .cs-attrs{width:100%;border-collapse:collapse;font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
      "#cs-inspector .cs-attrs td{padding:4px 10px;border-bottom:1px solid #2b2c2f;vertical-align:top;word-break:break-all}",
      "#cs-inspector .cs-attrs td:first-child{color:#f0c36b;white-space:nowrap;width:1%}",
      "#cs-inspector .cs-attrs td:last-child{color:#b5e08c}",
      "#cs-inspector .cs-pane-empty{padding:10px;color:#9aa0a6;font:italic 12px system-ui,sans-serif}",
      "#cs-inspector .cs-box{display:flex;flex-direction:column;gap:8px;padding:10px}",
      "#cs-inspector .cs-box-model{width:100%;max-width:340px;margin:0 auto}",
      "#cs-inspector .cs-bm{display:grid;grid-template-columns:minmax(28px,1fr) minmax(0,auto) minmax(28px,1fr);grid-template-rows:auto auto auto;gap:2px 4px;padding:5px 6px;border:1px solid;border-radius:3px;text-align:center;font:10px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#e8eaed}",
      "#cs-inspector .cs-bm-margin{background:rgba(246,178,107,.16);border-color:rgba(246,178,107,.55)}",
      "#cs-inspector .cs-bm-border{background:rgba(255,229,153,.14);border-color:rgba(255,229,153,.5)}",
      "#cs-inspector .cs-bm-padding{background:rgba(147,196,125,.14);border-color:rgba(147,196,125,.5)}",
      "#cs-inspector .cs-bm-content{display:flex;align-items:center;justify-content:center;min-width:74px;min-height:40px;background:rgba(111,168,220,.18);border-color:rgba(111,168,220,.65);font-weight:600}",
      "#cs-inspector .cs-bm-top{grid-column:2;grid-row:1}",
      "#cs-inspector .cs-bm-bottom{grid-column:2;grid-row:3}",
      "#cs-inspector .cs-bm-left{grid-column:1;grid-row:2;align-self:center;justify-self:end}",
      "#cs-inspector .cs-bm-right{grid-column:3;grid-row:2;align-self:center;justify-self:start}",
      "#cs-inspector .cs-bm-inner{grid-column:2;grid-row:2;min-width:0}",
      "#cs-inspector .cs-bm-caption{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;color:#9aa0a6;font:11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}",
      "#cs-inspector .cs-status{flex:0 0 auto;display:flex;align-items:center;gap:8px;height:22px;padding:0 8px;background:#292a2d;border-top:1px solid #3c4043;color:#9aa0a6;font:11px system-ui,sans-serif;white-space:nowrap;overflow:hidden}",
      "#cs-inspector .cs-status-left{overflow:hidden;text-overflow:ellipsis;min-width:0}",
      "#cs-inspector .cs-status-right{margin-left:auto;color:#80868b;flex:0 0 auto}",
      "#cs-insp-hl{position:fixed;z-index:10001;display:none;pointer-events:none;box-sizing:border-box;border:2px solid #f0c36b;background:rgba(240,195,107,.16);border-radius:1px}",
      "#cs-insp-hl.cs-pick{border-color:#8ab4f8;background:rgba(138,180,248,.16)}",
      "#cs-insp-shield{position:fixed;z-index:10000;display:none;cursor:crosshair;background:rgba(0,0,0,.01)}",
      "#cs-insp-hl-label{position:fixed;z-index:10002;display:none;pointer-events:none;max-width:min(420px,80vw);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 6px;border-radius:4px;border:1px solid #3c4043;background:#292a2d;color:#e8eaed;font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;box-shadow:0 2px 8px rgba(0,0,0,.45)}",
      "#sj-inspect.cs-active{background:rgba(138,180,248,.18)!important;border-color:rgba(138,180,248,.65)!important;color:#8ab4f8!important}",
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function describeElement(el) {
    if (!el || !el.tagName) return "";
    var out = el.tagName.toLowerCase();
    if (el.id) out += "#" + el.id;
    else if (typeof el.className === "string" && el.className.trim()) {
      var classes = el.className.trim().split(/\s+/).slice(0, 2);
      out += "." + classes.join(".");
    }
    return out;
  }

  function createInspector(opts) {
    opts = opts || {};
    injectInspectorStyle();

    var state = {
      panel: null,
      shield: null,
      hl: null,
      label: null,
      treeEl: null,
      treeFilterEl: null,
      crumbsEl: null,
      htmlInfoEl: null,
      htmlEl: null,
      stylesEl: null,
      styleFilterEl: null,
      boxEl: null,
      attrsEl: null,
      tabsEl: null,
      panesEl: null,
      pickBtn: null,
      erudaBtn: null,
      statusLeftEl: null,
      open: false,
      picking: false,
      selected: null,
      treeDoc: null,
      expanded: null,
      tab: "styles",
      treeFilter: "",
      filterKeep: null,
      styleFilter: "",
      stylesCache: null,
      statusMsg: "",
      erudaMode: false,
      erudaToken: 0,
      erudaDocs: typeof WeakSet === "function" ? new WeakSet() : null,
      activeIframe: null,
      hoverHit: null,
      raf: 0,
      boundIframes: typeof WeakSet === "function" ? new WeakSet() : null,
      attachedDocs: typeof WeakSet === "function" ? new WeakSet() : null,
    };

    function ensureUI() {
      if (state.panel) return;
      var panel = document.createElement("div");
      panel.id = "cs-inspector";
      panel.hidden = true;
      panel.innerHTML = [
        '<div class="cs-i-head">',
        '  <button type="button" class="cs-icon-btn" data-act="pick" title="Select an element in the page to inspect it (Ctrl+Shift+C)" aria-label="Select element">',
        '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 3l5.5 17 2.4-6.6L19.5 11z"/><path d="M13 14l6 6"/></svg>',
        "  </button>",
        '  <span class="cs-i-brand"><span class="cs-dot"></span>Elements</span>',
        '  <div class="cs-i-actions">',
        '    <button type="button" class="cs-btn" data-act="eruda" title="Open Eruda devtools inside the page" aria-pressed="false">Eruda</button>',
        '    <button type="button" class="cs-icon-btn" data-act="source" title="View page source (Ctrl+U)" aria-label="View page source">',
        '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 6l-5 6 5 6"/><path d="M16 6l5 6-5 6"/></svg>',
        "    </button>",
        '    <button type="button" class="cs-icon-btn" data-act="refresh" title="Refresh inspected page" aria-label="Refresh">',
        '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4v7h-7"/></svg>',
        "    </button>",
        '    <button type="button" class="cs-icon-btn" data-act="close" title="Close inspector (Esc)" aria-label="Close inspector">',
        '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>',
        "    </button>",
        "  </div>",
        "</div>",
        '<div class="cs-tree-tools">',
        '  <input type="text" class="cs-tree-filter" placeholder="Filter by tag, id, or class" spellcheck="false" autocomplete="off" aria-label="Filter DOM tree">',
        "</div>",
        '<div class="cs-tree" role="tree"></div>',
        '<div class="cs-crumbs"></div>',
        '<div class="cs-tabs" role="tablist">',
        '  <button type="button" role="tab" data-tab="html">HTML</button>',
        '  <button type="button" role="tab" data-tab="styles" class="active" aria-selected="true">Styles</button>',
        '  <button type="button" role="tab" data-tab="box">Box Model</button>',
        '  <button type="button" role="tab" data-tab="attrs">Attributes</button>',
        "</div>",
        '<div class="cs-panes">',
        '  <div class="cs-pane" data-pane="html" hidden>',
        '    <div class="cs-sel-info"></div>',
        '    <pre class="cs-html"></pre>',
        "  </div>",
        '  <div class="cs-pane" data-pane="styles">',
        '    <div class="cs-style-tools"><input type="text" class="cs-style-filter" placeholder="Filter computed styles" spellcheck="false" autocomplete="off"></div>',
        '    <div class="cs-styles"></div>',
        "  </div>",
        '  <div class="cs-pane" data-pane="box" hidden>',
        '    <div class="cs-box"></div>',
        "  </div>",
        '  <div class="cs-pane" data-pane="attrs" hidden>',
        '    <table class="cs-attrs"></table>',
        "  </div>",
        "</div>",
        '<div class="cs-status">',
        '  <span class="cs-status-left"></span>',
        '  <span class="cs-status-right">F12 close \u00b7 Ctrl+Shift+C inspect</span>',
        "</div>",
      ].join("\n");
      (document.getElementById("sj-views") || document.body).appendChild(panel);
      state.panel = panel;
      state.treeEl = panel.querySelector(".cs-tree");
      state.treeFilterEl = panel.querySelector(".cs-tree-filter");
      state.crumbsEl = panel.querySelector(".cs-crumbs");
      state.tabsEl = panel.querySelector(".cs-tabs");
      state.panesEl = panel.querySelector(".cs-panes");
      state.htmlInfoEl = panel.querySelector(".cs-sel-info");
      state.htmlEl = panel.querySelector(".cs-html");
      state.stylesEl = panel.querySelector(".cs-styles");
      state.styleFilterEl = panel.querySelector(".cs-style-filter");
      state.boxEl = panel.querySelector(".cs-box");
      state.attrsEl = panel.querySelector(".cs-attrs");
      state.pickBtn = panel.querySelector('[data-act="pick"]');
      state.erudaBtn = panel.querySelector('[data-act="eruda"]');
      state.statusLeftEl = panel.querySelector(".cs-status-left");

      var shield = document.createElement("div");
      shield.id = "cs-insp-shield";
      document.body.appendChild(shield);
      state.shield = shield;

      var hl = document.createElement("div");
      hl.id = "cs-insp-hl";
      document.body.appendChild(hl);
      state.hl = hl;

      var label = document.createElement("div");
      label.id = "cs-insp-hl-label";
      document.body.appendChild(label);
      state.label = label;

      panel.querySelector(".cs-i-actions").addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("button[data-act]") : null;
        if (!btn) return;
        var act = btn.getAttribute("data-act");
        if (act === "pick") {
          if (state.picking) stopPick();
          else startPick();
        } else if (act === "eruda") {
          startEruda();
        } else if (act === "source") {
          openSource();
        } else if (act === "refresh") {
          refresh();
        } else if (act === "close") {
          closePanel();
        }
      });

      state.tabsEl.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("button[data-tab]") : null;
        if (!btn) return;
        setTab(btn.getAttribute("data-tab"));
      });

      state.treeFilterEl.addEventListener("input", function () {
        state.treeFilter = state.treeFilterEl.value || "";
        renderTree();
      });

      state.treeEl.addEventListener("click", function (e) {
        var row = e.target && e.target.closest ? e.target.closest(".cs-tree-row") : null;
        if (!row || !row._csEl) return;
        if (e.target.classList && e.target.classList.contains("cs-toggle")) {
          toggleExpand(row._csEl);
          return;
        }
        selectElement(row._csEl);
      });

      state.treeEl.addEventListener("dblclick", function (e) {
        var row = e.target && e.target.closest ? e.target.closest(".cs-tree-row") : null;
        if (!row || !row._csEl) return;
        toggleExpand(row._csEl);
      });

      state.crumbsEl.addEventListener("click", function (e) {
        var btn = e.target && e.target.closest ? e.target.closest("[data-crumb]") : null;
        if (!btn || !btn._csEl) return;
        selectElement(btn._csEl);
      });

      state.styleFilterEl.addEventListener("input", function () {
        state.styleFilter = state.styleFilterEl.value || "";
        renderStyleList();
      });

      shield.addEventListener("mousemove", onShieldMove);
      shield.addEventListener("mouseleave", clearHover);
      shield.addEventListener("click", onShieldClick);
      shield.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        if (state.picking) stopPick();
      });
    }

    function updateChrome() {
      var active = !!state.open;
      if (opts.button) {
        opts.button.classList.toggle("cs-active", active);
        opts.button.setAttribute("aria-pressed", active ? "true" : "false");
      }
      if (state.pickBtn) state.pickBtn.classList.toggle("cs-active", !!state.picking);
      if (state.erudaBtn) {
        state.erudaBtn.classList.toggle("cs-active", !!(state.open && state.erudaMode));
        state.erudaBtn.setAttribute("aria-pressed", state.open && state.erudaMode ? "true" : "false");
      }
    }

    function renderStatus() {
      if (!state.statusLeftEl) return;
      var text = state.statusMsg;
      if (!text) {
        if (state.selected && state.selected.ownerDocument && state.selected.isConnected !== false) {
          text = describeElement(state.selected);
        } else if (state.selected) {
          text = "Element is no longer in the document.";
        } else {
          text = "No element selected";
        }
      }
      state.statusLeftEl.textContent = text;
    }

    function setStatus(text) {
      state.statusMsg = text || "";
      renderStatus();
    }

    function frameContext(frame) {
      if (!frame) return null;
      try {
        var doc = frame.contentDocument;
        var win = frame.contentWindow;
        if (!doc || !win) return null;
        return { doc: doc, win: win };
      } catch (e) {
        return null;
      }
    }

    function initEruda(win) {
      if (!win || !win.eruda || typeof win.eruda.init !== "function") return false;
      try {
        if (!win.eruda._isInit) win.eruda.init({ useShadowDom: true });
      } catch (e) {
        return false;
      }
      try {
        win.eruda.show();
      } catch (e) {}
      return !!win.eruda._isInit;
    }

    function injectErudaInto(doc, win, source) {
      return new Promise(function (resolve, reject) {
        if (initEruda(win)) {
          resolve();
          return;
        }
        function scriptDone() {
          if (initEruda(win)) {
            resolve();
            return true;
          }
          return false;
        }
        var head = doc && (doc.head || doc.documentElement);
        if (!head) {
          reject(new Error("No document to attach Eruda to."));
          return;
        }
        try {
          var script = doc.createElement("script");
          script.setAttribute("data-cs-eruda", "1");
          script.textContent = source;
          head.appendChild(script);
          if (script.parentNode) script.parentNode.removeChild(script);
          if (scriptDone()) return;
        } catch (e) {}
        var blobUrl = null;
        try {
          blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
          var script2 = doc.createElement("script");
          script2.src = blobUrl;
          script2.onload = function () {
            if (blobUrl) {
              try { URL.revokeObjectURL(blobUrl); } catch (e) {}
            }
            if (scriptDone()) resolve();
            else reject(new Error("Eruda could not start in this page."));
          };
          script2.onerror = function () {
            if (blobUrl) {
              try { URL.revokeObjectURL(blobUrl); } catch (e) {}
            }
            reject(new Error("Eruda couldn't be injected (the page may block scripts with CSP)."));
          };
          head.appendChild(script2);
        } catch (e) {
          if (blobUrl) {
            try { URL.revokeObjectURL(blobUrl); } catch (e2) {}
          }
          reject(new Error("Eruda couldn't be injected (the page may block scripts with CSP)."));
        }
      });
    }

    function tearDownErudaInFrame(frame) {
      var ctx = frameContext(frame);
      if (!ctx) return;
      try {
        if (ctx.win.eruda && ctx.win.eruda._isInit) ctx.win.eruda.destroy();
      } catch (e) {}
      if (state.erudaDocs) state.erudaDocs.delete(ctx.doc);
    }

    function teardownEruda() {
      tearDownErudaInFrame(getIframe());
    }

    function enableErudaForActive() {
      if (!state.open || !state.erudaMode) return;
      var frame = getIframe();
      var ctx = frameContext(frame);
      if (!ctx) {
        setStatus("No page to inspect.");
        return;
      }
      var token = (state.erudaToken = (state.erudaToken || 0) + 1);
      if (state.erudaDocs && state.erudaDocs.has(ctx.doc) && initEruda(ctx.win)) {
        setStatus("Eruda active \u00b7 F12 back to Elements");
        return;
      }
      setStatus("Loading Eruda\u2026");
      loadErudaSource().then(function (source) {
        if (token !== state.erudaToken || !state.open || !state.erudaMode || getIframe() !== frame) return;
        var c = frameContext(frame);
        if (!c) return;
        return injectErudaInto(c.doc, c.win, source).then(function () {
          if (token !== state.erudaToken) return;
          if (state.erudaDocs) state.erudaDocs.add(c.doc);
          if (c.win.eruda) {
            try { c.win.eruda.show(); } catch (e) {}
          }
          setStatus("Eruda active \u00b7 F12 back to Elements");
        });
      }).catch(function (err) {
        if (token !== state.erudaToken) return;
        var msg = String((err && err.message) || err || "Eruda failed to load.");
        state.erudaMode = false;
        if (state.panel) state.panel.hidden = false;
        updateChrome();
        renderDetails();
        setStatus(msg);
      });
    }

    function startEruda() {
      ensureUI();
      var frame = getIframe();
      if (!frame || !frameContext(frame)) {
        setStatus("No page to inspect.");
        return;
      }
      if (state.picking) stopPick();
      state.erudaMode = true;
      state.open = true;
      state.statusMsg = "";
      if (state.panel) state.panel.hidden = true;
      hideBox();
      updateChrome();
      enableErudaForActive();
    }

    function switchToElements() {
      ensureUI();
      state.erudaToken = (state.erudaToken || 0) + 1;
      teardownEruda();
      state.erudaMode = false;
      state.open = true;
      state.statusMsg = "";
      if (state.panel) state.panel.hidden = false;
      updateChrome();
      syncDoc();
      renderTree();
      renderCrumbs();
      renderDetails();
      setTab(state.tab);
      if (state.picking) updateShield();
      updatePersistentHighlight();
    }

    function getIframe() {
      var frame = null;
      try {
        frame = opts.getFrame ? opts.getFrame() : null;
      } catch (e) {}
      if (!frame) frame = state.activeIframe;
      return frame || null;
    }

    function getDoc() {
      var frame = getIframe();
      if (!frame) return null;
      try {
        return frame.contentDocument || null;
      } catch (e) {
        return null;
      }
    }

    function syncDoc() {
      var doc = getDoc();
      if (doc !== state.treeDoc) {
        state.treeDoc = doc;
        state.expanded = null;
        state.selected = null;
        state.stylesCache = null;
        state.hoverHit = null;
        if (state.open) {
          renderTree();
          renderCrumbs();
          renderDetails();
        }
        updatePersistentHighlight();
      }
      return doc;
    }

    function ensureExpanded(doc) {
      if (state.expanded) return;
      state.expanded = new Set();
      if (doc && doc.documentElement) state.expanded.add(doc.documentElement);
      if (doc && doc.body) state.expanded.add(doc.body);
    }

    function computeFilterKeep(doc, filter) {
      var keep = new Set();
      if (!doc || !filter) return null;
      var all;
      try { all = doc.querySelectorAll("*"); } catch (e) { return null; }
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (describeElement(el).toLowerCase().indexOf(filter) === -1) continue;
        var node = el;
        while (node && node.nodeType === 1) {
          keep.add(node);
          node = node.parentElement;
        }
      }
      return keep;
    }

    function renderTree() {
      if (!state.treeEl) return;
      var doc = getDoc();
      state.treeEl.textContent = "";
      state.rowMap = new Map();
      if (!doc || !doc.documentElement) {
        var empty = document.createElement("div");
        empty.className = "cs-tree-empty";
        empty.textContent = "No page to inspect.";
        state.treeEl.appendChild(empty);
        return;
      }
      ensureExpanded(doc);
      var filter = (state.treeFilter || "").trim().toLowerCase();
      state.filterKeep = filter ? computeFilterKeep(doc, filter) : null;
      var scroll = state.treeEl.scrollTop;
      var frag = document.createDocumentFragment();
      buildTreeRows(doc.documentElement, 0, frag);
      if (!frag.childNodes.length) {
        var none = document.createElement("div");
        none.className = "cs-tree-empty";
        none.textContent = "No elements match this filter.";
        state.treeEl.appendChild(none);
      } else {
        state.treeEl.appendChild(frag);
      }
      state.treeEl.scrollTop = scroll;
    }

    function buildTreeRows(el, depth, parent) {
      if (state.filterKeep && !state.filterKeep.has(el)) return;
      var row = document.createElement("div");
      row.className = "cs-tree-row" + (state.selected === el ? " cs-selected" : "");
      row.style.paddingLeft = depth * 12 + 4 + "px";
      row._csEl = el;
      state.rowMap.set(el, row);
      var childCount = el.children ? el.children.length : 0;
      var expanded = !!(state.expanded && state.expanded.has(el));
      if (state.filterKeep && childCount) {
        for (var k = 0; k < el.children.length; k++) {
          if (state.filterKeep.has(el.children[k])) {
            expanded = true;
            break;
          }
        }
      }
      var toggle = document.createElement("span");
      toggle.className = "cs-toggle";
      toggle.textContent = childCount ? (expanded ? "\u25be" : "\u25b8") : " ";
      row.appendChild(toggle);
      var tag = document.createElement("span");
      tag.className = "cs-tree-tag";
      tag.textContent = el.tagName.toLowerCase();
      row.appendChild(tag);
      if (el.id) {
        var idEl = document.createElement("span");
        idEl.className = "cs-tree-id";
        idEl.textContent = "#" + el.id;
        row.appendChild(idEl);
      } else if (typeof el.className === "string" && el.className.trim()) {
        var clsEl = document.createElement("span");
        clsEl.className = "cs-tree-cls";
        clsEl.textContent = "." + el.className.trim().split(/\s+/).join(".");
        row.appendChild(clsEl);
      }
      row.title = describeElement(el);
      parent.appendChild(row);
      if (childCount && expanded) {
        for (var i = 0; i < el.children.length; i++) {
          buildTreeRows(el.children[i], depth + 1, parent);
        }
      }
    }

    function toggleExpand(el) {
      if (!state.expanded || !el || !el.children || !el.children.length) return;
      if (state.expanded.has(el)) state.expanded.delete(el);
      else state.expanded.add(el);
      renderTree();
    }

    function expandAncestors(el, doc) {
      ensureExpanded(doc);
      var node = el && el.parentElement;
      while (node) {
        state.expanded.add(node);
        node = node.parentElement;
      }
    }

    function selectElement(el) {
      if (!el || !el.ownerDocument) return;
      state.selected = el;
      state.stylesCache = null;
      var doc = getDoc();
      if (state.open) {
        if (el.ownerDocument === doc) {
          expandAncestors(el, doc);
          renderTree();
          var row = state.rowMap && state.rowMap.get(el);
          if (row && row.scrollIntoView) {
            try { row.scrollIntoView({ block: "nearest" }); } catch (e) { row.scrollIntoView(false); }
          }
        }
        renderCrumbs();
        renderDetails();
      }
      updatePersistentHighlight();
    }

    function renderCrumbs() {
      if (!state.crumbsEl) return;
      state.crumbsEl.textContent = "";
      var el = state.selected;
      if (!el || !el.ownerDocument) {
        var empty = document.createElement("span");
        empty.className = "cs-crumb-empty";
        empty.textContent = "No element selected";
        state.crumbsEl.appendChild(empty);
        return;
      }
      var chain = [];
      var node = el;
      while (node && node.nodeType === 1) {
        chain.push(node);
        node = node.parentElement;
      }
      chain.reverse();
      for (var i = 0; i < chain.length; i++) {
        if (i) {
          var sep = document.createElement("span");
          sep.className = "cs-crumb-sep";
          sep.textContent = "\u203a";
          state.crumbsEl.appendChild(sep);
        }
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cs-crumb-btn";
        btn.textContent = describeElement(chain[i]);
        btn.setAttribute("data-crumb", "1");
        btn.title = describeElement(chain[i]);
        btn._csEl = chain[i];
        state.crumbsEl.appendChild(btn);
      }
    }

    function appendEmpty(pane, text) {
      var div = document.createElement("div");
      div.className = "cs-pane-empty";
      div.textContent = text;
      pane.appendChild(div);
    }

    function renderBoxModel(el) {
      if (!state.boxEl) return;
      state.boxEl.textContent = "";
      if (!el || !el.ownerDocument || el.isConnected === false) {
        appendEmpty(state.boxEl, "Select an element to inspect its box model.");
        return;
      }
      var view = el.ownerDocument.defaultView || window;
      var cs;
      try {
        cs = view.getComputedStyle(el);
      } catch (e) {
        appendEmpty(state.boxEl, "Box model is unavailable for this element.");
        return;
      }
      function num(prop) {
        var v = parseFloat(cs.getPropertyValue(prop));
        return isNaN(v) ? 0 : v;
      }
      var bl = num("border-left-width"), br = num("border-right-width");
      var bt = num("border-top-width"), bb = num("border-bottom-width");
      var pl = num("padding-left"), pr = num("padding-right");
      var pt = num("padding-top"), pb = num("padding-bottom");
      var ml = num("margin-left"), mr = num("margin-right");
      var mt = num("margin-top"), mb = num("margin-bottom");
      var rect;
      try { rect = el.getBoundingClientRect(); } catch (e) { rect = { width: 0, height: 0 }; }
      var cw = Math.max(0, rect.width - bl - br - pl - pr);
      var ch = Math.max(0, rect.height - bt - bb - pt - pb);

      function round(v) { return String(Math.round(v)); }
      function edge(box, kind, side, value) {
        var span = document.createElement("span");
        span.className = "cs-bm-" + side;
        span.textContent = round(value);
        box.appendChild(span);
      }
      function box(kind, top, right, bottom, left, inner) {
        var wrap = document.createElement("div");
        wrap.className = "cs-bm cs-bm-" + kind;
        wrap.title = kind + " \u00b7 top " + round(top) + " right " + round(right) +
          " bottom " + round(bottom) + " left " + round(left);
        edge(wrap, kind, "top", top);
        edge(wrap, kind, "right", right);
        edge(wrap, kind, "bottom", bottom);
        edge(wrap, kind, "left", left);
        if (inner) {
          inner.className += " cs-bm-inner";
          wrap.appendChild(inner);
        }
        return wrap;
      }

      var content = document.createElement("div");
      content.className = "cs-bm cs-bm-content";
      var size = document.createElement("span");
      size.textContent = Math.round(cw) + " \u00d7 " + Math.round(ch);
      content.appendChild(size);

      var padding = box("padding", pt, pr, pb, pl, content);
      var border = box("border", bt, br, bb, bl, padding);
      var margin = box("margin", mt, mr, mb, ml, border);

      var model = document.createElement("div");
      model.className = "cs-box-model";
      model.appendChild(margin);

      var caption = document.createElement("div");
      caption.className = "cs-bm-caption";
      var bits = [
        ["content", Math.round(cw) + " \u00d7 " + Math.round(ch)],
        ["padding", round(pt) + " " + round(pr) + " " + round(pb) + " " + round(pl)],
        ["border", round(bt) + " " + round(br) + " " + round(bb) + " " + round(bl)],
        ["margin", round(mt) + " " + round(mr) + " " + round(mb) + " " + round(ml)],
      ];
      for (var i = 0; i < bits.length; i++) {
        var bit = document.createElement("span");
        bit.textContent = bits[i][0] + ": " + bits[i][1];
        caption.appendChild(bit);
      }

      state.boxEl.appendChild(model);
      state.boxEl.appendChild(caption);
    }

    function renderDetails() {
      if (!state.panel) return;
      state.statusMsg = "";
      var el = state.selected;
      if (!el || !el.ownerDocument || el.isConnected === false) {
        state.htmlInfoEl.textContent = "";
        var msg = el ? "Element is no longer in the document." : "Select an element to inspect its HTML, styles, and attributes.";
        state.htmlEl.textContent = msg;
        state.stylesCache = null;
        state.stylesEl.textContent = "";
        appendEmpty(state.stylesEl, msg);
        renderBoxModel(null);
        state.attrsEl.textContent = "";
        var tr = document.createElement("tr");
        var td = document.createElement("td");
        td.colSpan = 2;
        td.className = "cs-pane-empty";
        td.textContent = msg;
        tr.appendChild(td);
        state.attrsEl.appendChild(tr);
        renderStatus();
        return;
      }

      state.htmlInfoEl.textContent = "";
      var strong = document.createElement("strong");
      strong.textContent = describeElement(el);
      state.htmlInfoEl.appendChild(strong);
      try {
        var rect = el.getBoundingClientRect();
        var size = document.createElement("span");
        size.textContent =
          "  " + Math.round(rect.width) + " \u00d7 " + Math.round(rect.height) +
          " px" + (el.children && el.children.length ? "  \u00b7  " + el.children.length + " children" : "");
        state.htmlInfoEl.appendChild(size);
      } catch (e) {}

      var html = "";
      try { html = el.outerHTML || ""; } catch (e) {}
      if (html.length > 200000) html = html.slice(0, 200000) + "\n\u2026 (truncated)";
      state.htmlEl.innerHTML = highlightHtml(html);

      var list = [];
      try {
        var view = el.ownerDocument.defaultView || window;
        var computed = view.getComputedStyle(el);
        for (var i = 0; i < computed.length; i++) {
          var prop = computed[i];
          list.push([prop, computed.getPropertyValue(prop)]);
        }
        list.sort(function (a, b) {
          return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
        });
      } catch (e) {}
      state.stylesCache = list;
      renderStyleList();

      renderBoxModel(el);

      state.attrsEl.textContent = "";
      var attrs = el.attributes || [];
      if (!attrs.length) {
        var emptyRow = document.createElement("tr");
        var emptyCell = document.createElement("td");
        emptyCell.colSpan = 2;
        emptyCell.className = "cs-pane-empty";
        emptyCell.textContent = "No attributes.";
        emptyRow.appendChild(emptyCell);
        state.attrsEl.appendChild(emptyRow);
      } else {
        for (var a = 0; a < attrs.length; a++) {
          var row = document.createElement("tr");
          var name = document.createElement("td");
          name.textContent = attrs[a].name;
          var value = document.createElement("td");
          value.textContent = attrs[a].value;
          row.appendChild(name);
          row.appendChild(value);
          state.attrsEl.appendChild(row);
        }
      }
      renderStatus();
    }

    function isColorValue(value) {
      return /^#[0-9a-f]{3,8}$/i.test(value) || /^(?:rgba?|hsla?)\(/i.test(value);
    }

    function renderStyleList() {
      if (!state.stylesEl) return;
      state.stylesEl.textContent = "";
      var list = state.stylesCache;
      if (!list) {
        appendEmpty(
          state.stylesEl,
          state.selected ? "Element is no longer in the document." : "Select an element to inspect its computed styles."
        );
        return;
      }
      var filter = (state.styleFilter || "").trim().toLowerCase();
      var frag = document.createDocumentFragment();
      var shown = 0;
      for (var i = 0; i < list.length; i++) {
        var prop = list[i][0];
        var val = list[i][1];
        if (filter && prop.toLowerCase().indexOf(filter) === -1 && val.toLowerCase().indexOf(filter) === -1) continue;
        shown++;
        var row = document.createElement("div");
        row.className = "cs-style-row";
        var name = document.createElement("span");
        name.className = "cs-style-name";
        name.textContent = prop;
        var valWrap = document.createElement("span");
        valWrap.className = "cs-style-val";
        if (isColorValue(val)) {
          var swatch = document.createElement("span");
          swatch.className = "cs-swatch";
          swatch.style.backgroundColor = val;
          valWrap.appendChild(swatch);
        }
        var valText = document.createElement("span");
        valText.textContent = val;
        valWrap.appendChild(valText);
        row.appendChild(name);
        row.appendChild(valWrap);
        frag.appendChild(row);
      }
      if (!shown) appendEmpty(frag, filter ? "No matching styles." : "No computed styles.");
      state.stylesEl.appendChild(frag);
    }

    function setTab(name) {
      state.tab = name;
      if (!state.tabsEl) return;
      var buttons = state.tabsEl.querySelectorAll("button[data-tab]");
      for (var i = 0; i < buttons.length; i++) {
        var on = buttons[i].getAttribute("data-tab") === name;
        buttons[i].classList.toggle("active", on);
        buttons[i].setAttribute("aria-selected", on ? "true" : "false");
      }
      var panes = state.panesEl.querySelectorAll(".cs-pane");
      for (var j = 0; j < panes.length; j++) {
        panes[j].hidden = panes[j].getAttribute("data-pane") !== name;
      }
    }

    function elementRectFor(el) {
      var iframe = getIframe();
      if (!iframe || !el || el.isConnected === false) return null;
      try {
        var r = el.getBoundingClientRect();
        var left = 0;
        var top = 0;
        var win = el.ownerDocument && el.ownerDocument.defaultView;
        var rootWin = iframe.contentWindow;
        var guard = 0;
        while (win && win !== rootWin && guard++ < 32) {
          var fe = win.frameElement;
          if (!fe) break;
          var fr = fe.getBoundingClientRect();
          left += fr.left;
          top += fr.top;
          var pwin = fe.ownerDocument && fe.ownerDocument.defaultView;
          if (!pwin || pwin === win) break;
          win = pwin;
        }
        if (win !== rootWin) return null;
        var base = iframe.getBoundingClientRect();
        return {
          left: base.left + left + r.left,
          top: base.top + top + r.top,
          width: r.width,
          height: r.height,
        };
      } catch (e) {
        return null;
      }
    }

    function hideBox() {
      if (state.hl) state.hl.style.display = "none";
      if (state.label) state.label.style.display = "none";
    }

    function showBox(rect, picking, text) {
      if (!state.hl) return;
      if (!rect) {
        hideBox();
        return;
      }
      var hl = state.hl;
      hl.style.display = "block";
      hl.classList.toggle("cs-pick", !!picking);
      hl.style.left = rect.left + "px";
      hl.style.top = rect.top + "px";
      hl.style.width = Math.max(0, rect.width) + "px";
      hl.style.height = Math.max(0, rect.height) + "px";
      if (text) {
        var lbl = state.label;
        lbl.textContent = text;
        lbl.style.display = "block";
        var vw = window.innerWidth || document.documentElement.clientWidth || 1024;
        var vh = window.innerHeight || document.documentElement.clientHeight || 768;
        var lh = lbl.offsetHeight || 20;
        var lw = lbl.offsetWidth || 120;
        var top = rect.top - lh - 4;
        if (top < 2) top = rect.top + rect.height + 4;
        if (top > vh - lh - 2) top = Math.max(2, vh - lh - 2);
        var left = rect.left;
        if (left > vw - lw - 4) left = Math.max(2, vw - lw - 4);
        if (left < 2) left = 2;
        lbl.style.left = left + "px";
        lbl.style.top = top + "px";
      } else if (state.label) {
        state.label.style.display = "none";
      }
    }

    function updatePersistentHighlight() {
      if (state.picking) return;
      if (!state.open || state.erudaMode || !state.selected || state.selected.isConnected === false) {
        hideBox();
        return;
      }
      var rect = elementRectFor(state.selected);
      if (!rect) {
        hideBox();
        return;
      }
      showBox(rect, false, "");
    }

    function scheduleHighlight() {
      if (!state.open && !state.picking) return;
      if (state.raf) return;
      var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
      state.raf = raf(function () {
        state.raf = 0;
        if (state.picking) {
          if (state.hoverHit) {
            var rect = elementRectFor(state.hoverHit);
            if (rect) showBox(rect, true, describeElement(state.hoverHit));
          }
        } else {
          updatePersistentHighlight();
        }
      });
    }

    function hitTest(clientX, clientY) {
      var iframe = getIframe();
      if (!iframe) return null;
      var base;
      try {
        base = iframe.getBoundingClientRect();
      } catch (e) {
        return null;
      }
      var lx = clientX - base.left;
      var ly = clientY - base.top;
      if (lx < 0 || ly < 0 || lx >= base.width || ly >= base.height) return null;
      var doc;
      try {
        doc = iframe.contentDocument;
      } catch (e) {
        return null;
      }
      if (!doc) return null;
      return hitTestDoc(doc, lx, ly, base.left, base.top);
    }

    function hitTestDoc(doc, x, y, offX, offY) {
      var el = null;
      try {
        el = doc.elementFromPoint(x, y);
      } catch (e) {
        return null;
      }
      if (!el) return null;
      if (el.tagName === "IFRAME" || el.tagName === "FRAME") {
        try {
          var sub = el.contentDocument;
          if (sub) {
            var sr = el.getBoundingClientRect();
            var sx = x - sr.left;
            var sy = y - sr.top;
            if (sx >= 0 && sy >= 0 && sx < sr.width && sy < sr.height) {
              var nested = hitTestDoc(sub, sx, sy, offX + sr.left, offY + sr.top);
              if (nested) return nested;
            }
          }
        } catch (e) {}
      }
      try {
        var er = el.getBoundingClientRect();
        return {
          el: el,
          rect: {
            left: offX + er.left,
            top: offY + er.top,
            width: er.width,
            height: er.height,
          },
        };
      } catch (e) {
        return null;
      }
    }

    function updateShield() {
      if (!state.shield) return;
      var iframe = getIframe();
      if (!iframe) {
        state.shield.style.display = "none";
        return;
      }
      var rect;
      try {
        rect = iframe.getBoundingClientRect();
      } catch (e) {
        state.shield.style.display = "none";
        return;
      }
      if (!rect || rect.width <= 0 || rect.height <= 0) {
        state.shield.style.display = "none";
        return;
      }
      state.shield.style.left = rect.left + "px";
      state.shield.style.top = rect.top + "px";
      state.shield.style.width = rect.width + "px";
      state.shield.style.height = rect.height + "px";
      state.shield.style.display = "block";
    }

    function onShieldMove(e) {
      if (!state.picking) return;
      var hit = hitTest(e.clientX, e.clientY);
      if (!hit) {
        state.hoverHit = null;
        hideBox();
        return;
      }
      state.hoverHit = hit.el;
      showBox(
        hit.rect,
        true,
        describeElement(hit.el) + "  " + Math.round(hit.rect.width) + " \u00d7 " + Math.round(hit.rect.height)
      );
    }

    function clearHover() {
      if (!state.picking) return;
      state.hoverHit = null;
      hideBox();
    }

    function onShieldClick(e) {
      if (!state.picking) return;
      e.preventDefault();
      e.stopPropagation();
      var hit = hitTest(e.clientX, e.clientY);
      stopPick();
      if (!hit || !hit.el) return;
      if (!state.open) openPanel();
      selectElement(hit.el);
    }

    function startPick() {
      ensureUI();
      state.picking = true;
      state.hoverHit = null;
      hideBox();
      updateShield();
      updateChrome();
    }

    function stopPick() {
      state.picking = false;
      state.hoverHit = null;
      if (state.shield) state.shield.style.display = "none";
      if (state.label) state.label.style.display = "none";
      hideBox();
      updateChrome();
      updatePersistentHighlight();
    }

    function refresh() {
      ensureUI();
      var doc = getDoc();
      if (doc !== state.treeDoc) {
        state.treeDoc = doc;
        state.expanded = null;
        state.selected = null;
        state.stylesCache = null;
        state.hoverHit = null;
      } else if (state.selected && state.selected.isConnected === false) {
        state.selected = null;
        state.stylesCache = null;
      }
      if (state.open && !state.erudaMode) {
        renderTree();
        renderCrumbs();
        renderDetails();
      }
      if (state.picking) updateShield();
      updatePersistentHighlight();
    }

    function openPanel() {
      ensureUI();
      state.open = true;
      state.erudaMode = false;
      state.erudaToken = (state.erudaToken || 0) + 1;
      teardownEruda();
      state.statusMsg = "";
      state.panel.hidden = false;
      updateChrome();
      syncDoc();
      renderTree();
      renderCrumbs();
      renderDetails();
      setTab(state.tab);
      if (state.picking) updateShield();
      updatePersistentHighlight();
    }

    function closePanel() {
      state.open = false;
      state.erudaMode = false;
      state.erudaToken = (state.erudaToken || 0) + 1;
      teardownEruda();
      if (state.panel) state.panel.hidden = true;
      if (state.picking) stopPick();
      hideBox();
      updateChrome();
    }

    function togglePanel() {
      if (!state.open) {
        openPanel();
      } else if (state.erudaMode) {
        switchToElements();
      } else {
        closePanel();
      }
    }

    function openSource() {
      if (typeof opts.viewSource === "function") {
        opts.viewSource();
        return;
      }
      if (typeof opts.navigate === "function") {
        var url = "";
        try { url = opts.getUrl ? opts.getUrl() : ""; } catch (e) {}
        if (url && !isViewSourceUrl(url) && /^https?:/i.test(url)) opts.navigate("view-source:" + url);
      }
    }

    function handleKey(e) {
      if (!e || !e.key) return;
      var key = String(e.key).toLowerCase();
      var mod = e.ctrlKey || e.metaKey;
      if (key === "f12" || (mod && e.shiftKey && key === "i")) {
        e.preventDefault();
        e.stopPropagation();
        togglePanel();
        return;
      }
      if (mod && e.shiftKey && key === "c") {
        e.preventDefault();
        e.stopPropagation();
        if (state.erudaMode) switchToElements();
        if (state.picking) stopPick();
        else startPick();
        return;
      }
      if (mod && !e.shiftKey && !e.altKey && key === "u") {
        e.preventDefault();
        e.stopPropagation();
        openSource();
        return;
      }
      if (mod && !e.shiftKey && !e.altKey && key === "f") {
        if (!state.open || state.erudaMode) return;
        e.preventDefault();
        e.stopPropagation();
        if (state.treeFilterEl) {
          state.treeFilterEl.focus();
          if (state.treeFilterEl.select) state.treeFilterEl.select();
        }
        return;
      }
      if (key === "escape") {
        if (state.picking) {
          e.preventDefault();
          e.stopPropagation();
          stopPick();
          return;
        }
        if (state.open) {
          e.preventDefault();
          e.stopPropagation();
          if (state.erudaMode) switchToElements();
          else closePanel();
        }
      }
    }

    function resolveOpenUrl(raw, doc) {
      if (!raw) return "";
      var abs;
      try {
        var base = (doc && doc.baseURI) || window.location.href;
        var str = String(raw).trim();
        if (str.charAt(0) === "#") return "";
        if (/^\/(?:net|vendor)\//i.test(str)) base = window.location.href;
        abs = new URL(str, base).href;
      } catch (e) {
        return "";
      }
      if (typeof opts.resolveLinkUrl === "function") {
        try {
          var mapped = opts.resolveLinkUrl(abs);
          if (mapped) abs = String(mapped);
        } catch (e) {}
      }
      if (isViewSourceUrl(abs)) return canonicalViewSource(abs) || abs;
      if (/^https?:/i.test(abs)) return abs;
      return "";
    }

    function onFrameClick(e) {
      if (!opts.openTab) return;
      if (e.defaultPrevented) return;
      if (typeof e.button === "number" && e.button !== 0) return;
      var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      if (a.hasAttribute("download")) return;
      var doc = a.ownerDocument;
      var baseTarget = "";
      try {
        var baseEl = doc.querySelector("base[target]");
        if (baseEl) baseTarget = baseEl.getAttribute("target") || "";
      } catch (err) {}
      var target = String(a.getAttribute("target") || baseTarget || "").toLowerCase();
      if (target !== "_blank") return;
      var raw = a.getAttribute("data-sf-href") || a.href || a.getAttribute("href") || "";
      if (!raw || raw.charAt(0) === "#" || /^(?:javascript|mailto|tel):/i.test(raw)) return;
      var url = resolveOpenUrl(raw, doc);
      if (!url) return;
      e.preventDefault();
      opts.openTab(url);
    }

    function patchFrameOpen(win, doc) {
      if (!win) return;
      try {
        if (win.__csOpenPatched) return;
        var nativeOpen = win.open;
        if (typeof nativeOpen !== "function") return;
        win.__csOpenPatched = true;
        win.open = function (url) {
          if (opts.openTab && url != null && String(url) !== "") {
            var resolved = resolveOpenUrl(String(url), doc);
            if (resolved) {
              opts.openTab(resolved);
              return null;
            }
          }
          return nativeOpen.apply(win, arguments);
        };
      } catch (e) {}
    }

    function attachFrame(iframe) {
      if (!iframe) return;
      var doc;
      var win;
      try {
        doc = iframe.contentDocument;
        win = iframe.contentWindow;
      } catch (e) {
        return;
      }
      if (!doc || !win) return;
      if (state.attachedDocs) {
        if (state.attachedDocs.has(doc)) return;
        state.attachedDocs.add(doc);
      }
      try {
        win.addEventListener("keydown", handleKey, true);
        win.addEventListener("scroll", scheduleHighlight, true);
        win.addEventListener("resize", scheduleHighlight);
        doc.addEventListener("click", onFrameClick, true);
      } catch (e) {}
      patchFrameOpen(win, doc);
    }

    function bindFrame(iframe) {
      if (!iframe) return;
      if (state.boundIframes) {
        if (state.boundIframes.has(iframe)) return;
        state.boundIframes.add(iframe);
      }
      iframe.addEventListener("load", function () {
        attachFrame(iframe);
        if (state.activeIframe !== iframe && getIframe() !== iframe) return;
        syncDoc();
        if (state.open) {
          if (state.erudaMode) {
            enableErudaForActive();
          } else {
            renderTree();
            renderCrumbs();
            renderDetails();
          }
        }
        updatePersistentHighlight();
      });
      attachFrame(iframe);
    }

    function activateFrame(iframe) {
      var prev = state.activeIframe;
      if (state.open && state.erudaMode && prev && prev !== iframe) {
        tearDownErudaInFrame(prev);
      }
      state.activeIframe = iframe || null;
      if (state.activeIframe) attachFrame(state.activeIframe);
      syncDoc();
      if (state.open) {
        if (state.erudaMode) {
          enableErudaForActive();
        } else {
          renderTree();
          renderCrumbs();
          renderDetails();
          updatePersistentHighlight();
        }
      }
      if (state.picking) {
        state.hoverHit = null;
        hideBox();
        updateShield();
      }
    }

    window.addEventListener("keydown", handleKey, true);
    window.addEventListener("resize", function () {
      if (state.picking) updateShield();
      scheduleHighlight();
    });
    window.addEventListener("scroll", scheduleHighlight, true);

    if (opts.button) {
      opts.button.setAttribute("aria-pressed", "false");
      opts.button.addEventListener("click", function (e) {
        e.preventDefault();
        togglePanel();
      });
    }

    return {
      open: openPanel,
      close: closePanel,
      toggle: togglePanel,
      pick: startPick,
      stopPick: stopPick,
      refresh: refresh,
      bindFrame: bindFrame,
      activateFrame: activateFrame,
      isOpen: function () { return state.open; },
      isPicking: function () { return state.picking; },
      isEruda: function () { return !!(state.open && state.erudaMode); },
    };
  }

  window.CSProxyFeatures = {
    isViewSourceUrl: isViewSourceUrl,
    viewSourceTarget: viewSourceTarget,
    canonicalViewSource: canonicalViewSource,
    isValidHttpUrl: isValidHttpUrl,
    decodeText: decodeText,
    highlightHtml: highlightHtml,
    renderSourceDocument: renderSourceDocument,
    describeElement: describeElement,
    createInspector: createInspector,
  };
})();
