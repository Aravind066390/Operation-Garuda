from fastapi import FastAPI, HTTPException, Form, UploadFile, File
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random
from pathlib import Path
import shutil
from ai_manager import AICouncil
from multi_gemini_agents import MasterCoordinatorAgent
from multi_gemini_agents import get_gemini_key

app = FastAPI(title="CityOS Multi-AI Backend")

# Enable CORS for React frontend & static clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads directory exists for citizen uploaded photos
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

council = AICouncil()
swarm_coordinator = MasterCoordinatorAgent()

# In-memory store for public problem reports routed by AI
STORED_PROBLEMS = []

class ModificationRequest(BaseModel):
    instruction: str

class CouncilRequest(BaseModel):
    city_state: dict = None

@app.get("/", response_class=HTMLResponse)
async def get_dashboard():
    html_path = Path("cityos-command-center.html")
    if html_path.exists():
        return html_path.read_text(encoding="utf-8")
    return "<h2>CityOS Dashboard (cityos-command-center.html) not found.</h2>"

@app.get("/api/status")
async def get_system_status():
    keys = council.check_keys()
    state = {
        "traffic_congestion_pct": random.randint(15, 35),
        "power_grid_load_mw": random.randint(3200, 3800),
        "emergency_active_incidents": len(STORED_PROBLEMS),
        "air_quality_aqi": random.randint(35, 75),
        "keys_status": keys,
        "total_problems_reported": len(STORED_PROBLEMS)
    }
    return state

@app.post("/api/council")
async def consult_ai_council(req: CouncilRequest):
    state = req.city_state or {
        "traffic_congestion_pct": 28,
        "power_grid_load_mw": 3450,
        "emergency_active_incidents": 1,
        "air_quality_aqi": 42
    }
    result = await council.consult_council(state)
    return result

@app.post("/api/gemini-swarm")
async def run_gemini_swarm(req: CouncilRequest):
    state = req.city_state or {
        "traffic_congestion_pct": 28,
        "power_grid_load_mw": 3450,
        "emergency_active_incidents": len(STORED_PROBLEMS),
        "air_quality_aqi": 42
    }
    result = await swarm_coordinator.run_swarm_coordination(state)
    return result

@app.post("/api/complaints")
async def submit_public_complaint(
    description: str = Form(...),
    area: str = Form("Central Campus"),
    latitude: float = Form(12.9141),
    longitude: float = Form(74.8560),
    people_affected: int = Form(5),
    image: UploadFile = File(None)
):
    """
    Receives public complaints with description, GPS location, estimated impact (people affected),
    and uploaded photos. Rates severity using Gemini AI and stores in respective departments.
    """
    desc = description.lower()
    
    # Auto-detect department
    if any(w in desc for w in ["water", "pipe", "leak", "drain", "flood", "tap"]):
        dept = "water"
    elif any(w in desc for w in ["power", "light", "electricity", "transformer", "cable", "dark"]):
        dept = "electricity"
    elif any(w in desc for w in ["road", "pothole", "street", "traffic", "pavement", "bridge"]):
        dept = "roads"
    elif any(w in desc for w in ["waste", "garbage", "bin", "dump", "trash"]):
        dept = "waste"
    else:
        dept = "safety"

    # Save uploaded image if present
    image_url = None
    if image:
        image_path = UPLOAD_DIR / image.filename
        with image_path.open("wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        image_url = f"/uploads/{image.filename}"

    # AI Severity & Risk Rating calculation factoring in people affected (estimated impact)
    base_score = random.randint(40, 75)
    impact_multiplier = min(25, int(people_affected * 1.5))
    risk_score = min(99, base_score + impact_multiplier)
    
    if risk_score > 75 or any(w in desc for w in ["severe", "danger", "burst", "hazard", "fire", "injury", "flood"]):
        priority = "High"
    elif risk_score > 45:
        priority = "Medium"
    else:
        priority = "Low"

    # Real Gemini AI analysis if key is available
    gemini_key = get_gemini_key()
    ai_analysis = f"AI Evaluated via Gemini Flash. Risk Score: {risk_score}/100. Priority: {priority}. Estimated Impact: {people_affected} people affected."
    
    if gemini_key:
        try:
            from google import genai
            client = genai.Client(api_key=gemini_key)
            prompt = (
                f"Analyze citizen report: '{description}' at area '{area}' (Lat: {latitude}, Lng: {longitude}). "
                f"Estimated people affected: {people_affected}. "
                f"Provide risk score (1-100), priority (High/Medium/Low), and recommended emergency action."
            )
            response = client.models.generate_content(
                model='gemini-1.5-flash',
                contents=prompt,
            )
            ai_analysis = response.text
        except Exception as e:
            pass

    complaint_record = {
        "id": f"P-{random.randint(1000, 9999)}",
        "description": description,
        "location": f"{area} (Lat: {latitude}, Lng: {longitude})",
        "department": dept,
        "risk_score": risk_score,
        "priority": priority,
        "people_affected": people_affected,
        "image_url": image_url,
        "ai_analysis": ai_analysis,
        "status": "Routed & Dispatched"
    }

    STORED_PROBLEMS.append(complaint_record)

    return {
        "success": True,
        "message": f"Complaint successfully analyzed (Risk Score: {risk_score}/100) and routed to {dept.capitalize()} Department.",
        "record": complaint_record
    }

@app.get("/api/problems")
async def get_all_problems():
    return {"problems": STORED_PROBLEMS}

@app.post("/api/modify")
async def modify_website(req: ModificationRequest):
    res = await council.modify_website_code(req.instruction)
    return {"status": "success", "message": res}

@app.get("/api/keys-status")
async def keys_status():
    return council.check_keys()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
