let allApps = [];
let expandedPlatforms = {};
let selectedPlatform = null;
let renderGeneration = 0;
let currentModalApp = null;
let countdownTimer = null;

const savedTheme = localStorage.getItem("sn_theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
document.getElementById("themeBtn")?.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("sn_theme", next);
});

const mobileMenu = document.getElementById("mobileMenu");
document.getElementById("menuBtn")?.addEventListener("click", () => mobileMenu?.classList.toggle("open"));
function closeMobileMenu() { mobileMenu?.classList.remove("open"); }
function openSupportMail(s = "Support - SN Apps Hub", b = "") { window.location.href = `mailto:alamin@snappshub.top?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`; }
function showToast(msg) {
  const t = document.getElementById("toast"); if (!t) return;
  t.innerHTML = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg> ${msg}`;
  t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2500);
}
const scrollBtn = document.getElementById("scrollTopBtn");
if (scrollBtn) {
  window.addEventListener("scroll", () => scrollBtn.classList.toggle("show", window.scrollY > 300), { passive: true });
  scrollBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

const SVG_DL = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0l-4-4m4 4l4-4M4 20h16"/></svg>`;
const SVG_SHARE = `<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>`;
const SVG_CLOCK = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" d="M12 7v5l3 2"/></svg>`;

const PLATFORM_META = [
  { key: "android", title: "Android Apps", icon: `<svg width="18" height="18" fill="#84cc16" viewBox="0 0 24 24"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C4.83 10.35 3.63 11.83 3.2 13.6h17.6c-.43-1.77-1.63-3.25-3.2-4.12z"/></svg>` },
  { key: "android-tv", title: "Android TV Apps", icon: `<svg width="18" height="18" fill="none" stroke="#38bdf8" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><path stroke-linecap="round" d="M8 21h8m-4-4v4"/></svg>` },
  { key: "windows", title: "Windows Software", icon: `<svg width="16" height="16" fill="#38bdf8" viewBox="0 0 16 16"><path d="M6.555 1.375 0 2.237v5.45h6.555V1.375zM0 13.795l6.555.933V8.313H0v5.482zm7.278-5.4.026 6.378L16 16V8.395H7.278zM16 0 7.33 1.244v6.414H16V0z"/></svg>` },
  { key: "router", title: "Router Firmware (All Brands)", icon: `<svg width="18" height="18" fill="none" stroke="#fbbf24" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="14" width="20" height="7" rx="2"/><path stroke-linecap="round" d="M6 14V9m12 5V9M9 6a4 4 0 0 1 6 0"/></svg>` }
];
const TOPIC_ORDER = ["social", "security", "media", "sharing", "utilities", "developer", "firmware"];
const TOPIC_NAMES = { social: "Social & Messaging", security: "Security & Privacy", media: "Media Player", sharing: "File Sharing", utilities: "Utilities & Tools", developer: "Developer & Terminal", firmware: "Router Firmware" };
const getTopicName = topic => TOPIC_NAMES[topic] || String(topic || "Tool").split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

function getPlatformIcon(cat) {
  if (cat === "android") return `<svg width="12" height="12" fill="#84cc16" viewBox="0 0 24 24"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C4.83 10.35 3.63 11.83 3.2 13.6h17.6c-.43-1.77-1.63-3.25-3.2-4.12z"/></svg>`;
  if (cat === "android-tv") return `<svg width="12" height="12" fill="none" stroke="#38bdf8" stroke-width="2.2" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><path stroke-linecap="round" d="M8 21h8m-4-4v4"/></svg>`;
  if (cat === "router") return `<svg width="12" height="12" fill="none" stroke="#fbbf24" stroke-width="2.2" viewBox="0 0 24 24"><rect x="2" y="14" width="20" height="7" rx="2"/><path stroke-linecap="round" d="M6 14V9m12 5V9"/></svg>`;
  return `<svg width="11" height="11" fill="#38bdf8" viewBox="0 0 16 16"><path d="M6.555 1.375 0 2.237v5.45h6.555V1.375zM0 13.795l6.555.933V8.313H0v5.482zm7.278-5.4.026 6.378L16 16V8.395H7.278zM16 0 7.33 1.244v6.414H16V0z"/></svg>`;
}

const INSTANT_ICONS = {
  "signal": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#3a76f0"/><path d="M24 11c-7.2 0-13 5.4-13 12 0 2.9 1.1 5.6 3 7.7l-1.5 5.3 5.4-1.5c1.9 1 4 1.5 6.1 1.5 7.2 0 13-5.4 13-12s-5.8-13-13-13z" fill="#fff"/></svg>`,
  "mastodon": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#6364ff"/><path d="M35 24c0-7-4.5-9-9-9h-4c-4.5 0-9 2-9 9v5c0 4 3 6 7 6h7c3 0 5-1.5 5-4.5v-1.5h-9v-3h12v-2z" fill="#fff"/></svg>`,
  "termux": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#111827"/><text x="50%" y="59%" text-anchor="middle" fill="#fff" font-size="20" font-weight="800" font-family="monospace">&gt;_</text></svg>`,
  "localsend": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#0d9488"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M18 24l11-6-4 12-2-4z" fill="#fff"/></svg>`,
  "keepassdx": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#16a34a"/><circle cx="20" cy="22" r="7" fill="none" stroke="#fff" stroke-width="3"/><path d="M26 26l9 9m-4-4l3-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
  "aegis": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#2563eb"/><path d="M24 10l12 5v9c0 8-5 13-12 15-7-2-12-7-12-15v-9l12-5z" fill="#fff" opacity="0.92"/><path d="M20 24l3 3 6-6" fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/></svg>`,
  "fdroid": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#1d4ed8"/><rect x="13" y="17" width="22" height="19" rx="4" fill="#a3e635"/><circle cx="19" cy="24" r="2.2" fill="#1e293b"/><circle cx="29" cy="24" r="2.2" fill="#1e293b"/><path d="M16 12l3 5m13-5l-3 5" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  "vlc-android": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#ea580c"/><polygon points="24,10 35,36 13,36" fill="#fff"/><polygon points="24,10 29,22 19,22" fill="#ea580c"/></svg>`,
  "vlc-pc": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#ea580c"/><polygon points="24,10 35,36 13,36" fill="#fff"/><polygon points="24,10 29,22 19,22" fill="#ea580c"/></svg>`,
  "7zip": `<svg viewBox="0 0 48 48"><rect width="24" height="48" fill="#0f172a"/><rect x="24" width="24" height="48" fill="#f8fafc"/><text x="12" y="31" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">7</text><text x="36" y="29" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="800">ZIP</text></svg>`,
  "obs-studio": `<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#18181b"/><circle cx="24" cy="24" r="13" fill="none" stroke="#fff" stroke-width="3"/><circle cx="24" cy="18" r="4" fill="#fff"/><circle cx="19" cy="27" r="4" fill="#fff"/><circle cx="29" cy="27" r="4" fill="#fff"/></svg>`
};

const ICON_HTML_ESCAPES = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
};
const escapeIconHTML = value => String(value).replace(/[&<>"']/g, char => ICON_HTML_ESCAPES[char]);

function buildAutoIconHTML(app) {
  const sources = [app.cachedIcon, app.iconUrl, app.icon]
    .filter(url => typeof url === "string" && url.trim())
    .map(url => url.trim());
  if (!sources.length && INSTANT_ICONS[app.id]) return INSTANT_ICONS[app.id];
  if (app.domain && app.domain !== "f-droid.org") {
    sources.push(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(app.domain)}&sz=128`);
  }
  if (app.githubRepo) {
    const owner = app.githubRepo.split("/")[0];
    if (owner) sources.push(`https://github.com/${encodeURIComponent(owner)}.png?size=128`);
  }
  const uniqueSources = [...new Set(sources)];
  const initials = (app.name || "AP").slice(0, 2).toUpperCase();
  const fallback = INSTANT_ICONS[app.id] || escapeIconHTML(initials);
  if (!uniqueSources.length) return `<span class="app-icon-fallback">${fallback}</span>`;

  const firstSource = uniqueSources.shift();
  return `<img class="app-icon-image" src="${escapeIconHTML(firstSource)}" data-icon-fallbacks="${encodeURIComponent(JSON.stringify(uniqueSources))}" alt="${escapeIconHTML(app.name)} icon" loading="lazy" decoding="async" /><span class="app-icon-fallback">${fallback}</span>`;
}

document.addEventListener("error", event => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.classList.contains("app-icon-image")) return;
  const fallbacks = JSON.parse(decodeURIComponent(img.dataset.iconFallbacks || "%5B%5D"));
  const nextSource = fallbacks.shift();
  if (nextSource) {
    img.dataset.iconFallbacks = encodeURIComponent(JSON.stringify(fallbacks));
    img.src = nextSource;
  } else {
    img.style.display = "none";
    img.nextElementSibling.style.display = "flex";
  }
}, true);

function triggerDirectDownload(app) {
  if (/\.(apk|exe|msi|zip|7z|bin)$/i.test(app.directUrl)) {
    const a = document.createElement("a"); a.href = app.directUrl; a.setAttribute("download", app.fileName || ""); a.rel = "noopener noreferrer";
    document.body.appendChild(a); a.click(); a.remove(); showToast(`Downloading ${app.name}...`);
  } else { window.open(app.directUrl, "_blank", "noopener,noreferrer"); }
}

const appsGrid = document.getElementById("appsGrid");
if (appsGrid) {
  document.querySelector(".filter-row")?.remove();
  document.querySelector(".section-header")?.remove();
  const searchInput = document.getElementById("searchInput");
  async function loadApps() {
    appsGrid.innerHTML = `<div class="empty-state">Loading open-source catalog...</div>`;
    try {
      const [cRes, fRes] = await Promise.all([fetch("apps.json?v=14"), fetch("catalog-fdroid.json?v=17").catch(() => null)]);
      if (!cRes.ok) throw new Error(`HTTP ${cRes.status}`);
      const curated = await cRes.json();
      const extra = (fRes && fRes.ok) ? await fRes.json() : [];
      if (!Array.isArray(curated)) throw new Error("Invalid JSON");
      const seen = new Set(curated.map(a => a.name.toLowerCase()));
      const extraByName = new Map(extra.filter(a => a && a.name).map(a => [a.name.toLowerCase(), a]));
      const curatedWithIcons = curated.map(app => {
        const fdroidApp = extraByName.get(app.name.toLowerCase());
        if (!fdroidApp) return app;
        return {
          ...app,
          cachedIcon: app.cachedIcon || fdroidApp.cachedIcon,
          iconUrl: app.iconUrl || fdroidApp.iconUrl,
          icon: app.icon || fdroidApp.icon
        };
      });
      allApps = [...curatedWithIcons, ...extra.filter(a => a && a.name && !seen.has(a.name.toLowerCase()))];
      renderApps();
      const appId = new URLSearchParams(window.location.search).get("app");
      if (appId && allApps.some(a => a.id === appId)) openAppModal(appId);
    } catch (e) {
      appsGrid.innerHTML = `<div class="empty-state"><p style="margin-bottom:12px;">Unable to load catalog right now.</p><button class="btn-primary" onclick="retryLoadApps()">Retry Loading</button></div>`;
    }
  }
  window.retryLoadApps = loadApps;

  const renderCard = app => `<article class="app-card"><div class="app-top"><div class="app-icon">${buildAutoIconHTML(app)}</div><div class="app-info"><h3>${app.name}</h3><div class="app-cat">${app.subtitle}</div><div class="app-meta"><span class="badge-pill">${getPlatformIcon(app.category)} ${app.version}</span><span class="topic-tag">${TOPIC_NAMES[app.topic] || "Tool"}</span><span>&bull; ${app.size}</span></div></div></div><div class="card-actions"><button class="download-btn" onclick="openAppModal('${app.id}')">${SVG_DL} Download</button><button class="share-btn" onclick="shareApp('${app.id}')" title="Copy link">${SVG_SHARE}</button></div></article>`;

  const categoryNav = document.querySelector(".category-nav");
  if (categoryNav) {
    const androidIcon = categoryNav.querySelector('a[href="#android"] svg');
    if (androidIcon) {
      androidIcon.outerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7.5 5.5 5M17 7.5 18.5 5" fill="none" stroke="#84cc16" stroke-linecap="round" stroke-width="1.8"/><path d="M4.5 13a7.5 7.5 0 0 1 15 0zM6 14h12v4.5A2.5 2.5 0 0 1 15.5 21h-7A2.5 2.5 0 0 1 6 18.5z" fill="#84cc16"/><circle cx="9" cy="10" r=".8" fill="#1b0b38"/><circle cx="15" cy="10" r=".8" fill="#1b0b38"/><path d="M3.5 15v4M20.5 15v4M10 21v2M14 21v2" fill="none" stroke="#84cc16" stroke-linecap="round" stroke-width="1.8"/></svg>`;
    }
    categoryNav.querySelectorAll("a[href^='#']").forEach(link => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.platformFilter = link.hash.slice(1);
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = link.innerHTML;
      link.replaceWith(button);
    });
    categoryNav.addEventListener("click", event => {
      const button = event.target.closest("[data-platform-filter]");
      if (!button) return;
      const platform = button.dataset.platformFilter;
      selectedPlatform = selectedPlatform === platform ? null : platform;
      categoryNav.querySelectorAll("[data-platform-filter]").forEach(item => {
        const active = item.dataset.platformFilter === selectedPlatform;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      renderApps();
      document.getElementById(selectedPlatform || "apps")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  window.togglePlatformCatalog = k => { expandedPlatforms[k] = !expandedPlatforms[k]; renderApps(); };
  window.renderApps = function () {
    const generation = ++renderGeneration;
    const q = searchInput.value.toLowerCase().trim();
    document.getElementById("clearSearchBtn").classList.toggle("visible", q.length > 0);
    const filtered = allApps.filter(a => (!selectedPlatform || a.category === selectedPlatform) && (!q || a.name.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || getTopicName(a.topic).toLowerCase().includes(q)));
    if (!filtered.length && !(selectedPlatform === "router" && !q)) { appsGrid.innerHTML = `<div class="empty-state">No apps found. Try another search.</div>`; return; }

    const previewLimit = window.matchMedia("(max-width: 639px)").matches ? 16 : 4;
    const pendingCardGroups = [];
    appsGrid.innerHTML = PLATFORM_META.map(p => {
      const pApps = filtered.filter(a => a.category === p.key);
      if (!pApps.length) return p.key === "router" && !q && (!selectedPlatform || selectedPlatform === "router")
        ? `<section class="app-platform-section" id="${p.key}"><div class="app-platform-header">${p.icon}<h3>${p.title}</h3></div><div class="empty-state">No router firmware is currently listed.</div></section>`
        : "";
      const topicOrder = [...TOPIC_ORDER, ...new Set(pApps.map(app => app.topic).filter(topic => topic && !TOPIC_ORDER.includes(topic)))];
      const topicLists = topicOrder.map(topic => ({
        topic,
        apps: pApps.filter(a => a.topic === topic)
      })).filter(group => group.apps.length);
      const expanded = Boolean(expandedPlatforms[p.key]) || Boolean(q) || selectedPlatform === p.key;
      const visibleTopicLists = topicLists.map(group => ({
        ...group,
        visibleApps: expanded ? group.apps : group.apps.slice(0, previewLimit)
      }));
      const deferCards = visibleTopicLists.reduce((count, group) => count + group.visibleApps.length, 0) > 100;
      const tHTML = topicLists.map(({ topic, apps }, groupIndex) => {
        const visibleApps = visibleTopicLists[groupIndex].visibleApps;
        const gridId = deferCards ? `catalog-grid-${p.key}-${groupIndex}` : "";
        if (deferCards) pendingCardGroups.push({ gridId, apps: visibleApps });
        return `<div class="app-topic-section"><div class="app-topic-header"><h4>${getTopicName(topic)}</h4><span>${apps.length} items</span></div><div class="apps-grid category-apps-grid"${gridId ? ` id="${gridId}"` : ""}>${deferCards ? "" : visibleApps.map(renderCard).join("")}</div></div>`;
      }).join("");
      const hiddenCount = topicLists.reduce((count, group) => count + Math.max(0, group.apps.length - previewLimit), 0);
      const moreButton = !q && hiddenCount > 0
        ? `<button class="catalog-more-btn" onclick="togglePlatformCatalog('${p.key}')">${expanded ? "Show less &uarr;" : `View More (${hiddenCount} more) &darr;`}</button>`
        : "";
      return `<section class="app-platform-section" id="${p.key}"><div class="app-platform-header">${p.icon}<h3>${p.title}</h3></div>${tHTML}${moreButton}</section>`;
    }).join("");
    if (pendingCardGroups.length) {
      let groupIndex = 0;
      let appIndex = 0;
      const appendBatch = () => {
        if (generation !== renderGeneration) return;
        let remaining = 40;
        while (remaining > 0 && groupIndex < pendingCardGroups.length) {
          const group = pendingCardGroups[groupIndex];
          const endIndex = Math.min(appIndex + remaining, group.apps.length);
          const cardHTML = group.apps.slice(appIndex, endIndex).map(renderCard).join("");
          document.getElementById(group.gridId)?.insertAdjacentHTML("beforeend", cardHTML);
          remaining -= endIndex - appIndex;
          appIndex = endIndex;
          if (appIndex >= group.apps.length) {
            groupIndex++;
            appIndex = 0;
          }
        }
        if (groupIndex < pendingCardGroups.length) requestAnimationFrame(appendBatch);
      };
      requestAnimationFrame(appendBatch);
    }
  };

  window.openAppModal = function (id) {
    const app = allApps.find(a => a.id === id); if (!app) return;
    currentModalApp = app; if (history.replaceState) history.replaceState(null, "", `?app=${app.id}`);
    document.getElementById("modalIcon").innerHTML = buildAutoIconHTML(app);
    document.getElementById("modalTitle").textContent = app.name;
    document.getElementById("modalDesc").textContent = `${app.desc} (${app.fileName || app.name})`;
    const cn = { android: "Android", "android-tv": "Android TV", windows: "Windows", router: "Router Firmware" };
    document.getElementById("modalMeta").innerHTML = `<div><span class="stat-label">${getPlatformIcon(app.category)} Platform</span><br><strong>${cn[app.category] || app.category}</strong></div><div><span class="stat-label">Category</span><br><strong>${getTopicName(app.topic)}</strong></div><div><span class="stat-label">License</span><br><strong>${app.license}</strong></div>`;
    clearInterval(countdownTimer); let sec = 5;
    const dl = document.getElementById("directDownloadBtn"), st = document.getElementById("countdownStatus"), bar = document.getElementById("countdownBar");
    dl.disabled = true; dl.innerHTML = `${SVG_CLOCK} Please wait (${sec}s)`; st.textContent = `${sec}s`; st.className = "cd-badge";
    bar.style.transition = "none"; bar.style.width = "0%"; setTimeout(() => { bar.style.transition = "width 5s linear"; bar.style.width = "100%"; }, 50);
    document.getElementById("appModal").classList.add("show");
    countdownTimer = setInterval(() => {
      sec--; if (sec > 0) { st.textContent = `${sec}s`; dl.innerHTML = `${SVG_CLOCK} Please wait (${sec}s)`; }
      else { clearInterval(countdownTimer); st.textContent = "Ready!"; st.className = "cd-badge ready"; dl.disabled = false; dl.innerHTML = `${SVG_DL} Download ${app.version} (${app.size})`; dl.onclick = () => { triggerDirectDownload(app); closeAppModal(); }; }
    }, 1000);
  };
  window.closeAppModal = () => { clearInterval(countdownTimer); document.getElementById("appModal").classList.remove("show"); if (history.replaceState && window.location.search.includes("app=")) history.replaceState(null, "", window.location.pathname); };
  window.shareApp = id => navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}?app=${id}`).then(() => showToast("Direct app link copied!"));

  searchInput.addEventListener("input", renderApps);
  document.getElementById("searchBtn").addEventListener("click", renderApps);
  document.getElementById("clearSearchBtn").addEventListener("click", () => { searchInput.value = ""; searchInput.focus(); renderApps(); });
  document.getElementById("modalShareBtn").addEventListener("click", () => { if (currentModalApp) shareApp(currentModalApp.id); });
  document.getElementById("modalCloseBtn").addEventListener("click", closeAppModal);
  document.getElementById("appModal").addEventListener("click", e => { if (e.target.id === "appModal") closeAppModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeAppModal(); else if (e.key === "/" && document.activeElement !== searchInput) { e.preventDefault(); searchInput.focus(); } });
  loadApps();
}
