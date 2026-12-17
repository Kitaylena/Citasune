// Shared transport preferences. Keep independent of homepage initialization.
(function () {
  "use strict";
function getProxyTransport() {
  try { return localStorage.getItem("gnProxyTransport") === "epoxy" ? "epoxy" : "libcurl"; }
  catch (e) { return "libcurl"; }
}

async function setProxyTransport(value, feedback) {
  if (value !== "libcurl" && value !== "epoxy") return false;
  const status = feedback || document.getElementById("settingsTransportStatus") || document.getElementById("proxyTransportStatus");
  if (status) { status.dataset.state = "busy"; status.textContent = "Saving your connection preference…"; }
  let previous = null, stored = false, phase = "apply";
  try {
    const onProxyPage = !!document.getElementById("sj-transport-menu");
    if (onProxyPage && typeof window.__setProxyTransport !== "function") {
      throw new Error("The proxy is not ready. Reload this page, then try again.");
    }
    phase = "save";
    previous = localStorage.getItem("gnProxyTransport");
    localStorage.setItem("gnProxyTransport", value);
    stored = true;
    phase = "apply";
    if (typeof window.__setProxyTransport === "function") await window.__setProxyTransport(value);
    if (status) { status.dataset.state = "success"; status.textContent = "Connection preference saved. Automatic fallback stays on."; }
    return true;
  } catch (error) {
    if (stored) {
      try {
        if (previous === null) localStorage.removeItem("gnProxyTransport");
        else localStorage.setItem("gnProxyTransport", previous);
      } catch (restoreError) { console.error("[proxy] could not restore preference:", restoreError); }
    }
    console.error("[proxy] transport selection failed:", error);
    if (status) {
      status.dataset.state = "error";
      status.textContent = phase === "save"
        ? "Your browser could not save this preference. Allow site storage and try again."
        : "Connection was not changed. " + error.message;
    }
    return false;
  }
}

function getWispServer() {
  try {
    return localStorage.getItem("gnWisp") ||
      (typeof DEFAULT_WISP !== "undefined" ? DEFAULT_WISP : "");
  } catch (e) {
    return typeof DEFAULT_WISP !== "undefined" ? DEFAULT_WISP : "";
  }
}

function normalizeWispServer(value) {
  const url = String(value || "").trim();
  let parsed;
  try { parsed = new URL(url); }
  catch (e) { throw new Error("Enter a valid Wisp server URL."); }
  if ((parsed.protocol !== "ws:" && parsed.protocol !== "wss:") || !parsed.hostname) {
    throw new Error("Wisp server URLs must use ws:// or wss://.");
  }
  return /\/$/.test(url) ? url : url + "/";
}

async function setWispServer(value, feedback) {
  const status = feedback || document.getElementById("proxyTransportStatus");
  let previous = null, stored = false;
  try {
    const url = normalizeWispServer(value);
    const onProxyPage = !!document.getElementById("sj-transport-menu");
    if (onProxyPage && typeof window.__setProxyWisp !== "function") {
      throw new Error("The proxy is not ready. Reload this page, then try again.");
    }
    if (status) { status.dataset.state = "busy"; status.textContent = "Changing Wisp server…"; }
    previous = localStorage.getItem("gnWisp");
    localStorage.setItem("gnWisp", url);
    stored = true;
    if (onProxyPage) {
      sessionStorage.removeItem("gnWispActive");
      await window.__setProxyWisp(url);
    }
    if (status) { status.dataset.state = "success"; status.textContent = "Wisp server saved. Automatic fallback stays on."; }
    return true;
  } catch (error) {
    if (stored) {
      try {
        if (previous === null) localStorage.removeItem("gnWisp");
        else localStorage.setItem("gnWisp", previous);
      } catch (restoreError) { console.error("[proxy] could not restore Wisp preference:", restoreError); }
    }
    console.error("[proxy] Wisp selection failed:", error);
    if (status) {
      status.dataset.state = "error";
      status.textContent = "Wisp server was not changed. " + error.message;
    }
    return false;
  }
}

  window.CSProxyTransport = { get: getProxyTransport, set: setProxyTransport };
  window.CSProxyWisp = { get: getWispServer, set: setWispServer };
})();
