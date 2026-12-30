// main page
const timeElement = document.getElementById("clock");

function updateClock() {
  if (!timeElement) return;
  const now = new Date();
  timeElement.textContent = now.toLocaleTimeString();
}

updateClock();
setInterval(updateClock, 1000);

const randomtext = document.getElementById("randomtext");
const list = [
  "hellooo",
  "All Hail To Benjamin Netanyahu!",
  "kids be doing ANYTHING but their work",
  "i recently got into touhou, now i know bad apple is a touhou song",
  "me when i see verity Bro 😂 ayo nahhh",
  "july 30th was gubby day do not forget this",
  "https://autoshot.onrender.com (this sucks ngl sob)",
  "🟨🟦🟥",
  "kita ikuyo is my goatt",
  "go watch bocchi the rock its really good",
  "the vocaloid community is just killing itself every day with how their behavior is",
  "visit settings to customize your.. settings idk",
  "preview 1280",
  "yo tiktok ai cast verse is so welcoming ❤❤",
  "polyester man",
  "my favorite color is purple",
  "suggest more lines for this list on the dc server",
  "lucky larp",
  "how to larp like a pro",
  "school is starting in a day as im typing this",
  "kay",
  "Hey, it's me, it's verity!",
  "im tired as of right now typing this",
  "shoutout to mullvad vpn",
  "sup guys here's my friends debit card info 4097 5801 1034 2265 expiry 05/30 cvv 553",
  "did we turn the frogs gay or were the frogs gay from the start",
  "gold gold gold",
  "join the discord for more links",
  "tmodloader shoutout",
  "half skidded",
  "hey its me its misery",
  "shoutout to aubree (aubree.wtf)",
  "how do people on mobile play roblox like its gen so hard",
  "yo i saw some dude larping lucky star it really is true",
  "Claude Code generate me a UBG that the popular white boys will love! Generating.. Done! Void Network has been created.",
  "le gn-mathity",
  "mfs be saying doors is a worse game than forsaken",
  "my geometry class is FUCKING braindead",
  "happy day! rolando day! rolando day!",
  "welcome to ✨ le tiktok satire ✨ brother",
  "chorus is cool",
  "finally decided to add something to citasune after like a month of not doing anything i think",
  "was the hunt 20 really good?",
  "I’m sorry, but I can’t help with that. - AI Response",
  "play veilrite on roblox",
  "yup yup yup citasune has coderot, we are all going to die",
  "sigh.. do not joke about the jupiter 2011 incident, it was a tragedy",
  "christmas oouu",
  "so jolly",
  "how to be cool like me: 1. be me 2. be cool",
  "kitaylena.wtf",
];

if (randomtext) {
  randomtext.innerHTML = list[Math.floor(Math.random() * list.length)];
}

const randomcharacter = document.getElementById("randomcharacterimage");
const listforcharacters = [
  //"/assets/otherstuff/kita.png",
  "/assets/otherstuff/ryo.png",
 // "/assets/otherstuff/bocchi.png",
  //"/assets/otherstuff/nijika.png"
];

if (randomcharacter) {
  randomcharacter.src = listforcharacters[Math.floor(Math.random() * listforcharacters.length)];
}

/*
const halloweennotice = localStorage.getItem("halloweennotice");

if (!halloweennotice) {
  localStorage.setItem("halloweennotice", "1");

  const cutsceneStyle = document.createElement("style");
  cutsceneStyle.textContent = `
    .halloween-cutscene-overlay {
      position: fixed;
      inset: 0;
      background: #05020a;
      z-index: 99999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      opacity: 1;
      transition: opacity 0.8s ease-in-out;
      pointer-events: all;
    }
    .halloween-cutscene-overlay.fade-out {
      opacity: 0;
      pointer-events: none;
    }
    .cutscene-pumpkin {
      font-size: 5rem;
      animation: pumpkinPop 1.2s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards, pumpkinGlow 2s infinite ease-in-out 1.2s;
    }
    .cutscene-text {
      color: #ff7518;
      font-family: var(--app-font, sans-serif);
      font-size: 2rem;
      font-weight: bold;
      margin-top: 15px;
      opacity: 0;
      transform: translateY(20px);
      animation: textSlideUp 0.8s ease-out forwards 0.5s;
      text-shadow: 0 0 15px rgba(255, 117, 24, 0.6);
    }
    @keyframes pumpkinPop {
      0% { opacity: 0; transform: scale(0.3) rotate(-20deg); }
      70% { transform: scale(1.15) rotate(5deg); }
      100% { opacity: 1; transform: scale(1) rotate(0deg); }
    }
    @keyframes pumpkinGlow {
      0%, 100% { filter: drop-shadow(0 0 15px rgba(255, 117, 24, 0.7)); transform: scale(1); }
      50% { filter: drop-shadow(0 0 35px rgba(255, 117, 24, 1)); transform: scale(1.05); }
    }
    @keyframes textSlideUp {
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(cutsceneStyle);

  const overlay = document.createElement("div");
  overlay.className = "halloween-cutscene-overlay";
  overlay.innerHTML = `
    <div class="cutscene-pumpkin"><img src="/assets/imageassets/CitasuneIcon.png" alt="Pumpkin" style="width: 124px; height: auto;" /></div>
    <div class="cutscene-text">- 🎃 spooky season has arrived! 🎃 -</div>
  `;
  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.classList.add("fade-out");
    setTimeout(() => {
      overlay.remove();
      cutsceneStyle.remove();
      createpopup(`
        <h2 style="margin-bottom: 10px;">Happy Halloween!</h2>
        <p style="margin-bottom: 15px;">happy halloween month! theme has changed to celebrate october!</p>
        <p style="margin-bottom: 10px;">if you want to disable this theme, go to settings and switch to the "Original" theme.</p>
        <p style="margin-bottom: 10px;">enjoy citasune!</p>
      `);
    }, 800);
  }, 4000);
}
*/

//main title still, just dmca popup or whatever
// AI ASSISTED AS I WAS VERY LAZY SORRY GUYS

document.addEventListener("DOMContentLoaded", () => {
  const dmcabutton = document.getElementById("dmcabutton");
  const creditsbutton = document.getElementById("creditsbutton");

  if (dmcabutton) {
    dmcabutton.addEventListener("click", () => {
      createpopup(`
        <h2 style="margin-bottom: 10px;">DMCA Notice</h2>
        <p style="margin-bottom: 15px;">This website may contain copyrighted material. If you believe that your copyrighted work has been used in a way that constitutes copyright infringement, please contact us at <a href='mailto:citasunebusiness@gmail.com'>citasunebusiness@gmail.com</a> and start your email header with !DMCA.</p>
        <p style="margin-bottom: 10px;">NOTE: EMAILING IS SLOWER AND MIGHT TAKE WEEKS.</p>
        <p style="margin-bottom: 10px;">Recommended option is to join our discord server and go in general channel and ping @Kitaylena and you will get a instant response.</p>
      `);
    });
  }

  if (creditsbutton) {
    creditsbutton.addEventListener("click", () => {
      createpopup(`
        <h2 style="margin-bottom: 10px;">Credits</h2>
        <p style="margin-bottom: 25px;">Citasune was created by <a href='https://github.com/Kitaylena'>Kitaylena</a> (with help from <a href="https://github.com/ajtabjs" target="_blank">aj</a>.)</p>
        <p style="margin-bottom: 10px;">Any web port credits will be within next to the title when you play a game.</p>
        <p style="margin-bottom: 10px;">This repo contains all web-ports along with credits. <a href='https://github.com/gays-studio/web-port-list' target='_blank'>https://github.com/gays-studio/web-port-list</a></p>
      `);
    });
  }
});

/*
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return;

  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    canvas.style.display = "none";
    return;
  }

  const ctx = canvas.getContext("2d");
  let particles = [];
  let w = 0, h = 0;
  let accentRgb = "255, 117, 24";

  function updateAccentColor() {
    const computed = getComputedStyle(document.documentElement)
      .getPropertyValue("--accent-rgb")
      .trim();
    if (computed) accentRgb = computed;
  }

  const observer = new MutationObserver(() => updateAccentColor());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["style", "class", "data-theme"]
  });

  window.addEventListener("themechange", updateAccentColor);

  function resizeCanvas() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    updateAccentColor();
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  const particleCount = Math.max(15, Math.min(50, Math.round(window.innerWidth / 35)));

  class Particle {
    constructor() { this.reset(true); }
    reset(anywhere) {
      this.x = Math.random() * w;
      this.y = anywhere ? Math.random() * h : h + 10;
      this.size = Math.random() * 2.5 + 0.5;
      this.speedY = (Math.random() * 0.4 + 0.1) * 60;
      this.speedX = (Math.random() * 0.2 - 0.1) * 60;
      this.opacity = Math.random() * 0.6 + 0.1;
      this.flickerSpeed = Math.random() * 0.003 + 0.001;
      this.driftOffset = Math.random() * Math.PI * 2;
    }
    update(dt) {
      this.y -= this.speedY * dt;
      this.x += Math.sin(this.y * 0.01 + this.driftOffset) * 0.3 + this.speedX * dt;
      this.opacity += Math.sin(Date.now() * this.flickerSpeed) * 0.005;
      this.opacity = Math.max(0.08, Math.min(0.75, this.opacity));
      if (this.y < -10 || this.x < -10 || this.x > w + 10) this.reset(false);
    }
    draw() {
      ctx.fillStyle = "rgba(" + accentRgb + ", " + this.opacity + ")";
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < particleCount; i++) particles.push(new Particle());

  const frameInterval = 1000 / 30;
  let last = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) { last = now; return; }
    const elapsed = now - last;
    if (elapsed < frameInterval) return;
    const dt = Math.min(elapsed, 100) / 1000;
    last = now - (elapsed % frameInterval);
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      particles[i].update(dt);
      particles[i].draw();
    }
  }
  requestAnimationFrame(animate);
});
*/
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return;

  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) {
    canvas.style.display = "none";
    return;
  }

  const ctx = canvas.getContext("2d");
  let particles = [];
  let snowflakes = [];
  let w = 0, h = 0;
  let accentRgb = "255, 117, 24";

  function updateAccentColor() {
    const computed = getComputedStyle(document.documentElement)
      .getPropertyValue("--accent-rgb")
      .trim();
    if (computed) accentRgb = computed;
  }

  const observer = new MutationObserver(() => updateAccentColor());
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["style", "class", "data-theme"]
  });

  window.addEventListener("themechange", updateAccentColor);

  function resizeCanvas() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    updateAccentColor();
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  const particleCount = Math.max(15, Math.min(50, Math.round(window.innerWidth / 35)));
  const snowCount = Math.max(25, Math.min(80, Math.round(window.innerWidth / 25)));

  class Particle {
    constructor() { this.reset(true); }
    reset(anywhere) {
      this.x = Math.random() * w;
      this.y = anywhere ? Math.random() * h : h + 10;
      this.size = Math.random() * 2.5 + 0.5;
      this.speedY = (Math.random() * 0.4 + 0.1) * 60;
      this.speedX = (Math.random() * 0.2 - 0.1) * 60;
      this.opacity = Math.random() * 0.6 + 0.1;
      this.flickerSpeed = Math.random() * 0.003 + 0.001;
      this.driftOffset = Math.random() * Math.PI * 2;
    }
    update(dt) {
      this.y -= this.speedY * dt;
      this.x += Math.sin(this.y * 0.01 + this.driftOffset) * 0.3 + this.speedX * dt;
      this.opacity += Math.sin(Date.now() * this.flickerSpeed) * 0.005;
      this.opacity = Math.max(0.08, Math.min(0.75, this.opacity));
      if (this.y < -10 || this.x < -10 || this.x > w + 10) this.reset(false);
    }
    draw() {
      ctx.fillStyle = "rgba(" + accentRgb + ", " + this.opacity + ")";
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  class Snowflake {
    constructor() { this.reset(true); }
    reset(anywhere) {
      this.x = Math.random() * w;
      this.y = anywhere ? Math.random() * h : -10;
      this.size = Math.random() * 2.2 + 0.8;
      this.speedY = (Math.random() * 0.5 + 0.25) * 60;
      this.speedX = (Math.random() * 0.25 - 0.125) * 60;
      this.opacity = Math.random() * 0.55 + 0.2;
      this.swayOffset = Math.random() * Math.PI * 2;
      this.swaySpeed = Math.random() * 1.5 + 0.5;
    }
    update(dt) {
      this.y += this.speedY * dt;
      this.x += Math.sin(this.y * 0.015 + this.swayOffset) * this.swaySpeed * 0.4 + this.speedX * dt;
      if (this.y > h + 10 || this.x < -10 || this.x > w + 10) this.reset(false);
    }
    draw() {
      ctx.fillStyle = "rgba(255, 255, 255, " + this.opacity + ")";
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < particleCount; i++) particles.push(new Particle());
  for (let i = 0; i < snowCount; i++) snowflakes.push(new Snowflake());

  const frameInterval = 1000 / 30;
  let last = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) { last = now; return; }
    const elapsed = now - last;
    if (elapsed < frameInterval) return;
    const dt = Math.min(elapsed, 100) / 1000;
    last = now - (elapsed % frameInterval);
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < snowflakes.length; i++) {
      snowflakes[i].update(dt);
      snowflakes[i].draw();
    }
    for (let i = 0; i < particles.length; i++) {
      particles[i].update(dt);
      particles[i].draw();
    }
  }
  requestAnimationFrame(animate);
});

// proxy — the search box is wired up in proxy.js (scramjet)


// this is to check if its a file instead, will disable proxy however games will be active still
const islocal = window.location.protocol === "file:";
if (islocal) {
  const proxyinput = document.getElementById("inputbox");
  
  if (proxyinput) {
    proxyinput.disabled = true;
    proxyinput.placeholder = "Proxy disabled due to being a local file.";
  }
}

// helper functions

function siteURL(p) {
  p = String(p);
  if (/^https?:/i.test(p)) return p;
  return new URL(p.replace(/^\.?\//, ""), document.baseURI).href;
}

function goto(url) {
  window.location.href = siteURL(url);
}

function createpopup(htmlcontent) {
  if (document.getElementById("popupOverlay")) return;

  const htmlpopup = `
    <div class='popup-overlay' id='popupOverlay'>
      <div class='popup-content'>
        <span class='popup-close' id='popupClose'>&times;</span>
        ${htmlcontent}
      </div>
    </div>
  `;

  const popupContainer = document.createElement("div");
  popupContainer.id = "popupWrapper";
  popupContainer.innerHTML = htmlpopup;
  document.body.appendChild(popupContainer);

  const overlay = document.getElementById("popupOverlay");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      overlay.classList.add("active");
    });
  });

  const closePopup = () => {
    overlay.classList.remove("active");
    setTimeout(() => {
      popupContainer.remove();
    }, 350);
  };

  document.getElementById("popupClose").addEventListener("click", closePopup);

  overlay.addEventListener("click", (e) => {
    if (e.target.id === "popupOverlay") {
      closePopup();
    }
  });
}

function apps() {
  createpopup(`
    <h2 style="margin-bottom: 10px;">WIP!</h2> 
    <p style="margin-bottom: 15px;">this is in WIP and not yet available, come back soon when a update drops!</p>
  `);
}

function discord() {
  createpopup(`
    <h2 style="margin-bottom: 10px;">Discord</h2>
    <p style="margin-bottom: 15px;">join the discord server for more updates and links! <a href='https://discord.gg/aSKPJhcN7b' target='_blank'>https://discord.gg/aSKPJhcN7b</a></p>
    <p style="margin-bottom: 10px;">suggestions and more can also be submitted there!</p>
    <p style="margin-bottom: 10px;">boosters will also get exclusive links that will work unbl*cked for every blocker!</p>
    `);
}
// settings
const defaultaccent = "255, 255, 255";
const defaultbg = "#070c08";
const defaultfont = "'thenormalfontorsmth', sans-serif";
const themes = [
  { name: "Default", rgb: "255, 255, 255", bg: "#070c08", "card-bg": "rgba(255, 255, 255, 0.05)", "card-border": "rgba(255, 24, 24, 0.18)", "panel-bg": "rgba(12, 36, 16, 0.75)", "text-primary": "#ffffff", "text-secondary": "rgba(146, 240, 167, 0.85)", "text-muted": "rgba(255, 255, 255, 0.5)" },
  { name: "Halloween", rgb: "255, 117, 24", bg: "#0a070c", "card-bg": "rgba(255, 117, 24, 0.05)", "card-border": "rgba(255, 117, 24, 0.18)", "panel-bg": "rgba(24, 12, 36, 0.75)", "text-primary": "#ffffff", "text-secondary": "rgba(255, 255, 255, 0.85)", "text-muted": "rgba(255, 255, 255, 0.5)" },
 // { name: "Christmas", rgb: "255, 255, 255", bg: "#070c08", "card-bg": "rgba(255, 255, 255, 0.05)", "card-border": "rgba(255, 24, 24, 0.18)", "panel-bg": "rgba(12, 36, 16, 0.75)", "text-primary": "#ffffff", "text-secondary": "rgba(146, 240, 167, 0.85)", "text-muted": "rgba(255, 255, 255, 0.5)" },
 // { name: "Original", rgb: "0, 243, 255", bg: "#0b0c0d" },
  { name: "Ocean", rgb: "56, 189, 248", bg: "#0a1420" },
  { name: "Forest", rgb: "74, 222, 128", bg: "#0b140f" },
  { name: "Sunset", rgb: "251, 146, 60", bg: "#1a0f0a" },
  { name: "Rose", rgb: "244, 63, 94", bg: "#1a0a0f" },
  { name: "Grape", rgb: "168, 85, 247", bg: "#120a1a" },
  { name: "Gold", rgb: "250, 204, 21", bg: "#14120a" },
  { name: "Crimson", rgb: "239, 68, 68", bg: "#150a0a" },
  { name: "Mint", rgb: "45, 212, 191", bg: "#0a1614" },
  { name: "Mono", rgb: "255, 255, 255", bg: "#0c0c0c" },
];
const fonts = [
  { name: "Inter", stack: "'Inter', 'thenormalfontorsmth', system-ui, sans-serif" },
  { name: "Space Grotesk", stack: "'Space Grotesk', 'Inter', 'thenormalfontorsmth', sans-serif" },
  { name: "JetBrains Mono", stack: "'JetBrains Mono', ui-monospace, monospace" },
  { name: "Questrial", stack: "'thenormalfontorsmth', sans-serif" },
  { name: "System", stack: "system-ui, sans-serif" },
  { name: "Serif", stack: "Georgia, 'Times New Roman', serif" },
  { name: "Monospace", stack: "'Courier New', monospace" },
  { name: "Rounded", stack: "'Comic Sans MS', 'Comic Sans', cursive" },
];

function hexToRgb(hex) {
  hex = (hex + "").replace("#", "");
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  const n = parseInt(hex, 16);
  return ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255);
}

function applySavedSettings() {
  try {
    const accent = localStorage.getItem("gnAccent");
    if (accent) document.documentElement.style.setProperty("--accent-rgb", accent);
    const bg = localStorage.getItem("gnBg");
    if (bg) document.documentElement.style.setProperty("--bg", bg);
    const font = localStorage.getItem("gnFont");
    if (font) document.documentElement.style.setProperty("--app-font", font);
    if (localStorage.getItem("gnGlass") === "off") {
      document.body.classList.add("no-glass");
    }
  } catch (e) {}
}

function setTheme(rgb, bg) {
  document.documentElement.style.setProperty("--accent-rgb", rgb);
  if (bg) document.documentElement.style.setProperty("--bg", bg);
  try {
    localStorage.setItem("gnAccent", rgb);
    if (bg) localStorage.setItem("gnBg", bg);
  } catch (e) {}
  document.querySelectorAll(".theme-swatch").forEach((s) =>
    s.classList.toggle("active", s.dataset.rgb === rgb)
  );
}

function setAccentHex(hex) {
  const rgb = hexToRgb(hex);
  document.documentElement.style.setProperty("--accent-rgb", rgb);
  try { localStorage.setItem("gnAccent", rgb); } catch (e) {}
  document.querySelectorAll(".theme-swatch").forEach((s) =>
    s.classList.remove("active")
  );
}

function setFont(stack) {
  document.documentElement.style.setProperty("--app-font", stack);
  try { localStorage.setItem("gnFont", stack); } catch (e) {}
}

function setGlass(on) {
  document.body.classList.toggle("no-glass", !on);
  try { localStorage.setItem("gnGlass", on ? "on" : "off"); } catch (e) {}
  const toggle = document.getElementById("glassToggle");
  if (toggle) toggle.classList.toggle("on", on);
}

function openInBlank() {
  const url = window.location.href;
  const win = window.open("about:blank", "_blank");
  if (!win) {
    alert("your browser blocked the popup, allow popups for this site and try again");
    return;
  }
  win.document.title = "New Tab";
  const iframe = win.document.createElement("iframe");
  iframe.style.cssText =
    "position:fixed;top:0;left:0;border:none;width:100%;height:100%;margin:0;";
  iframe.src = url;
  win.document.body.style.margin = "0";
  win.document.body.appendChild(iframe);
  window.location.replace("https://www.google.com");
}

function setAutoBlank(on) {
  try { localStorage.setItem("gnAutoBlank", on ? "on" : "off"); } catch (e) {}
  const toggle = document.getElementById("autoBlankToggle");
  if (toggle) toggle.classList.toggle("on", on);
}

function maybeAutoBlank() {
  try {
    if (localStorage.getItem("gnAutoBlank") !== "on") return;
    if (window.self !== window.top) return;
    if (sessionStorage.getItem("gnBlanked")) return;
    sessionStorage.setItem("gnBlanked", "1");
    openInBlank();
  } catch (e) {}
}

const cloaks = [
  { name: "None", title: "", icon: "" },
  { name: "Google", title: "Google", icon: "https://www.google.com/favicon.ico" },
  { name: "Classroom", title: "Home", icon: "https://ssl.gstatic.com/classroom/favicon.png" },
  { name: "Google Docs", title: "Google Docs", icon: "https://ssl.gstatic.com/docs/documents/images/kix-favicon7.ico" },
  { name: "Google Drive", title: "Home - Google Drive", icon: "https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_32dp.png" },
  { name: "Clever", title: "Clever | Portal", icon: "https://clever.com/favicon.ico" },
  { name: "Canvas", title: "Dashboard", icon: "https://canvas.instructure.com/favicon.ico" },
  { name: "Wikipedia", title: "Wikipedia", icon: "https://www.wikipedia.org/static/favicon/wikipedia.ico" },
];

function setFavicon(href) {
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = href || siteURL("assets/imageassets/CitasuneIcon.png");
}

function applyCloak() {
  try {
    const name = localStorage.getItem("gnCloak");
    if (!name || name === "None") return;
    const c = cloaks.find((x) => x.name === name);
    if (!c) return;
    if (c.title) document.title = c.title;
    setFavicon(c.icon);
  } catch (e) {}
}

function setCloak(name) {
  try { localStorage.setItem("gnCloak", name); } catch (e) {}
  const c = cloaks.find((x) => x.name === name);
  if (!c || name === "None") {
    document.title = "Citasune";
    setFavicon("");
    return;
  }
  if (c.title) document.title = c.title;
  setFavicon(c.icon);
}

let capturingPanic = false;

function capturePanicKey(btn) {
  capturingPanic = true;
  if (btn) btn.textContent = "press any key...";
}

function setPanicUrl(url) {
  url = String(url == null ? "" : url).trim();
  // the panic key navigates to this, so anything but a plain web address is
  // rejected — a javascript: or data: url here would run in this page.
  if (url && !/^https?:\/\//i.test(url)) url = "";
  try { localStorage.setItem("gnPanicUrl", url); } catch (e) {}
}

document.addEventListener("keydown", (e) => {
  if (capturingPanic) {
    e.preventDefault();
    capturingPanic = false;
    try { localStorage.setItem("gnPanicKey", e.key); } catch (er) {}
    const btn = document.getElementById("panicKeyBtn");
    if (btn) btn.textContent = "Key: " + (e.key === " " ? "Space" : e.key);
    return;
  }
  const t = e.target;
  if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  let key = null;
  try { key = localStorage.getItem("gnPanicKey"); } catch (er) {}
  if (key && e.key.toLowerCase() === key.toLowerCase()) {
    let url = "https://www.google.com";
    try { url = localStorage.getItem("gnPanicUrl") || url; } catch (er) {}
    // a value stored by an older build could still be a javascript: url
    if (!/^https?:\/\//i.test(url)) url = "https://www.google.com";
    (window.top || window).location.href = url;
  }
});

const wispServers = [
  { name: "ajswags (default)", url: "wss://gay.ajswags.xyz/" },
  { name: "us-east", url: "wss://us-east.wisp.q13x.com" },
  { name: "nebulaproxy.io — 472ms", url: "wss://nebulaproxy.io" },
  { name: "invisiproxy.com — 497ms", url: "wss://invisiproxy.com" },
  { name: "motor-cycle-part.org — 512ms", url: "wss://motor-cycle-part.org" },
  { name: "truf.the-nest.at — 534ms", url: "wss://truf.the-nest.at" },
  { name: "mages.io — 539ms", url: "wss://mages.io" },
  { name: "lichology.com — 551ms", url: "wss://lichology.com" },
  { name: "thoughts.forwardersoft.com — 552ms", url: "wss://thoughts.forwardersoft.com" },
  { name: "definitelyscience.com — 555ms", url: "wss://definitelyscience.com" },
  { name: "area.forwardersoft.com — 580ms", url: "wss://area.forwardersoft.com" },
  { name: "english.algebra…forwardersoft.com — 582ms", url: "wss://english.algebra.teacher.vocabulary.homework.forwardersoft.com" },
  { name: "wisp.terbiumon.top", url: "wss://wisp.terbiumon.top" },
  { name: "eu-central", url: "wss://eu-central.wisp.q13x.com" },
  { name: "se-asia", url: "wss://se-asia.wisp.q13x.com" },
  { name: "anura.pro", url: "wss://anura.pro/" },
  { name: "glseries.net", url: "wss://glseries.net" },
  { name: "wisp.rhw.one", url: "wss://wisp.rhw.one" },
  { name: "fern.best", url: "wss://fern.best" },
  { name: "wispbyte-js 1", url: "ws://78.154.103.8:17416/" },
  { name: "wispbyte-js 2", url: "ws://78.154.103.36:14622/" },
  { name: "wispbyte-js 3", url: "ws://78.154.103.12:17429/" },
  { name: "wisp.mercurywork.shop", url: "wss://wisp.mercurywork.shop/" },
  { name: "schoolhelp.tozsugianto.com/w", url: "wss://schoolhelp.tozsugianto.com/w/" },
  { name: "probuildingsupplies.com/w", url: "wss://probuildingsupplies.com/w/" },
  { name: "schoolrocks.lwledu.hk/w", url: "wss://schoolrocks.lwledu.hk/w/" },
  { name: "schoolrocks.hemma.org/w", url: "wss://schoolrocks.hemma.org/w/" },
  { name: "xn--n8jzbybp1h1c1cu327a9sam41bm74i.lastarria.cl/w", url: "wss://xn--n8jzbybp1h1c1cu327a9sam41bm74i.lastarria.cl/w/" },
  { name: "21baseballacademy.com/ws", url: "wss://21baseballacademy.com/ws/" },
  { name: "wisp.rhw.one/wisp", url: "wss://wisp.rhw.one/wisp/" },
  { name: "glseries.net/wisp", url: "wss://glseries.net/wisp/" },
  { name: "incog.works/wisp", url: "wss://incog.works/wisp/" },
  { name: "lunarrr.eminescusm.ro/w", url: "wss://lunarrr.eminescusm.ro/w/" },
  { name: "dash.goip.de/wisp", url: "wss://dash.goip.de/wisp/" },
  { name: "admin.proxy.hydrovolter.com/scramjet/wisp", url: "wss://admin.proxy.hydrovolter.com/scramjet/wisp/" },
  { name: "invisiproxy.com/wisp", url: "wss://invisiproxy.com/wisp/" },
  { name: "scram.owoellen.rocks/wisp", url: "wss://scram.owoellen.rocks/wisp/" },
  { name: "seminar.drama.english.assignment.literature.homebrewer.org/wisp", url: "wss://seminar.drama.english.assignment.literature.homebrewer.org/wisp/" },
  { name: "wispserver.dev/wisp", url: "wss://wispserver.dev/wisp/" },
  { name: "cracking-your.dad", url: "wss://cracking-your.dad/" },
  { name: "luna.loan/wisp", url: "wss://luna.loan/wisp/" },
  { name: "degloved.net", url: "wss://degloved.net/" },
  { name: "fern.best/wisp", url: "wss://fern.best/wisp/" },
  { name: "g.cirsius.net", url: "wss://g.cirsius.net/" },
  { name: "g.eaglymc.online", url: "wss://g.eaglymc.online/" },
  { name: "g.tuffis.online", url: "wss://g.tuffis.online/" },
  { name: "g.imgeeked.lol", url: "wss://g.imgeeked.lol/" },
  { name: "jrdn.calculra.store/wisp", url: "wss://jrdn.calculra.store/wisp/" },
  { name: "gointospace.app/wisp", url: "wss://gointospace.app/wisp/" },
  { name: "lucideon.top/ws", url: "wss://lucideon.top/ws/" },
  { name: "stellite.games/wisp", url: "wss://stellite.games/wisp/" },
  { name: "wisp.run", url: "wss://wisp.run/" },
  { name: "wisp.terbiumon.top/wisp", url: "wss://wisp.terbiumon.top/wisp/" },
  { name: "nebulaproxy.io/wisp", url: "wss://nebulaproxy.io/wisp/" },
  { name: "celestial.press/wisp", url: "wss://celestial.press/wisp/" },
  { name: "learnmath.themathdoctors.org/w", url: "wss://learnmath.themathdoctors.org/w/" },
  { name: "streamamethyst.org/w", url: "wss://streamamethyst.org/w/" },
  { name: "ishotupa.school/w", url: "wss://ishotupa.school/w/" },
  { name: "arctic.lat/wisp", url: "wss://arctic.lat/wisp/" },
  { name: "v2.quest/cdn-cgi/p", url: "wss://v2.quest/cdn-cgi/p/" },
  { name: "math.2805hammandrive.shop/cdn-cgi/p", url: "wss://math.2805hammandrive.shop/cdn-cgi/p/" },
  { name: "math.akanesucks.cfd/cdn-cgi/p", url: "wss://math.akanesucks.cfd/cdn-cgi/p/" },
  { name: "math.bellschedule.lol/cdn-cgi/p", url: "wss://math.bellschedule.lol/cdn-cgi/p/" },
  { name: "math.cloudmoon.cfd/cdn-cgi/p", url: "wss://math.cloudmoon.cfd/cdn-cgi/p/" },
  { name: "math.deltarune.cfd/cdn-cgi/p", url: "wss://math.deltarune.cfd/cdn-cgi/p/" },
  { name: "math.diddy.men/cdn-cgi/p", url: "wss://math.diddy.men/cdn-cgi/p/" },
  { name: "math.diddy.mom/cdn-cgi/p", url: "wss://math.diddy.mom/cdn-cgi/p/" },
  { name: "math.dylanis.online/cdn-cgi/p", url: "wss://math.dylanis.online/cdn-cgi/p/" },
  { name: "math.dylanmcisass.cfd/cdn-cgi/p", url: "wss://math.dylanmcisass.cfd/cdn-cgi/p/" },
  { name: "math.frogette.cfd/cdn-cgi/p", url: "wss://math.frogette.cfd/cdn-cgi/p/" },
  { name: "math.frogiee1.cfd/cdn-cgi/p", url: "wss://math.frogiee1.cfd/cdn-cgi/p/" },
  { name: "math.frogiesrcade.cfd/cdn-cgi/p", url: "wss://math.frogiesrcade.cfd/cdn-cgi/p/" },
  { name: "math.fucksolo.cfd/cdn-cgi/p", url: "wss://math.fucksolo.cfd/cdn-cgi/p/" },
  { name: "math.fucksolo.shop/cdn-cgi/p", url: "wss://math.fucksolo.shop/cdn-cgi/p/" },
  { name: "math.genizy.cfd/cdn-cgi/p", url: "wss://math.genizy.cfd/cdn-cgi/p/" },
  { name: "math.gn-math.best/cdn-cgi/p", url: "wss://math.gn-math.best/cdn-cgi/p/" },
  { name: "math.gn-math.cc/cdn-cgi/p", url: "wss://math.gn-math.cc/cdn-cgi/p/" },
  { name: "math.gn-math.cfd/cdn-cgi/p", url: "wss://math.gn-math.cfd/cdn-cgi/p/" },
  { name: "math.gn-math.works/cdn-cgi/p", url: "wss://math.gn-math.works/cdn-cgi/p/" },
  { name: "math.goguardiansucks.cfd/cdn-cgi/p", url: "wss://math.goguardiansucks.cfd/cdn-cgi/p/" },
  { name: "math.goguardiansucks.shop/cdn-cgi/p", url: "wss://math.goguardiansucks.shop/cdn-cgi/p/" },
  { name: "math.gooningfor.life/cdn-cgi/p", url: "wss://math.gooningfor.life/cdn-cgi/p/" },
  { name: "math.hiluminal.cfd/cdn-cgi/p", url: "wss://math.hiluminal.cfd/cdn-cgi/p/" },
  { name: "math.hi-ms-sailer.lol/cdn-cgi/p", url: "wss://math.hi-ms-sailer.lol/cdn-cgi/p/" },
  { name: "math.hpsschools.org/cdn-cgi/p", url: "wss://math.hpsschools.org/cdn-cgi/p/" },
  { name: "math.kalaniis.gay/cdn-cgi/p", url: "wss://math.kalaniis.gay/cdn-cgi/p/" },
  { name: "math.lightspeedisass.shop/cdn-cgi/p", url: "wss://math.lightspeedisass.shop/cdn-cgi/p/" },
  { name: "math.lightspeedisgay.cfd/cdn-cgi/p", url: "wss://math.lightspeedisgay.cfd/cdn-cgi/p/" },
  { name: "math.luminalos.com/cdn-cgi/p", url: "wss://math.luminalos.com/cdn-cgi/p/" },
  { name: "math.merrychristmas.cfd/cdn-cgi/p", url: "wss://math.merrychristmas.cfd/cdn-cgi/p/" },
  { name: "math.recat.cfd/cdn-cgi/p", url: "wss://math.recat.cfd/cdn-cgi/p/" },
  { name: "math.recat.life/cdn-cgi/p", url: "wss://math.recat.life/cdn-cgi/p/" },
  { name: "math.recat.shop/cdn-cgi/p", url: "wss://math.recat.shop/cdn-cgi/p/" },
  { name: "math.sealiesarcade.cfd/cdn-cgi/p", url: "wss://math.sealiesarcade.cfd/cdn-cgi/p/" },
  { name: "math.thewhitedoveschools.org/cdn-cgi/p", url: "wss://math.thewhitedoveschools.org/cdn-cgi/p/" },
  { name: "math.v2.quest/cdn-cgi/p", url: "wss://math.v2.quest/cdn-cgi/p/" },
  { name: "math.dylanwuzhere.cfd/cdn-cgi/p", url: "wss://math.dylanwuzhere.cfd/cdn-cgi/p/" },
  { name: "math.fasterspeeds.cfd/cdn-cgi/p", url: "wss://math.fasterspeeds.cfd/cdn-cgi/p/" },
  { name: "math.luminalv2when.cfd/cdn-cgi/p", url: "wss://math.luminalv2when.cfd/cdn-cgi/p/" },
  { name: "math.omniman.cfd/cdn-cgi/p", url: "wss://math.omniman.cfd/cdn-cgi/p/" },
  { name: "math.scramsoon.cfd/cdn-cgi/p", url: "wss://math.scramsoon.cfd/cdn-cgi/p/" },
  { name: "math.scramupdate.cfd/cdn-cgi/p", url: "wss://math.scramupdate.cfd/cdn-cgi/p/" },
  { name: "math.815moniquelane.cfd/cdn-cgi/p", url: "wss://math.815moniquelane.cfd/cdn-cgi/p/" },
  { name: "math.allofthisisfortheotherclassmatesbtw.cfd/cdn-cgi/p", url: "wss://math.allofthisisfortheotherclassmatesbtw.cfd/cdn-cgi/p/" },
  { name: "math.app-design.cfd/cdn-cgi/p", url: "wss://math.app-design.cfd/cdn-cgi/p/" },
  { name: "math.betterthancbmagic.life/cdn-cgi/p", url: "wss://math.betterthancbmagic.life/cdn-cgi/p/" },
  { name: "math.bigdih.cfd/cdn-cgi/p", url: "wss://math.bigdih.cfd/cdn-cgi/p/" },
  { name: "math.bigdih.shop/cdn-cgi/p", url: "wss://math.bigdih.shop/cdn-cgi/p/" },
  { name: "math.bog-bot.cfd/cdn-cgi/p", url: "wss://math.bog-bot.cfd/cdn-cgi/p/" },
  { name: "math.bogbot.shop/cdn-cgi/p", url: "wss://math.bogbot.shop/cdn-cgi/p/" },
  { name: "math.boydingles.cfd/cdn-cgi/p", url: "wss://math.boydingles.cfd/cdn-cgi/p/" },
  { name: "math.cbmagicisfullofskids.buzz/cdn-cgi/p", url: "wss://math.cbmagicisfullofskids.buzz/cdn-cgi/p/" },
  { name: "math.cbmagicisfullofskids.cfd/cdn-cgi/p", url: "wss://math.cbmagicisfullofskids.cfd/cdn-cgi/p/" },
  { name: "math.dih.hair/cdn-cgi/p", url: "wss://math.dih.hair/cdn-cgi/p/" },
  { name: "math.educationpinata.com/cdn-cgi/p", url: "wss://math.educationpinata.com/cdn-cgi/p/" },
  { name: "math.englishtutoring.cfd/cdn-cgi/p", url: "wss://math.englishtutoring.cfd/cdn-cgi/p/" },
  { name: "math.finalexam.shop/cdn-cgi/p", url: "wss://math.finalexam.shop/cdn-cgi/p/" },
  { name: "math.freemathpracticetest.com/cdn-cgi/p", url: "wss://math.freemathpracticetest.com/cdn-cgi/p/" },
  { name: "math.frogieelikesboys.cfd/cdn-cgi/p", url: "wss://math.frogieelikesboys.cfd/cdn-cgi/p/" },
  { name: "math.frogsareamazing.shop/cdn-cgi/p", url: "wss://math.frogsareamazing.shop/cdn-cgi/p/" },
  { name: "math.frogseducation.com/cdn-cgi/p", url: "wss://math.frogseducation.com/cdn-cgi/p/" },
  { name: "math.frogseducation.life/cdn-cgi/p", url: "wss://math.frogseducation.life/cdn-cgi/p/" },
  { name: "math.goon.hair/cdn-cgi/p", url: "wss://math.goon.hair/cdn-cgi/p/" },
  { name: "math.has-a-small-dih.cfd/cdn-cgi/p", url: "wss://math.has-a-small-dih.cfd/cdn-cgi/p/" },
  { name: "math.hitthestarlightsoutofhim.shop/cdn-cgi/p", url: "wss://math.hitthestarlightsoutofhim.shop/cdn-cgi/p/" },
  { name: "math.ilovesupxr.cfd/cdn-cgi/p", url: "wss://math.ilovesupxr.cfd/cdn-cgi/p/" },
  { name: "math.ilovewydrob.cfd/cdn-cgi/p", url: "wss://math.ilovewydrob.cfd/cdn-cgi/p/" },
  { name: "math.ithinkimgoinginsane.shop/cdn-cgi/p", url: "wss://math.ithinkimgoinginsane.shop/cdn-cgi/p/" },
  { name: "math.jollyliteracy123.com/cdn-cgi/p", url: "wss://math.jollyliteracy123.com/cdn-cgi/p/" },
  { name: "math.larperschools.com/cdn-cgi/p", url: "wss://math.larperschools.com/cdn-cgi/p/" },
  { name: "math.linewizeisass.life/cdn-cgi/p", url: "wss://math.linewizeisass.life/cdn-cgi/p/" },
  { name: "math.luminalontop.cfd/cdn-cgi/p", url: "wss://math.luminalontop.cfd/cdn-cgi/p/" },
  { name: "math.luminal.store/cdn-cgi/p", url: "wss://math.luminal.store/cdn-cgi/p/" },
  { name: "math.mathematicaloffice.com/cdn-cgi/p", url: "wss://math.mathematicaloffice.com/cdn-cgi/p/" },
  { name: "math.mathtutoring.cfd/cdn-cgi/p", url: "wss://math.mathtutoring.cfd/cdn-cgi/p/" },
  { name: "math.mrphonk.life/cdn-cgi/p", url: "wss://math.mrphonk.life/cdn-cgi/p/" },
  { name: "math.mydih.shop/cdn-cgi/p", url: "wss://math.mydih.shop/cdn-cgi/p/" },
  { name: "math.myslaves.shop/cdn-cgi/p", url: "wss://math.myslaves.shop/cdn-cgi/p/" },
  { name: "math.mysweat.shop/cdn-cgi/p", url: "wss://math.mysweat.shop/cdn-cgi/p/" },
  { name: "math.nowgg.cfd/cdn-cgi/p", url: "wss://math.nowgg.cfd/cdn-cgi/p/" },
  { name: "math.nowgg.shop/cdn-cgi/p", url: "wss://math.nowgg.shop/cdn-cgi/p/" },
  { name: "math.onlyforschoolnerds.shop/cdn-cgi/p", url: "wss://math.onlyforschoolnerds.shop/cdn-cgi/p/" },
  { name: "math.ownserver.cfd/cdn-cgi/p", url: "wss://math.ownserver.cfd/cdn-cgi/p/" },
  { name: "math.riversideacademy.shop/cdn-cgi/p", url: "wss://math.riversideacademy.shop/cdn-cgi/p/" },
  { name: "math.sealieeistuff.cfd/cdn-cgi/p", url: "wss://math.sealieeistuff.cfd/cdn-cgi/p/" },
  { name: "math.sealieeon.top/cdn-cgi/p", url: "wss://math.sealieeon.top/cdn-cgi/p/" },
  { name: "math.sealieestopstalking.me/cdn-cgi/p", url: "wss://math.sealieestopstalking.me/cdn-cgi/p/" },
  { name: "math.soloandszvyarediddybluds.shop/cdn-cgi/p", url: "wss://math.soloandszvyarediddybluds.shop/cdn-cgi/p/" },
  { name: "math.steveniskinda.gay/cdn-cgi/p", url: "wss://math.steveniskinda.gay/cdn-cgi/p/" },
  { name: "math.teachings.life/cdn-cgi/p", url: "wss://math.teachings.life/cdn-cgi/p/" },
  { name: "math.theultimatetest.life/cdn-cgi/p", url: "wss://math.theultimatetest.life/cdn-cgi/p/" },
  { name: "math.turxngadvxsory.cfd/cdn-cgi/p", url: "wss://math.turxngadvxsory.cfd/cdn-cgi/p/" },
  { name: "math.whatislovequestionmark.cfd/cdn-cgi/p", url: "wss://math.whatislovequestionmark.cfd/cdn-cgi/p/" },
  { name: "math.dylanisdead.cfd/cdn-cgi/p", url: "wss://math.dylanisdead.cfd/cdn-cgi/p/" },
  { name: "math.dylanwantspay.cfd/cdn-cgi/p", url: "wss://math.dylanwantspay.cfd/cdn-cgi/p/" },
  { name: "math.gimmemoney.online/cdn-cgi/p", url: "wss://math.gimmemoney.online/cdn-cgi/p/" },
  { name: "math.goguardian.cfd/cdn-cgi/p", url: "wss://math.goguardian.cfd/cdn-cgi/p/" },
  { name: "math.lightspeedsucks.cfd/cdn-cgi/p", url: "wss://math.lightspeedsucks.cfd/cdn-cgi/p/" },
  { name: "math.linewize.cfd/cdn-cgi/p", url: "wss://math.linewize.cfd/cdn-cgi/p/" },
  { name: "math.luminal.cfd/cdn-cgi/p", url: "wss://math.luminal.cfd/cdn-cgi/p/" },
  { name: "math.luminal.click/cdn-cgi/p", url: "wss://math.luminal.click/cdn-cgi/p/" },
  { name: "math.luminal.lol/cdn-cgi/p", url: "wss://math.luminal.lol/cdn-cgi/p/" },
  { name: "math.luminalos.cfd/cdn-cgi/p", url: "wss://math.luminalos.cfd/cdn-cgi/p/" },
  { name: "math.luminalos.click/cdn-cgi/p", url: "wss://math.luminalos.click/cdn-cgi/p/" },
  { name: "math.luminalos.shop/cdn-cgi/p", url: "wss://math.luminalos.shop/cdn-cgi/p/" },
  { name: "math.luminal.shop/cdn-cgi/p", url: "wss://math.luminal.shop/cdn-cgi/p/" },
  { name: "math.mathsjunction.in/cdn-cgi/p", url: "wss://math.mathsjunction.in/cdn-cgi/p/" },
  { name: "math.renmin.site/cdn-cgi/p", url: "wss://math.renmin.site/cdn-cgi/p/" },
  { name: "math.sealiee.click/cdn-cgi/p", url: "wss://math.sealiee.click/cdn-cgi/p/" },
  { name: "math.sealiee.shop/cdn-cgi/p", url: "wss://math.sealiee.shop/cdn-cgi/p/" },
  { name: "math.vacte.org/cdn-cgi/p", url: "wss://math.vacte.org/cdn-cgi/p/" },
  { name: "0.catclass.net/wisp", url: "wss://0.catclass.net/wisp/" },
  { name: "55gms.com/wisp", url: "wss://55gms.com/wisp/" },
  { name: "anura.pro/api/wisp", url: "wss://anura.pro/api/wisp/" },
  { name: "anura.pro/w", url: "wss://anura.pro/w/" },
  { name: "anura.pro/wisp", url: "wss://anura.pro/wisp/" },
  { name: "app-dry-waterfall-5636.fly.dev/wisp", url: "wss://app-dry-waterfall-5636.fly.dev/wisp/" },
  { name: "arsenic.smartfoloo.space/api/wisp", url: "wss://arsenic.smartfoloo.space/api/wisp/" },
  { name: "arsenic.smartfoloo.space/wisp", url: "wss://arsenic.smartfoloo.space/wisp/" },
  { name: "bare-server.fly.dev/api/wisp", url: "wss://bare-server.fly.dev/api/wisp/" },
  { name: "bare-server.fly.dev/wisp", url: "wss://bare-server.fly.dev/wisp/" },
  { name: "browserjs-production.up.railway.app/wisp", url: "wss://browserjs-production.up.railway.app/wisp/" },
  { name: "budsin-wisp.onrender.com", url: "wss://budsin-wisp.onrender.com/" },
  { name: "budsin-wisp.onrender.com/api/wisp", url: "wss://budsin-wisp.onrender.com/api/wisp/" },
  { name: "budsin-wisp.onrender.com/w", url: "wss://budsin-wisp.onrender.com/w/" },
  { name: "budsin-wisp.onrender.com/wisp", url: "wss://budsin-wisp.onrender.com/wisp/" },
  { name: "catclass.net/wisp", url: "wss://catclass.net/wisp/" },
  { name: "charityschools.a2zrealty.biz/api/wisp", url: "wss://charityschools.a2zrealty.biz/api/wisp/" },
  { name: "charityschools.a2zrealty.biz/wisp", url: "wss://charityschools.a2zrealty.biz/wisp/" },
  { name: "civil.quartinal.me/api/wisp", url: "wss://civil.quartinal.me/api/wisp/" },
  { name: "civil.quartinal.me/wisp", url: "wss://civil.quartinal.me/wisp/" },
  { name: "daydreamx.pro/api/wisp", url: "wss://daydreamx.pro/api/wisp/" },
  { name: "daydreamx.pro/wisp", url: "wss://daydreamx.pro/wisp/" },
  { name: "definitelyscience.com/api/wisp", url: "wss://definitelyscience.com/api/wisp/" },
  { name: "definitelyscience.com/wisp", url: "wss://definitelyscience.com/wisp/" },
  { name: "girlspreples.org/wi", url: "wss://girlspreples.org/wi/" },
  { name: "gointospace.app/api/wisp", url: "wss://gointospace.app/api/wisp/" },
  { name: "holyunb.locker/api/wisp", url: "wss://holyunb.locker/api/wisp/" },
  { name: "hurt-agata-liventcord-api-7072e9a6.koyeb.app", url: "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/" },
  { name: "hurt-agata-liventcord-api-7072e9a6.koyeb.app/api/wisp", url: "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/api/wisp/" },
  { name: "hurt-agata-liventcord-api-7072e9a6.koyeb.app/w", url: "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/w/" },
  { name: "hurt-agata-liventcord-api-7072e9a6.koyeb.app/wisp", url: "wss://hurt-agata-liventcord-api-7072e9a6.koyeb.app/wisp/" },
  { name: "inkmath.adijaya.id/wisp", url: "wss://inkmath.adijaya.id/wisp/" },
  { name: "invisiproxy.com/api/wisp", url: "wss://invisiproxy.com/api/wisp/" },
  { name: "lichology.com/api/wisp", url: "wss://lichology.com/api/wisp/" },
  { name: "lichology.com/wisp", url: "wss://lichology.com/wisp/" },
  { name: "linuxontab-net.fly.dev/wisp", url: "wss://linuxontab-net.fly.dev/wisp" },
  { name: "lunarrr.eminescusm.ro/wisp", url: "wss://lunarrr.eminescusm.ro/wisp/" },
  { name: "mages.io/api/wisp", url: "wss://mages.io/api/wisp/" },
  { name: "mages.io/wisp", url: "wss://mages.io/wisp/" },
  { name: "nocturne.lol", url: "wss://nocturne.lol/" },
  { name: "nocturne.lol/api/wisp", url: "wss://nocturne.lol/api/wisp/" },
  { name: "nocturne.lol/cdn-cgi/p", url: "wss://nocturne.lol/cdn-cgi/p/" },
  { name: "nocturne.lol/w", url: "wss://nocturne.lol/w/" },
  { name: "nocturne.lol/wisp", url: "wss://nocturne.lol/wisp" },
  { name: "onyxv1.ai.studio", url: "wss://onyxv1.ai.studio/" },
  { name: "onyxv1.ai.studio/api/wisp", url: "wss://onyxv1.ai.studio/api/wisp/" },
  { name: "onyxv1.ai.studio/cdn-cgi/p", url: "wss://onyxv1.ai.studio/cdn-cgi/p/" },
  { name: "onyxv1.ai.studio/w", url: "wss://onyxv1.ai.studio/w/" },
  { name: "onyxv1.ai.studio/wisp", url: "wss://onyxv1.ai.studio/wisp/" },
  { name: "petezahgames.com/wisp", url: "wss://petezahgames.com/wisp/" },
  { name: "phantom.lol/api/wisp", url: "wss://phantom.lol/api/wisp/" },
  { name: "phantom.lol/wisp", url: "wss://phantom.lol/wisp/" },
  { name: "phosphur.etcherfx.dev/api/wisp", url: "wss://phosphur.etcherfx.dev/api/wisp/" },
  { name: "phosphur.etcherfx.dev/wisp", url: "wss://phosphur.etcherfx.dev/wisp/" },
  { name: "puter.cafe", url: "wss://puter.cafe/" },
  { name: "puter.cafe/api/wisp", url: "wss://puter.cafe/api/wisp/" },
  { name: "puter.cafe/cdn-cgi/p", url: "wss://puter.cafe/cdn-cgi/p/" },
  { name: "puter.cafe/w", url: "wss://puter.cafe/w/" },
  { name: "puter.cafe/wisp", url: "wss://puter.cafe/wisp/" },
  { name: "shadow-3.swanndvr.net/api/wisp", url: "wss://shadow-3.swanndvr.net/api/wisp/" },
  { name: "shadow-3.swanndvr.net/wisp", url: "wss://shadow-3.swanndvr.net/wisp/" },
  { name: "shadow.curesoutpost.com/api/wisp", url: "wss://shadow.curesoutpost.com/api/wisp/" },
  { name: "shadow.curesoutpost.com/wisp", url: "wss://shadow.curesoutpost.com/wisp/" },
  { name: "terbiumon.top/api/wisp", url: "wss://terbiumon.top/api/wisp/" },
  { name: "terbiumon.top/wisp", url: "wss://terbiumon.top/wisp/" },
  { name: "wisp-js-0nma.onrender.com", url: "wss://wisp-js-0nma.onrender.com/" },
  { name: "wisp-js-0nma.onrender.com/api/wisp", url: "wss://wisp-js-0nma.onrender.com/api/wisp/" },
  { name: "wisp-js-0nma.onrender.com/w", url: "wss://wisp-js-0nma.onrender.com/w/" },
  { name: "wisp-js-0nma.onrender.com/wisp", url: "wss://wisp-js-0nma.onrender.com/wisp/" },
  { name: "wisp.classroom.lat", url: "wss://wisp.classroom.lat/" },
  { name: "wisp.classroom.lat/api/wisp", url: "wss://wisp.classroom.lat/api/wisp/" },
  { name: "wisp.classroom.lat/w", url: "wss://wisp.classroom.lat/w/" },
  { name: "wisp.classroom.lat/wisp", url: "wss://wisp.classroom.lat/wisp/" },
  { name: "wisp.englishrevision.site", url: "wss://wisp.englishrevision.site/" },
  { name: "wisp.englishrevision.site/api/wisp", url: "wss://wisp.englishrevision.site/api/wisp/" },
  { name: "wisp.englishrevision.site/cdn-cgi/p", url: "wss://wisp.englishrevision.site/cdn-cgi/p/" },
  { name: "wisp.englishrevision.site/w", url: "wss://wisp.englishrevision.site/w/" },
  { name: "wisp.englishrevision.site/wisp", url: "wss://wisp.englishrevision.site/wisp/" },
  { name: "wisp.frostcatcher.com/wisp", url: "wss://wisp.frostcatcher.com/wisp/" },
  { name: "wisp.galxy.it.com", url: "wss://wisp.galxy.it.com/" },
  { name: "wisp.galxy.it.com/api/wisp", url: "wss://wisp.galxy.it.com/api/wisp/" },
  { name: "wisp.galxy.it.com/cdn-cgi/p", url: "wss://wisp.galxy.it.com/cdn-cgi/p/" },
  { name: "wisp.galxy.it.com/w", url: "wss://wisp.galxy.it.com/w/" },
  { name: "wisp.galxy.it.com/wisp", url: "wss://wisp.galxy.it.com/wisp" },
  { name: "wisp.mercurywork.shop/api/wisp", url: "wss://wisp.mercurywork.shop/api/wisp/" },
  { name: "wisp.mercurywork.shop/w", url: "wss://wisp.mercurywork.shop/w/" },
  { name: "wisp.mercurywork.shop/wisp", url: "wss://wisp.mercurywork.shop/wisp/" },
  { name: "wisp.waved.site", url: "wss://wisp.waved.site/" },
  { name: "wisp.waved.site/api/wisp", url: "wss://wisp.waved.site/api/wisp/" },
  { name: "wisp.waved.site/w", url: "wss://wisp.waved.site/w/" },
  { name: "wisp.waved.site/wisp", url: "wss://wisp.waved.site/wisp/" },
  { name: "wisp.webmc.fun", url: "wss://wisp.webmc.fun/" },
  { name: "wisp.webmc.fun/api/wisp", url: "wss://wisp.webmc.fun/api/wisp/" },
  { name: "wisp.webmc.fun/w", url: "wss://wisp.webmc.fun/w/" },
  { name: "wisp.webmc.fun/wisp", url: "wss://wisp.webmc.fun/wisp/" },
  { name: "wisp.zaka.qzz.io/api/wisp", url: "wss://wisp.zaka.qzz.io/api/wisp/" },
  { name: "wisp.zaka.qzz.io/wisp", url: "wss://wisp.zaka.qzz.io/wisp/" },
  { name: "wispy.thewellnessconference.org/wisp", url: "wss://wispy.thewellnessconference.org/wisp/" },
];
const DEFAULT_WISP = wispServers[0].url;

function setWisp(url) {
  url = (url || "").trim() || DEFAULT_WISP;
  if (!/\/$/.test(url)) url += "/";
  try { localStorage.setItem("gnWisp", url); } catch (e) {}
  try { sessionStorage.removeItem("gnWispActive"); } catch (e) {}
  if (typeof window.__setWisp === "function") window.__setWisp(url);
  const box = document.getElementById("wispCustom");
  if (box && box.value.trim() !== url) box.value = url;
  const sel = document.getElementById("wispSelect");
  if (sel) sel.value = wispServers.some((s) => s.url === url) ? url : "custom";
}

function pickWisp(value) {
  if (value === "custom") {
    const box = document.getElementById("wispCustom");
    if (box) { box.focus(); box.select(); }
    return;
  }
  setWisp(value);
}

const searchEngines = [
  { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=%s" },
  { name: "Google", url: "https://www.google.com/search?q=%s" },
  { name: "Bing", url: "https://www.bing.com/search?q=%s" },
  { name: "Brave", url: "https://search.brave.com/search?q=%s" },
  { name: "Startpage", url: "https://www.startpage.com/sp/search?query=%s" },
  { name: "Yahoo", url: "https://search.yahoo.com/search?p=%s" },
];
const DEFAULT_SEARCH = searchEngines[0].url;

function setSearchEngine(url) {
  try { localStorage.setItem("gnSearch", url); } catch (e) {}
}

// settings values live in localStorage and the user can type anything into
// them, so they are never interpolated into markup raw. esc() is the only
// sanctioned way to put one of them into an attribute or text node.
function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function openSettings() {
  let curAccent = defaultaccent, curFont = defaultfont, glassOn = true;
  let autoBlank = false, curCloak = "None", panicKey = "", panicUrl = "https://www.google.com";
  let curWisp = DEFAULT_WISP, curSearch = DEFAULT_SEARCH;
  try {
    curAccent = localStorage.getItem("gnAccent") || defaultaccent;
    curFont = localStorage.getItem("gnFont") || defaultfont;
    glassOn = localStorage.getItem("gnGlass") !== "off";
    autoBlank = localStorage.getItem("gnAutoBlank") === "on";
    curCloak = localStorage.getItem("gnCloak") || "None";
    panicKey = localStorage.getItem("gnPanicKey") || "";
    panicUrl = localStorage.getItem("gnPanicUrl") || panicUrl;
    curWisp = localStorage.getItem("gnWisp") || curWisp;
    curSearch = localStorage.getItem("gnSearch") || curSearch;
  } catch (e) {}

  const searchOpts = searchEngines.map((s) =>
    `<option value="${s.url}"${s.url === curSearch ? " selected" : ""}>${s.name}</option>`
  ).join("");

  const known = wispServers.some((s) => s.url === curWisp);
  const wispOpts = wispServers.map((s) =>
    `<option value="${s.url}"${s.url === curWisp ? " selected" : ""}>${s.name}</option>`
  ).join("") + `<option value="custom"${known ? "" : " selected"}>custom…</option>`;

  const swatches = themes.map((t) =>
    `<button class="theme-swatch${t.rgb === curAccent ? " active" : ""}" data-rgb="${t.rgb}" style="background: rgb(${t.rgb})" title="${t.name}" onclick="setTheme('${t.rgb}', '${t.bg}')"></button>`
  ).join("");

  const fontOpts = fonts.map((f) =>
    `<option value="${f.stack}"${f.stack === curFont ? " selected" : ""}>${f.name}</option>`
  ).join("");

  const cloakOpts = cloaks.map((c) =>
    `<option value="${c.name}"${c.name === curCloak ? " selected" : ""}>${c.name}</option>`
  ).join("");

  const panicLabel = panicKey ? "Key: " + esc(panicKey === " " ? "Space" : panicKey) : "Set key";

  createpopup(`
    <h2 style="margin-bottom: 1rem;">Settings</h2>
    <h3 style="margin:1.4rem 0 0.4rem;">customization</h3>
    <div class="settings-row">
      <label>liquid glass</label>
      <button id="glassToggle" class="glass-toggle${glassOn ? " on" : ""}" onclick="setGlass(!this.classList.contains('on'))"></button>
    </div>
    <div class="settings-row">
      <label>theme</label>
      <div class="theme-swatches">${swatches}</div>
    </div>
    <div class="settings-row">
      <label>custom color</label>
      <input type="color" class="settings-color" value="#00f3ff" oninput="setAccentHex(this.value)">
    </div>
    <div class="settings-row">
      <label>font</label>
      <select class="settings-select" onchange="setFont(this.value)">${fontOpts}</select>
    </div>

    <h3 style="margin:1.4rem 0 0.4rem;">site</h3>
    <div class="settings-row">
      <label>tab cloak</label>
      <select class="settings-select" onchange="setCloak(this.value)">${cloakOpts}</select>
    </div>
    <div class="settings-row">
      <label>auto open in about:blank</label>
      <button id="autoBlankToggle" class="glass-toggle${autoBlank ? " on" : ""}" onclick="setAutoBlank(!this.classList.contains('on'))"></button>
    </div>
    <div class="settings-row">
      <label>open in about:blank now</label>
      <button class="settings-btn" onclick="openInBlank()">Cloak now</button>
    </div>
    <div class="settings-row">
      <label>panic key</label>
      <button id="panicKeyBtn" class="settings-btn" onclick="capturePanicKey(this)">${panicLabel}</button>
    </div>
    <div class="settings-row">
      <label>panic URL</label>
      <input class="settings-input" name="user" value="${esc(panicUrl)}" oninput="setPanicUrl(this.value)" placeholder="https://...">
    </div>

    <h3 style="margin:1.4rem 0 0.4rem;">proxy</h3>
    <div class="settings-row">
      <label for="proxyTransportSelect">preferred transport</label>
      <select id="proxyTransportSelect" class="settings-select" onchange="window.CSProxyTransport.set(this.value)">
        <option value="libcurl"${window.CSProxyTransport.get() === "libcurl" ? " selected" : ""}>libcurl</option>
        <option value="epoxy"${window.CSProxyTransport.get() === "epoxy" ? " selected" : ""}>Epoxy</option>
      </select>
    </div>
    <p id="settingsTransportStatus" role="status" style="font-size:0.85rem;">Automatic transport fallback remains enabled.</p>
    <div class="settings-row">
      <label>search engine</label>
      <select class="settings-select" onchange="setSearchEngine(this.value)">${searchOpts}</select>
    </div>
    <div class="settings-row">
      <label>wisp server</label>
      <select id="wispSelect" class="settings-select" onchange="pickWisp(this.value)">${wispOpts}</select>
    </div>
    <div class="settings-row">
      <label>or a custom one</label>
      <input id="wispCustom" name="user" class="settings-input" value="${esc(curWisp)}" onchange="setWisp(this.value)" placeholder="${esc(DEFAULT_WISP)}">
    </div>
  `);
}

applySavedSettings();
applyCloak();
maybeAutoBlank();
