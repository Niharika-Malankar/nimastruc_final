from pathlib import Path
import shutil

source = Path(r"C:\Users\Lenova\Downloads\JM Photos (4)\JM Photos\Slab, beam and columns")

destination = Path(r"C:\Users\Lenova\Downloads\JM Photos (4)\JM_Organized")

# Your manual classification
labels = [
    "Column_Crack",  # 1
    "Column_Crack",  # 2
    "Column_Crack",  # 3
    "Beam_Crack",    # 4
    "Beam_Crack",    # 5
    "Slab_Crack",    # 6
    "Beam_Crack",    # 7
    "Beam_Crack",    # 8
    "Beam_Crack",    # 9
    "Slab_Crack",    # 10
    "Beam_Crack",    # 11
    "Column_Crack",  # 12
    "Slab_Crack",    # 13
    "Beam_Crack",    # 14
    "Slab_Crack",    # 15
    "Column_Crack",  # 16
    "Beam_Crack",    # 17
    "Column_Crack",  # 18
    "Beam_Crack",    # 19
    "Column_Crack",  # 20
]

images = sorted(
    [p for p in source.iterdir() if p.is_file()]
)

if len(images) != 20:
    raise RuntimeError(f"Expected 20 images, found {len(images)}")

for label in set(labels):
    (destination / label).mkdir(parents=True, exist_ok=True)

for image, label in zip(images, labels):
    target = destination / label / image.name
    shutil.copy2(image, target)
    print(f"{image.name} -> {label}")

print("\nOrganization completed.")
print(f"Output: {destination}")