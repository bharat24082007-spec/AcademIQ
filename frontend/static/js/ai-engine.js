/**
 * AcademiQ AI — Ported AI Engine (JavaScript)
 * Calibrated mathematical formulas for academic prediction.
 */

const AIEngine = {
    // ─── Linear Regression: Predict Marks ─────────────────────────────────────────
    predictMarks: (attendance, internalMarks, studyHours, difficulty, prevGpa) => {
        const diffMap = { easy: 1.2, medium: 1.0, hard: 0.75 };
        const diffFactor = diffMap[difficulty.toLowerCase()] || 1.0;

        const attNorm = Math.min(attendance / 100, 1.0);
        const intNorm = Math.min(internalMarks / 30, 1.0);
        const hrsNorm = Math.min(studyHours / 8, 1.0);
        const gpaNorm = Math.min(prevGpa / 10, 1.0);

        let score = (
            attNorm * 25 +
            intNorm * 30 +
            hrsNorm * 12 +
            gpaNorm * 8
        ) * diffFactor;

        score += 2.0;

        const predicted = Math.max(0, Math.min(75, Math.round(score * 10) / 10));

        const internalPredicted = Math.round(
            (intNorm * 0.6 + attNorm * 0.25 + hrsNorm * 0.15) * 30 * 10
        ) / 10;

        const passThreshold = 40;
        const minExt = Math.max(0, passThreshold - internalPredicted);
        const requiredExternal = Math.min(75, Math.round((minExt + 5) * 10) / 10);

        return {
            predicted_marks: predicted,
            predicted_internal: Math.min(30, internalPredicted),
            required_external: requiredExternal,
            total_predicted: Math.min(105, Math.round((predicted + internalPredicted) * 10) / 10)
        };
    },

    // ─── GPA Calculation ───────────────────────────────────────────────────────────
    calculateGpa: (marksList) => {
        if (!marksList || !marksList.length) return 0.0;

        let totalCredits = 0;
        let weightedSum = 0.0;

        marksList.forEach(subject => {
            const marks = subject.marks || 0;
            const credits = subject.credits || 3;
            const gradePoint = AIEngine.marksToGradePoint(marks);
            weightedSum += gradePoint * credits;
            totalCredits += credits;
        });

        if (totalCredits === 0) return 0.0;
        return Math.round((weightedSum / totalCredits) * 100) / 100;
    },

    marksToGradePoint: (marks) => {
        if (marks >= 90) return 10.0;
        if (marks >= 80) return 9.0;
        if (marks >= 70) return 8.0;
        if (marks >= 60) return 7.0;
        if (marks >= 50) return 6.0;
        if (marks >= 40) return 5.0;
        return 0.0;
    },

    // ─── Logistic Regression: Backlog Probability ─────────────────────────────────
    backlogProbability: (attendance, predictedMarks, difficulty) => {
        const diffMap = { easy: -1.0, medium: 0.0, hard: 1.5 };
        const diffBias = diffMap[difficulty.toLowerCase()] || 0.0;

        const attFactor = (attendance - 75) / 20;
        const marksFactor = (predictedMarks - 40) / 15;

        const z = -2.0 + diffBias - (attFactor * 1.5) - (marksFactor * 2.0);
        const prob = 1 / (1 + Math.exp(-z));

        return Math.round(prob * 100 * 10) / 10;
    },

    // ─── Risk Classification ────────────────────────────────────────────────────────
    classifyRisk: (attendance, predictedMarks, backlogProb) => {
        if (predictedMarks < 35 || attendance < 60 || backlogProb > 65) return "high";
        if (predictedMarks < 50 || attendance < 75 || backlogProb > 35) return "medium";
        return "low";
    },

    // ─── Study Plan Generator ──────────────────────────────────────────────────────
    generateStudyPlan: (subjects, weeklyHours = 42, examMode = false) => {
        if (!subjects || !subjects.length) return {};

        const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
        const difficultyWeights = { easy: 0.7, medium: 1.0, hard: 1.5 };

        let totalWeight = 0;
        subjects.forEach(s => {
            let w = (s.credits || 3) * (difficultyWeights[s.difficulty || "medium"] || 1.0);
            if ((s.attendance || 75) < 70) w *= 1.3;
            if ((s.predicted_marks || 60) < 45) w *= 1.4;
            s._weight = w;
            totalWeight += w;
        });

        const plan = {};
        const subjectHours = {};
        subjects.forEach(s => {
            const hours = Math.round((s._weight / totalWeight) * weeklyHours * 10) / 10;
            subjectHours[s.name] = hours;
        });

        days.forEach((day, i) => {
            const daySubjects = [];
            if (i < 6) {
                subjects.forEach(s => {
                    const daily = Math.round((subjectHours[s.name] / 6) * 10) / 10;
                    if (daily > 0.3) {
                        let task = !s.is_lab ? "📝 Theory + Practice" : "🔬 Lab Practice";
                        if (examMode) task = "📋 Revision + Mock Test";
                        daySubjects.push({
                            subject: s.name,
                            hours: daily,
                            task: task,
                            difficulty: s.difficulty || "medium"
                        });
                    }
                });
            } else {
                daySubjects.push({ subject: "Weekly Revision", hours: 3.0, task: "📊 Review weak areas + Self-test", difficulty: "medium" });
                daySubjects.push({ subject: "Rest & Planning", hours: 1.0, task: "🧘 Mental reset + Next week planning", difficulty: "easy" });
            }
            plan[day] = daySubjects;
        });

        return {
            weekly_plan: plan,
            subject_hours: subjectHours,
            total_hours: weeklyHours
        };
    },

    // ─── Placement Plan Generator ──────────────────────────────────────────────────
    generatePlacementPlan: (dsaProgress, aptProgress, subjects) => {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const plan = { days: {} };
        const dsaTopics = ["Arrays & Strings", "Linked Lists / Trees", "Dynamic Programming", "Graphs & Greedy", "Recursion", "System Design"];
        const aptTopics = ["Quant Aptitude", "Logical Reasoning", "Verbal Ability", "Data Interpretation", "Puzzles", "Mock Interviews"];

        const nextDsa = dsaTopics[dsaProgress.findIndex(x => !x)] || "Advanced DSA Revision";
        const nextApt = aptTopics[aptProgress.findIndex(x => !x)] || "Aptitude Mock Tests";

        let subIndex = 0;

        days.forEach((day, index) => {
            const dailyTasks = [];

            if (index < 5) { // Weekdays
                dailyTasks.push("💻 2h " + nextDsa);
                if (subjects && subjects.length > 0) {
                    dailyTasks.push("📚 2h " + subjects[subIndex % subjects.length].name);
                    subIndex++;
                }
                if (index % 2 === 0) {
                    dailyTasks.push("🧠 1h " + nextApt);
                } else {
                    dailyTasks.push("🛠️ 1h Project Work");
                }
            } else if (index === 5) { // Saturday
                dailyTasks.push("🚀 3h Coding assessment / Mock Test");
                dailyTasks.push("📝 2h Academic Week Revision");
            } else { // Sunday
                dailyTasks.push("🧘 Rest Day / Catch up");
                dailyTasks.push("📋 Resume building & Reviews");
            }

            plan.days[day] = dailyTasks;
        });

        return plan;
    },

    // ─── Target CGPA Planner ───────────────────────────────────────────────────────
    targetCgpaPlanner: (currentCgpa, targetCgpa, subjects, semestersRemaining = 4) => {
        const gap = targetCgpa - currentCgpa;
        const requiredGpaBoost = gap / Math.max(semestersRemaining, 1);

        const results = [];
        subjects.forEach(s => {
            const currentMarks = s.predicted_marks || 50;
            const targetGp = Math.min(10, currentCgpa + requiredGpaBoost + 0.5);
            const requiredMarks = AIEngine.gradePointToMinMarks(targetGp);

            const gapMarks = Math.max(0, requiredMarks - currentMarks);
            const requiredHours = Math.round(gapMarks * 0.4 * 10) / 10;

            results.push({
                subject: s.name,
                current_predicted: currentMarks,
                required_marks: requiredMarks,
                gap: Math.round(gapMarks * 10) / 10,
                extra_hours_needed: requiredHours
            });
        });

        const totalExtraHours = results.reduce((acc, r) => acc + r.extra_hours_needed, 0);
        return {
            target_cgpa: targetCgpa,
            current_cgpa: currentCgpa,
            gap: Math.round(gap * 100) / 100,
            subject_targets: results,
            total_extra_weekly_hours: Math.round((totalExtraHours / 4) * 10) / 10,
            achievable: gap <= 2.0 && semestersRemaining >= 1
        };
    },

    gradePointToMinMarks: (gp) => {
        const mapping = [[10, 90], [9, 80], [8, 70], [7, 60], [6, 50], [5, 40], [0, 0]];
        for (const [point, marks] of mapping) {
            if (gp >= point) return parseFloat(marks);
        }
        return 40.0;
    },

    detectBurnout: (studyLog) => {
        if (!studyLog || studyLog.length < 3) {
            return {
                risk: "insufficient_data",
                message: `Logged ${studyLog ? studyLog.length : 0}/3 sessions for analysis.`,
                suggestion: "Add more study sessions to see your burnout risk."
            };
        }

        const sortedLog = [...studyLog].sort((a, b) => new Date(a.date) - new Date(b.date));
        const hoursList = sortedLog.map(s => Number(s.hours) || 0);
        const totalEntries = hoursList.length;

        // Calculate "Recent" vs "Baseline"
        // For small datasets (3-5), recent is last 1. For others, last 3.
        const recentCount = totalEntries <= 5 ? 1 : 3;
        const baselineCount = totalEntries - recentCount;

        const baselineAvg = hoursList.slice(0, baselineCount).reduce((a, b) => a + b, 0) / baselineCount;
        const recentAvg = hoursList.slice(-recentCount).reduce((a, b) => a + b, 0) / recentCount;
        const peak = Math.max(...hoursList);

        let risk, message, suggestion;

        if (recentAvg < baselineAvg * 0.4 && baselineAvg > 2) {
            risk = "high";
            message = "⚠️ Significant drop in study hours detected!";
            suggestion = "Take a 30-minute break and revise a lighter topic. Consider shorter, focused study sprints.";
        } else if (peak > 10 && recentAvg > 8) {
            risk = "over_study";
            message = "🔥 Over-study pattern detected!";
            suggestion = "You're pushing too hard. Rest is part of learning. Take a full break today.";
        } else if (recentAvg < baselineAvg * 0.7 && baselineAvg > 2) {
            risk = "medium";
            message = "📉 Study hours declining over recent days.";
            suggestion = "Try the Pomodoro technique: 25 mins study → 5 mins break. Start with your strongest subject.";
        } else {
            risk = "low";
            message = "✅ Study pattern looks healthy!";
            suggestion = "Keep up the momentum! Review your weakest subject this weekend.";
        }

        return {
            risk: risk,
            message: message,
            suggestion: suggestion,
            baseline_avg: Math.round(baselineAvg * 10) / 10,
            recent_avg: Math.round(recentAvg * 10) / 10,
            peak_hours: peak
        };
    }


};
