import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import hashlib
import json

from app.database import init_db, get_db
from app.models import (
    RegisterRequest, LoginRequest, StudentProfileRequest,
    PredictionRequest, BulkPredictionRequest, StudyPlanRequest,
    TargetCGPARequest, StudySession, BurnoutRequest, SubjectInput,
    PlacementPlanRequest
)
from app import ai_engine

app = FastAPI(title="AcademiQ AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize DB on startup
@app.on_event("startup")
def startup():
    init_db()

# ─── Health ───────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok", "app": "AcademiQ AI"}

# ─── Auth ─────────────────────────────────────────────────────────────────────

def hash_password(pwd: str) -> str:
    return hashlib.sha256(pwd.encode()).hexdigest()

@app.post("/api/auth/register")
def register(req: RegisterRequest):
    db = get_db()
    try:
        existing = db.execute("SELECT id FROM users WHERE email=?", (req.email,)).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        db.execute(
            "INSERT INTO users (name, email, password) VALUES (?,?,?)",
            (req.name, req.email, hash_password(req.password))
        )
        db.commit()
        user = db.execute("SELECT id, name, email FROM users WHERE email=?", (req.email,)).fetchone()
        return {"success": True, "user": dict(user)}
    finally:
        db.close()

@app.post("/api/auth/login")
def login(req: LoginRequest):
    db = get_db()
    try:
        user = db.execute(
            "SELECT id, name, email FROM users WHERE email=? AND password=?",
            (req.email, hash_password(req.password))
        ).fetchone()
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        return {"success": True, "user": dict(user)}
    finally:
        db.close()

# ─── Student Profile ──────────────────────────────────────────────────────────

@app.post("/api/student/profile")
def save_profile(req: StudentProfileRequest):
    db = get_db()
    try:
        existing = db.execute(
            "SELECT id FROM student_profiles WHERE user_id=?", (req.user_id,)
        ).fetchone()
        if existing:
            db.execute(
                """UPDATE student_profiles SET branch=?, semester=?, roll_number=?,
                   previous_gpa=?, target_cgpa=?, mode=? WHERE user_id=?""",
                (req.branch, req.semester, req.roll_number,
                 req.previous_gpa, req.target_cgpa, req.mode, req.user_id)
            )
        else:
            db.execute(
                """INSERT INTO student_profiles
                   (user_id, branch, semester, roll_number, previous_gpa, target_cgpa, mode)
                   VALUES (?,?,?,?,?,?,?)""",
                (req.user_id, req.branch, req.semester, req.roll_number,
                 req.previous_gpa, req.target_cgpa, req.mode)
            )

        # Save subjects
        db.execute("DELETE FROM subjects WHERE user_id=?", (req.user_id,))
        for s in req.subjects:
            db.execute(
                """INSERT INTO subjects
                   (user_id, name, credits, difficulty, attendance, mid1, mid2, assignments, is_lab)
                   VALUES (?,?,?,?,?,?,?,?,?)""",
                (req.user_id, s.name, s.credits, s.difficulty,
                 s.attendance, s.mid1, s.mid2, s.assignments, int(s.is_lab))
            )

        db.commit()
        return {"success": True}
    finally:
        db.close()

@app.get("/api/student/profile/{user_id}")
def get_profile(user_id: int):
    db = get_db()
    try:
        profile = db.execute(
            "SELECT * FROM student_profiles WHERE user_id=?", (user_id,)
        ).fetchone()
        subjects = db.execute(
            "SELECT * FROM subjects WHERE user_id=?", (user_id,)
        ).fetchall()
        return {
            "profile": dict(profile) if profile else None,
            "subjects": [dict(s) for s in subjects]
        }
    finally:
        db.close()

# ─── AI Prediction ────────────────────────────────────────────────────────────

@app.post("/api/predict/subject")
def predict_subject(req: PredictionRequest):
    result = ai_engine.predict_marks(
        req.attendance, req.internal_marks,
        req.study_hours, req.difficulty, req.prev_gpa
    )
    backlog_prob = ai_engine.backlog_probability(
        req.attendance, result["predicted_marks"], req.difficulty
    )
    risk = ai_engine.classify_risk(req.attendance, result["predicted_marks"], backlog_prob)
    return {**result, "backlog_probability": backlog_prob, "risk_level": risk, "subject": req.subject_name}

@app.post("/api/predict/bulk")
def predict_bulk(req: BulkPredictionRequest):
    results = []
    marks_for_gpa = []

    for s in req.subjects:
        internal = (s.mid1 + s.mid2) / 2 + s.assignments * 0.2
        pred = ai_engine.predict_marks(
            s.attendance, internal, req.study_hours_per_week,
            s.difficulty, req.prev_gpa
        )
        backlog_prob = ai_engine.backlog_probability(s.attendance, pred["predicted_marks"], s.difficulty)
        risk = ai_engine.classify_risk(s.attendance, pred["predicted_marks"], backlog_prob)

        result = {
            "subject": s.name,
            "credits": s.credits,
            **pred,
            "backlog_probability": backlog_prob,
            "risk_level": risk,
            "attendance": s.attendance
        }
        results.append(result)
        marks_for_gpa.append({
            "marks": min(100, pred["predicted_marks"] + internal),
            "credits": s.credits
        })

    predicted_gpa = ai_engine.calculate_gpa(marks_for_gpa)
    overall_backlog = sum(1 for r in results if r["risk_level"] == "high")

    return {
        "subjects": results,
        "predicted_gpa": predicted_gpa,
        "high_risk_count": overall_backlog,
        "overall_risk": "high" if overall_backlog > 1 else "medium" if overall_backlog == 1 else "low"
    }

# ─── Study Planner ────────────────────────────────────────────────────────────

@app.post("/api/planner/generate")
def generate_plan(req: StudyPlanRequest):
    subjects_data = [s.model_dump() for s in req.subjects]
    plan = ai_engine.generate_study_plan(subjects_data, req.weekly_hours, req.exam_mode)
    return plan

# ─── CGPA Planner ─────────────────────────────────────────────────────────────

@app.post("/api/cgpa/plan")
def cgpa_plan(req: TargetCGPARequest):
    subjects_data = [s.model_dump() for s in req.subjects]
    result = ai_engine.target_cgpa_planner(
        req.current_cgpa, req.target_cgpa, subjects_data, req.semesters_remaining
    )
    return result

# ─── Study Sessions / Burnout ─────────────────────────────────────────────────

@app.post("/api/sessions/add")
def add_session(req: StudySession):
    db = get_db()
    try:
        db.execute(
            "INSERT INTO study_sessions (user_id, date, hours, subjects_covered, notes) VALUES (?,?,?,?,?)",
            (req.user_id, req.date, req.hours, req.subjects_covered, req.notes)
        )
        db.commit()
        return {"success": True}
    finally:
        db.close()

@app.get("/api/sessions/{user_id}")
def get_sessions(user_id: int):
    db = get_db()
    try:
        sessions = db.execute(
            "SELECT * FROM study_sessions WHERE user_id=? ORDER BY date DESC LIMIT 30",
            (user_id,)
        ).fetchall()
        return {"sessions": [dict(s) for s in sessions]}
    finally:
        db.close()

@app.post("/api/burnout/detect")
def detect_burnout(req: BurnoutRequest):
    result = ai_engine.detect_burnout(req.study_log)
    return result

@app.post("/api/placement/generate")
def generate_placement_plan(req: PlacementPlanRequest):
    subjects_data = [s.model_dump() for s in req.subjects]
    plan = ai_engine.generate_placement_plan(req.dsa_progress, req.aptitude_progress, subjects_data)
    return plan

# ─── Static Files ─────────────────────────────────────────────────────────────

frontend_path = os.path.join(os.path.dirname(__file__), "..", "frontend")
app.mount("/static", StaticFiles(directory=os.path.join(frontend_path, "static")), name="static")

@app.get("/")
def landing():
    return FileResponse(os.path.join(frontend_path, "index.html"))

@app.get("/login")
def login_page():
    return FileResponse(os.path.join(frontend_path, "login.html"))

@app.get("/dashboard")
def dashboard_page():
    return FileResponse(os.path.join(frontend_path, "dashboard.html"))
