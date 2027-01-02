import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { basename, resolve, sep } from "node:path";

const CATALOG_FILE = "catalog-fdroid.json";
const ICON_DIR = "assets/app-icons";
const MANIFEST_FILE = `${ICON_DIR}/manifest.json`;
const ICON_DIR_ABS = resolve(ICON_DIR);
const CONCURRENCY = 12;
const MAX_ICON_BYTES = 1024 * 1024;
const IMAGE_EXTENSIONS = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif"
};

const readJson = async (file, fallback) => {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }
};

const catalog = await readJson(CATALOG_FILE, null);
if (!Array.isArray(catalog)) throw new Error(`${CATALOG_FILE} must contain an array`);

const previousManifest = await readJson(MANIFEST_FILE, {});
if (!previousManifest || typeof previousManifest !== "object" || Array.isArray(previousManifest)) {
  throw new Error(`${MANIFEST_FILE} must contain an object`);
}

await mkdir(ICON_DIR_ABS, { recursive: true });

function managedIconPath(file) {
  if (typeof file !== "string" || !file.startsWith(`${ICON_DIR}/`)) return false;
  const name = file.slice(ICON_DIR.length + 1);
  return basename(name) === name && /^[a-f0-9]{24}\.(png|jpg|webp|gif)$/.test(name);
}

function absoluteIconPath(file) {
  if (!managedIconPath(file)) throw new Error(`Invalid cached icon path: ${file}`);
  const absolute = resolve(file);
  if (!absolute.startsWith(`${ICON_DIR_ABS}${sep}`)) throw new Error(`Cached icon path escapes ${ICON_DIR}`);
  return absolute;
}

async function existingIconPath(entry) {
  if (!entry || !managedIconPath(entry.path)) return null;
  try {
    const info = await stat(absoluteIconPath(entry.path));
    return info.isFile() && info.size > 0 ? entry.path : null;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function fetchIcon(source) {
  const url = new URL(source);
  const officialIconPath = url.pathname.startsWith("/repo/icons/") || url.pathname.startsWith("/repo/icons-640/");
  if (url.protocol !== "https:" || url.hostname !== "f-droid.org" || !officialIconPath) {
    throw new Error("icon URL is not an official F-Droid icon URL");
  }

  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "snappshub-icon-cache" },
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const finalUrl = new URL(response.url);
      if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "f-droid.org") {
        throw new Error("icon URL redirected outside the official F-Droid host");
      }

      const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      const extension = IMAGE_EXTENSIONS[contentType];
      if (!extension) throw new Error(`unsupported icon content type: ${contentType || "unknown"}`);

      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length || bytes.length > MAX_ICON_BYTES) {
        throw new Error(`invalid icon size: ${bytes.length} bytes`);
      }
      return { bytes, extension };
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise(resolveDelay => setTimeout(resolveDelay, 250));
    }
  }
  throw lastError;
}

const nextManifest = {};
const failures = [];
let cursor = 0;
let cached = 0;
let reused = 0;

async function processApp(app) {
  const sources = [...new Set([app.iconUrl, app.icon]
    .filter(source => typeof source === "string" && source.trim())
    .map(source => source.trim()))];
  const previous = previousManifest[app.id];
  let previousPath = await existingIconPath(previous);

  delete app.cachedIcon;
  if (previous?.kind === "apk" && previous.source !== app.directUrl) previousPath = null;
  if (previous?.kind === "apk" && previous.source === app.directUrl && previousPath) {
    app.cachedIcon = previousPath;
    nextManifest[app.id] = previous;
    reused++;
    return;
  }
  if (!sources.length) {
    if (previousPath) {
      app.cachedIcon = previousPath;
      nextManifest[app.id] = previous;
      reused++;
    }
    return;
  }

  if (previous?.source === sources[0] && previousPath) {
    app.cachedIcon = previousPath;
    nextManifest[app.id] = previous;
    reused++;
    return;
  }

  for (const source of sources) {
    if (previous?.source === source && previousPath) {
      app.cachedIcon = previousPath;
      nextManifest[app.id] = previous;
      reused++;
      return;
    }
    try {
      const { bytes, extension } = await fetchIcon(source);
      const hash = createHash("sha256").update(app.id).digest("hex").slice(0, 24);
      const file = `${ICON_DIR}/${hash}${extension}`;
      await writeFile(absoluteIconPath(file), bytes);
      app.cachedIcon = file;
      nextManifest[app.id] = { source, path: file };
      cached++;
      return;
    } catch (error) {
      failures.push(`${app.id} (${source}): ${error.message}`);
    }
  }

  if (previousPath) {
    app.cachedIcon = previousPath;
    nextManifest[app.id] = previous;
    reused++;
  }
}

async function worker() {
  while (cursor < catalog.length) {
    const app = catalog[cursor++];
    await processApp(app);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));

if (cached + reused === 0 && catalog.some(app => app.iconUrl)) {
  throw new Error("No official F-Droid icons could be cached; refusing to write an empty icon catalog");
}

const referencedFiles = new Set(Object.values(nextManifest).map(entry => entry.path));
for (const file of await readdir(ICON_DIR_ABS)) {
  if (!/^[a-f0-9]{24}\.(png|jpg|webp|gif)$/.test(file)) continue;
  const relative = `${ICON_DIR}/${file}`;
  if (!referencedFiles.has(relative)) await unlink(absoluteIconPath(relative));
}

await writeFile(CATALOG_FILE, JSON.stringify(catalog, null, 2) + "\n");
await writeFile(MANIFEST_FILE, JSON.stringify(nextManifest, null, 2) + "\n");

const bytes = await Promise.all([...referencedFiles].map(async file => (await stat(absoluteIconPath(file))).size));
console.log(`Cached ${cached} icons; reused ${reused}; failed ${failures.length}; total ${bytes.reduce((sum, size) => sum + size, 0)} bytes.`);
for (const failure of failures.slice(0, 20)) console.warn(`Icon cache warning: ${failure}`);
if (failures.length > 20) console.warn(`Icon cache warning: ${failures.length - 20} more failures omitted.`);
