from pathlib import Path
import shutil

sources = [
    Path(r"C:\Users\Lenova\Downloads\JM Photos (4)\JM_Organized"),
    Path(r"C:\Users\Lenova\Downloads\JM_Organized"),
]

destination = Path(r"C:\Users\Lenova\Downloads\JM_Final")

destination.mkdir(parents=True, exist_ok=True)

for source in sources:
    if not source.exists():
        print(f"WARNING: Folder not found: {source}")
        continue

    for class_folder in source.iterdir():
        if not class_folder.is_dir():
            continue

        target = destination / class_folder.name
        target.mkdir(parents=True, exist_ok=True)

        for image in class_folder.iterdir():
            if image.is_file():
                target_file = target / image.name

                # Don't overwrite an existing file
                if not target_file.exists():
                    shutil.copy2(image, target_file)

        print(f"Processed: {class_folder.name}")

print("\nJM_Final dataset completed.")