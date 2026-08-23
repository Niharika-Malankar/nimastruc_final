from pathlib import Path
import json, torch
from torchvision import models, transforms
from PIL import Image, ImageDraw
import math

VAL=Path("ai/data/val")
MODEL="ai/model/nimastruct_mobilenet.pth"
OUT="ai/error_sheet.jpg"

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

errors=[]

for actual in classes:
    for f in (VAL/actual).iterdir():
        if f.suffix.lower() not in [".jpg",".jpeg",".png",".webp"]: continue
        img=Image.open(f).convert("RGB")
        x=tf(img).unsqueeze(0)

        with torch.no_grad():
            pred=model(x).argmax(1).item()

        if classes[pred] != actual:
            errors.append((img,actual,classes[pred],f.name))

cols=2
w,h=400,280
sheet=Image.new("RGB",(cols*w,math.ceil(len(errors)/cols)*h),"white")
draw=ImageDraw.Draw(sheet)

for i,(img,actual,pred,name) in enumerate(errors):
    img.thumbnail((380,220))
    x=(i%cols)*w+10
    y=(i//cols)*h+5
    sheet.paste(img,(x,y))
    draw.text((x,y+225),f"Actual: {actual}",fill="black")
    draw.text((x,y+242),f"AI: {pred}",fill="black")
    draw.text((x,y+259),name,fill="black")

sheet.save(OUT,quality=95)
print(f"\nCreated: {OUT}")
