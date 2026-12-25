let allApps = [];
let activeCategory = "all";
let currentSort = "default";
let currentModalApp = null;
let countdownTimer = null;

const savedTheme = localStorage.getItem("sn_theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);

const themeBtn = document.getElementById("themeBtn");
if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("sn_theme", next);
  });
}

const mobileMenu = document.getElementById("mobileMenu");
const menuBtn = document.getElementById("menuBtn");
if (menuBtn && mobileMenu) menuBtn.addEventListener("click", () => mobileMenu.classList.toggle("open"));
function closeMobileMenu() { if (mobileMenu) mobileMenu.classList.remove("open"); }

function openSupportMail(subjectText = "Support - SN Apps Hub", bodyText = "") {
  const user = "alamin";
  const domain = "snappshub.top";
  window.location.href = `mailto:${user}@${domain}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(bodyText)}`;
}

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

const scrollBtn = document.getElementById("scrollTopBtn");
if (scrollBtn) {
  window.addEventListener("scroll", () => scrollBtn.classList.toggle("show", window.scrollY > 300), { passive: true });
  scrollBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

// Instant 0ms Built-in Vector Icons (Zero external network lag!)
const INSTANT_ICONS = {
  "termux": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#111827"/><text x="50%" y="59%" text-anchor="middle" fill="#fff" font-size="20" font-weight="800" font-family="monospace">&gt;_</text></svg>`,
  "localsend": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#0d9488"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M18 24l11-6-4 12-2-4z" fill="#fff"/></svg>`,
  "keepassdx": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#16a34a"/><circle cx="20" cy="22" r="7" fill="none" stroke="#fff" stroke-width="3"/><path d="M26 26l9 9m-4-4l3-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
  "aegis": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#2563eb"/><path d="M24 10l12 5v9c0 8-5 13-12 15-7-2-12-7-12-15v-9l12-5z" fill="#fff" opacity="0.92"/><path d="M20 24l3 3 6-6" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/></svg>`,
  "fossify-gallery": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#ea580c"/><rect x="11" y="13" width="26" height="22" rx="4" fill="#fff" opacity="0.95"/><circle cx="19" cy="20" r="3" fill="#f59e0b"/><path d="M13 32l8-8 5 5 4-4 5 7z" fill="#ea580c"/></svg>`,
  "breezy-weather": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#0284c7"/><circle cx="20" cy="20" r="7" fill="#fde047"/><path d="M18 33h15a5 5 0 0 0 0-10 7 7 0 0 0-13-2 6 6 0 0 0-2 12z" fill="#fff"/></svg>`,
  "obtainium": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#7c3aed"/><path d="M24 12v16m-7-6l7 7 7-7M14 34h20" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  "fdroid": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#1d4ed8"/><rect x="13" y="17" width="22" height="19" rx="4" fill="#a3e635"/><circle cx="19" cy="24" r="2.2" fill="#1e293b"/><circle cx="29" cy="24" r="2.2" fill="#1e293b"/><path d="M16 12l3 5m13-5l-3 5" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  "vlc-android": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#ea580c"/><polygon points="24,10 35,36 13,36" fill="#fff"/><polygon points="24,10 29,22 19,22" fill="#ea580c"/></svg>`,
  "vlc-pc": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#ea580c"/><polygon points="24,10 35,36 13,36" fill="#fff"/><polygon points="24,10 29,22 19,22" fill="#ea580c"/></svg>`,
  "jellyfin-tv": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#4f46e5"/><path d="M24 11c-5 0-14 17-12 22 2 4 22 4 24 0 2-5-7-22-12-22z" fill="#fff" opacity="0.92"/><path d="M24 20c-2 0-6 7-5 9 1 2 9 2 10 0 1-2-3-9-5-9z" fill="#4f46e5"/></svg>`,
  "kodi": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#0891b2"/><polygon points="24,9 39,24 24,39 9,24" fill="#fff" opacity="0.92"/><polygon points="24,16 32,24 24,32 16,24" fill="#0891b2"/></svg>`,
  "send-files-tv": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#0369a1"/><rect x="10" y="13" width="28" height="19" rx="3" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M24 18v9m-4-4l4-5 4 5M18 36h12" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  "7zip": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="24" height="48" fill="#0f172a"/><rect x="24" width="24" height="48" fill="#f8fafc"/><text x="12" y="31" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">7</text><text x="36" y="29" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="800">ZIP</text></svg>`,
  "powertoys": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#1e293b"/><rect x="10" y="12" width="13" height="11" rx="2" fill="#38bdf8"/><rect x="25" y="12" width="13" height="11" rx="2" fill="#f472b6"/><rect x="10" y="25" width="13" height="11" rx="2" fill="#facc15"/><rect x="25" y="25" width="13" height="11" rx="2" fill="#4ade80"/></svg>`,
  "notepadpp": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#15803d"/><rect x="13" y="11" width="22" height="26" rx="3" fill="#fff"/><path d="M18 19h12M18 25h12M18 31h8" stroke="#15803d" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  "obs-studio": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#18181b"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="3"/><circle cx="24" cy="18" r="4" fill="#fff"/><circle cx="19" cy="27" r="4" fill="#fff"/><circle cx="29" cy="27" r="4" fill="#fff"/></svg>`,
  "handbrake": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#be123c"/><circle cx="24" cy="24" r="12" fill="none" stroke="#fff" stroke-width="3"/><polygon points="21,18 31,24 21,30" fill="#fff"/></svg>`,
  "rufus": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#0f766e"/><rect x="17" y="10" width="14" height="7" fill="#cbd5e1"/><rect x="14" y="17" width="20" height="21" rx="3" fill="#fff"/><rect x="19" y="23" width="10" height="4" fill="#0f766e"/></svg>`,
  "sharex": `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect width="48" height="48" fill="#0284c7"/><circle cx="24" cy="24" r="11" fill="none" stroke="#fff" stroke-width="3.5"/><circle cx="24" cy="24" r="4.5" fill="#38bdf8"/></svg>`
};

function buildAutoIconHTML(app) {
  if (INSTANT_ICONS[app.id]) return INSTANT_ICONS[app.id];
  const googleIcon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(app.domain)}&sz=128`;
  const initials = app.name.slice(0, 2).toUpperCase();
  return `<img src="${googleIcon}" alt="${app.name}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:contain;padding:6px;background:#fff;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;background:linear-gradient(135deg,#7c3aed,#ff2e93);color:#fff;font-weight:800;font-size:15px;">${initials}</span>`;
}

function triggerDirectDownload(app) {
  const url = app.directUrl;
  if (/\.(apk|exe|msi|zip|7z|bin)$/i.test(url)) {
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", app.fileName || "");
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast(`Downloading ${app.name} (${app.version})...`);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

const appsGrid = document.getElementById("appsGrid");
if (appsGrid) {
  const searchInput = document.getElementById("searchInput");

  async function loadApps() {
    try {
      const res = await fetch("apps.json");
      if (!res.ok) throw new Error("Failed");
      allApps = await res.json();
    } catch (e) {
      allApps = [];
    }
    renderApps();
    const appId = new URLSearchParams(window.location.search).get("app");
    if (appId && allApps.some(a => a.id === appId)) openAppModal(appId);
  }

  window.renderApps = function () {
    const query = searchInput.value.toLowerCase().trim();
    document.getElementById("clearSearchBtn").classList.toggle("visible", query.length > 0);

    let filtered = allApps.filter(app => {
      const matchesCat = activeCategory === "all" || app.category === activeCategory;
      const matchesQuery = app.name.toLowerCase().includes(query) || app.subtitle.toLowerCase().includes(query) || app.desc.toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });

    if (currentSort === "name") filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    document.getElementById("appCountBadge").textContent = filtered.length;

    if (filtered.length === 0) {
      appsGrid.innerHTML = `<div class="empty-state">No open-source apps found for "<strong>${query}</strong>". Click Reset Filter.</div>`;
      return;
    }

    appsGrid.innerHTML = filtered.map(app => `
      <article class="app-card">
        <div class="app-top">
          <div class="app-icon">${buildAutoIconHTML(app)}</div>
          <div class="app-info">
            <h3>${app.name}</h3>
            <div class="app-cat">${app.subtitle}</div>
            <div class="app-meta">
              <span class="badge-pill">${app.version}</span>
              <span>&bull; ${app.license}</span>
              <span>&bull; ${app.size}</span>
            </div>
          </div>
        </div>
        <div class="card-actions">
          <button class="download-btn" onclick="openAppModal('${app.id}')">&#11015; Download &bull; ${app.size}</button>
          <button class="share-btn" onclick="shareApp('${app.id}')" title="Copy share link">🔗</button>
        </div>
      </article>
    `).join("");
  };

  window.openAppModal = function (appId) {
    const app = allApps.find(a => a.id === appId);
    if (!app) return;
    currentModalApp = app;
    if (history.replaceState) history.replaceState(null, "", `?app=${app.id}`);

    document.getElementById("modalIcon").innerHTML = buildAutoIconHTML(app);
    document.getElementById("modalTitle").textContent = app.name;
    document.getElementById("modalDesc").textContent = `${app.desc} (${app.fileName || app.name})`;

    const catNames = { android: "Android", "android-tv": "Android TV", windows: "Windows" };
    document.getElementById("modalMeta").innerHTML = `
      <div><strong>Platform</strong><br>${catNames[app.category] || app.category}</div>
      <div><strong>Version</strong><br>${app.version}</div>
      <div><strong>License</strong><br>${app.license}</div>
    `;

    clearInterval(countdownTimer);
    let sec = 5;
    const dlBtn = document.getElementById("directDownloadBtn");
    const statusEl = document.getElementById("countdownStatus");
    const barEl = document.getElementById("countdownBar");

    dlBtn.disabled = true;
    dlBtn.textContent = `⏳ Preparing File (${sec}s)`;
    statusEl.textContent = `${sec}s`;
    statusEl.className = "cd-badge";
    barEl.style.transition = "none";
    barEl.style.width = "0%";
    setTimeout(() => { barEl.style.transition = "width 5s linear"; barEl.style.width = "100%"; }, 50);

    document.getElementById("appModal").classList.add("show");
    countdownTimer = setInterval(() => {
      sec--;
      if (sec > 0) {
        statusEl.textContent = `${sec}s`;
        dlBtn.textContent = `⏳ Preparing File (${sec}s)`;
      } else {
        clearInterval(countdownTimer);
        statusEl.textContent = "Ready!";
        statusEl.className = "cd-badge ready";
        dlBtn.disabled = false;
        dlBtn.textContent = `⬇ Download ${app.version} (${app.size})`;
        dlBtn.onclick = () => { triggerDirectDownload(app); closeAppModal(); };
      }
    }, 1000);
  };

  window.closeAppModal = function () {
    clearInterval(countdownTimer);
    document.getElementById("appModal").classList.remove("show");
    if (history.replaceState && window.location.search.includes("app=")) history.replaceState(null, "", window.location.pathname);
  };

  window.shareApp = function (appId) {
    const url = `${window.location.origin}${window.location.pathname}?app=${appId}`;
    navigator.clipboard?.writeText(url).then(() => showToast("Direct app link copied!"));
  };

  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.dataset.cat;
      renderApps();
    });
  });

  document.getElementById("sortSelect").addEventListener("change", e => { currentSort = e.target.value; renderApps(); });
  searchInput.addEventListener("input", renderApps);
  document.getElementById("searchBtn").addEventListener("click", renderApps);
  document.getElementById("clearSearchBtn").addEventListener("click", () => { searchInput.value = ""; searchInput.focus(); renderApps(); });
  document.getElementById("viewAllBtn").addEventListener("click", () => {
    searchInput.value = ""; activeCategory = "all"; currentSort = "default";
    document.getElementById("sortSelect").value = "default";
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b.dataset.cat === "all"));
    renderApps();
  });
  document.getElementById("modalShareBtn").addEventListener("click", () => { if (currentModalApp) shareApp(currentModalApp.id); });
  document.getElementById("modalCloseBtn").addEventListener("click", closeAppModal);
  document.getElementById("appModal").addEventListener("click", e => { if (e.target.id === "appModal") closeAppModal(); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeAppModal();
    else if (e.key === "/" && document.activeElement !== searchInput) { e.preventDefault(); searchInput.focus(); }
  });

  loadApps();
}
