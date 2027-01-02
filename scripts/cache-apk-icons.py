#!/usr/bin/env python3
import hashlib
import json
import os
import re
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path


CATALOG_PATH = Path("catalog-fdroid.json")
ICON_DIR = Path("assets/app-icons")
MANIFEST_PATH = ICON_DIR / "manifest.json"
APK_HOST = "f-droid.org"
MAX_APK_BYTES = 1024 * 1024 * 1024
MAX_ICON_BYTES = 4 * 1024 * 1024
WORKERS = 8
IMAGE_EXTENSIONS = {".png", ".webp", ".jpg", ".jpeg"}
IMAGE_SIGNATURES = {
    b"\x89PNG\r\n\x1a\n": ".png",
    b"\xff\xd8\xff": ".jpg",
}


def load_json(path, fallback):
    try:
        with path.open(encoding="utf-8") as stream:
            return json.load(stream)
    except FileNotFoundError:
        return fallback


def validated_apk_url(value):
    parsed = urllib.parse.urlparse(value or "")
    if (
        parsed.scheme != "https"
        or parsed.hostname != APK_HOST
        or not parsed.path.startswith("/repo/")
        or parsed.username
        or parsed.password
    ):
        raise ValueError("APK URL is not an official F-Droid repository URL")
    return value


def download_apk(url, destination):
    last_error = None
    for attempt in range(3):
        try:
            request = urllib.request.Request(
                url,
                headers={"User-Agent": "snappshub-apk-icon-cache"},
            )
            with urllib.request.urlopen(request, timeout=60) as response:
                final_url = urllib.parse.urlparse(response.geturl())
                if final_url.scheme != "https" or final_url.hostname != APK_HOST:
                    raise ValueError("APK download redirected outside F-Droid")
                content_length = response.headers.get("Content-Length")
                if content_length and int(content_length) > MAX_APK_BYTES:
                    raise ValueError(f"APK exceeds {MAX_APK_BYTES} bytes")

                size = 0
                with destination.open("wb") as output:
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        size += len(chunk)
                        if size > MAX_APK_BYTES:
                            raise ValueError(f"APK exceeds {MAX_APK_BYTES} bytes")
                        output.write(chunk)
            if size == 0:
                raise ValueError("downloaded APK is empty")
            return
        except (OSError, ValueError, urllib.error.URLError) as error:
            last_error = error
            if attempt < 2:
                time.sleep(attempt + 1)
    raise last_error


def image_extension(data):
    for signature, extension in IMAGE_SIGNATURES.items():
        if data.startswith(signature):
            return extension
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def safe_zip_image(archive, path):
    if not path or not path.startswith("res/") or ".." in Path(path).parts:
        return None
    try:
        info = archive.getinfo(path)
    except KeyError:
        return None
    if info.file_size <= 0 or info.file_size > MAX_ICON_BYTES:
        return None
    data = archive.read(info)
    extension = image_extension(data)
    return (data, extension) if extension else None


def aapt_launcher_images(apk_path):
    output = subprocess.run(
        ["aapt", "dump", "badging", str(apk_path)],
        check=False,
        capture_output=True,
        text=True,
        timeout=30,
    ).stdout
    candidates = []
    for line in output.splitlines():
        match = re.match(r"application-icon(?:-(\d+))?:\s*'([^']+)'", line)
        if not match:
            match = re.search(r"\bapplication:.*?\bicon='([^']+)'", line)
            if match:
                candidates.append((0, match.group(1)))
            continue
        density = int(match.group(1) or 0)
        path = match.group(2)
        if Path(path).suffix.lower() in IMAGE_EXTENSIONS:
            candidates.append((density, path))
    return [path for _, path in sorted(candidates, reverse=True)]


def find_launcher_icon(apk_path):
    with zipfile.ZipFile(apk_path) as archive:
        candidates = aapt_launcher_images(apk_path)
        for path in candidates:
            icon = safe_zip_image(archive, path)
            if icon:
                return icon

        image_paths = []
        for name in archive.namelist():
            if not name.startswith("res/") or Path(name).suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            basename = Path(name).name.lower()
            if re.search(r"(?:^|[_-])(foreground|background|monochrome)(?:[_-]|\.)", basename):
                continue
            is_mipmap = bool(re.match(r"res/mipmap(?:-[^/]+)?/", name, re.I))
            is_icon_name = bool(
                re.search(r"(?:^|[_-])(ic_launcher|launcher|app_icon|icon)(?:[_-]|\.)", basename)
            )
            if is_mipmap or is_icon_name:
                image_paths.append(name)
        image_paths.sort(
            key=lambda name: (
                not bool(re.match(r"res/mipmap(?:-[^/]+)?/", name, re.I)),
                not bool(re.search(
                    r"(?:^|[_-])(ic_launcher|launcher|app_icon|icon)(?:[_-]|\.)",
                    Path(name).name,
                    re.I,
                )),
                -int(re.search(r"(\d+)dpi", name).group(1)) if re.search(r"(\d+)dpi", name) else 0,
                name,
            )
        )
        for path in image_paths:
            icon = safe_zip_image(archive, path)
            if icon:
                return icon
    return None


def cached_path_is_valid(value):
    if not isinstance(value, str) or not value.startswith("assets/app-icons/"):
        return False
    path = Path(value)
    return path.parent == ICON_DIR and path.is_file() and path.stat().st_size > 0


def process_app(app):
    if cached_path_is_valid(app.get("cachedIcon")):
        return app, None, None

    try:
        url = validated_apk_url(app.get("directUrl"))
        with tempfile.TemporaryDirectory(prefix="snappshub-apk-") as temp_dir:
            apk_path = Path(temp_dir) / "app.apk"
            download_apk(url, apk_path)
            icon = find_launcher_icon(apk_path)
        if not icon:
            raise ValueError("APK contains no extractable launcher bitmap")

        data, extension = icon
        filename = hashlib.sha256(app["id"].encode("utf-8")).hexdigest()[:24] + extension
        path = ICON_DIR / filename
        temporary_path = path.with_suffix(path.suffix + ".tmp")
        temporary_path.write_bytes(data)
        temporary_path.replace(path)
        return app, {
            "source": url,
            "path": path.as_posix(),
            "kind": "apk",
        }, None
    except (
        OSError,
        ValueError,
        zipfile.BadZipFile,
        subprocess.SubprocessError,
        urllib.error.URLError,
    ) as error:
        return app, None, str(error)


def main():
    catalog = load_json(CATALOG_PATH, None)
    if not isinstance(catalog, list):
        raise ValueError(f"{CATALOG_PATH} must contain a JSON array")

    manifest = load_json(MANIFEST_PATH, {})
    if not isinstance(manifest, dict):
        raise ValueError(f"{MANIFEST_PATH} must contain a JSON object")
    ICON_DIR.mkdir(parents=True, exist_ok=True)

    candidates = [
        app for app in catalog
        if isinstance(app, dict)
        and app.get("id")
        and not cached_path_is_valid(app.get("cachedIcon"))
    ]
    cached = 0
    failures = []

    with ThreadPoolExecutor(max_workers=WORKERS) as executor:
        tasks = [executor.submit(process_app, app) for app in candidates]
        for completed, future in enumerate(as_completed(tasks), start=1):
            app, manifest_entry, error = future.result()
            if error:
                failures.append(f"{app.get('id', 'unknown')}: {error}")
            elif manifest_entry:
                app["cachedIcon"] = manifest_entry["path"]
                manifest[app["id"]] = manifest_entry
                cached += 1
            if completed % 50 == 0 or completed == len(candidates):
                print(f"Processed {completed}/{len(candidates)} APKs; extracted {cached} icons.")

    CATALOG_PATH.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Extracted {cached} APK icons; failures {len(failures)}.")
    for failure in failures[:30]:
        print(f"APK icon warning: {failure}")
    if len(failures) > 30:
        print(f"APK icon warning: {len(failures) - 30} more failures omitted.")


if __name__ == "__main__":
    main()
