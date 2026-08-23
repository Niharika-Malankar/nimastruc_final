from pathlib import Path
from PIL import Image
import matplotlib.pyplot as plt

folder = Path(r"C:\Users\Lenova\Downloads\JM Photos (4)\JM Photos\Slab, beam and columns")

images = list(folder.glob("*"))

fig, axes = plt.subplots(4, 5, figsize=(16, 12))
axes = axes.flatten()

for i, (ax, img_path) in enumerate(zip(axes, images)):
    try:
        img = Image.open(img_path)
        ax.imshow(img)
        ax.set_title(f"{i+1}. {img_path.name}", fontsize=8)
        ax.axis("off")
    except Exception as e:
        ax.set_title(f"{i+1}. ERROR")
        ax.axis("off")

plt.tight_layout()
plt.savefig("mixed_dataset_preview.jpg", dpi=150)
plt.show()