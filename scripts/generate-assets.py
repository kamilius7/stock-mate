#!/usr/bin/env python3
"""Generate StockMate store + app assets from the brand mark (basket + check).

Usage:  python3 scripts/generate-assets.py            (needs: pip install pillow)

Outputs:
  assets/icon.png            1024x1024  Play/app icon (dark rounded tile, white mark)
  assets/adaptive-icon.png   1024x1024  Android adaptive-icon foreground (transparent)
  assets/splash-icon.png      512x512   Splash/logo image on transparent (shown on #101113)
  store-assets/play-icon-512.png          Play Console hi-res icon
  store-assets/feature-graphic-1024x500.png  Play Console feature graphic

Replace these with the final splash/icon template when it arrives; app.json already
points at these paths, so swapping files is enough.
"""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 4  # supersampling factor for smooth edges

INK = (244, 244, 245, 255)      # near-white
INK_SOFT = (169, 171, 177, 255) # heroMuted #A9ABB1
CORAL = (255, 118, 95, 255)     # accent #FF765F
DARK = (16, 17, 19, 255)        # brand ink #101113


def draw_glyph(draw: ImageDraw.ImageDraw, cx: float, cy: float, w: float, sw: int, ink=INK, check=CORAL) -> None:
    """Draw the 32x32 BrandMark glyph (basket + roof + shelf marks + check).

    (cx, cy) is the centre of the glyph box; w is the box width in pixels.
    """
    def p(x: float, y: float):
        return (cx + (x / 32 - 0.5) * w, cy + (y / 32 - 0.5) * w)

    # Basket body: rect x5 y12 w22 h15 rx3
    draw.rounded_rectangle([*p(5, 12), *p(27, 27)], radius=3 / 32 * w, outline=ink, width=sw)
    # Roof: M4 12 L8 5 h16 l4 7
    draw.line([p(4, 12), p(8, 5), p(24, 5), p(28, 12)], fill=ink, width=sw, joint="curve")
    # Shelf marks: M10 12v4 M16 12v4 M22 12v4
    for x in (10, 16, 22):
        draw.line([p(x, 12), p(x, 16)], fill=ink, width=sw)
    # Check: M12 22 l3 3 6 -6
    draw.line([p(12, 22), p(15, 25), p(21, 19)], fill=check, width=sw, joint="curve")


def new_canvas(size: int, color=(0, 0, 0, 0)):
    img = Image.new("RGBA", (size * S, size * S), color)
    return img, ImageDraw.Draw(img)


def save(img: Image.Image, path: str, size: int) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path)
    print("wrote", os.path.relpath(path, ROOT))


def app_icon(size: int = 1024) -> Image.Image:
    img, d = new_canvas(size)
    d.rounded_rectangle([0, 0, size * S, size * S], radius=int(size * S * 0.22), fill=DARK)
    draw_glyph(d, size * S / 2, size * S / 2, size * S * 0.56, int(size * S * 0.56 * 2 / 32))
    return img


def foreground_glyph(size: int = 1024) -> Image.Image:
    """Adaptive-icon foreground / splash glyph: mark only, transparent background.

    Width 0.46 keeps the whole mark inside the Android safe zone (central 66% circle).
    """
    img, d = new_canvas(size)
    draw_glyph(d, size * S / 2, size * S / 2, size * S * 0.46, int(size * S * 0.46 * 2 / 32))
    return img


def feature_graphic() -> None:
    W, H = 1024, 500
    img = Image.new("RGBA", (W * S, H * S), DARK)
    d = ImageDraw.Draw(img)
    # Decorative coral ring in the corner, echoing the hero tile.
    ring_r = 170 * S
    cx, cy = W * S + 60 * S, -70 * S
    d.ellipse([cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r], outline=(*CORAL[:3], 64), width=30 * S)
    draw_glyph(d, 250 * S, 250 * S, 230 * S, int(230 * S * 2 / 32))
    sora = ImageFont.truetype(os.path.join(ROOT, "node_modules/@expo-google-fonts/sora/600SemiBold/Sora_600SemiBold.ttf"), 100 * S)
    inter = ImageFont.truetype(os.path.join(ROOT, "node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"), 40 * S)
    d.text((430 * S, 170 * S), "StockMate", font=sora, fill=INK)
    d.text((432 * S, 296 * S), "Stock and sales,", font=inter, fill=INK_SOFT)
    d.text((432 * S, 348 * S), "kept on your phone.", font=inter, fill=INK_SOFT)
    out = os.path.join(ROOT, "store-assets/feature-graphic-1024x500.png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.resize((W, H), Image.LANCZOS).save(out)
    print("wrote", os.path.relpath(out, ROOT))


def splash_tile(size: int = 512, dark_tile: bool = True) -> Image.Image:
    """Splash icon matching the animated SplashScreen's first frame: the rounded
    tile (96dp, radius 28) with the 58dp brand glyph + coral check inside, on
    transparency. Light theme: ink tile with white glyph on the paper splash.
    Dark theme: paper tile with ink glyph on the ink splash.
    """
    tile_color, glyph_ink = (DARK, INK) if dark_tile else (INK, DARK)
    img, d = new_canvas(size)
    tile = size * S * 0.62
    half = tile / 2
    cx = cy = size * S / 2
    d.rounded_rectangle([cx - half, cy - half, cx + half, cy + half], radius=tile * 28 / 96, fill=tile_color)
    glyph_w = tile * 58 / 96
    draw_glyph(d, cx, cy, glyph_w, int(glyph_w * 2 / 32), ink=glyph_ink, check=CORAL)
    return img


if __name__ == "__main__":
    save(app_icon(), os.path.join(ROOT, "assets/icon.png"), 1024)
    save(foreground_glyph(), os.path.join(ROOT, "assets/adaptive-icon.png"), 1024)
    save(splash_tile(), os.path.join(ROOT, "assets/splash-icon.png"), 512)
    save(splash_tile(dark_tile=False), os.path.join(ROOT, "assets/splash-icon-dark.png"), 512)
    save(app_icon(), os.path.join(ROOT, "store-assets/play-icon-512.png"), 512)
    feature_graphic()
