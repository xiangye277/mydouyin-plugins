#!/usr/bin/env python3
"""Pack plugins/* into dist/<id>-<version>.mdp and write index.json.

The archive is deterministic: fixed entry timestamps, sorted names, deflate 9.
`--check` rebuilds in memory and fails when dist/ or index.json is stale.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import sys
import zipfile

BASE_URL = "https://raw.githubusercontent.com/xiangye277/mydouyin-plugins/main"
FIXED_ZIP_DT = (1980, 1, 1, 0, 0, 0)
EXCLUDED = {"market.json"}


def fail(msg: str) -> "NoReturn":
    print(f"build-market: {msg}", file=sys.stderr)
    sys.exit(1)


def read_json(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001 - surfaced to the caller
        fail(f"invalid JSON in {path}: {exc}")


def plugin_files(pdir: Path) -> list[Path]:
    files: list[Path] = []
    for root, dirs, names in os.walk(pdir):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for name in sorted(names):
            if name.startswith(".") or name in EXCLUDED or name.endswith(".tmp"):
                continue
            files.append(Path(root) / name)
    files.sort(key=lambda p: p.relative_to(pdir).as_posix())
    return files


def build_mdp(plugin_id: str, pdir: Path) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for fpath in plugin_files(pdir):
            arcname = f"{plugin_id}/{fpath.relative_to(pdir).as_posix()}"
            info = zipfile.ZipInfo(filename=arcname, date_time=FIXED_ZIP_DT)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o644 << 16
            zf.writestr(info, fpath.read_bytes())
    return buf.getvalue()


def build_index(root: Path, base_url: str) -> tuple[dict, dict[str, bytes]]:
    plugins_root = root / "plugins"
    if not plugins_root.is_dir():
        fail(f"missing {plugins_root}")
    base = base_url.rstrip("/")
    out: list[dict] = []
    archives: dict[str, bytes] = {}

    for pdir in sorted(p for p in plugins_root.iterdir() if p.is_dir() and not p.name.startswith(".")):
        manifest_path = pdir / "manifest.json"
        if not manifest_path.is_file():
            fail(f"missing {manifest_path}")
        manifest = read_json(manifest_path)
        pid = str(manifest.get("id", "")).strip()
        if not pid or pid != pdir.name:
            fail(f"{manifest_path}: id {pid!r} must match directory name {pdir.name!r}")
        version = str(manifest.get("version", "")).strip()
        if not version:
            fail(f"{manifest_path}: version is required")
        entry = str(manifest.get("entry", "plugin.ts")).strip() or "plugin.ts"
        if not (pdir / entry).is_file():
            fail(f"{pdir}: missing entry script {entry}")
        for key in ("icon", "iconPng"):
            asset = str(manifest.get(key, "")).strip()
            if asset and not (pdir / asset).is_file():
                fail(f"{pdir}: missing {key} file {asset}")

        meta_path = pdir / "market.json"
        meta = read_json(meta_path) if meta_path.is_file() else {}
        data = build_mdp(pid, pdir)
        archives[f"{pid}-{version}.mdp"] = data

        out.append({
            "id": pid,
            "name": manifest.get("name", ""),
            "label": manifest.get("label", ""),
            "labelEn": meta.get("labelEn", manifest.get("name", "")),
            "version": version,
            "author": meta.get("author", ""),
            "description": meta.get("description", ""),
            "descriptionEn": meta.get("descriptionEn", ""),
            "group": manifest.get("group", ""),
            "accentColor": manifest.get("accentColor", ""),
            "capabilities": manifest.get("capabilities", []),
            "tags": meta.get("tags", []),
            "tagsEn": meta.get("tagsEn", []),
            "iconUrl": f"{base}/plugins/{pid}/{manifest.get('iconPng') or manifest.get('icon') or 'icon.png'}",
            "downloadUrl": f"{base}/dist/{pid}-{version}.mdp",
            "sha256": hashlib.sha256(data).hexdigest(),
        })
    if not out:
        fail("no plugins found under plugins/")
    return {"plugins": out}, archives


def dump(index: dict) -> bytes:
    return (json.dumps(index, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base-url", default=BASE_URL)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    root = Path(__file__).resolve().parent.parent
    index, archives = build_index(root, args.base_url)
    index_path = root / "index.json"
    stale: list[str] = []

    for name, data in archives.items():
        path = root / "dist" / name
        if args.check:
            if not path.is_file() or path.read_bytes() != data:
                stale.append(f"dist/{name}")
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        print(f"PACKAGED {name} ({len(data)} bytes, sha256={hashlib.sha256(data).hexdigest()[:12]}…)")

    payload = dump(index)
    if args.check:
        if not index_path.is_file() or index_path.read_bytes() != payload:
            stale.append("index.json")
    else:
        index_path.write_bytes(payload)
        print(f"WROTE index.json ({len(index['plugins'])} plugin(s))")

    if stale:
        for item in stale:
            print(f"build-market --check: {item} is stale; run python scripts/build-market.py", file=sys.stderr)
        sys.exit(1)
    if args.check:
        print("build-market --check: up to date")


if __name__ == "__main__":
    main()
