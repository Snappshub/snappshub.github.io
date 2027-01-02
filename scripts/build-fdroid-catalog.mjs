// Builds catalog-fdroid.json from the official F-Droid index.
// Usage: node scripts/build-fdroid-catalog.mjs

import { writeFile } from "node:fs/promises";

const INDEX_URL = "https://f-droid.org/repo/index-v1.json";
const OUT_FILE = "catalog-fdroid.json";
const MAX_APPS = 2000;
const MAX_DESC = 160;

const slug = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const mb = (bytes) => {
  if (!bytes) return "";
  const m = bytes / (1024 * 1024);
  return (m >= 10 ? m.toFixed(0) : m.toFixed(1)) + " MB";
};

const trim = (s, n) => {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

const plainText = (s) => String(s || "").replace(/<[^>]*>/g, " ");

const domainFromUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.hostname
      : "f-droid.org";
  } catch {
    return "f-droid.org";
  }
};

const appText = (app, field) => {
  const text = (value) => {
    if (typeof value === "string" && value.trim()) return value;
    if (!value || typeof value !== "object") return "";
    for (const locale of ["en-US", "en", ...Object.keys(value)]) {
      if (typeof value[locale] === "string" && value[locale].trim()) {
        return value[locale];
      }
    }
    return "";
  };

  const direct = text(app[field]);
  if (direct) return direct;

  const localized = app.localized;
  if (!localized || typeof localized !== "object") return "";
  for (const locale of ["en-US", "en", ...Object.keys(localized)]) {
    const translated = text(localized[locale]?.[field]);
    if (translated) return translated;
  }
  return "";
};

const res = await fetch(INDEX_URL, {
  headers: { "user-agent": "snappshub-catalog-builder" },
});
if (!res.ok) throw new Error(`F-Droid index fetch failed: HTTP ${res.status}`);
const index = await res.json();

const apps = Array.isArray(index.apps) ? index.apps : [];
const packages = index.packages || {};

const out = [];
const seen = new Set();

for (const app of apps) {
  const pkg = app.packageName;
  if (!pkg || seen.has(pkg)) continue;

  const versions = packages[pkg];
  if (!Array.isArray(versions) || versions.length === 0) continue;

  const latest = versions.reduce(
    (a, b) => (b.versionCode > a.versionCode ? b : a),
    versions[0]
  );

  seen.add(pkg);
  const cats = Array.isArray(app.categories) ? app.categories : [];
  const added = latest.added || Date.now() / 1000;
  const name = appText(app, "name") || pkg;
  const summary = appText(app, "summary");
  const description = appText(app, "description");
  const domain = domainFromUrl(appText(app, "webSite"));

  out.push({
    id: `fd-${slug(pkg)}`,
    icon: `https://f-droid.org/repo/icons-640/${pkg}.png`,
    category: "android",
    topic: slug(cats[0] || "utilities"),
    name,
    subtitle: trim(
      summary || plainText(description) || "No summary provided by F-Droid.",
      60
    ),
    version: latest.versionName || "Latest",
    size: mb(latest.size),
    license: app.license || "Open Source",
    domain,
    iconUrl: app.icon
      ? (String(app.icon).startsWith("http")
          ? String(app.icon)
          : `https://f-droid.org/repo/icons/${String(app.icon).replace(/^\/+/, "")}`)
      : `https://f-droid.org/repo/icons/${pkg}.${latest.versionCode}.png`,
    githubRepo: "",
    assetRegex: "",
    fileName: latest.apkName || `${pkg}.apk`,
    directUrl: `https://f-droid.org/repo/${latest.apkName || ""}`,
    updatedAt: new Date(
      added > 1e12 ? added : added * 1000
    )
      .toISOString()
      .slice(0, 10),
    desc: trim(
      description || summary || "No description provided by F-Droid.",
      MAX_DESC
    ),
  });

  if (out.length >= MAX_APPS) break;
}

await writeFile(OUT_FILE, JSON.stringify(out, null, 2) + "\n");
console.log(`Wrote ${out.length} F-Droid apps to ${OUT_FILE}`);
