"""
AI Engine — Simulated ML models for academic prediction.
Uses calibrated mathematical formulas mimicking Linear & Logistic Regression.
"""
import math
import json
from typing import List, Dict


# ─── Linear Regression: Predict Marks ─────────────────────────────────────────

def predict_marks(attendance: float, internal_marks: float, study_hours: float,
                  difficulty: str, prev_gpa: float) -> dict:
    """
    Predicts external exam marks (out of 75) using a calibrated linear formula.
    Weights mimic a trained Linear Regression model.
    """
    diff_map = {"easy": 1.2, "medium": 1.0, "hard": 0.75}
    diff_factor = diff_map.get(difficulty.lower(), 1.0)

    # Normalize attendance 0-100 → 0-1
    att_norm = min(attendance / 100, 1.0)
    # Normalize internal marks 30 → 0-1
    int_norm = min(internal_marks / 30, 1.0)
    # Cap study hours
    hrs_norm = min(study_hours / 8, 1.0)
    # GPA 0-10 → 0-1
    gpa_norm = min(prev_gpa / 10, 1.0)

    # Weighted prediction (sum of weighted features * difficulty)
    score = (
        att_norm * 25 +
        int_norm * 30 +
        hrs_norm * 12 +
        gpa_norm * 8
    ) * diff_factor

    # Add small calibration bias
    score = score + 2.0

    # Clamp to 0–75
    predicted = max(0, min(75, round(score, 1)))

    # Internal marks prediction (out of 30)
    internal_predicted = round(
        (int_norm * 0.6 + att_norm * 0.25 + hrs_norm * 0.15) * 30, 1
    )

    # External marks needed to pass (pass = 26/75 external + 12/30 internal ≥ 40% of 105)
    pass_threshold = 40
    min_ext = max(0, pass_threshold - internal_predicted)
    required_external = min(75, round(min_ext + 5, 1))

    return {
        "predicted_marks": predicted,
        "predicted_internal": min(30, internal_predicted),
        "required_external": required_external,
        "total_predicted": min(105, round(predicted + internal_predicted, 1))
    }


# ─── GPA Calculation ───────────────────────────────────────────────────────────

def calculate_gpa(marks_list: List[dict]) -> float:
    """
    Calculates GPA on 10-point scale from list of {marks: float, credits: int}.
    Uses 10-point grade system.
    """
    if not marks_list:
        return 0.0

    total_credits = 0
    weighted_sum = 0.0

    for subject in marks_list:
        marks = subject.get("marks", 0)
        credits = subject.get("credits", 3)
        grade_point = marks_to_grade_point(marks)
        weighted_sum += grade_point * credits
        total_credits += credits

    if total_credits == 0:
        return 0.0

    return round(weighted_sum / total_credits, 2)


def marks_to_grade_point(marks: float) -> float:
    """Convert marks (out of 100) to grade point (10-scale)."""
    if marks >= 90: return 10.0
    elif marks >= 80: return 9.0
    elif marks >= 70: return 8.0
    elif marks >= 60: return 7.0
    elif marks >= 50: return 6.0
    elif marks >= 40: return 5.0
    else: return 0.0


# ─── Logistic Regression: Backlog Probability ─────────────────────────────────

def backlog_probability(attendance: float, predicted_marks: float,
                        difficulty: str) -> float:
    """
    Estimates probability of failing the subject using logistic sigmoid.
    High risk if attendance < 65 or predicted marks < 35.
    """
    diff_map = {"easy": -1.0, "medium": 0.0, "hard": 1.5}
    diff_bias = diff_map.get(difficulty.lower(), 0.0)

    # Linear combination (negative = higher failure chance)
    att_factor = (attendance - 75) / 20      # centered at 75%
    marks_factor = (predicted_marks - 40) / 15  # centered at 40 marks

    z = -2.0 + diff_bias - (att_factor * 1.5) - (marks_factor * 2.0)
    prob = 1 / (1 + math.exp(-z))

    return round(prob * 100, 1)


# ─── Risk Classification ────────────────────────────────────────────────────────

def classify_risk(attendance: float, predicted_marks: float,
                  backlog_prob: float) -> str:
    """Returns 'high', 'medium', or 'low' risk."""
    if predicted_marks < 35 or attendance < 60 or backlog_prob > 65:
        return "high"
    elif predicted_marks < 50 or attendance < 75 or backlog_prob > 35:
        return "medium"
    else:
        return "low"


# ─── Study Plan Generator ──────────────────────────────────────────────────────

def generate_study_plan(subjects: List[dict], weekly_hours: float = 42,
                        exam_mode: bool = False) -> dict:
    """
    Generates a weekly study plan allocating hours based on:
    - Subject credits
    - Difficulty
    - Risk level (weak subjects get more time)
    """
    if not subjects:
        return {}

    days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    difficulty_weights = {"easy": 0.7, "medium": 1.0, "hard": 1.5}

    # Compute weighted scores
    total_weight = 0
    for s in subjects:
        w = s.get("credits", 3) * difficulty_weights.get(s.get("difficulty", "medium"), 1.0)
        if s.get("attendance", 75) < 70:
            w *= 1.3  # boost weak attendance
        if s.get("predicted_marks", 60) < 45:
            w *= 1.4  # boost high risk
        s["_weight"] = w
        total_weight += w

    plan = {}
    subject_hours = {}
    for s in subjects:
        hours = round((s["_weight"] / total_weight) * weekly_hours, 1)
        subject_hours[s["name"]] = hours

    # Distribute across days
    for i, day in enumerate(days):
        day_subjects = []
        if i < 6:  # Mon-Sat study days
            for s in subjects:
                daily = round(subject_hours[s["name"]] / 6, 1)
                if daily > 0.3:
                    task = "📝 Theory + Practice" if not s.get("is_lab") else "🔬 Lab Practice"
                    if exam_mode:
                        task = "📋 Revision + Mock Test"
                    day_subjects.append({
                        "subject": s["name"],
                        "hours": daily,
                        "task": task,
                        "difficulty": s.get("difficulty", "medium")
                    })
        else:  # Sunday
            day_subjects.append({
                "subject": "Weekly Revision",
                "hours": 3.0,
                "task": "📊 Review weak areas + Self-test",
                "difficulty": "medium"
            })
            day_subjects.append({
                "subject": "Rest & Planning",
                "hours": 1.0,
                "task": "🧘 Mental reset + Next week planning",
                "difficulty": "easy"
            })

        plan[day] = day_subjects

    return {
        "weekly_plan": plan,
        "subject_hours": subject_hours,
        "total_hours": weekly_hours
    }


# ─── Target CGPA Planner ───────────────────────────────────────────────────────

def target_cgpa_planner(current_cgpa: float, target_cgpa: float,
                        subjects: List[dict], semesters_remaining: int = 4) -> dict:
    """
    Calculates required marks per subject & study hours to hit target CGPA.
    """
    gap = target_cgpa - current_cgpa
    required_gpa_boost = gap / max(semesters_remaining, 1)

    results = []
    for s in subjects:
        current_marks = s.get("predicted_marks", 50)
        # Reverse-engineer required marks from target grade point
        target_gp = min(10, current_cgpa + required_gpa_boost + 0.5)
        required_marks = grade_point_to_min_marks(target_gp)

        gap_marks = max(0, required_marks - current_marks)
        required_hours = round(gap_marks * 0.4, 1)

        results.append({
            "subject": s["name"],
            "current_predicted": current_marks,
            "required_marks": required_marks,
            "gap": round(gap_marks, 1),
            "extra_hours_needed": required_hours
        })

    total_extra_hours = sum(r["extra_hours_needed"] for r in results)
    return {
        "target_cgpa": target_cgpa,
        "current_cgpa": current_cgpa,
        "gap": round(gap, 2),
        "subject_targets": results,
        "total_extra_weekly_hours": round(total_extra_hours / 4, 1),
        "achievable": gap <= 2.0 and semesters_remaining >= 1
    }


def grade_point_to_min_marks(gp: float) -> float:
    """Minimum marks needed to achieve a grade point."""
    mapping = {10: 90, 9: 80, 8: 70, 7: 60, 6: 50, 5: 40, 0: 0}
    for point, marks in mapping.items():
        if gp >= point:
            return float(marks)
    return 40.0


# ─── Burnout Detector ──────────────────────────────────────────────────────────

def detect_burnout(study_log: List[dict]) -> dict:
    """
    Detects burnout or disengagement from recent study session logs.
    study_log = [{"date": "YYYY-MM-DD", "hours": float}, ...]
    """
    if not study_log or len(study_log) < 3:
        return {
            "risk": "insufficient_data",
            "message": f"Logged {len(study_log) if study_log else 0}/3 sessions for analysis.",
            "suggestion": "Add more study sessions for analysis."
        }

    # Sort by date ascending
    recent = sorted(study_log, key=lambda x: x["date"])
    hours_list = [float(s["hours"]) for s in recent]
    total_entries = len(hours_list)

    # Calculate "Recent" vs "Baseline"
    # For small datasets (3-5), recent is last 1. For others, last 3.
    recent_count = 1 if total_entries <= 5 else 3
    baseline_count = total_entries - recent_count
    
    baseline_avg = sum(hours_list[:baseline_count]) / baseline_count
    recent_avg = sum(hours_list[-recent_count:]) / recent_count
    peak = max(hours_list)

    if recent_avg < baseline_avg * 0.4 and baseline_avg > 2:
        risk = "high"
        message = "⚠️ Significant drop in study hours detected!"
        suggestion = "Take a 30-minute break and revise a lighter topic. Consider shorter, focused study sprints."
    elif peak > 10 and recent_avg > 8:
        risk = "over_study"
        message = "🔥 Over-study pattern detected!"
        suggestion = "You're pushing too hard. Rest is part of learning. Take a full break today."
    elif recent_avg < baseline_avg * 0.7 and baseline_avg > 2:
        risk = "medium"
        message = "📉 Study hours declining over recent days."
        suggestion = "Try the Pomodoro technique: 25 mins study → 5 mins break. Start with your strongest subject."
    else:
        risk = "low"
        message = "✅ Study pattern looks healthy!"
        suggestion = "Keep up the momentum! Review your weakest subject this weekend."

    return {
        "risk": risk,
        "message": message,
        "suggestion": suggestion,
        "baseline_avg": round(baseline_avg, 1),
        "recent_avg": round(recent_avg, 1),
        "peak_hours": peak
    }




# ─── Placement Plan Generator ──────────────────────────────────────────────────

def generate_placement_plan(dsa_progress: List[bool], aptitude_progress: List[bool],
                            subjects: List[dict]) -> dict:
    """
    Generates a dynamic 7-day placement plan based on completed topics.
    dsa_progress/aptitude_progress: lists of booleans for categories.
    """
    dsa_topics = [
        'Arrays & Strings', 'Linked Lists', 'Trees & Graphs',
        'Dynamic Programming', 'Sorting & Searching', 'Recursion'
    ]
    apt_topics = [
        'Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability',
        'Technical MCQs', 'HR Interview Prep', 'Mock Test'
    ]

    # Find first uncompleted topics
    next_dsa = next((t for i, t in enumerate(dsa_topics) if not dsa_progress[i]), "Advanced DSA Review")
    next_apt = next((t for i, t in enumerate(apt_topics) if not aptitude_progress[i]), "Mock Interview Prep")

    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    
    # Sort subjects by risk/difficulty for semester slot filling
    sorted_subs = sorted(subjects, key=lambda x: (x.get('difficulty') == 'hard', x.get('attendance', 75) < 75), reverse=True)
    main_sub = sorted_subs[0]['name'] if sorted_subs else "Core Subjects"
    second_sub = sorted_subs[1]['name'] if len(sorted_subs) > 1 else main_sub

    # Structure: 7 days, each day has a list of tasks
    # Placement focus: DSA (Daily), Apt/Mock (Alt), Sem (Alt)
    plan = {
        "Mon": [f"{next_dsa} 2h", f"{next_apt} 1h"],
        "Tue": [f"{next_dsa} 2h", f"{main_sub} 3h"],
        "Wed": ["Full Mock Test 2h", f"{second_sub} 2h"],
        "Thu": [f"{next_dsa} 1h", "HR Prep 1h", f"{main_sub} 2h"],
        "Fri": [f"{next_dsa} 2h", "Verbal Ability 1h"],
        "Sat": ["Full Mock 3h", f"{second_sub} 3h"],
        "Sun": ["Weekly Revision 2h", "Rest & Planning"]
    }

    return {
        "days": plan,
        "next_dsa": next_dsa,
        "next_apt": next_apt
    }
