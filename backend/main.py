import json
from pathlib import Path
from backend.remedies import REMEDIES
import torch
from PIL import Image
from torchvision import models, transforms
from torch import nn
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware


# --------------------------------------------------
# Paths
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "ai" / "model" / "nimastruct_mobilenet.pth"
CLASSES_PATH = BASE_DIR / "ai" / "model" / "classes.json"


# --------------------------------------------------
# Device
# --------------------------------------------------

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print(f"Using device: {DEVICE}")


# --------------------------------------------------
# Load class names
# --------------------------------------------------

with open(CLASSES_PATH, "r", encoding="utf-8") as f:
    class_names = json.load(f)


# --------------------------------------------------
# Load MobileNetV3-Small
# --------------------------------------------------

model = models.mobilenet_v3_small(weights=None)

model.classifier[3] = nn.Linear(
    model.classifier[3].in_features,
    len(class_names),
)

model.load_state_dict(
    torch.load(
        MODEL_PATH,
        map_location=DEVICE,
    )
)

model = model.to(DEVICE)
model.eval()


# --------------------------------------------------
# Image preprocessing
# --------------------------------------------------

transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225],
    ),
])


# --------------------------------------------------
# FastAPI
# --------------------------------------------------

app = FastAPI(
    title="NimaStruc AI API",
    description="Structural defect classification API",
    version="1.0.0",
)


# --------------------------------------------------
# CORS
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://localhost:5173",
        "https://nimastruc-final.vercel.app",
        "https://nimastruc-final-f2716qxab-niharika31032005.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Health check
# --------------------------------------------------

@app.get("/")
def root():
    return {
        "status": "online",
        "service": "NimaStruc AI API",
        "model": "MobileNetV3-Small",
        "classes": len(class_names),
        "device": str(DEVICE),
    }


# --------------------------------------------------
# Prediction endpoint
# --------------------------------------------------

@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    image_bytes = await file.read()

    image_path = Path(file.filename or "uploaded_image.jpg")

    try:
        from io import BytesIO

        image = Image.open(
            BytesIO(image_bytes)
        ).convert("RGB")

    except Exception:
        return {
            "success": False,
            "error": "Invalid image file.",
        }

    tensor = transform(image)
    tensor = tensor.unsqueeze(0).to(DEVICE)

    with torch.no_grad():

        outputs = model(tensor)

        probabilities = torch.softmax(
            outputs,
            dim=1,
        )

    confidence, predicted = torch.max(
        probabilities,
        1,
    )

    predicted_class = class_names[
        predicted.item()
    ]
    remedy = REMEDIES.get(
    predicted_class,
    "Remedial action should be determined after verification by a qualified structural engineer."
)

    confidence_percent = (
        confidence.item() * 100
    )

    # Top 3 predictions
    top_values, top_indices = torch.topk(
        probabilities[0],
        min(3, len(class_names)),
    )

    top_predictions = []

    for value, index in zip(
        top_values,
        top_indices,
    ):

        top_predictions.append({
            "class": class_names[index.item()],
            "confidence": round(
                value.item() * 100,
                2,
            ),
        })

    return {
    "success": True,
    "filename": image_path.name,
    "predicted_defect": predicted_class,
    "confidence": round(
        confidence_percent,
        2,
    ),
    "remedy": remedy,
    "top_predictions": top_predictions,
}