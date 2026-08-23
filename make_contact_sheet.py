from pathlib import Path
from PIL import Image, ImageDraw
import math

classes = ["Hairline_Plaster_Crack", "Masonry_Crack"]
root = Path("ai/data/train")

thumb_w, thumb_h = 180, 150
cols = 4
items = []

for cls in classes:
    for f in sorted((root / cls).iterdir()):
        if f.suffix.lower() in [".jpg", ".jpeg", ".png", ".webp"]:
            items.append((cls, f))

rows = math.ceil(len(items) / cols)
sheet = Image.new("RGB", (cols * thumb_w, rows * thumb_h), "white")
draw = ImageDraw.Draw(sheet)

for i, (cls, f) in enumerate(items):
    img = Image.open(f).convert("RGB")
    img.thumbnail((165, 115))

    x = (i % cols) * thumb_w + 7
    y = (i // cols) * thumb_h + 5

    sheet.paste(img, (x, y))
    draw.text((x, y + 118), cls.replace("_", " "), fill="black")
    draw.text((x, y + 134), f.name[:22], fill="black")

sheet.save("ai/crack_training_contact_sheet.jpg")

print("Created: ai/crack_training_contact_sheet.jpg")
