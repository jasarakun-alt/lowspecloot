# Ustvari public/og.png (1200x630) – slika za deljenje na družbenih omrežjih.
from PIL import Image, ImageDraw, ImageFont
W, H = 1200, 630
img = Image.new('RGB', (W, H), '#0d0f1a')
d = ImageDraw.Draw(img)
for i in range(H):  # gradient
    t = i / H
    d.line([(0, i), (W, i)], fill=(int(13 + 16 * (1 - t)), int(15 + 21 * (1 - t)), int(26 + 54 * (1 - t))))
big = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Black.ttf', 104)
mid = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Black.ttf', 40)
# ikona skrinje
x, y = 90, 120
d.rounded_rectangle([x, y + 70, x + 150, y + 165], 14, fill='#1d2450', outline='#7cf29a', width=8)
d.arc([x, y + 10, x + 150, y + 130], 180, 360, fill='#7cf29a', width=8)
d.rounded_rectangle([x + 57, y + 85, x + 93, y + 130], 6, fill='#ffd166')
d.text((280, 135), 'LowSpec', font=big, fill='#e7e9f5')
d.text((280 + d.textlength('LowSpec', font=big), 135), 'Loot', font=big, fill='#7cf29a')
d.text((90, 360), 'Free games tracker  ·  PC tier checker', font=mid, fill='#ffd166')
d.text((90, 430), 'Honest settings for the PC you actually have', font=mid, fill='#9aa1c4')
d.rectangle([0, H - 14, W, H], fill='#7cf29a')
img.save('public/og.png', optimize=True)
print('og.png ok')
