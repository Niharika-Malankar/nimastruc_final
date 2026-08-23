from pathlib import Path
import random
import shutil

SOURCE = Path("ai/dataset")
TRAIN = Path("ai/data/train")
VAL = Path("ai/data/val")

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

random.seed(42)

for class_dir in SOURCE.iterdir():
    if not class_dir.is_dir():
        continue

    images = [
        p for p in class_dir.iterdir()
        if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    ]

    random.shuffle(images)

    split_index = max(1, int(len(images) * 0.8))

    train_images = images[:split_index]
    val_images = images[split_index:]

    train_class = TRAIN / class_dir.name
    val_class = VAL / class_dir.name

    train_class.mkdir(parents=True, exist_ok=True)
    val_class.mkdir(parents=True, exist_ok=True)

    for image in train_images:
        shutil.copy2(image, train_class / image.name)

    for image in val_images:
        shutil.copy2(image, val_class / image.name)

    print(
        f"{class_dir.name:20} "
        f"Train: {len(train_images):2} | "
        f"Validation: {len(val_images):2}"
    )

print("\nDataset split completed.")