#!/usr/bin/env python3
"""
Generate crisp raster PNG/ICO icons for Web, PWA, and Android from public/logo.svg.
Uses Playwright (Chromium) for faithful SVG rendering with 2x supersampling + Pillow LANCZOS.
"""
import io
import os
import shutil
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
DOCS = ROOT / "docs"
RES = ROOT / "android" / "app" / "src" / "main" / "res"

LOGO_SVG = (PUBLIC / "logo.svg").read_text(encoding="utf-8")

# Transparent foreground SVG for Android adaptive icon (66/108 safe zone)
ADAPTIVE_FG_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <filter id="lotusShadow" x="-15%" y="-15%" width="130%" height="135%">
      <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#0F172A" flood-opacity="0.22"/>
    </filter>
    <filter id="pillShadow" x="-15%" y="-25%" width="130%" height="165%">
      <feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#0F172A" flood-opacity="0.20"/>
    </filter>
  </defs>
  <!-- Scaled cleanly inside Android 66/108 adaptive safe zone -->
  <g transform="translate(256, 256) scale(0.64) translate(-256, -242)">
    <g transform="translate(52, 40) scale(5.1)" filter="url(#lotusShadow)">
      <path d="M40 54 C24 54 11 45 10 31 C22 30 33 38 40 54 Z" fill="rgba(255,255,255,0.68)"/>
      <path d="M40 54 C56 54 69 45 70 31 C58 30 47 38 40 54 Z" fill="rgba(255,255,255,0.68)"/>
      <path d="M40 54 C25 49 18 35 21 19 C32 23 39 36 40 54 Z" fill="rgba(255,255,255,0.88)"/>
      <path d="M40 54 C55 49 62 35 59 19 C48 23 41 36 40 54 Z" fill="rgba(255,255,255,0.88)"/>
      <path d="M40 54 C30 42 30 24 40 12 C50 24 50 42 40 54 Z" fill="#FFFFFF"/>
      <path d="M40 43 L44 49 L40 55 L36 49 Z" fill="#FDE68A"/>
    </g>
    <g filter="url(#pillShadow)">
      <rect x="148" y="346" width="216" height="86" rx="43" fill="#FFFFFF" stroke="#6366F1" stroke-opacity="0.3" stroke-width="5"/>
      <text x="256" y="408" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="56" font-weight="800" letter-spacing="2" fill="#312E81">TeX</text>
    </g>
  </g>
</svg>
"""


def render_svg_png(page, svg_markup: str, out_size: int) -> Image.Image:
    # 2x supersampling for crisp edges
    render_size = max(out_size * 2, 256)
    page.set_viewport_size({"width": render_size, "height": render_size})
    html = (
        f"<!doctype html><html><head><style>"
        f"html,body{{margin:0;padding:0;width:{render_size}px;height:{render_size}px;"
        f"background:transparent;overflow:hidden;display:flex;align-items:center;justify-content:center;}}"
        f"svg{{width:{render_size}px;height:{render_size}px;display:block;}}"
        f"</style></head><body>{svg_markup}</body></html>"
    )
    page.set_content(html, wait_until="load")
    raw = page.screenshot(omit_background=True, type="png")
    img = Image.open(io.BytesIO(raw)).convert("RGBA")
    if img.size != (out_size, out_size):
        img = img.resize((out_size, out_size), Image.LANCZOS)
    return img


def make_round_icon(img: Image.Image) -> Image.Image:
    size = img.size[0]
    scale = 4
    mask = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(mask)
    pad = int(size * 0.04 * scale)
    draw.ellipse((pad, pad, size * scale - pad, size * scale - pad), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def main():
    # Copy SVG copies
    shutil.copyfile(PUBLIC / "logo.svg", PUBLIC / "favicon.svg")
    DOCS.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(PUBLIC / "logo.svg", DOCS / "logo.svg")
    shutil.copyfile(PUBLIC / "logo.svg", DOCS / "favicon.svg")

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(device_scale_factor=1)

        # Master 512px icon & adaptive foreground
        master_512 = render_svg_png(page, LOGO_SVG, 512)
        fg_432 = render_svg_png(page, ADAPTIVE_FG_SVG, 432)

        browser.close()

    # 1. Web / PWA icons in public/ and docs/
    icon_192 = master_512.resize((192, 192), Image.LANCZOS)
    apple_180 = master_512.resize((180, 180), Image.LANCZOS)
    fav_64 = master_512.resize((64, 64), Image.LANCZOS)

    master_512.save(PUBLIC / "icon-512.png", "PNG", optimize=True)
    icon_192.save(PUBLIC / "icon-192.png", "PNG", optimize=True)
    apple_180.save(PUBLIC / "apple-touch-icon.png", "PNG", optimize=True)
    fav_64.save(PUBLIC / "favicon.png", "PNG", optimize=True)
    master_512.save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )

    for fname in ("icon-512.png", "icon-192.png", "apple-touch-icon.png", "favicon.png", "favicon.ico"):
        shutil.copyfile(PUBLIC / fname, DOCS / fname)

    # 2. Android mipmap launcher icons (legacy square-rounded, round, adaptive foreground)
    legacy_sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, sz in legacy_sizes.items():
        d = RES / folder
        d.mkdir(parents=True, exist_ok=True)
        sq = master_512.resize((sz, sz), Image.LANCZOS)
        sq.save(d / "ic_launcher.png", "PNG", optimize=True)
        rnd = make_round_icon(sq)
        rnd.save(d / "ic_launcher_round.png", "PNG", optimize=True)

    fg_sizes = {
        "mipmap-mdpi": 108,
        "mipmap-hdpi": 162,
        "mipmap-xhdpi": 216,
        "mipmap-xxhdpi": 324,
        "mipmap-xxxhdpi": 432,
    }
    for folder, sz in fg_sizes.items():
        d = RES / folder
        d.mkdir(parents=True, exist_ok=True)
        fg = fg_432 if sz == 432 else fg_432.resize((sz, sz), Image.LANCZOS)
        fg.save(d / "ic_launcher_foreground.png", "PNG", optimize=True)

    # 3. Android 12+ splash icon (432x432 canvas, emblem centered at 228x228 inside circular mask)
    splash_dir = RES / "drawable-nodpi"
    splash_dir.mkdir(parents=True, exist_ok=True)
    splash_canvas = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    emblem_228 = master_512.resize((228, 228), Image.LANCZOS)
    offset = (432 - 228) // 2
    splash_canvas.paste(emblem_228, (offset, offset), emblem_228)
    splash_canvas.save(splash_dir / "ic_splash_logo.png", "PNG", optimize=True)

    print("Generated all web, PWA, and Android icons successfully!")


if __name__ == "__main__":
    main()
