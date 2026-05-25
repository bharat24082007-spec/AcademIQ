// ─── planning.js — CGPA Planner, Adaptive Engine, Placement Mode, Burnout ────

'use strict';

// ─── PAGE HTML: CGPA Planner ──────────────────────────────────────────────────
window.pageCgpa = function () {
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');
  return `
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
    <div class="card">
      <div class="section-title" style="margin-bottom:1.25rem;">🎯 Set Your CGPA Target</div>
      <div style="display:flex;flex-direction:column;gap:1rem;">
        <div class="form-group"><label class="form-label">Current CGPA</label><input class="form-input" type="number" id="curCgpa" step="0.01" value="${profile.previous_gpa || 7}" min="0" max="10"></div>
        <div class="form-group"><label class="form-label">Target CGPA</label><input class="form-input" type="number" id="tgtCgpa" step="0.01" value="${profile.target_cgpa || 8.5}" min="0" max="10"></div>
        <div class="form-group"><label class="form-label">Semesters Remaining</label><input class="form-input" type="number" id="semsLeft" value="${8 - (profile.semester || 4)}" min="1" max="8"></div>
        <button class="btn btn-teal" onclick="runCgpaPlan()">
          <i data-lucide="target" style="width:16px;height:16px;"></i> Calculate Plan
        </button>
      </div>
    </div>
    <div id="cgpaSummary" class="card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:240px;">
      <div style="font-size:3rem;">🎯</div>
      <div class="text-muted text-sm text-center" style="margin-top:0.75rem;">Enter your target and click Calculate</div>
    </div>
  </div>
  <div id="cgpaTable"></div>`;
};

window.initCgpa = function () { lucide.createIcons(); };

window.runCgpaPlan = async function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  if (!subs.length) { toast('Add subjects in Profile first.', 'error'); return; }
  const cur = +document.getElementById('curCgpa').value;
  const tgt = +document.getElementById('tgtCgpa').value;
  const sems = +document.getElementById('semsLeft').value;

  document.getElementById('cgpaSummary').innerHTML = '<div class="spinner spinner-teal"></div>';

  try {
    const d = AIEngine.targetCgpaPlanner(cur, tgt, subs, sems);
    const achievable = d.achievable;
    const gapColor = d.gap > 2 ? '#ef4444' : d.gap > 1 ? '#f59e0b' : '#0d9488';

    document.getElementById('cgpaSummary').innerHTML = `
      <div class="section-title" style="align-self:flex-start;margin-bottom:1rem;">📊 CGPA Plan Summary</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;width:100%;">
        <div class="stat-card"><div class="stat-label">Current CGPA</div><div class="stat-value">${cur}</div></div>
        <div class="stat-card"><div class="stat-label">Target CGPA</div><div class="stat-value text-teal">${tgt}</div></div>
        <div class="stat-card"><div class="stat-label">CGPA Gap</div><div class="stat-value" style="color:${gapColor};">+${d.gap}</div></div>
        <div class="stat-card"><div class="stat-label">Extra Hours/Week</div><div class="stat-value">${d.total_extra_weekly_hours}h</div></div>
      </div>
      <div style="margin-top:1rem;padding:0.75rem 1rem;background:${achievable ? '#dcfce7' : '#fee2e2'};border-radius:var(--radius-md);width:100%;text-align:center;font-weight:600;font-size:0.9rem;color:${achievable ? '#15803d' : '#dc2626'};">
        ${achievable ? '✅ Target is achievable!' : '⚠️ Target requires significant effort'}
      </div>`;

    document.getElementById('cgpaTable').innerHTML = `
      <div class="card"><div class="section-title" style="margin-bottom:1rem;">📋 Subject-wise Targets</div>
      <div style="overflow-x:auto;"><table class="data-table">
        <thead><tr><th>Subject</th><th>Current Predicted</th><th>Required Marks</th><th>Gap</th><th>Extra Study</th></tr></thead>
        <tbody>${d.subject_targets.map(s => `<tr>
          <td><strong>${s.subject}</strong></td>
          <td>${s.current_predicted}</td>
          <td><strong style="color:var(--teal);">${s.required_marks}</strong></td>
          <td><span class="badge ${s.gap > 20 ? 'badge-red' : s.gap > 10 ? 'badge-orange' : 'badge-green'}">+${s.gap}</span></td>
          <td>${s.extra_hours_needed}h/week</td>
        </tr>`).join('')}</tbody>
      </table></div></div>`;
    lucide.createIcons();
  } catch (e) {
    console.error("CGPA error:", e);
    toast('Error planning CGPA', 'error');
  }
};

// ─── PAGE HTML: Adaptive Engine ───────────────────────────────────────────────
window.pageAdaptive = function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  if (!subs.length) return `<div class="card"><p class="text-muted">Add subjects in Profile.</p></div>`;

  const items = subs.map(s => {
    let risk = 'low';
    if (s.attendance < 75 || (s.mid1 + s.mid2) / 2 < 15) risk = 'high';
    return { subject: s.name, priority: risk, action: risk === 'high' ? '⬆️ Increase effort' : '✅ On track' };
  });

  return `
  <div class="card" style="margin-bottom:1.5rem;">
    <div class="section-title">⚙️ Adaptive Recommendations</div>
    <div style="display:flex;flex-direction:column;gap:0.75rem;margin-top:1rem;">
      ${items.map(r => `
        <div class="card card-flat" style="border-left:4px solid ${r.priority === 'high' ? '#ef4444' : '#22c55e'};">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${r.subject}</strong> <span class="badge ${r.priority === 'high' ? 'badge-red' : 'badge-green'}">${r.action}</span>
          </div>
        </div>`).join('')}
    </div>
  </div>`;
};

window.initAdaptive = function () { lucide.createIcons(); };

// ─── PAGE HTML: Placement Mode ────────────────────────────────────────────────
window.pagePlacement = function () {
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');
  const isPlacement = profile.mode === 'placement';

  const dsaTopics = ["Arrays & Strings", "Linked Lists / Trees", "Dynamic Programming", "Graphs & Greedy", "Recursion", "System Design"];
  const aptTopics = ["Quant Aptitude", "Logical Reasoning", "Verbal Ability", "Data Interpretation", "Puzzles", "Mock Interviews"];

  const getChecked = (prefix, i) => !!localStorage.getItem(prefix + i) ? 'checked' : '';

  let topicsHtml = '';
  if (isPlacement) {
    topicsHtml = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
        <div class="card">
          <div class="section-title" style="margin-bottom:1rem;">💻 Completed DSA Topics</div>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${dsaTopics.map((t, i) => `
              <label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer;">
                <input type="checkbox" onchange="toggleTopic('dsa', ${i}, this.checked)" ${getChecked('dsa', i)}>
                <span>${t}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="section-title" style="margin-bottom:1rem;">🧠 Completed Aptitude Topics</div>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${aptTopics.map((t, i) => `
              <label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer;">
                <input type="checkbox" onchange="toggleTopic('apt', ${i}, this.checked)" ${getChecked('apt', i)}>
                <span>${t}</span>
              </label>
            `).join('')}
          </div>
        </div>
      </div>
      <button class="btn btn-teal w-full" style="margin-bottom:1.5rem;" onclick="refreshPlacementPlan()">
        <i data-lucide="zap" style="width:16px;height:16px;"></i> Generate Timetable
      </button>
      <div id="placementTimetable" style="display:grid;grid-template-columns:repeat(7,1fr);gap:0.5rem;text-align:center;"></div>
    `;
  }

  return `
  <div class="card" style="margin-bottom:1.5rem;">
    <div class="section-title" style="margin-bottom:1rem;">💼 Study Mode</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;">
      ${['semester', 'placement', 'balanced'].map(m => `
        <div class="mode-card ${profile.mode === m ? 'selected' : ''}" onclick="setPlacementMode('${m}')" style="text-align:center;padding:1rem;cursor:pointer;border:1px solid var(--card-border);border-radius:var(--radius-md);">
          <div style="font-size:1.5rem;">${m === 'placement' ? '💼' : m === 'balanced' ? '⚖️' : '📚'}</div>
          <div style="font-weight:700;margin-top:0.5rem;">${m.toUpperCase()}</div>
        </div>`).join('')}
    </div>
  </div>
  ${topicsHtml}`;
};

window.initPlacement = function () { lucide.createIcons(); if (JSON.parse(localStorage.getItem('profile') || '{}').mode === 'placement') refreshPlacementPlan(); };

window.toggleTopic = function (prefix, i, checked) {
  if (checked) {
    localStorage.setItem(prefix + i, 'true');
  } else {
    localStorage.removeItem(prefix + i);
  }
};

window.refreshPlacementPlan = async function () {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  const dsa = [0, 1, 2, 3, 4, 5].map(i => !!localStorage.getItem('dsa' + i));
  const apt = [0, 1, 2, 3, 4, 5].map(i => !!localStorage.getItem('apt' + i));
  try {
    const data = AIEngine.generatePlacementPlan(dsa, apt, subs);
    const el = document.getElementById('placementTimetable');
    if (!el) return;
    el.innerHTML = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `
      <div style="background:var(--bg);padding:0.5rem;border-radius:var(--radius-md);border:1px solid var(--card-border);">
        <div style="font-weight:700;color:var(--teal);">${d}</div>
        ${(data.days[d] || []).map(t => `<div style="font-size:0.7rem;margin-top:0.25rem;">${t}</div>`).join('')}
      </div>`).join('');
    lucide.createIcons();
  } catch (e) {
    console.error(e);
    toast('Error generating placement plan', 'error');
  }
};

window.setPlacementMode = async function (mode) {
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');
  profile.mode = mode;
  await db.collection('student_profiles').doc(user.id).update({ mode: mode });
  localStorage.setItem('profile', JSON.stringify(profile));
  nav('placement');
};

// ─── PAGE HTML: Burnout Detector ──────────────────────────────────────────────
window.pageBurnout = function () {
  return `
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
    <div class="card">
      <div class="section-title">📓 Log Session</div>
      <div style="display:flex;flex-direction:column;gap:1.25rem;margin-top:1.25rem;">
        <div class="form-group">
          <label class="form-label">Session Date</label>
          <input class="form-input" type="date" id="sessDate" value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group">
          <label class="form-label">Study Hours</label>
          <input class="form-input" type="number" id="sessHrs" value="4" min="1" max="16" placeholder="e.g. 4">
        </div>
        <div class="form-group">
          <label class="form-label">Subjects Covered</label>
          <input class="form-input" id="sessSubs" placeholder="e.g. OS, Math, DBMS">
        </div>
        <button class="btn btn-teal w-full" onclick="logSession()">
          <i data-lucide="plus-circle" style="width:16px;height:16px;"></i> Log Session
        </button>
      </div>
    </div>
    <div class="card" id="burnoutResult" style="display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;min-height:200px;">
      <div class="text-muted">Log 3 sessions to unlock AI analysis.</div>
    </div>

  </div>
  <div id="sessTable"></div>`;
};

window.initBurnout = function () { lucide.createIcons(); renderSessionLog(); };

window.logSession = async function () {
  const payload = {
    user_id: user.id,
    date: document.getElementById('sessDate').value,
    hours: +document.getElementById('sessHrs').value,
    subjects: document.getElementById('sessSubs').value,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };
  try {
    await db.collection('study_sessions').add(payload);
    toast('Session logged!', 'success');
    renderSessionLog();
  } catch (e) { console.error(e); }
};

async function renderSessionLog() {
  try {
    // Fetching without orderBy to avoid missing index errors. We'll sort in the browser.
    const snap = await db.collection('study_sessions').where('user_id', '==', user.id).limit(20).get();
    let sessions = snap.docs.map(d => d.data());

    // Sort client-side by date descending
    sessions.sort((a, b) => b.date.localeCompare(a.date));

    if (sessions.length >= 3) {
      const bd = AIEngine.detectBurnout(sessions.map(s => ({ date: s.date, hours: s.hours })));
      const colors = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444', over_study: '#a855f7' };
      const color = colors[bd.risk] || '#64748b';

      document.getElementById('burnoutResult').innerHTML = `
        <div class="section-title" style="margin-bottom:1rem;align-self:flex-start;">🧠 Burnout Analysis</div>
        <div style="font-size:2.5rem;margin-bottom:0.5rem;">${bd.risk === 'low' ? '✅' : bd.risk === 'over_study' ? '🔥' : '⚠️'}</div>
        <div style="color:${color};font-weight:700;font-size:1.1rem;margin-bottom:0.5rem;">${bd.message}</div>
        <div class="text-sm text-muted" style="max-width:280px;margin:0 auto;">${bd.suggestion}</div>
        <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid var(--card-border);width:100%;display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
           <div class="text-xs text-muted">Weekly Avg: <strong>${bd.weekly_average}h</strong></div>
           <div class="text-xs text-muted">Recent Avg: <strong>${bd.recent_avg}h</strong></div>
        </div>`;
    } else {
      document.getElementById('burnoutResult').innerHTML = `
        <div style="font-size:3rem;margin-bottom:1rem;">📓</div>
        <div class="text-muted">Logged ${sessions.length}/3 sessions...</div>
        <div class="text-xs text-muted" style="margin-top:0.5rem;">Keep logging your daily study hours to unlock AI-powered burnout detection.</div>`;
    }


    document.getElementById('sessTable').innerHTML = `
      <div class="card" style="margin-top:1.5rem;">
        <div class="section-title">Recent Sessions</div>
        <table class="data-table" style="margin-top:1rem;">
          <thead><tr><th>Date</th><th>Hours</th><th>Subjects</th></tr></thead>
          <tbody>${sessions.map(s => `<tr><td>${s.date}</td><td>${s.hours}h</td><td>${s.subjects || '—'}</td></tr>`).join('')}</tbody>
        </table>
      </div>`;
    lucide.createIcons();
  } catch (e) {
    console.error("Session log error:", e);
    document.getElementById('sessTable').innerHTML = 'Error loading sessions.';
  }
}
