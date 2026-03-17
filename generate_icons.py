"""
Generates icon_16.png, icon_32.png, icon_48.png, icon_128.png
for the Prompt Injector Chrome extension.
Design: dark slate rounded square + a white-to-blue gradient lightning bolt.
Requires: Pillow  (pip install pillow)
"""

from PIL import Image, ImageDraw
import math, os

SIZES = [16, 32, 48, 128]
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

# ── Palette ───────────────────────────────────────────────────────────────────
BG_OUTER   = (15,  23,  42)   # slate-900
BG_INNER   = (30,  41,  59)   # slate-800  (subtle inner fill)
BLUE_TOP   = (99, 179, 237)   # blue-300
BLUE_BOT   = (37, 99,  235)   # blue-600
WHITE      = (255, 255, 255)

def lerp_color(c1, c2, t):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))

def draw_icon(size: int) -> Image.Image:
    S = size
    scale = S / 128          # everything is designed at 128 px

    # ── Canvas ────────────────────────────────────────────────────────────────
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d   = ImageDraw.Draw(img)

    # ── Rounded-square background ─────────────────────────────────────────────
    radius = max(1, int(22 * scale))
    d.rounded_rectangle([0, 0, S - 1, S - 1], radius=radius, fill=BG_OUTER)

    # Subtle inner panel (slightly lighter)
    pad = max(1, int(8 * scale))
    inner_r = max(1, int(14 * scale))
    d.rounded_rectangle(
        [pad, pad, S - 1 - pad, S - 1 - pad],
        radius=inner_r,
        fill=BG_INNER,
    )

    # ── Lightning bolt (designed on a 128×128 grid) ───────────────────────────
    # Points: top-right heavy stroke → bottom-left point
    bolt = [
        (75, 18),   # top-right
        (48, 62),   # middle-right notch
        (63, 62),   # inner notch
        (38, 110),  # bottom tip
        (80, 58),   # middle-left notch
        (64, 58),   # inner notch
    ]
    bolt_scaled = [(x * scale, y * scale) for x, y in bolt]

    # Gradient fill: paint bolt row by row
    # 1. Create bolt mask
    mask = Image.new("L", (S, S), 0)
    md   = ImageDraw.Draw(mask)
    md.polygon(bolt_scaled, fill=255)

    # 2. Create gradient layer
    grad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd   = ImageDraw.Draw(grad)
    bolt_ys = [y for _, y in bolt_scaled]
    y_min, y_max = min(bolt_ys), max(bolt_ys)
    span = max(y_max - y_min, 1)

    for y in range(S):
        t = max(0.0, min(1.0, (y - y_min) / span))
        color = lerp_color(BLUE_TOP, BLUE_BOT, t) + (255,)
        gd.line([(0, y), (S, y)], fill=color)

    # 3. Composite gradient through mask onto img
    img.paste(grad, mask=mask)

    # ── Thin white outline on bolt (only at larger sizes) ─────────────────────
    if size >= 48:
        outline_w = max(1, int(2 * scale))
        d2 = ImageDraw.Draw(img)
        d2.polygon(bolt_scaled, outline=(*WHITE, 60), width=outline_w)

    return img

def main():
    for size in SIZES:
        icon = draw_icon(size)
        path = os.path.join(OUT_DIR, f"icon_{size}.png")
        icon.save(path, "PNG")
        print(f"  Saved {path}")

if __name__ == "__main__":
    main()
