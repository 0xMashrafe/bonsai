"""Generate a crisp 1200x630 dark-dithered social card for Bonsai."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'web' / 'public' / 'og-image.png'
OUT.parent.mkdir(parents=True, exist_ok=True)

W, H = 1200, 630
BLACK = (0, 0, 0)
WHITE = (250, 250, 250)
GREEN = (74, 222, 128)
MUTED = (198, 198, 206)
LINE = (38, 38, 42)

BAYER = [
    [0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21],
]

image = Image.new('RGB', (W, H), BLACK)
pixels = image.load()

# Layered 1-bit dither field in the lower-right corner.
for y in range(H):
    for x in range(W):
        nx = x / W
        ny = y / H
        edge = min(1.0, max(0.0, (nx - 0.25) * 1.7)) * min(1.0, max(0.0, (ny - 0.18) * 1.6))
        wave = 0.55 + 0.25 * __import__('math').sin(nx * 9.0 + ny * 5.0)
        value = edge * wave
        threshold = (BAYER[y % 8][x % 8] + 0.5) / 64
        if value > threshold:
            pixels[x, y] = (int(14 + 60 * value), int(38 + 184 * value), int(24 + 104 * value))
        elif value > threshold * 0.45:
            pixels[x, y] = (18, 20, 18)

draw = ImageDraw.Draw(image)
mark = Image.open(ROOT / 'public' / 'icon' / '128.png').convert('RGBA').resize((96, 96), Image.Resampling.NEAREST)
image.paste(mark, (72, 64), mark)

bold = ImageFont.truetype('/usr/share/fonts/google-noto/NotoSans-Bold.ttf', 78)
brand = ImageFont.truetype('/usr/share/fonts/google-noto/NotoSans-Bold.ttf', 40)
body = ImageFont.truetype('/usr/share/fonts/google-noto/NotoSans-Regular.ttf', 27)
mono = ImageFont.truetype('/usr/share/fonts/google-noto/NotoSansMono-Regular.ttf', 17)
mono_small = ImageFont.truetype('/usr/share/fonts/google-noto/NotoSansMono-Regular.ttf', 15)

draw.text((188, 82), 'bonsai.', font=brand, fill=WHITE)
draw.text((190, 132), 'FREE CHROME EXTENSION  /  LOCAL FIRST', font=mono_small, fill=GREEN)

draw.text((72, 246), 'clean up your', font=bold, fill=WHITE)
draw.text((72, 334), 'following list.', font=bold, fill=WHITE)
draw.rectangle((76, 432, 172, 436), fill=GREEN)

draw.text((72, 470), 'use the AI you already have to keep real signal', font=body, fill=MUTED)
draw.text((72, 510), 'and trim the noise, slowly and safely.', font=body, fill=MUTED)

draw.line((72, 570, 1128, 570), fill=LINE, width=2)
draw.text((72, 584), 'KEEP  /  CUT  /  PROTECT', font=mono, fill=GREEN)
draw.text((824, 584), 'github.com/0xMashrafe/bonsai', font=mono, fill=MUTED)

image.save(OUT, optimize=True)
print(f'Generated {OUT.relative_to(ROOT)} ({W}x{H})')
