#!/usr/bin/env python3
"""Pack desk companion poses and all strictly-scoped themes into dist/renderer.js & dist/theme.css.

Zero external dependencies by default: reuses pre-optimized frames from
art/muse-poses/poses-cache.json (or falls back to direct PNG base64 encoding).
Pass --reencode-poses (requires Pillow + numpy) after replacing raw PNGs in
theme/art/muse-poses/.
"""

import argparse
import base64
import io
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(BASE)
MUSE_ART = os.path.join(BASE, "art", "muse-poses")
POSES_CACHE = os.path.join(MUSE_ART, "poses-cache.json")
WALLPAPERS_ART = os.path.join(BASE, "art", "wallpapers")
DIST = os.path.join(BASE, "dist")

MUSE_POSES = ["idle", "laptop1", "laptop2", "write1", "write2", "done", "sleepy"]
WALLPAPER_SPECS = [
    ("hakimi-dream", "hakimi-dream.jpg", "image/jpeg"),
    ("hakimi-sky", "hakimi-sky.jpg", "image/jpeg"),
    ("obsidian-silk", "obsidian-silk.jpg", "image/jpeg"),
    ("glacier-glass", "glacier-glass.jpg", "image/jpeg"),
    ("amber-dune", "amber-dune.jpg", "image/jpeg"),
    ("mist-jade", "mist-jade.jpg", "image/jpeg"),
]
TARGET_W = 360
MAX_COLORS = 224


def encode_muse_frame_pillow(path, target_w=TARGET_W, colors=MAX_COLORS):
    import numpy as np
    from PIL import Image

    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    # Purge ultra-faint alpha haze (< 18) for clean edges on both light & dark surfaces
    arr[:, :, 3] = np.where(arr[:, :, 3] < 18, 0, arr[:, :, 3])
    im = Image.fromarray(arr, mode="RGBA")

    scale = target_w / float(im.width)
    if scale < 1.0:
        im = im.resize((target_w, max(1, round(im.height * scale))), Image.LANCZOS)

    if colors:
        alpha = im.getchannel("A")
        flat = im.convert("RGB").quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG)
        im = flat.convert("RGBA")
        im.putalpha(alpha)

    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    raw = buf.getvalue()
    return "data:image/png;base64," + base64.b64encode(raw).decode("ascii"), len(raw), im.size


def encode_muse_frame_raw(path):
    with open(path, "rb") as fh:
        raw = fh.read()
    return "data:image/png;base64," + base64.b64encode(raw).decode("ascii"), len(raw), "raw"


def load_poses(reencode=False):
    if not reencode and os.path.isfile(POSES_CACHE):
        with open(POSES_CACHE, "r", encoding="utf-8") as fh:
            cached = json.load(fh)
        if all(isinstance(cached.get(name), str) and cached[name].startswith("data:image/") for name in MUSE_POSES):
            print(f"[cache] loaded {len(MUSE_POSES)} optimized poses from poses-cache.json")
            return {name: cached[name] for name in MUSE_POSES}

    has_pillow = False
    try:
        import numpy  # noqa: F401
        from PIL import Image  # noqa: F401
        has_pillow = True
    except ImportError:
        if reencode:
            raise SystemExit("Pillow and numpy are required for --reencode-poses (pip install pillow numpy)")

    found = {}
    for name in MUSE_POSES:
        p = os.path.join(MUSE_ART, f"muse-{name}.png")
        if not os.path.exists(p):
            raise SystemExit(f"[MISS] {name}: {p}")
        if has_pillow:
            uri, nbytes, size = encode_muse_frame_pillow(p)
        else:
            uri, nbytes, size = encode_muse_frame_raw(p)
        found[name] = uri
        print(f"[OK] {name}: {size}  {nbytes} bytes")

    if has_pillow:
        with open(POSES_CACHE, "w", encoding="utf-8") as fh:
            json.dump(found, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        print(f"[cache] updated {POSES_CACHE}")
    return found


def load_wallpapers():
    packed = {}
    for key, filename, mime in WALLPAPER_SPECS:
        p = os.path.join(WALLPAPERS_ART, filename)
        if not os.path.isfile(p):
            continue
        with open(p, "rb") as fh:
            raw = fh.read()
        packed[key] = f"data:{mime};base64," + base64.b64encode(raw).decode("ascii")
    print(f"[wallpapers] packed {len(packed)} HD backgrounds ({', '.join(packed.keys())})")
    return packed


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--reencode-poses", action="store_true", help="Re-quantize PNG poses via Pillow + numpy")
    args = ap.parse_args()

    os.makedirs(DIST, exist_ok=True)
    found = load_poses(reencode=args.reencode_poses)
    wallpapers = load_wallpapers()

    tpl_path = os.path.join(BASE, "renderer.template.js")
    out_path = os.path.join(DIST, "renderer.js")
    with open(tpl_path, "r", encoding="utf-8") as f:
        tpl = f.read()

    if "__HAKIMI_POSES__" not in tpl or "__AGY_THEMES__" not in tpl:
        raise SystemExit("Missing template markers in renderer.template.js")

    # Bundle all strictly-scoped stylesheets once into User-Origin dist/theme.css so
    # switching themes is an O(1) attribute toggle with zero CSS re-parsing.
    css_parts = []
    for filename in ("google.css", "claude.css", "codex.css"):
        path = os.path.join(BASE, filename)
        if not os.path.exists(path):
            raise SystemExit(f"Missing theme stylesheet: {path}")
        with open(path, "r", encoding="utf-8") as sf:
            css_parts.append(sf.read().strip())
    combined_css = "\n\n".join(css_parts) + "\n"

    theme_css_path = os.path.join(DIST, "theme.css")
    with open(theme_css_path, "w", encoding="utf-8") as tf:
        tf.write(combined_css)
    print(f"[sync] dist/theme.css <- google.css + claude.css + codex.css ({len(combined_css)} chars)")

    # Keep __AGY_THEMES__ empty because all themes are pre-parsed in User-Origin theme.css.
    out = tpl.replace("__HAKIMI_POSES__", json.dumps(found, ensure_ascii=False))
    out = out.replace("__AGY_THEMES__", "{}")
    if "__AGY_WALLPAPERS__" in out:
        out = out.replace("__AGY_WALLPAPERS__", json.dumps(wallpapers, ensure_ascii=False))

    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)

    total = os.path.getsize(out_path)
    print(f"dist/renderer.js -> {total} bytes ({total / 1024:.1f} KB)")
    build_dsh_adapter(found)
    return 0


def build_dsh_adapter(found):
    """Compile zero-patch DeepSeek Harness (dsh) client bundle from shared core/ + poses."""
    dsh_dir = os.path.join(REPO_ROOT, "adapters", "deepseek-harness")
    tpl_path = os.path.join(dsh_dir, "client.template.js")
    if not os.path.isfile(tpl_path):
        return

    core_dir = os.path.join(REPO_ROOT, "core")
    css_path = os.path.join(core_dir, "hakimi-supervisor.css")
    telemetry_path = os.path.join(core_dir, "telemetry-protocol.mjs")
    engine_path = os.path.join(core_dir, "hakimi-supervisor-core.js")
    for p in (css_path, telemetry_path, engine_path):
        if not os.path.isfile(p):
            raise SystemExit(f"Missing shared core asset for DeepSeek Harness adapter: {p}")

    with open(tpl_path, "r", encoding="utf-8") as f:
        tpl = f.read()
    with open(css_path, "r", encoding="utf-8") as f:
        core_css = f.read()
    with open(telemetry_path, "r", encoding="utf-8") as f:
        telemetry_src = f.read()
    with open(engine_path, "r", encoding="utf-8") as f:
        engine_src = f.read()

    markers = (
        "__HAKIMI_POSES__",
        "__HAKIMI_CORE_CSS__",
        "__HAKIMI_TELEMETRY_INLINE__",
        "__HAKIMI_CORE_INLINE__",
    )
    for m in markers:
        if m not in tpl:
            raise SystemExit(f"Missing template marker {m} in {tpl_path}")

    telemetry_inline = re.sub(r"^export\s+", "", telemetry_src, flags=re.MULTILINE)
    out = tpl.replace("__HAKIMI_POSES__", json.dumps(found, ensure_ascii=False))
    out = out.replace("__HAKIMI_CORE_CSS__", json.dumps(core_css, ensure_ascii=False))
    out = out.replace("__HAKIMI_TELEMETRY_INLINE__", telemetry_inline)
    out = out.replace("__HAKIMI_CORE_INLINE__", engine_src)

    out_path = os.path.join(dsh_dir, "client.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)

    total = os.path.getsize(out_path)
    print(f"adapters/deepseek-harness/client.js -> {total} bytes ({total / 1024:.1f} KB)")


if __name__ == "__main__":
    sys.exit(main())
