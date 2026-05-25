from pydantic import BaseModel, EmailStr
from typing import List, Optional


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class SubjectInput(BaseModel):
    name: str
    credits: int = 3
    difficulty: str = "medium"
    attendance: float = 75
    mid1: float = 0
    mid2: float = 0
    assignments: float = 0
    is_lab: bool = False


class StudentProfileRequest(BaseModel):
    user_id: int
    branch: str
    semester: int
    roll_number: str = ""
    previous_gpa: float = 0
    target_cgpa: float = 8.0
    mode: str = "semester"
    subjects: List[SubjectInput] = []


class PredictionRequest(BaseModel):
    user_id: int
    attendance: float
    internal_marks: float
    study_hours: float
    difficulty: str = "medium"
    prev_gpa: float = 7.0
    subject_name: str = "Subject"


class BulkPredictionRequest(BaseModel):
    user_id: int
    subjects: List[SubjectInput]
    study_hours_per_week: float = 6.0
    prev_gpa: float = 7.0


class StudyPlanRequest(BaseModel):
    user_id: int
    subjects: List[SubjectInput]
    weekly_hours: float = 42.0
    exam_mode: bool = False


class TargetCGPARequest(BaseModel):
    user_id: int
    current_cgpa: float
    target_cgpa: float
    subjects: List[SubjectInput]
    semesters_remaining: int = 4


class StudySession(BaseModel):
    user_id: int
    date: str
    hours: float
    subjects_covered: str = ""
    notes: str = ""


class BurnoutRequest(BaseModel):
    user_id: int
    study_log: List[dict]


class PlacementPlanRequest(BaseModel):
    user_id: int
    dsa_progress: List[bool]
    aptitude_progress: List[bool]
    subjects: List[SubjectInput]
