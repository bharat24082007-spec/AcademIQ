// ─── prediction.js — Marks Analyzer, AI Prediction, Risk Detection pages ────

'use strict';

// ─── PAGE HTML: Study Planner ─────────────────────────────────────────────────
window.pagePlanner = function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  return `
  <div class="card" style="margin-bottom:1.5rem;">
    <div class="section-header">
      <div><div class="section-title">📅 Smart Study Planner</div><div class="section-subtitle">AI-generated weekly schedule based on your subjects and difficulty</div></div>
    </div>
    <div style="grid-template-columns:1fr 1fr 1fr;display:grid;gap:1rem;margin-bottom:1.5rem;">
      <div class="form-group"><label class="form-label">Weekly Hours Available</label><input class="form-input" type="number" id="planHours" value="42" min="10" max="84"></div>
      <div class="form-group"><label class="form-label">Exam Mode</label>
        <select class="form-input form-select" id="planExam"><option value="false">Normal Prep</option><option value="true">Exam Mode 🔥</option></select>
      </div>
      <div class="form-group" style="justify-content:flex-end;align-items:flex-end;display:flex;">
        <button class="btn btn-teal w-full" onclick="generatePlan()">
          <i data-lucide="zap" style="width:16px;height:16px;"></i> Generate Plan
        </button>
      </div>
    </div>
    ${subs.length === 0 ? '<div class="chart-placeholder"><p>Add subjects in Profile first.</p></div>' : ''}
  </div>
  <div id="plannerOutput"></div>`;
};

window.initPlanner = function () { lucide.createIcons(); };

window.generatePlan = async function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  if (!subs.length) { toast('Add subjects in Profile first.', 'error'); return; }
  const hours = +document.getElementById('planHours').value;
  const examMode = document.getElementById('planExam').value === 'true';

  const out = document.getElementById('plannerOutput');
  out.innerHTML = '<div class="card"><div style="display:flex;align-items:center;gap:1rem;"><div class="spinner spinner-teal"></div><span>Generating your personalized study plan...</span></div></div>';

  try {
    const data = AIEngine.generateStudyPlan(subs, hours, examMode);
    renderPlan(data);
  } catch (e) {
    console.error("Error generating plan:", e);
    toast('Error generating plan', 'error');
    out.innerHTML = '';
  }
};

function renderPlan(data) {
  const days = data.weekly_plan;
  const hourMap = data.subject_hours || {};
  const ttHtml = Object.entries(days).map(([day, items]) => `
    <div class="timetable-day">
      <div class="timetable-header ${day === 'Sunday' ? 'sunday' : ''}">${day.slice(0, 3)}</div>
      ${items.map(item => `
        <div class="timetable-item">
          <div class="timetable-subject">${item.subject}</div>
          <div class="timetable-hours">${item.hours}h</div>
          <div class="timetable-task">${item.task}</div>
        </div>`).join('')}
    </div>`).join('');

  document.getElementById('plannerOutput').innerHTML = `
    <div style="display:grid;grid-template-columns:3fr 1fr;gap:1.5rem;">
      <div class="card">
        <div class="section-title" style="margin-bottom:1.25rem;">📅 Weekly Timetable</div>
        <div class="timetable">${ttHtml}</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-bottom:1.25rem;">⏱ Hours Allocation</div>
        ${Object.entries(hourMap).map(([sub, hrs]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.6rem;">
            <span class="text-sm font-medium">${sub}</span>
            <span class="badge badge-teal">${hrs}h/week</span>
          </div>`).join('')}
        <div style="margin-top:1rem;padding-top:1rem;border-top:1px solid var(--card-border);">
          <div class="text-sm text-muted">Total Weekly</div>
          <div class="stat-value text-teal">${data.total_hours}h</div>
        </div>
      </div>
    </div>`;
  lucide.createIcons();
}

// ─── PAGE HTML: AI Prediction ─────────────────────────────────────────────────
window.pagePrediction = function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');
  return `
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
    <div class="card">
      <div class="section-title" style="margin-bottom:1.25rem;">🔮 AI Prediction Inputs</div>
      <div style="display:flex;flex-direction:column;gap:1rem;">
        <div class="form-group"><label class="form-label">Avg Study Hours / Week</label><input class="form-input" type="number" id="predHrs" value="6" min="1" max="16"></div>
        <div class="form-group"><label class="form-label">Previous CGPA</label><input class="form-input" type="number" id="predGpa" step="0.01" value="${profile.previous_gpa || 7}" min="0" max="10"></div>
        <div class="form-group"><label class="form-label">Default Difficulty Override</label>
          <select class="form-input form-select" id="predDiff">
            <option value="use_subject">Use subject settings</option>
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
        </div>
        <button class="btn btn-teal" onclick="runBulkPrediction()">
          <i data-lucide="cpu" style="width:16px;height:16px;"></i> Run AI Prediction
        </button>
        ${subs.length === 0 ? '<p class="text-sm text-muted">⚠️ Add subjects in Profile first.</p>' : `<p class="text-sm text-muted">Will predict for <strong>${subs.length} subjects</strong></p>`}
      </div>
    </div>
    <div id="predSummary" class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:250px;">
      <div style="font-size:3rem;margin-bottom:0.5rem;">🤖</div>
      <div class="text-muted text-sm text-center">Click "Run AI Prediction" to see your<br>predicted semester GPA and performance</div>
    </div>
  </div>
  <div id="predResults"></div>
  <div id="predChart" style="margin-top:1.5rem;"></div>`;
};

window.initPrediction = function () { lucide.createIcons(); };

window.runBulkPrediction = async function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  if (!subs.length) { toast('Add subjects first', 'error'); return; }
  const hrs = +document.getElementById('predHrs').value;
  const gpa = +document.getElementById('predGpa').value;
  const diffOverride = document.getElementById('predDiff').value;

  document.getElementById('predSummary').innerHTML = '<div class="spinner spinner-teal"></div>';

  try {
    const results = subs.map(s => {
      const diff = diffOverride === 'use_subject' ? s.difficulty : diffOverride;
      const internalMarks = ((s.mid1 || 0) + (s.mid2 || 0)) / 2;
      const pred = AIEngine.predictMarks(s.attendance, internalMarks, hrs / subs.length, diff, gpa);
      const backlogProb = AIEngine.backlogProbability(s.attendance, pred.predicted_marks, diff);
      const risk = AIEngine.classifyRisk(s.attendance, pred.predicted_marks, backlogProb);
      return { subject: s.name, attendance: s.attendance, ...pred, backlog_probability: backlogProb, risk_level: risk };
    });

    const predictedGpa = AIEngine.calculateGpa(results.map(r => ({ marks: r.total_predicted, credits: 3 })));
    const highRiskCount = results.filter(r => r.risk_level === 'high').length;
    let overallRisk = highRiskCount > 0 ? 'high' : results.some(r => r.risk_level === 'medium') ? 'medium' : 'low';

    const gpaColor = predictedGpa >= 7.5 ? 'var(--teal)' : predictedGpa >= 6 ? '#f59e0b' : '#ef4444';
    document.getElementById('predSummary').innerHTML = `
      <div class="section-title" style="margin-bottom:1rem;align-self:flex-start;">📊 Semester Forecast</div>
      <div style="font-size:4rem;font-weight:900;color:${gpaColor};">${predictedGpa}</div>
      <div class="text-muted text-sm">Predicted GPA (10-scale)</div>
      <div style="margin-top:1rem;display:flex;gap:1rem;flex-wrap:wrap;justify-content:center;">
        <div class="badge badge-red">${highRiskCount} High Risk</div>
        ${riskBadge(overallRisk)}
      </div>`;

    document.getElementById('predResults').innerHTML = `
      <div class="card"><div class="section-title" style="margin-bottom:1rem;">📋 Subject-wise Predictions</div>
      <div style="overflow-x:auto;"><table class="data-table">
        <thead><tr><th>Subject</th><th>Attendance</th><th>Internal</th><th>External</th><th>Total</th><th>Backlog%</th><th>Risk</th></tr></thead>
        <tbody>${results.map(s => `<tr>
          <td><strong>${s.subject}</strong></td>
          <td>${s.attendance}%</td>
          <td>${s.predicted_internal}</td>
          <td>${s.predicted_marks}/75</td>
          <td>${s.total_predicted}/105</td>
          <td>${s.backlog_probability}%</td>
          <td>${riskBadge(s.risk_level)}</td>
        </tr>`).join('')}</tbody>
      </table></div></div>`;

    const ctx = document.createElement('canvas');
    document.getElementById('predChart').innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'card'; wrap.style.marginBottom = '1.5rem';
    wrap.innerHTML = '<div class="section-title" style="margin-bottom:1rem;">📈 Predicted External Marks</div>';
    wrap.appendChild(ctx);
    document.getElementById('predChart').appendChild(wrap);
    chartInstances['pred'] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: results.map(s => s.subject.length > 12 ? s.subject.slice(0, 12) + '…' : s.subject),
        datasets: [
          { label: 'Predicted Marks', data: results.map(s => s.predicted_marks), backgroundColor: '#0d9488', borderRadius: 8 },
          { label: 'Pass Mark (26)', data: results.map(() => 26), type: 'line', borderColor: '#ef4444', borderDash: [6, 4], pointRadius: 0, borderWidth: 2, fill: false }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: 'top' } }, scales: { y: { max: 75, beginAtZero: true } } }
    });
    lucide.createIcons();
  } catch (e) {
    console.error("Prediction error:", e);
    toast('Error running prediction', 'error');
  }
};

// ─── PAGE HTML: Risk Detection ────────────────────────────────────────────────
window.pageRisk = function () {
  return `
  <div class="card" style="margin-bottom:1.5rem;">
    <div class="section-header">
      <div><div class="section-title">🚨 Subject Risk Detection</div><div class="section-subtitle">AI analyzes each subject and flags high-risk areas</div></div>
      <button class="btn btn-teal btn-sm" onclick="runRiskScan()">
        <i data-lucide="scan" style="width:15px;height:15px;"></i> Scan Now
      </button>
    </div>
    <div id="riskContent"><div class="chart-placeholder"><p>Click "Scan Now" to analyze all subjects for risk.</p></div></div>
  </div>`;
};

window.initRisk = function () { lucide.createIcons(); runRiskScan(); };

window.runRiskScan = async function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  if (!subs.length) return;
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');

  try {
    const results = subs.map(s => {
      const pred = AIEngine.predictMarks(s.attendance, (s.mid1 + s.mid2) / 2, 6 / subs.length, s.difficulty, profile.previous_gpa || 7);
      const bp = AIEngine.backlogProbability(s.attendance, pred.predicted_marks, s.difficulty);
      return { ...s, subject: s.name, backlog_probability: bp, risk_level: AIEngine.classifyRisk(s.attendance, pred.predicted_marks, bp), ...pred };
    });

    const sorted = [...results].sort((a, b) => b.backlog_probability - a.backlog_probability);
    document.getElementById('riskContent').innerHTML = `
      <div class="grid-3" style="margin-bottom:1.5rem;">
        <div class="stat-card"><div class="stat-label">🔴 High Risk</div><div class="stat-value" style="color:#ef4444;">${sorted.filter(s => s.risk_level === 'high').length}</div></div>
        <div class="stat-card"><div class="stat-label">🟠 Medium Risk</div><div class="stat-value" style="color:#f59e0b;">${sorted.filter(s => s.risk_level === 'medium').length}</div></div>
        <div class="stat-card"><div class="stat-label">🟢 Low Risk</div><div class="stat-value" style="color:#22c55e;">${sorted.filter(s => s.risk_level === 'low').length}</div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.85rem;">
        ${sorted.map(s => {
      const borderColor = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' }[s.risk_level];
      return `
          <div class="card card-flat" style="border-left:4px solid ${borderColor};">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
              <div><div style="font-weight:700;font-size:1rem;">${s.subject}</div><div class="text-sm text-muted">Attendance: ${s.attendance}%</div></div>
              <div style="display:flex;gap:1rem;align-items:center;">
                <div style="text-align:center;"><div class="text-xs text-muted">Backlog Risk</div><div style="font-size:1.5rem;font-weight:800;color:${borderColor};">${s.backlog_probability}%</div></div>
                ${riskBadge(s.risk_level)}
              </div>
            </div>
          </div>`;
    }).join('')}
      </div>`;
    lucide.createIcons();
  } catch (e) { console.error(e); }
};
