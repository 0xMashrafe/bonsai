"""Generate crisp pixel Bonsai icons from one 16x16 grid."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
ICON_DIR = ROOT / 'public' / 'icon'
ICON_DIR.mkdir(parents=True, exist_ok=True)
(ROOT / 'web' / 'public').mkdir(parents=True, exist_ok=True)

GREEN = '#4ADE80'
WHITE = '#FAFAFA'
BLACK = '#000000'

BASE = [
    (5, 2, 6, 2, GREEN), (3, 4, 10, 2, GREEN), (2, 6, 5, 2, GREEN), (9, 6, 5, 2, GREEN),
    (7, 6, 2, 5, WHITE), (6, 9, 1, 1, WHITE), (4, 11, 8, 1, WHITE), (5, 12, 6, 2, WHITE),
]


def make_icon(size: int) -> Image.Image:
    scale = size // 16
    image = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, 15, 15), radius=3, fill=BLACK)
    for x, y, w, h, color in BASE:
        draw.rectangle((x, y, x + w - 1, y + h - 1), fill=color)
    return image.resize((size, size), Image.Resampling.NEAREST)


SVG = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" rx="3" fill="#000"/><g fill="#4ADE80"><rect x="5" y="2" width="6" height="2"/><rect x="3" y="4" width="10" height="2"/><rect x="2" y="6" width="5" height="2"/><rect x="9" y="6" width="5" height="2"/></g><g fill="#FAFAFA"><rect x="7" y="6" width="2" height="5"/><rect x="6" y="9" width="1" height="1"/><rect x="4" y="11" width="8" height="1"/><rect x="5" y="12" width="6" height="2"/></g></svg>'''

for icon_size in (16, 32, 48, 128):
    make_icon(icon_size).save(ICON_DIR / f'{icon_size}.png', optimize=True)

(ROOT / 'public' / 'bonsai-mark.svg').write_text(SVG)
(ROOT / 'web' / 'public' / 'favicon.svg').write_text(SVG)
(ROOT / 'web' / 'public' / 'bonsai-mark.svg').write_text(SVG)
print('Generated pixel icons 16, 32, 48, 128 and matching favicon assets')
