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
  window.addEventListener("scroll", () => scrollBtn.classList.toggle("show", window.scrollY > 300));
  scrollBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

function buildAutoIconHTML(app) {
  const googleIcon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(app.domain)}&sz=128`;
  const simpleIcon = `https://cdn.simpleicons.org/${encodeURIComponent(app.iconSlug || "opensourceinitiative")}/ffffff`;
  const initials = app.name.slice(0, 2).toUpperCase();

  return `
    <img src="${googleIcon}"
         alt="${app.name} icon"
         loading="lazy"
         style="width:100%;height:100%;object-fit:contain;padding:6px;background:rgba(255,255,255,0.94);"
         onerror="if(!this.dataset.f1){this.dataset.f1=1;this.style.background='linear-gradient(135deg,#7c3aed,#ff2e93)';this.style.padding='10px';this.src='${simpleIcon}';}else{this.style.display='none';this.nextElementSibling.style.display='flex';}" />
    <span style="display:none;width:100%;height:100%;align-items:center;justify-content:center;background:linear-gradient(135deg,#7c3aed,#ff2e93);color:#fff;font-weight:800;font-size:15px;">${initials}</span>
  `;
}

function triggerDirectDownload(app) {
  const url = app.directUrl;
  const isDirectBinary = /\.(apk|exe|msi|zip|7z|bin)$/i.test(url);
  if (isDirectBinary) {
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
      const res = await fetch("apps.json?v=" + Date.now());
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
          <div class="app-icon" style="overflow:hidden;">${buildAutoIconHTML(app)}</div>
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
