from pathlib import Path
import json, torch
from torchvision import models, transforms
from PIL import Image

MODEL="ai/model/nimastruct_mobilenet.pth"
VAL=Path("ai/data/val")

classes=json.load(open("ai/model/classes.json"))

model=models.mobilenet_v3_small(weights=None)
model.classifier[3]=torch.nn.Linear(model.classifier[3].in_features,len(classes))
model.load_state_dict(torch.load(MODEL,map_location="cpu"))
model.eval()

tf=transforms.Compose([
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize([.485,.456,.406],[.229,.224,.225])
])

for actual in classes:
    for f in (VAL/actual).iterdir():
        if f.suffix.lower() not in [".jpg",".jpeg",".png",".webp"]: continue
        x=tf(Image.open(f).convert("RGB")).unsqueeze(0)
        with torch.no_grad():
            p=model(x).argmax(1).item()
        if classes[p] != actual:
            print(f"{actual} -> {classes[p]} | {f.name}")
