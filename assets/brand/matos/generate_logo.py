"""
MATOS logo refresh generator.

Rebuilds the classic MATOS mark (red oval, yellow italic MATOS wordmark,
blue swoosh) as a clean, high-resolution raster set with transparent
background. This is a *refreshed raster recreation* faithful to the original
logo.jpeg — not an exact vector trace of it. A hand-authored SVG companion
(logo-modern.svg) mirrors the same geometry.

Usage:  python generate_logo.py   (writes PNGs next to this script)
"""

from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))

# Brand colors (aligned with configs/matos branding)
RED = (192, 24, 31)          # #C0181F primary
RED_LIGHT = (227, 45, 52)    # top of gradient
RED_DARK = (127, 10, 16)     # bottom of gradient / rim
YELLOW = (245, 216, 12)      # #F5D80C accent
YELLOW_LIGHT = (255, 233, 68)
BLUE = (30, 58, 138)         # #1E3A8A secondary (deep)
BLUE_LIGHT = (59, 130, 246)  # swoosh highlight
OUTLINE = (40, 8, 10)        # near-black red for text outline

SS = 4  # supersampling factor


def vertical_gradient(size, top, bottom):
    w, h = size
    grad = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        grad.putpixel((0, y), tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)))
    return grad.resize((w, h))


def make_wordmark(text, font_path, font_size, fill, outline, stroke, shear=0.22):
    """Render sheared (italic) heavy wordmark with outline, tight-cropped."""
    font = ImageFont.truetype(font_path, font_size)
    pad = stroke * 3 + 40
    bbox = font.getbbox(text, stroke_width=stroke)
    w = bbox[2] - bbox[0] + pad * 2
    h = bbox[3] - bbox[1] + pad * 2
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.text((pad - bbox[0], pad - bbox[1]), text, font=font, fill=fill,
           stroke_width=stroke, stroke_fill=outline)
    # shear right (italic): new width accounts for slant
    extra = int(shear * img.height)
    sheared = img.transform(
        (img.width + extra, img.height),
        Image.AFFINE,
        (1, shear, -shear * img.height, 0, 1, 0),
        resample=Image.BICUBIC,
    )
    return sheared.crop(sheared.getbbox())


def swoosh_layer(size, cx, cy, rx, ry):
    """Blue ribbon sweeping under the wordmark, slightly rising to the right."""
    w, h = size
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def curve(t, y_off, amp):
        x = cx - rx * 1.06 + t * (2.12 * rx)
        y = cy + y_off - amp * math.sin(math.pi * t) - t * ry * 0.55
        return x, y

    top = [curve(t / 60, ry * 0.52, ry * 0.10) for t in range(61)]
    bot = [curve(t / 60, ry * 0.78, ry * 0.06) for t in range(60, -1, -1)]
    d.polygon(top + bot, fill=BLUE + (255,))
    # light-blue leading edge for depth
    top2 = [curve(t / 60, ry * 0.52, ry * 0.10) for t in range(61)]
    bot2 = [curve(t / 60, ry * 0.62, ry * 0.09) for t in range(60, -1, -1)]
    d.polygon(top2 + bot2, fill=BLUE_LIGHT + (255,))
    return layer


def build_mark(width=3200, height=1800, transparent=True):
    """Full lockup: red oval + swoosh + MATOS wordmark."""
    W, H = width, height
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx, cy = W // 2, H // 2
    rx, ry = int(W * 0.46), int(H * 0.40)

    # --- oval with gradient + rim ---
    oval_box = (cx - rx, cy - ry, cx + rx, cy + ry)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).ellipse(oval_box, fill=255)
    grad = vertical_gradient((W, H), RED_LIGHT, RED_DARK)
    img.paste(grad, (0, 0), mask)
    rim = ImageDraw.Draw(img)
    rim.ellipse(oval_box, outline=RED_DARK + (255,), width=int(H * 0.012))

    # subtle top gloss (kept restrained for a modern look)
    gloss = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gloss)
    gd.ellipse((cx - int(rx * 0.86), cy - int(ry * 0.92),
                cx + int(rx * 0.86), cy - int(ry * 0.10)),
               fill=(255, 255, 255, 46))
    gloss = gloss.filter(ImageFilter.GaussianBlur(H * 0.02))
    img = Image.alpha_composite(img, gloss.crop((0, 0, W, H)))

    # clip gloss to oval
    clipped = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    clipped.paste(img, (0, 0), mask)
    img = clipped

    # --- swoosh (under text) ---
    sw = swoosh_layer((W, H), cx, cy, rx, ry)
    # clip swoosh into oval with slight overshoot allowed outside? keep inside for clean silhouette
    sw_clipped = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sw_clipped.paste(sw, (0, 0), mask)
    img = Image.alpha_composite(img, sw_clipped)

    # --- wordmark ---
    word = make_wordmark("MATOS", "C:/Windows/Fonts/ariblk.ttf",
                         int(H * 0.34), YELLOW + (255,), OUTLINE + (255,),
                         stroke=int(H * 0.016))
    target_w = int(rx * 1.78)
    ratio = target_w / word.width
    word = word.resize((target_w, int(word.height * ratio)), Image.LANCZOS)
    img.alpha_composite(word, (cx - word.width // 2, cy - word.height // 2 - int(ry * 0.10)))

    if not transparent:
        bg = Image.new("RGBA", (W, H), (255, 255, 255, 255))
        bg.alpha_composite(img)
        img = bg
    return img


def save(img, name, size=None):
    out = img
    if size:
        out = img.resize(size, Image.LANCZOS)
    path = os.path.join(HERE, name)
    out.save(path, optimize=True)
    kb = os.path.getsize(path) / 1024
    print(f"{name}: {out.width}x{out.height}  {kb:.0f} KB")


def build_icon(size=2048):
    """Square icon: red disc + M + swoosh, readable when small."""
    W = H = size
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx = cy = W // 2
    r = int(W * 0.48)
    box = (cx - r, cy - r, cx + r, cy + r)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).ellipse(box, fill=255)
    grad = vertical_gradient((W, H), RED_LIGHT, RED_DARK)
    img.paste(grad, (0, 0), mask)
    ImageDraw.Draw(img).ellipse(box, outline=RED_DARK + (255,), width=int(W * 0.014))

    sw = swoosh_layer((W, H), cx, cy, r, r)
    swc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    swc.paste(sw, (0, 0), mask)
    img = Image.alpha_composite(img, swc)

    word = make_wordmark("M", "C:/Windows/Fonts/ariblk.ttf",
                         int(H * 0.52), YELLOW + (255,), OUTLINE + (255,),
                         stroke=int(H * 0.022), shear=0.18)
    tw = int(W * 0.52)
    word = word.resize((tw, int(word.height * tw / word.width)), Image.LANCZOS)
    img.alpha_composite(word, (cx - word.width // 2, cy - word.height // 2 - int(r * 0.10)))
    return img


def build_horizontal(mark):
    """Wide lockup: mark left, legal wordmark right (for site headers, docs)."""
    m = mark.resize((mark.width // 2, mark.height // 2), Image.LANCZOS)
    font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", int(m.height * 0.30))
    text = "ETS MATOS FOURNITURES"
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    tb = tmp.textbbox((0, 0), text, font=font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    gap = int(m.width * 0.06)
    W = m.width + gap + tw + int(m.width * 0.04)
    H = m.height
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    img.alpha_composite(m, (0, 0))
    d = ImageDraw.Draw(img)
    d.text((m.width + gap - tb[0], (H - th) // 2 - tb[1]), text,
           font=font, fill=(28, 25, 23, 255))
    return img


if __name__ == "__main__":
    mark = build_mark(transparent=True)
    final_w = 1600
    final = mark.resize((final_w, int(mark.height * final_w / mark.width)), Image.LANCZOS)
    final = final.crop(final.getbbox())
    save(final, "logo-modern-transparent.png")

    on_white = Image.new("RGBA", (final.width + 120, final.height + 120), (255, 255, 255, 255))
    on_white.alpha_composite(final, (60, 60))
    save(on_white.convert("RGB"), "logo-modern.png")

    save(build_horizontal(final), "logo-horizontal.png")

    icon = build_icon()
    save(icon, "logo-icon-512.png", size=(512, 512))
    save(icon, "favicon.png", size=(64, 64))
