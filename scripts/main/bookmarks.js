// Bookmark bar for the proxy browser chrome.
//
// The bar lives in pages/proxy.html and is shared by both the multi-file proxy
// (proxybrowser.js) and the single-file proxy (sfproxy.js). Those scripts call
// CSBookmarks.attach() with callbacks for the active tab, then refresh() when
// the active URL or title changes.
(function () {
  "use strict";

  var STORAGE_KEY = "gnBookmarks";
  var MAX_BOOKMARKS = 200;
  var DEFAULT_BOOKMARKS = [
    { name: "YouTube", url: "https://www.youtube.com/" },
    { name: "Discord", url: "https://discord.com/app" },
    { name: "TikTok", url: "https://www.tiktok.com/" },
    { name: "Spotify", url: "https://open.spotify.com/" },
    { name: "GitHub", url: "https://github.com/" },
    { name: "Instagram", url: "https://www.instagram.com/" },
  ];

  var barEl = document.getElementById("sj-bookmarks");
  var listEl = barEl ? barEl.querySelector(".sj-bm-list") : null;
  var starBtn = document.getElementById("sj-bookmark");
  var context = null;
  var items = load();

  function defaultItems() {
    return DEFAULT_BOOKMARKS.map(function (item) {
      return { name: item.name, url: item.url };
    });
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./i, "");
    } catch (e) {
      return "bookmark";
    }
  }

  function validUrl(raw) {
    if (!raw) return "";
    try {
      var u = new URL(String(raw).trim());
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      return u.href;
    } catch (e) {
      return "";
    }
  }

  function bookmarkKey(url) {
    try {
      var u = new URL(url);
      return u.origin + u.pathname.replace(/\/+$/, "") + u.search;
    } catch (e) {
      return String(url || "");
    }
  }

  function sameUrl(a, b) {
    var ka = bookmarkKey(validUrl(a));
    var kb = bookmarkKey(validUrl(b));
    return !!ka && ka === kb;
  }

  function cleanName(raw, url) {
    var name = String(raw || "").replace(/\s+/g, " ").trim();
    if (!name || /^new tab$/i.test(name)) name = hostOf(url);
    return name.slice(0, 80) || hostOf(url);
  }

  function load() {
    var raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      raw = null;
    }
    if (raw == null) return defaultItems();
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return defaultItems();
      var out = [];
      var seen = Object.create(null);
      parsed.forEach(function (item) {
        if (!item || typeof item !== "object") return;
        var url = validUrl(item.url);
        if (!url) return;
        var key = bookmarkKey(url);
        if (seen[key]) return;
        seen[key] = 1;
        out.push({ name: cleanName(item.name || item.title, url), url: url });
      });
      return out;
    } catch (e) {
      return defaultItems();
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {}
  }

  function isBookmarked(url) {
    var clean = validUrl(url);
    if (!clean) return false;
    for (var i = 0; i < items.length; i++) {
      if (sameUrl(items[i].url, clean)) return true;
    }
    return false;
  }

  function addBookmark(item) {
    if (!item) return null;
    var url = validUrl(item.url);
    if (!url) return null;
    if (isBookmarked(url)) return null;
    var entry = { name: cleanName(item.name || item.title, url), url: url };
    items.push(entry);
    if (items.length > MAX_BOOKMARKS) items = items.slice(items.length - MAX_BOOKMARKS);
    persist();
    renderBar();
    syncStar();
    return entry;
  }

  function removeBookmark(url) {
    var clean = validUrl(url);
    if (!clean) return false;
    var before = items.length;
    items = items.filter(function (item) {
      return !sameUrl(item.url, clean);
    });
    if (items.length === before) return false;
    persist();
    renderBar();
    syncStar();
    return true;
  }

  function iconFor(url) {
    try {
      var host = new URL(url).hostname;
      return "https://www.google.com/s2/favicons?sz=64&domain=" + encodeURIComponent(host);
    } catch (e) {
      return "";
    }
  }

  function renderBar() {
    if (!listEl) return;
    listEl.textContent = "";
    if (!items.length) {
      var empty = document.createElement("span");
      empty.className = "sj-bm-empty";
      empty.textContent = "No bookmarks yet — click the star to save this page";
      listEl.appendChild(empty);
      return;
    }

    var frag = document.createDocumentFragment();
    items.forEach(function (item) {
      var wrap = document.createElement("div");
      wrap.className = "sj-bm-item";
      wrap.setAttribute("role", "listitem");
      wrap._csBookmarkUrl = item.url;

      var link = document.createElement("button");
      link.type = "button";
      link.className = "sj-bm-link";
      link.title = item.url;
      link._csBookmarkUrl = item.url;

      var fav = document.createElement("span");
      fav.className = "sj-bm-fav";

      var fallback = document.createElement("span");
      fallback.className = "sj-bm-fallback";
      fallback.textContent = (item.name || hostOf(item.url)).charAt(0).toUpperCase() || "?";
      fallback.style.display = "none";

      var img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.src = iconFor(item.url);
      img.addEventListener("error", function () {
        img.style.display = "none";
        fallback.style.display = "inline-flex";
      });

      fav.appendChild(img);
      fav.appendChild(fallback);

      var name = document.createElement("span");
      name.className = "sj-bm-name";
      name.textContent = item.name;

      link.appendChild(fav);
      link.appendChild(name);

      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "sj-bm-remove";
      remove.title = "Remove bookmark";
      remove.setAttribute("aria-label", "Remove bookmark " + item.name);
      remove.textContent = "\u00d7";

      wrap.appendChild(link);
      wrap.appendChild(remove);
      frag.appendChild(wrap);
    });
    listEl.appendChild(frag);
  }

  function syncStar() {
    if (!starBtn) return;
    var url = "";
    if (context && typeof context.getUrl === "function") {
      try {
        url = context.getUrl() || "";
      } catch (e) {}
    }
    url = validUrl(url);
    var active = !!url && isBookmarked(url);
    starBtn.disabled = !url;
    starBtn.classList.toggle("cs-bm-on", active);
    starBtn.setAttribute("aria-pressed", active ? "true" : "false");
    starBtn.title = !url ? "Bookmark this page" : active ? "Remove bookmark" : "Bookmark this page";
  }

  function toggleCurrent() {
    var raw = "";
    if (context && typeof context.getUrl === "function") {
      try {
        raw = context.getUrl() || "";
      } catch (e) {}
    }
    var url = validUrl(raw);
    if (!url) return;
    if (isBookmarked(url)) {
      removeBookmark(url);
      return;
    }
    var title = "";
    if (context && typeof context.getTitle === "function") {
      try {
        title = context.getTitle() || "";
      } catch (e) {}
    }
    addBookmark({ name: title, url: url });
  }

  function openBookmark(url, openInNewTab) {
    if (!url || !context) return;
    if (openInNewTab && typeof context.openTab === "function") {
      context.openTab(url);
    } else if (typeof context.navigate === "function") {
      context.navigate(url);
    }
  }

  function refresh() {
    syncStar();
  }

  if (listEl) {
    listEl.addEventListener("click", function (e) {
      var target = e.target && e.target.closest ? e.target.closest(".sj-bm-remove, .sj-bm-link") : null;
      if (!target) return;
      var wrap = target.closest(".sj-bm-item");
      var url = (wrap && wrap._csBookmarkUrl) || target._csBookmarkUrl;
      if (!url) return;
      if (target.classList.contains("sj-bm-remove")) {
        e.preventDefault();
        e.stopPropagation();
        removeBookmark(url);
        return;
      }
      e.preventDefault();
      openBookmark(url, e.ctrlKey || e.metaKey || e.shiftKey);
    });

    listEl.addEventListener("auxclick", function (e) {
      if (e.button !== 1) return;
      var link = e.target && e.target.closest ? e.target.closest(".sj-bm-link") : null;
      if (!link) return;
      var wrap = link.closest(".sj-bm-item");
      var url = (wrap && wrap._csBookmarkUrl) || link._csBookmarkUrl;
      if (!url) return;
      e.preventDefault();
      openBookmark(url, true);
    });
  }

  if (starBtn) {
    starBtn.addEventListener("click", function (e) {
      e.preventDefault();
      toggleCurrent();
    });
  }

  window.addEventListener("storage", function (e) {
    if (e.key !== STORAGE_KEY) return;
    items = load();
    renderBar();
    syncStar();
  });

  renderBar();
  syncStar();

  window.CSBookmarks = {
    attach: function (ctx) {
      context = ctx || null;
      refresh();
    },
    refresh: refresh,
    list: function () {
      return items.map(function (item) {
        return { name: item.name, url: item.url };
      });
    },
    add: addBookmark,
    remove: removeBookmark,
    toggle: toggleCurrent,
    isBookmarked: isBookmarked,
  };
})();
