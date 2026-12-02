#!/usr/bin/env python3
"""Render Glide's icon and store images.

    python3 scripts/make_images.py

Writes:
  glide/icons/icon{16,32,48,128}.png   toolbar / extension icons
  docs/store/logo-300.png              Edge Add-ons logo (300x300)
  docs/store/promo-small-440x280.png   small promo tile (Chrome + Edge)

Needs Pillow. The promo tile uses Noto Sans if installed, else Liberation Sans.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SKY = (14, 165, 233, 255)       # icon blue
SKY_DARK = (3, 105, 161, 255)   # gradient end
WHITE = (255, 255, 255, 255)

FONTS = [
    "/usr/share/fonts/google-noto-vf/NotoSans[wght].ttf",
    "/usr/share/fonts/liberation-sans-fonts/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
]


def draw_mouse(n, color=SKY, chevron=None, k=32):
    """Mouse outline + wheel (+ down chevron from 32px up), n x n pixels."""
    if chevron is None:
        chevron = n >= 32
    S = n * k
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    stroke = max(1.6, n * 0.06) * k  # relatively thicker at tiny sizes
    w, h = S * 0.58, S * 0.88
    x0, y0 = (S - w) / 2, (S - h) / 2
    d.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=w / 2, outline=color, width=round(stroke))
    cx, r = S / 2, stroke / 2
    d.rounded_rectangle([cx - r, y0 + h * 0.18, cx + r, y0 + h * 0.36], radius=r, fill=color)
    if chevron:
        cw, cy = w * 0.18, y0 + h * 0.58
        d.line([(cx - cw, cy), (cx, cy + cw), (cx + cw, cy)], fill=color, width=round(stroke), joint="curve")
        for px, py in ((cx - cw, cy), (cx + cw, cy), (cx, cy + cw)):
            d.ellipse([px - r, py - r, px + r, py + r], fill=color)
    return img.resize((n, n), Image.LANCZOS)


def font(size, weight=700):
    for path in FONTS:
        if Path(path).exists():
            f = ImageFont.truetype(path, size)
            try:
                f.set_variation_by_axes([weight])  # variable fonts only
            except Exception:
                pass
            return f
    raise SystemExit("No suitable font found; install Noto Sans or Liberation Sans.")


def gradient(w, h):
    img = Image.new("RGBA", (w, h))
    px = img.load()
    for x in range(w):
        for y in range(h):
            t = (x / w) * 0.7 + (y / h) * 0.3
            px[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(SKY, SKY_DARK))
    return img


def promo_tile():
    W, H = 440, 280
    img = gradient(W, H)
    icon = draw_mouse(150, color=WHITE, chevron=True)
    img.alpha_composite(icon, (34, (H - 150) // 2))
    d = ImageDraw.Draw(img)
    d.text((196, 88), "Glide", font=font(64, 700), fill=WHITE)
    d.text((199, 170), "Hands-free auto scroll", font=font(21, 500), fill=(255, 255, 255, 235))
    return img.convert("RGB")


def main():
    icons = ROOT / "glide" / "icons"
    for n in (16, 32, 48, 128):
        draw_mouse(n).save(icons / f"icon{n}.png")

    store = ROOT / "docs" / "store"
    store.mkdir(parents=True, exist_ok=True)
    logo = Image.new("RGBA", (300, 300), WHITE)
    logo.alpha_composite(draw_mouse(260), (20, 20))
    logo.convert("RGB").save(store / "logo-300.png")
    promo_tile().save(store / "promo-small-440x280.png")
    print("Wrote icons, docs/store/logo-300.png, docs/store/promo-small-440x280.png")


if __name__ == "__main__":
    main()
