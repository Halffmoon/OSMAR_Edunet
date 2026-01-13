import os
import cv2
import torch
import torch.nn as nn
import numpy as np
import requests
import uvicorn
import random
import shutil
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from torchvision import transforms, models
from pydantic import BaseModel

# ==========================================
# 1. SETUP & CONFIGURATION
# ==========================================
app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Directories
SAVE_DIR = "static_images"
os.makedirs(SAVE_DIR, exist_ok=True)

# Credentials (Copernicus API)
CLIENT_ID = "sh-d28dee3f-035a-431b-b216-e73fe13f9f3a"
CLIENT_SECRET = "3gqvAoq11xPW2YxDA5rJkk7A69LVrvvh"

# Device Config
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "1_oil_spill_model.pth"

# --- PRECISION TUNING PARAMETERS ---
# Updated to filter out "little darken patches" (noise/shadows)
TILE_SIZE = 256
SCAN_OVERLAP = 64         # Reduced overlap for speed
CONFIDENCE_THRESHOLD = 0.45   # Increased: AI must be 45% sure
MIN_AREA_PIXELS = 80      # Increased: Ignores tiny specks < 80 pixels
MIN_SOLIDITY = 0.2        # Keeps irregular oil shapes, filters dust
MAX_MEAN_INTENSITY = 100  # NEW: Blob must be darker than this (0-255 scale)

# ==========================================
# 2. MODEL DEFINITION
# ==========================================
class SpatialAttention(nn.Module):
    def __init__(self, kernel_size=7):
        super(SpatialAttention, self).__init__()
        self.conv = nn.Conv2d(2, 1, kernel_size=kernel_size, padding=kernel_size // 2, bias=False)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x):
        avg_out = torch.mean(x, dim=1, keepdim=True)
        max_out, _ = torch.max(x, dim=1, keepdim=True)
        scale = torch.cat([avg_out, max_out], dim=1)
        scale = self.sigmoid(self.conv(scale))
        return x * scale

class DecoderBlock(nn.Module):
    def __init__(self, in_channels, skip_channels, out_channels):
        super().__init__()
        self.up = nn.ConvTranspose2d(in_channels, out_channels, kernel_size=2, stride=2)
        self.conv = nn.Sequential(
            nn.Conv2d(out_channels + skip_channels, out_channels, kernel_size=3, padding=1),
            nn.BatchNorm2d(out_channels), nn.ReLU(inplace=True),
            nn.Conv2d(out_channels, out_channels, kernel_size=3, padding=1),
            nn.BatchNorm2d(out_channels), nn.ReLU(inplace=True)
        )

    def forward(self, x, skip):
        x = self.up(x)
        if x.size(2) != skip.size(2) or x.size(3) != skip.size(3):
            x = torch.nn.functional.interpolate(x, size=(skip.size(2), skip.size(3)))
        x = torch.cat([x, skip], dim=1)
        return self.conv(x)

class SAR_UNet(nn.Module):
    def __init__(self):
        super().__init__()
        base = models.mobilenet_v2(weights=None).features
        self.enc1 = base[:2]
        self.enc2 = base[2:4]
        self.enc3 = base[4:7]
        self.enc4 = base[7:14]
        self.bottleneck = base[14:]
        self.attn = SpatialAttention()
        self.dec4 = DecoderBlock(1280, 96, 512)
        self.dec3 = DecoderBlock(512, 32, 256)
        self.dec2 = DecoderBlock(256, 24, 128)
        self.dec1 = DecoderBlock(128, 16, 64)
        self.final = nn.Sequential(
            nn.ConvTranspose2d(64, 32, kernel_size=2, stride=2),
            nn.Conv2d(32, 1, kernel_size=1)
        )

    def forward(self, x):
        e1 = self.enc1(x)
        e2 = self.enc2(e1)
        e3 = self.enc3(e2)
        e4 = self.enc4(e3)
        b = self.attn(self.bottleneck(e4))
        d4 = self.dec4(b, e4)
        d3 = self.dec3(d4, e3)
        d2 = self.dec2(d3, e2)
        d1 = self.dec1(d2, e1)
        return self.final(d1)

model = None

@app.on_event("startup")
def load_model():
    global model
    try:
        model = SAR_UNet().to(DEVICE)
        if os.path.exists(MODEL_PATH):
            state_dict = torch.load(MODEL_PATH, map_location=DEVICE)
            model.load_state_dict(state_dict)
            model.eval()
            print("✅ Model Loaded Successfully")
        else:
            print(f"⚠️ Warning: '{MODEL_PATH}' not found. Predictions will be random/untrained.")
    except Exception as e:
        print(f"❌ Model Load Failed: {e}")

# ==========================================
# 3. ADVANCED LOGIC FUNCTIONS
# ==========================================
def get_copernicus_token():
    try:
        url = "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token"
        data = {
            "client_id": CLIENT_ID,
            "client_secret": CLIENT_SECRET,
            "grant_type": "client_credentials"
        }
        r = requests.post(url, data=data, timeout=10)
        if r.status_code != 200: return None
        return r.json().get("access_token")
    except:
        return None

def preprocess_sar(image_rgb):
    # Standard SAR noise reduction
    return cv2.bilateralFilter(image_rgb, 9, 75, 75)

def process_image(img_path):
    """
    Runs the 'Precision Scan' logic with Intensity Verification to reduce false positives.
    """
    if not os.path.exists(img_path): return None, 0
    full_img_bgr = cv2.imread(img_path)
    if full_img_bgr is None: return None, 0

    full_img_rgb = cv2.cvtColor(full_img_bgr, cv2.COLOR_BGR2RGB)
    h, w, _ = full_img_rgb.shape

    # 1. Probability Maps
    prob_map = np.zeros((h, w), dtype=np.float32)
    count_map = np.zeros((h, w), dtype=np.float32)

    transform = transforms.Compose([
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    # 2. Sliding Window Scan
    step = SCAN_OVERLAP
    print(f"🧠 Deep Scanning {w}x{h} image with stricter filtering...")

    # Grayscale for intensity checking later
    gray_img = cv2.cvtColor(full_img_bgr, cv2.COLOR_BGR2GRAY)

    for y in range(0, h - TILE_SIZE + 1, step):
        for x in range(0, w - TILE_SIZE + 1, step):
            tile = full_img_rgb[y:y + TILE_SIZE, x:x + TILE_SIZE]
            tile_clean = preprocess_sar(tile)
            input_tensor = transform(tile_clean).unsqueeze(0).to(DEVICE)

            with torch.no_grad():
                if model:
                    out = model(input_tensor)
                    probs = torch.sigmoid(out).squeeze().cpu().numpy()
                    prob_map[y:y + TILE_SIZE, x:x + TILE_SIZE] += probs
                    count_map[y:y + TILE_SIZE, x:x + TILE_SIZE] += 1.0

    # 3. Average Overlaps
    count_map[count_map == 0] = 1
    final_prob_map = prob_map / count_map

    # 4. Auto-Inversion Check
    border_mean = (np.mean(final_prob_map[:10, :]) + np.mean(final_prob_map[-10:, :]) +
                   np.mean(final_prob_map[:, :10]) + np.mean(final_prob_map[:, -10:])) / 4

    if border_mean > 0.5:
        print("   -> Detected Inverted Mask. Auto-Correcting...")
        final_prob_map = 1.0 - final_prob_map

    # 5. Thresholding (Using Stricter Confidence)
    binary_mask = (final_prob_map > CONFIDENCE_THRESHOLD).astype(np.uint8)

    # 6. Morphology (Clean up noise)
    kernel_clean = np.ones((3, 3), np.uint8)
    binary_mask = cv2.morphologyEx(binary_mask, cv2.MORPH_OPEN, kernel_clean, iterations=2) # Removes small dots
    binary_mask = cv2.morphologyEx(binary_mask, cv2.MORPH_CLOSE, kernel_clean, iterations=2) # Connects gaps

    contours, _ = cv2.findContours(binary_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    output_img = full_img_rgb.copy()
    verified_count = 0

    RED_COLOR = (255, 0, 0)
    WHITE_COLOR = (255, 255, 255)

    # 7. Contour Analysis (Updated Industrial Logic)
    for cnt in contours:
        area = cv2.contourArea(cnt)

        # --- FILTER 1: MINIMUM SIZE ---
        if area > MIN_AREA_PIXELS:

            # --- FILTER 2: SOLIDITY CHECK ---
            hull = cv2.convexHull(cnt)
            hull_area = cv2.contourArea(hull)
            solidity = float(area) / hull_area if hull_area > 0 else 0

            # --- FILTER 3: INTENSITY CHECK (The "Is it Dark?" Test) ---
            # Create a mask for just this contour
            mask = np.zeros(gray_img.shape, np.uint8)
            cv2.drawContours(mask, [cnt], -1, 255, -1)
            # Calculate mean intensity of pixels inside this contour
            mean_val = cv2.mean(gray_img, mask=mask)[0]

            # Logic:
            # 1. Solidity > 0.2 (It's a shape, not dust)
            # 2. Mean Intensity < 100 (It is actually DARK, not just a weird wave)
            if solidity > MIN_SOLIDITY and mean_val < MAX_MEAN_INTENSITY:
                verified_count += 1
                x, y, wb, hb = cv2.boundingRect(cnt)

                roi = final_prob_map[y:y + hb, x:x + wb]
                conf_score = int(np.mean(roi) * 100) if roi.size > 0 else 0

                # Draw Box
                cv2.rectangle(output_img, (x, y), (x + wb, y + hb), RED_COLOR, 2)

                # Label
                label_text = f"OIL {conf_score}% (Dark:{int(mean_val)})"
                label_y = y - 10 if y - 10 > 10 else y + hb + 15
                (text_w, text_h), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
                cv2.rectangle(output_img, (x, label_y - text_h - 4), (x + text_w + 4, label_y + 4), RED_COLOR, -1)
                cv2.putText(output_img, label_text, (x + 2, label_y), cv2.FONT_HERSHEY_SIMPLEX, 0.5, WHITE_COLOR, 1)

                # Overlay
                mask_overlay = np.zeros_like(output_img)
                cv2.drawContours(mask_overlay, [cnt], -1, RED_COLOR, -1)
                output_img = cv2.addWeighted(output_img, 1.0, mask_overlay, 0.3, 0)

    # Save Result
    output_bgr = cv2.cvtColor(output_img, cv2.COLOR_RGB2BGR)
    detected_filename = f"detected_{os.path.basename(img_path)}"
    save_path = os.path.join(SAVE_DIR, detected_filename)
    cv2.imwrite(save_path, output_bgr)

    return detected_filename, verified_count

# ==========================================
# 4. API ENDPOINTS
# ==========================================

ZONES = [
    {"id": "gulf", "name": "Gulf of Mexico (Deep)", "bbox": [-89.00, 28.00, -88.00, 29.00]},
    {"id": "north_sea", "name": "North Sea Rig Area", "bbox": [1.50, 56.50, 3.00, 58.00]},
    {"id": "persian", "name": "Persian Gulf Strait", "bbox": [54.00, 25.00, 55.00, 26.00]}
]

@app.get("/zones")
def get_zones():
    return ZONES

@app.get("/fetch_scan/{zone_id}")
def fetch_scan(zone_id: str):
    print(f"📡 High-Res Fetching for {zone_id}...")
    zone = next((z for z in ZONES if z["id"] == zone_id), None)
    if not zone: raise HTTPException(404, "Zone not found")

    token = get_copernicus_token()
    if not token: raise HTTPException(500, "Authentication Failed")

    # --- RANDOM DATE SELECTION (LAST 2 YEARS) ---
    days_back = random.randint(0, 730)
    target_date = datetime.utcnow() - timedelta(days=days_back)

    from_date_str = (target_date - timedelta(days=12)).strftime("%Y-%m-%dT%H:%M:%SZ")
    to_date_str = target_date.strftime("%Y-%m-%dT%H:%M:%SZ")

    evalscript = """
    //VERSION=3
    function setup() { return { input: ["VV"], output: { bands: 3, sampleType: "AUTO" } }; }
    function evaluatePixel(s) {
        let val = Math.max(-30, 10 * Math.log10(s.VV));
        let norm = (val - (-30)) / (0 - (-30));
        return [norm, norm, norm];
    }
    """

    # --- UPDATED: 640x640 Resolution ---
    payload = {
        "input": {
            "bounds": {"bbox": zone["bbox"], "properties": {"crs": "http://www.opengis.net/def/crs/EPSG/0/4326"}},
            "data": [{"type": "sentinel-1-grd",
                      "dataFilter": {"timeRange": {"from": from_date_str, "to": to_date_str}, "acquisitionMode": "IW",
                                     "polarization": "DV", "mosaickingOrder": "mostRecent"},
                      "processing": {"backCoeff": "GAMMA0_ELLIPSOID", "orthorectify": True}}]
        },
        "output": {
            "width": 640, "height": 640,
            "responses": [{"identifier": "default", "format": {"type": "image/png"}}]
        },
        "evalscript": evalscript
    }

    try:
        r = requests.post("https://sh.dataspace.copernicus.eu/api/v1/process", json=payload,
                          headers={"Authorization": f"Bearer {token}"}, timeout=60)

        if 'image' not in r.headers.get('Content-Type', ''):
            raise HTTPException(500, f"No image found for random date {to_date_str} or API Error.")

        filename = f"{zone_id}_raw_{datetime.now().strftime('%H%M%S%f')}.png"
        filepath = os.path.join(SAVE_DIR, filename)

        with open(filepath, "wb") as f:
            f.write(r.content)

        return {
            "status": "success",
            "image_url": f"http://localhost:8000/static/{filename}",
            "filename": filename,
            "acquisition_date": target_date.strftime("%Y-%m-%d"),
            "satellite": "SENTINEL-1"
        }

    except Exception as e:
        print(f"❌ Fetch Error: {str(e)}")
        raise HTTPException(500, str(e))

class DetectRequest(BaseModel):
    filename: str

@app.post("/detect")
def detect_oil_endpoint(req: DetectRequest):
    filepath = os.path.join(SAVE_DIR, req.filename)
    if not os.path.exists(filepath): raise HTTPException(404, "File not found")

    detected_fname, count = process_image(filepath)

    return {
        "status": "completed",
        "original_url": f"http://localhost:8000/static/{req.filename}",
        "detected_url": f"http://localhost:8000/static/{detected_fname}",
        "spill_count": count
    }

@app.post("/upload_detect")
async def upload_detect_endpoint(file: UploadFile = File(...)):
    try:
        timestamp = datetime.now().strftime('%H%M%S%f')
        clean_filename = f"upload_{timestamp}_{file.filename}"
        filepath = os.path.join(SAVE_DIR, clean_filename)

        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        detected_fname, count = process_image(filepath)

        return {
            "status": "completed",
            "original_url": f"http://localhost:8000/static/{clean_filename}",
            "detected_url": f"http://localhost:8000/static/{detected_fname}",
            "spill_count": count
        }
    except Exception as e:
        print(f"❌ Upload Error: {str(e)}")
        raise HTTPException(500, f"Upload processing failed: {str(e)}")


app.mount("/static", StaticFiles(directory=SAVE_DIR), name="static")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)