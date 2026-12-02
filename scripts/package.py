#!/usr/bin/env python3
"""Build the store/release zip for Glide.

    python3 scripts/package.py

Writes dist/glide-<version>.zip with manifest.json at the zip root, which
is what the Chrome Web Store, Edge Add-ons and "Load unpacked" expect.
The version comes from glide/manifest.json.
"""

import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "glide"
DIST = ROOT / "dist"

# Never ship editor/OS junk or hidden files.
SKIP_NAMES = {".DS_Store", "Thumbs.db"}


def main() -> int:
    manifest = json.loads((SRC / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]

    files = sorted(
        p for p in SRC.rglob("*")
        if p.is_file()
        and p.name not in SKIP_NAMES
        and not any(part.startswith(".") for part in p.relative_to(SRC).parts)
    )

    # Every file the manifest points at must be in the package.
    referenced = {manifest["background"]["service_worker"], manifest["action"]["default_popup"]}
    referenced |= set(manifest["icons"].values())
    missing = sorted(r for r in referenced if not (SRC / r).is_file())
    if missing:
        print("Missing files referenced by manifest.json:", *missing, sep="\n  ")
        return 1

    DIST.mkdir(exist_ok=True)
    out = DIST / f"glide-{version}.zip"
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in files:
            # Fixed timestamps so the same source always gives the same zip.
            info = zipfile.ZipInfo(path.relative_to(SRC).as_posix(), date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            zf.writestr(info, path.read_bytes())

    print(f"{out.relative_to(ROOT)}  ({len(files)} files, {out.stat().st_size / 1024:.1f} KiB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
