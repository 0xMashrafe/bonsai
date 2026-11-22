from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
w, h = 1200, 630
image = Image.new('RGB', (w,h), '#090a09')
draw = ImageDraw.Draw(image)
regular_path = '/usr/share/fonts/google-noto/NotoSans-Regular.ttf'
bold_path = '/usr/share/fonts/google-noto/NotoSans-Bold.ttf'
regular = ImageFont.truetype(regular_path, 27)
small = ImageFont.truetype(regular_path, 20)
display = ImageFont.truetype(bold_path, 64)
brand = ImageFont.truetype(bold_path, 32)
ink, sage, moss, clay, line = '#edf0e9', '#9ba296', '#9fbf9a', '#d2a179', '#252a24'
# Botanical branch structure, intentionally quiet.
draw.line([(760,520),(842,420),(895,295),(1000,160)], fill=moss, width=4)
draw.line([(845,415),(780,300),(710,245)], fill=moss, width=4)
draw.line([(895,295),(1005,255),(1090,200)], fill=moss, width=4)
for box, color in [((673,205,765,265),sage),((966,123,1055,189),moss),((1050,165,1140,225),sage),((750,280,825,340),clay)]:
    draw.ellipse(box, fill=color)
# Frame and brand.
draw.rounded_rectangle((48,45,160,157), radius=25, fill='#111310', outline=line, width=2)
mark = Image.open(root/'public/icon/128.png').convert('RGBA').resize((96,96))
image.paste(mark, (56,53), mark)
draw.text((185,68), 'bonsai.', font=brand, fill=ink)
draw.text((187,112), 'LOCAL-FIRST FEED STUDIO', font=small, fill=sage)
# Main statement.
draw.text((62,227), 'A better feed is grown,', font=display, fill=ink)
draw.text((62,307), 'not scrolled.', font=display, fill=ink)
draw.text((65,411), 'Curate with any AI. Prune at your own pace.', font=regular, fill=sage)
draw.line((65,501,1135,501), fill=line, width=2)
draw.text((65,544), 'OPEN SOURCE  /  DRY RUN BY DEFAULT  /  ZERO BACKEND', font=small, fill=moss)
(root/'web/public').mkdir(parents=True, exist_ok=True)
image.save(root/'web/public/og.png', optimize=True)
print('Generated web/public/og.png (1200×630)')
