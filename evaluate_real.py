from pathlib import Path
import torch
from torchvision import models, transforms
from PIL import Image

MODEL="ai/model/nimastruct_mobilenet.pth"
ROOT=Path(r"C:\Users\Lenova\Downloads\Photos\Photos")

classes=["Beam_Crack","Column_Crack","Hairline_Crack","Masonry_Crack","Plaster_Crack","Slab_Bulging","Slab_Crack"]

model=models.mobilenet_v3_small(weights=None)
model.classifier[3]=torch.nn.Linear(model.classifier[3].in_features,len(classes))
model.load_state_dict(torch.load(MODEL,map_location="cpu"))
model.eval()

tf=transforms.Compose([
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize([.485,.456,.406],[.229,.224,.225])
])

for folder in ["Beam RV","Column RV","Slab RV"]:
    print(f"\n========== {folder} ==========")
    for f in sorted((ROOT/folder).iterdir()):
        if f.suffix.lower() not in [".jpg",".jpeg",".png",".webp"]:
            continue
        x=tf(Image.open(f).convert("RGB")).unsqueeze(0)
        with torch.no_grad():
            p=torch.softmax(model(x),1)[0]
        i=p.argmax().item()
        print(f"{f.name} -> {classes[i]} ({p[i]*100:.1f}%)")
