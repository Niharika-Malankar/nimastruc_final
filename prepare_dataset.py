from pathlib import Path
import shutil

# Original image folders
JM_ROOT = Path(r"C:\Users\Lenova\Downloads\JM Photos (4)\JM Photos")
RV_ROOT = Path(r"C:\Users\Lenova\Downloads\Photos\Photos")

# New dataset location INSIDE the NimaStruc project
DATASET_ROOT = Path("ai") / "dataset"

# Source folder -> final AI class
CLASS_SOURCES = {
    "Beam_Crack": RV_ROOT / "Beam RV",
    "Column_Crack": RV_ROOT / "Column RV",
    "Slab_Crack": RV_ROOT / "Slab RV",
    "Hairline_Crack": JM_ROOT / "Hairline cracks",
    "Masonry_Crack": JM_ROOT / "Masonry cracks",
    "Plaster_Crack": JM_ROOT / "Plaster cracks",
    "Slab_Bulging": JM_ROOT / "Slab bulging",
}

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

total = 0

print("\nPreparing NimaStruc AI dataset...\n")

for class_name, source_folder in CLASS_SOURCES.items():
    destination = DATASET_ROOT / class_name
    destination.mkdir(parents=True, exist_ok=True)

    if not source_folder.exists():
        print(f"[ERROR] Source folder not found: {source_folder}")
        continue

    copied = 0
    failed = 0

    for image in source_folder.iterdir():
        if image.is_file() and image.suffix.lower() in IMAGE_EXTENSIONS:
            try:
                shutil.copy2(image, destination / image.name)
                copied += 1
            except Exception as e:
                failed += 1
                print(f"  Could not copy {image.name}: {e}")

    total += copied
    print(f"{class_name:20} -> {copied:2} images", end="")

    if failed:
        print(f" ({failed} failed)")
    else:
        print()

print("\n--------------------------------")
print(f"Total images copied: {total}")
print(f"Dataset location: {DATASET_ROOT.resolve()}")
print("--------------------------------\n")