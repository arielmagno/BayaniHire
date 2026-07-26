#!/usr/bin/env python3
"""Extract HireHero mark from approved concept PNG — no invented artwork."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "brand/logo-concepts/hirehero-logo-option-4-match-handshake.png"
PUBLIC = ROOT / "public/brand"
BRAND = ROOT / "brand/logo"
TRACE = Path("/tmp/hh-trace")


def is_cream(p: tuple[int, int, int, int]) -> bool:
    r, g, b, _a = p
    return r > 210 and g > 200 and b > 180 and abs(r - g) < 40


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    BRAND.mkdir(parents=True, exist_ok=True)
    TRACE.mkdir(parents=True, exist_ok=True)

    img = Image.open(SRC).convert("RGBA")
    w, h = img.size
    px = img.load()

    xs: list[int] = []
    ys: list[int] = []
    for y in range(h):
        for x in range(w):
            if not is_cream(px[x, y]):
                xs.append(x)
                ys.append(y)

    minx, maxx = min(xs), max(xs)
    miny, maxy = min(ys), max(ys)
    cx = (minx + maxx) / 2
    cy = (miny + maxy) / 2
    radius = max(maxx - minx, maxy - miny) / 2

    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out_px = out.load()
    r2 = (radius - 0.5) ** 2
    for y in range(h):
        for x in range(w):
            dx = x - cx
            dy = y - cy
            if dx * dx + dy * dy <= r2 and not is_cream(px[x, y]):
                out_px[x, y] = px[x, y]

    pad = 2
    left = max(0, int(cx - radius) - pad)
    top = max(0, int(cy - radius) - pad)
    right = min(w, int(cx + radius) + pad + 1)
    bottom = min(h, int(cy + radius) + pad + 1)
    cropped = out.crop((left, top, right, bottom))

    mark_4k = cropped.resize((4096, 4096), Image.Resampling.LANCZOS)
    mark_1024 = cropped.resize((1024, 1024), Image.Resampling.LANCZOS)
    mark_512 = cropped.resize((512, 512), Image.Resampling.LANCZOS)

    for dest in (PUBLIC, BRAND):
        mark_4k.save(dest / "hirehero-mark.png", optimize=True)
        mark_1024.save(dest / "hirehero-mark-1024.png", optimize=True)
        mark_512.save(dest / "hirehero-mark-512.png", optimize=True)

    mark_1024.save(TRACE / "mark-1024.png")
    print(f"circle center=({cx:.1f},{cy:.1f}) r={radius:.1f}")
    print(f"saved mark assets from {SRC.name}")


if __name__ == "__main__":
    main()
