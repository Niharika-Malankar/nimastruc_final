import json
from pathlib import Path
import torch
from torchvision import models, transforms
from sklearn.metrics import confusion_matrix, classification_report
from PIL import Image

MODEL = "ai/model/nimastruct_mobilenet.pth"
VAL = "ai/data/val"

classes = json.load(open("ai/model/classes.json"))
device = torch.device("cpu")

model = models.mobilenet_v3_small(weights=None)
model.classifier[3] = torch.nn.Linear(
    model.classifier[3].in_features,
    len(classes)
)

model.load_state_dict(torch.load(MODEL, map_location=device))
model.eval()

tf = transforms.Compose([
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize([.485,.456,.406],[.229,.224,.225])
])

y_true = []
y_pred = []

for i, c in enumerate(classes):
    folder = Path(VAL) / c

    for f in folder.iterdir():
        if f.suffix.lower() not in [".jpg",".jpeg",".png",".webp"]:
            continue

        x = tf(Image.open(f).convert("RGB")).unsqueeze(0)

        with torch.no_grad():
            p = model(x).argmax(1).item()

        y_true.append(i)
        y_pred.append(p)

print("\nCLASSES")
for i, c in enumerate(classes):
    print(i, c)

print("\nCONFUSION MATRIX")
print(confusion_matrix(y_true, y_pred))

print("\nCLASSIFICATION REPORT")
print(classification_report(
    y_true,
    y_pred,
    target_names=classes,
    zero_division=0
))
