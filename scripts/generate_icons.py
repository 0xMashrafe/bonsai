from pathlib import Path
from math import cos, sin, pi
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'icon'
OUT.mkdir(parents=True, exist_ok=True)
INK = '#edf0e9'
SOIL = '#10130f'
MOSS = '#9fbf9a'


def leaf(draw, cx, cy, length, width, angle, color):
    points = [(-length/2,0),(-length*.23,-width*.46),(length*.18,-width*.5),(length/2,0),(length*.18,width*.5),(-length*.23,width*.46)]
    theta = angle * pi / 180
    transformed = [(cx + x*cos(theta)-y*sin(theta), cy + x*sin(theta)+y*cos(theta)) for x,y in points]
    draw.polygon(transformed, fill=color)


def icon(size):
    scale = 4
    n = size * scale
    image = Image.new('RGBA', (n,n), (0,0,0,0))
    draw = ImageDraw.Draw(image)
    k = n / 40
    radius = int(9*k)
    draw.rounded_rectangle((k,k,n-k,n-k), radius=radius, fill=SOIL)
    width = max(1,int(1.7*k))
    draw.line([(20*k,29*k),(20.4*k,23*k),(21.7*k,18*k),(25*k,12.8*k)], fill=MOSS, width=width, joint='curve')
    draw.line([(20.2*k,23.2*k),(17.4*k,20.4*k),(14.3*k,15.6*k)], fill=MOSS, width=width, joint='curve')
    draw.line([(22.1*k,17.1*k),(26.2*k,15.2*k),(30.4*k,10.7*k)], fill=MOSS, width=width, joint='curve')
    leaf(draw, 11.1*k, 13.2*k, 11*k, 5.8*k, 30, INK)
    leaf(draw, 27.2*k, 9.5*k, 11.5*k, 6*k, -57, INK)
    leaf(draw, 31.8*k, 12.2*k, 9.5*k, 5.2*k, -18, INK)
    leaf(draw, 14.7*k, 26.1*k, 8.5*k, 4.6*k, 22, MOSS)
    draw.line([(13.2*k,32.2*k),(26.8*k,32.2*k)], fill=INK, width=width)
    draw.line([(15.4*k,27.8*k),(14*k,32.2*k)], fill=INK, width=width)
    draw.line([(24.6*k,27.8*k),(26*k,32.2*k)], fill=INK, width=width)
    return image.resize((size,size), Image.Resampling.LANCZOS)

for size in (16,32,48,128):
    icon(size).save(OUT / f'{size}.png', optimize=True)

svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="9" fill="#10130f"/><g fill="none" stroke="#9fbf9a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 29c.2-6 1.4-11.2 5-16.2M20.2 23.2 14.3 15.6M22.1 17.1l8.3-6.4M13.2 32.2h13.6M15.4 27.8 14 32.2m10.6-4.4 1.4 4.4"/></g><g fill="#edf0e9"><path d="M6 14.5c4-3 8.2-2.5 10.4 1.7-3.8 2.6-7.8 2.1-10.4-1.7Z"/><path d="M26.2 4c3.8 3 4.3 7 1.4 11.2-3.9-2.8-4.5-6.9-1.4-11.2Z"/><path d="M31.3 7.5c3.6 2.5 4.1 5.9 1.2 9.3-3.4-2.4-3.9-5.7-1.2-9.3Z"/></g><path d="M10.6 25c3-2.2 6-1.8 8.3 1.2-2.8 2.5-5.8 2.1-8.3-1.2Z" fill="#9fbf9a"/></svg>'''
(ROOT / 'public' / 'bonsai-mark.svg').write_text(svg)
print('Generated', ', '.join(f'{size}.png' for size in (16,32,48,128)), 'and bonsai-mark.svg')
