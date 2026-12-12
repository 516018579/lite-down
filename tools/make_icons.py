#!/usr/bin/env python3
"""生成 Lite Down 的扩展图标（圆角渐变 + 下载箭头）。"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

S = 1024
OUT = Path(__file__).resolve().parent.parent / "assets" / "img"
OUT.mkdir(parents=True, exist_ok=True)


def rounded_line(draw, start, end, width, fill):
    draw.line([start, end], fill=fill, width=width)
    radius = width / 2
    for x, y in (start, end):
        draw.ellipse([x - radius, y - radius, x + radius, y + radius], fill=fill)


def gradient():
    y, x = np.mgrid[0:S, 0:S]
    t = (x + y) / (2 * (S - 1))
    c1 = np.array([77, 121, 255], dtype=float)
    c2 = np.array([47, 91, 255], dtype=float)
    c3 = np.array([25, 184, 166], dtype=float)
    arr = np.zeros((S, S, 3), dtype=float)
    first = t < 0.55
    arr[first] = c1 + (c2 - c1) * (t[first] / 0.55)[:, None]
    arr[~first] = c2 + (c3 - c2) * ((t[~first] - 0.55) / 0.45)[:, None]
    return Image.fromarray(arr.astype(np.uint8), "RGB").convert("RGBA")


def build():
    image = gradient()
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=232, fill=255)
    image.putalpha(mask)

    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-320, -560, 760, 430], fill=(255, 255, 255, 46))
    glow = glow.filter(ImageFilter.GaussianBlur(110))
    image.alpha_composite(glow)
    image.putalpha(mask)

    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    rounded_line(shadow_draw, (520, 268), (520, 660), 88, (8, 20, 68, 90))
    rounded_line(shadow_draw, (330, 486), (520, 670), 88, (8, 20, 68, 90))
    rounded_line(shadow_draw, (710, 486), (520, 670), 88, (8, 20, 68, 90))
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    image.alpha_composite(shadow)

    draw = ImageDraw.Draw(image)
    white = (249, 251, 255, 255)
    rounded_line(draw, (512, 250), (512, 664), 86, white)
    rounded_line(draw, (330, 486), (512, 668), 86, white)
    rounded_line(draw, (694, 486), (512, 668), 86, white)
    rounded_line(draw, (320, 796), (704, 796), 62, (216, 255, 248, 245))

    border = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(border).rounded_rectangle(
        [7, 7, S - 8, S - 8], radius=226, outline=(255, 255, 255, 70), width=6
    )
    image.alpha_composite(border)

    for size in (16, 32, 48, 128, 256):
        image.resize((size, size), Image.LANCZOS).save(OUT / f"icon-{size}.png", optimize=True)

    print("icons:", ", ".join(sorted(p.name for p in OUT.glob("icon-*.png"))))


if __name__ == "__main__":
    build()
