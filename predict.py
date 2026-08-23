import json
import sys
from pathlib import Path

import torch
from PIL import Image
from torchvision import models, transforms
from torch import nn

MODEL_PATH = Path("ai/model/nimastruct_mobilenet.pth")
CLASSES_PATH = Path("ai/model/classes.json")

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Load class names
with open(CLASSES_PATH, "r", encoding="utf-8") as f:
    class_names = json.load(f)

# Recreate the same model architecture
model = models.mobilenet_v3_small(weights=None)

model.classifier[3] = nn.Linear(
    model.classifier[3].in_features,
    len(class_names)
)

model.load_state_dict(
    torch.load(
        MODEL_PATH,
        map_location=DEVICE
    )
)

model = model.to(DEVICE)
model.eval()

# Same preprocessing used during validation
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    ),
])

def predict(image_path):

    image_path = Path(image_path)

    if not image_path.exists():
        print(f"ERROR: Image not found:\n{image_path}")
        return

    image = Image.open(image_path).convert("RGB")

    tensor = transform(image)
    tensor = tensor.unsqueeze(0).to(DEVICE)

    with torch.no_grad():
        outputs = model(tensor)
        probabilities = torch.softmax(outputs, dim=1)

    confidence, predicted = torch.max(probabilities, 1)

    predicted_class = class_names[predicted.item()]
    confidence_percent = confidence.item() * 100

    print("\n------------------------------")
    print("NimaStruc AI Prediction")
    print("------------------------------")
    print(f"Image: {image_path.name}")
    print(f"Predicted defect: {predicted_class}")
    print(f"Confidence: {confidence_percent:.2f}%")
    print("------------------------------\n")

    # Show top 3 predictions
    top_values, top_indices = torch.topk(
        probabilities[0],
        min(3, len(class_names))
    )

    print("Top predictions:")

    for value, index in zip(top_values, top_indices):
        print(
            f"  {class_names[index.item()]:20} "
            f"{value.item() * 100:.2f}%"
        )

if len(sys.argv) < 2:

    print("Usage:")
    print(
        'python predict.py "FULL_PATH_TO_IMAGE"'
    )

else:

    predict(sys.argv[1])