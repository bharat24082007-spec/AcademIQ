# AcademIQ AI

### 🎓 An AI-Powered Academic Performance, GPA Forecasting, and Burnout Prediction Platform for B.Tech Students

---

<p align="center">
  <img src="docs/assets/dashboard_preview.png" alt="AcademIQ AI Landing Page Preview" width="100%" style="border-radius: 12px; box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Frontend-Vanilla--HTML%2FCSS%2FJS-orange?style=for-the-badge&logo=javascript&logoColor=white" alt="Vanilla JS" />
  <img src="https://img.shields.io/badge/Hosting-Firebase%20%26%20Railway-03A9F4?style=for-the-badge&logo=firebase&logoColor=white" alt="Hosting" />
</p>

---

## 📋 Table of Contents
1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Dataset Schema](#dataset-schema)
4. [Tools and Technologies](#tools-and-technologies)
5. [Methods and Mathematical Models](#methods-and-mathematical-models)
6. [Key Insights](#key-insights)
7. [Dashboard & UI Modules](#dashboard--ui-modules)
8. [How to Run this Project?](#how-to-run-this-project)
9. [Deployment Guide (Firebase & Railway)](#deployment-guide-firebase--railway)
10. [Results & Conclusion](#results--conclusion)
11. [Future Work](#future-work)
12. [Author & Contact](#author--contact)
13. [License](#license)

---

## Overview
**AcademIQ AI** is a comprehensive academic intelligence and forecasting companion designed specifically for engineering students. Built on a modular 3-layer architecture, the platform combines a lightweight, high-performance **FastAPI backend** with a beautiful, responsive, and glassmorphic **vanilla HTML/CSS/JS frontend**. 

The system leverages calibrated machine learning simulations (Linear and Logistic Regression) to offer **9 core modules** that guide students through their semesters, optimize study routines, and help maintain mental wellness:
1. **Student Profile**: Custom enrollment tracking (Branch, Semester, Credits, Roll Number).
2. **AI Performance Prediction**: Linear regression simulation forecasting exam marks.
3. **Risk Detection**: SIGMOID-driven warning indicators (🟢 Low, 🟠 Medium, 🔴 High risk).
4. **Smart Study Planner**: Dynamic weekly scheduler matching credit difficulty and weak topics.
5. **Target CGPA Planner**: Reverse-engineered roadmaps calculating necessary grades to bridge the CGPA gap.
6. **Adaptive Study Engine**: Real-time study time reassignment near exams or for high-risk subjects.
7. **Placement Mode**: Parallel final-year preparation tracks matching DSA and Aptitude test progress.
8. **Burnout Detector**: Mathematical trend analyses of study sessions flagging mental fatigue.
9. **Automated Framework (Ignite)**: An SOP-driven cron runner managing background processing and weekly reporting.

---

## Problem Statement
B.Tech students (especially in India) struggle with:
* **No visibility** into their academic performance until it's too late (after exams)
* **No personalized study plans** — they study randomly without prioritizing weak subjects
* **Can't predict** if they'll pass/fail or hit their target CGPA
* **Burnout and over-study** go undetected
* **Placement prep clashes** with academics in final year — no unified tracking

### AcademiQ's Solution
An AI-powered platform that gives students early warnings, predictions, and smart plans — so they can act before problems happen, not after.

---

## Dataset Schema
The system operates on a relational SQLite database schema (`academic.db`) structured to record historical progress, active schedules, and predictions:

```mermaid
erDiagram
    USERS ||--o| STUDENT_PROFILES : has
    USERS ||--o{ SUBJECTS : studies
    USERS ||--o{ STUDY_SESSIONS : logs
    USERS ||--o{ PREDICTIONS : receives

    USERS {
        int id PK
        string name
        string email
        string password
        timestamp created_at
    }

    STUDENT_PROFILES {
        int id PK
        int user_id FK
        string branch
        int semester
        string roll_number
        real previous_gpa
        real target_cgpa
        string mode
    }

    SUBJECTS {
        int id PK
        int user_id FK
        string name
        int credits
        string difficulty
        real attendance
        real mid1
        real mid2
        real assignments
        int is_lab
    }

    STUDY_SESSIONS {
        int id PK
        int user_id FK
        string date
        real hours
        string subjects_covered
        string notes
    }

    PREDICTIONS {
        int id PK
        int user_id FK
        real predicted_gpa
        real backlog_probability
        string predicted_marks
        string risk_level
        timestamp created_at
    }
```

---

## Tools and Technologies
* **Backend Core**: Python 3.10+, FastAPI (Asynchronous REST API Gateway), Uvicorn (ASGI web server).
* **Database**: SQLite3 (Local serverless structured SQL store), python-sqlite3.
* **Frontend Core**: HTML5, Vanilla CSS3 (Custom Glassmorphism design tokens, CSS variables, dynamic animations), Modular ES6 JavaScript.
* **Visuals & Iconography**: Chart.js (Dynamic performance trends and analytics plotting), Lucide Icons (Sleek UI glyphs).
* **Security & Auth**: SHA-256 password hashing via Python `hashlib`.
* **Automation (Ignite)**: YAML-based task router, shell scripts, and background python cron-jobs.

---

## Methods and Mathematical Models

### 1. Calibrated Linear Regression (Marks Prediction)
Simulates a multi-variable linear regression model using calibrated weights to predict final external exam marks (out of 75):
$$\text{Score} = \left( W_{\text{att}} \cdot X_{\text{att}} + W_{\text{int}} \cdot X_{\text{int}} + W_{\text{hours}} \cdot X_{\text{hours}} + W_{\text{prev}} \cdot X_{\text{prev}} \right) \cdot F_{\text{diff}} + \text{Bias}$$
* **Weights ($W$)**: Attendance ($25\%$), Internals ($30\%$), Study Hours ($12\%$), Previous CGPA ($8\%$).
* **Calibrators ($F$)**: Scaled difficulty indexes (Hard: $0.75\times$, Medium: $1.0\times$, Easy: $1.2\times$).

### 2. Sigmoid Logistic Regression (Backlog Probability)
Estimates risk coefficients using a Sigmoid logistic function to compute the percentage probability ($P$) of a subject failure:
$$P = \frac{1}{1 + e^{-z}}$$
$$z = -2.0 + \text{Bias}_{\text{diff}} - 1.5 \cdot \left(\frac{\text{Attendance} - 75}{20}\right) - 2.0 \cdot \left(\frac{\text{Predicted Marks} - 40}{15}\right)$$
* High risk thresholds automatically trigger when predicted marks fall below $35$ or attendance drops under $60\%$.

### 3. Study Load Optimization (Study Planner)
Distributes weekly target study hours ($H$) by weighting credit levels ($C$), difficulty metrics ($D$), and predicted risk weights ($R$):
$$W_{\text{subject}} = C \cdot D_{\text{weight}} \cdot R_{\text{risk\_multiplier}}$$
$$\text{Hours Allocated} = H_{\text{weekly}} \cdot \left( \frac{W_{\text{subject}}}{\sum W_{\text{all}}} \right)$$

---

## Key Insights
* **Early Action Risk Signals**: Flags subject vulnerabilities weeks before final exams, letting students save high-risk courses early.
* **Reverse-Engineered Goals**: Rather than estimating scores, the system tells students exactly what marks they must achieve in each midterm/external paper to bridge their CGPA gap.
* **Burnout Preemption**: Recognizes drop-off patterns (e.g. recent study logs dipping below $40\%$ of baseline hours) and prompts the student to take strategic rests or shift to Pomodoro modules.

---

## Dashboard & UI Modules
The user interface is designed around a premium **Glassmorphism design language** that fully supports native dark and light themes:

* **Landing Hub**: Animated hero banner displaying global statistics, key features, and dynamic counters.
* **Main Dashboard Panel**: Shows overall GPA projections, active circular progress gauges for attendance, and real-time subject cards color-coded by risk levels.
* **Visual Charting Widget**: Employs Chart.js graphs mapping study logs, historic vs predicted CGPA gaps, and study hour distribution.
* **Weekly Timetable Grid**: Generated on-demand to display subject study assignments, custom revision blocks, and mental resets.
* **Placement Progress Dashboard**: Lists key DSA topics (Arrays, Linked Lists, Graphs, DP) and quantitative aptitude logs alongside core semesters.

---

## How to Run this Project?

### Prerequisites
* Python 3.10 or higher installed on your computer.
* Node.js (Optional, only needed if you wish to run the local JS test suite).

### Step 1: Clone and Enter Directory
```bash
git clone https://github.com/YOUR_USERNAME/AcademIQ.git
cd AcademIQ
```

### Step 2: Setup Python Virtual Environment
**On Windows:**
```powershell
python -m venv .venv
.venv\Scripts\activate
```
**On macOS/Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### Step 3: Install Core Dependencies
```bash
pip install -r requirements.txt
```

### Step 4: Run the FastAPI Server
```bash
python run.py
```

### Step 5: Explore the Application
Open your web browser and navigate to:
```
http://127.0.0.1:8000
```
*(You can register a new account on the login page to initialize your database profile!).*

---

## Deployment Guide (Firebase & Railway)
This project is architected to be immediately deployable on cloud infrastructures:

### 🌐 Deploying the Frontend (Firebase Hosting)
The client application is completely decoupled and configured for **Firebase**. To host the frontend statically:
1. Install the Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```
2. Authenticate and select your project:
   ```bash
   firebase login
   ```
3. Deploy the frontend code statically:
   ```bash
   firebase deploy --only hosting
   ```
*Your frontend will be live on `https://YOUR_PROJECT_ID.web.app`!*

### ⚙️ Deploying the Backend (Railway / Render / Docker)
The FastAPI server is pre-configured with a root-level `Dockerfile` and is fully ready to run in containerized environments:
1. link your repository to **Railway** (`railway.app`).
2. Add your environmental variables (such as custom database locations or port numbers) in the Railway dashboard.
3. Railway will automatically detect the `Dockerfile`, build your container, and host your backend with SSL enabled!

---

## Results & Conclusion
AcademIQ AI serves as an academic compass. By transitioning from hindsight analysis (analyzing poor marks after receiving them) to foresight prediction (foreseeing GPA levels during week 3 of the semester), students can balance their study plans, avoid backlogs, study with healthy schedules, and build parallel career tracks.

---

## Future Work
* **True ML Integration**: Replace simulated formulas with Scikit-Learn or TensorFlow regression models trained on anonymized university-wide historical datasets.
* **API Integrations**: Connect directly to academic APIs (like Canvas LMS, Moodle, or student portals) to sync grades and attendance live.
* **Mobile Companion App**: Implement a React Native wrapper to allow students to log study sessions and check their risk levels directly from their phones.

---

## Author & Contact
* **Developer**: Desineedi Bharat Charam
* **GitHub**: [github.com/bhara](https://github.com/bhara) *(Replace with your username!)*
* **Academic Institution**: B.Tech Program

---

## License
This project is licensed under the **MIT License** - see below for details:

```
MIT License

Copyright (c) 2026 Bhara

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
