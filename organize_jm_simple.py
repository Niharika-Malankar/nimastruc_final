from pathlib import Path
import shutil

base = Path(r"C:\Users\Lenova\Downloads\JM Photos (4)\JM Photos")
destination = Path(r"C:\Users\Lenova\Downloads\JM_Organized")

mapping = {
    "Hairline cracks": "Hairline_Crack",
    "Masonry cracks": "Masonry_Crack",
    "Plaster cracks": "Plaster_Crack",
    "Slab bulging": "Slab_Bulging",
}

for source_name, class_name in mapping.items():

    source = base / source_name
    target = destination / class_name

    target.mkdir(parents=True, exist_ok=True)

    images = [p for p in source.iterdir() if p.is_file()]

    for image in images:
        shutil.copy2(image, target / image.name)

    print(f"{source_name} -> {class_name}: {len(images)} images")

print("\nJM dataset organization completed.")