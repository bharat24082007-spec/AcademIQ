// ─── dashboard.js — Core Router, Auth, Overview & Profile Pages ───────────────

'use strict';

// ─── UTILS: Toast ─────────────────────────────────────────────────────────────
window.toast = function (msg, type = 'info') {
  const tc = document.getElementById('toastContainer');
  if (!tc) {
    console.warn("Toast container not found");
    return;
  }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span> ${msg}`;
  tc.appendChild(t);
  setTimeout(() => { try { t.remove(); } catch (e) { } }, 4000);
};

// ─── Initialize Firebase ──────────────────────────────────────────────────────
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

// ─── Auth Guard & Init ────────────────────────────────────────────────────────
let user = JSON.parse(localStorage.getItem('user') || 'null');

auth.onAuthStateChanged(async (u) => {
  if (!u) {
    window.location.href = '/login';
  } else {
    if (!user) {
      try {
        const doc = await db.collection('users').doc(u.uid).get();
        const data = doc.data() || {};
        user = { id: u.uid, name: data.name || u.email.split('@')[0], email: u.email };
        localStorage.setItem('user', JSON.stringify(user));
      } catch (e) {
        console.error("Auth sync error:", e);
      }
    }
    initApp();
  }
});

function initApp() {
  if (window.appInitialized) return;
  window.appInitialized = true;

  applyTheme();
  const userNameEl = document.getElementById('userName');
  if (userNameEl) userNameEl.textContent = user.name;
  const userAvatarEl = document.getElementById('userAvatar');
  if (userAvatarEl) userAvatarEl.textContent = user.name[0].toUpperCase();

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      dark = !dark; localStorage.setItem('theme', dark ? 'dark' : 'light'); applyTheme();
    });
  }
  lucide.createIcons();
  loadProfile().then(() => nav('overview'));
}

// ─── Globals ──────────────────────────────────────────────────────────────────
let currentPage = 'overview';
let subjectData = [];
let chartInstances = {};
let dark = localStorage.getItem('theme') === 'dark';

const PAGE_TITLES = {
  overview: 'Dashboard', profile: 'Student Profile', planner: 'Study Planner',
  prediction: 'AI Prediction', risk: 'Risk Detection',
  cgpa: 'CGPA Planner', adaptive: 'Adaptive Engine', placement: 'Placement Mode',
  burnout: 'Burnout Detector'
};

function riskBadge(level) {
  const colors = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };
  const labels = { low: 'LOW', medium: 'MED', high: 'HIGH' };
  return `<span class="badge" style="background:${colors[level] || '#64748b'}20; color:${colors[level] || '#64748b'}; border:1px solid ${colors[level] || '#64748b'}40;">${(labels[level] || level).toUpperCase()}</span>`;
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const btn = document.getElementById('themeToggle');
  if (btn) {
    btn.innerHTML = dark
      ? '<i data-lucide="moon" style="width:17px;height:17px;"></i>'
      : '<i data-lucide="sun" style="width:17px;height:17px;"></i>';
    lucide.createIcons();
  }
  if (typeof Chart !== 'undefined') {
    Chart.defaults.color = dark ? '#94a3b8' : '#64748b';
    Chart.defaults.borderColor = dark ? '#1e3a5f' : '#e2e8f0';
  }
}

// ─── Navigation ───────────────────────────────────────────────────────────────
function nav(page) {
  currentPage = page;
  const topbarTitle = document.getElementById('topbarTitle');
  if (topbarTitle) topbarTitle.textContent = PAGE_TITLES[page] || page;

  document.querySelectorAll('.sidebar-link').forEach(l => {
    l.classList.toggle('active', l.dataset.page === page);
  });
  closeSidebar();

  // Destroy old charts
  Object.values(chartInstances).forEach(c => { try { c.destroy(); } catch { } });
  chartInstances = {};

  const content = document.getElementById('pageContent');
  if (content) {
    content.innerHTML = `<div class="fade-in">${getPage(page)}</div>`;
  }
  lucide.createIcons();

  // Post-render logic
  if (page === 'overview') renderOverviewCharts();
  if (page === 'profile') initProfileForm();
  if (page === 'planner') window.initPlanner && window.initPlanner();
  if (page === 'prediction') window.initPrediction && window.initPrediction();
  if (page === 'risk') window.initRisk && window.initRisk();
  if (page === 'cgpa') window.initCgpa && window.initCgpa();
  if (page === 'adaptive') window.initAdaptive && window.initAdaptive();
  if (page === 'placement') window.initPlacement && window.initPlacement();
  if (page === 'burnout') window.initBurnout && window.initBurnout();
}

function getPage(page) {
  const pages = {
    overview: pageOverview(), profile: pageProfile(), planner: pagePlanner(),
    prediction: pagePrediction(), risk: pageRisk(),
    cgpa: pageCgpa(), adaptive: pageAdaptive(), placement: pagePlacement(),
    burnout: pageBurnout()
  };
  return pages[page] || `<div class="card"><p>Page not found.</p></div>`;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebarOverlay').classList.toggle('open');
}
function closeSidebar() {
  const sb = document.getElementById('sidebar');
  const sbo = document.getElementById('sidebarOverlay');
  if (sb) sb.classList.remove('open');
  if (sbo) sbo.classList.remove('open');
}
function logout() {
  auth.signOut().then(() => {
    localStorage.removeItem('user');
    localStorage.removeItem('profile');
    localStorage.removeItem('subjects');
    window.location.href = '/login';
  });
}

// ─── PAGE HTML: Dashboard Overview ───────────────────────────────────────────
function pageOverview() {
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');
  const subjects = JSON.parse(localStorage.getItem('subjects') || '[]');
  const mode = profile.mode || 'semester';
  const modeLabels = { semester: 'Semester Mode', placement: 'Placement Mode', balanced: 'Balanced Mode' };

  return `
  <div class="grid-3" style="margin-bottom:1.5rem;">
    <div class="stat-card">
      <div class="stat-label">Current Status</div>
      <div class="stat-value text-teal" style="font-size:1.5rem;" id="modeBadge">${modeLabels[mode]}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Subjects</div>
      <div class="stat-value">${subjects.length}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Attendance Avg</div>
      <div class="stat-value">${subjects.length ? Math.round(subjects.reduce((a, b) => a + Number(b.attendance), 0) / subjects.length) : 0}%</div>
    </div>
  </div>
  
  <div style="display:grid;grid-template-columns:2fr 1fr;gap:1.5rem;">
    <div class="card">
      <div class="section-title" style="margin-bottom:1.5rem;">📊 Performance Overview</div>
      <canvas id="overviewChart"></canvas>
    </div>
    <div class="card">
      <div class="section-title" style="margin-bottom:1rem;">⚡ Quick Actions</div>
      <div style="display:flex;flex-direction:column;gap:0.75rem;">
        <button class="btn btn-teal w-full" onclick="nav('prediction')">Predict Sem GPA</button>
        <button class="btn btn-ghost w-full" onclick="nav('planner')">Update Timetable</button>
        <button class="btn btn-ghost w-full" onclick="nav('profile')">Edit Profile</button>
      </div>
    </div>
  </div>`;
}

function renderOverviewCharts() {
  const subs = JSON.parse(localStorage.getItem('subjects') || '[]');
  if (!subs.length) return;
  const ctx = document.getElementById('overviewChart');
  if (!ctx) return;
  if (typeof Chart !== 'undefined') {
    chartInstances['overview'] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: subs.map(s => s.name),
        datasets: [{
          label: 'Attendance %',
          data: subs.map(s => s.attendance),
          borderColor: '#0d9488',
          backgroundColor: '#0d948820',
          fill: true,
          tension: 0.4
        }]
      },
      options: { responsive: true, scales: { y: { beginAtZero: true, max: 100 } } }
    });
  }
}

// ─── PAGE HTML: Student Profile ──────────────────────────────────────────────
function pageProfile() {
  const profile = JSON.parse(localStorage.getItem('profile') || '{}');
  subjectData = JSON.parse(localStorage.getItem('subjects') || '[]');

  return `
  <form onsubmit="saveProfile(event)">
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem;">
    <div class="card">
      <div class="section-title" style="margin-bottom:1.25rem;">📝 Basic Details</div>
      <div style="display:flex;flex-direction:column;gap:1rem;">
        <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" value="${user.name}" readonly style="background:var(--bg);"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
          <div class="form-group"><label class="form-label">Branch</label>
            <select class="form-input form-select" id="branch"><option ${profile.branch === 'CSE' ? 'selected' : ''}>CSE</option><option ${profile.branch === 'ECE' ? 'selected' : ''}>ECE</option><option ${profile.branch === 'ME' ? 'selected' : ''}>ME</option><option ${profile.branch === 'CE' ? 'selected' : ''}>CE</option></select>
          </div>
          <div class="form-group"><label class="form-label">Semester</label><input class="form-input" type="number" id="semester" value="${profile.semester || 4}" min="1" max="8"></div>
        </div>
        <div class="form-group"><label class="form-label">Roll Number</label><input class="form-input" id="rollNo" value="${profile.roll_number || ''}" placeholder="e.g. 21X01A0501"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;">
          <div class="form-group"><label class="form-label">Current CGPA</label><input class="form-input" type="number" step="0.01" id="prevGpa" value="${profile.previous_gpa || 0}"></div>
          <div class="form-group"><label class="form-label">Target CGPA</label><input class="form-input" type="number" step="0.01" id="targetCgpa" value="${profile.target_cgpa || 8.5}"></div>
        </div>
      </div>
    </div>
    
    <div class="card">
      <div class="section-title" style="margin-bottom:1.25rem;">🎯 Study Mode</div>
      <p class="text-sm text-muted" style="margin-bottom:1rem;">Choose how the AI should prioritize your schedule.</p>
      <input type="hidden" id="studyMode" value="${profile.mode || 'semester'}">
      <div style="display:flex;flex-direction:column;gap:0.75rem;">
        <div class="mode-card ${profile.mode === 'semester' ? 'selected' : ''}" onclick="selectMode('semester', event)">
          <strong>📚 Semester Excellence</strong><p class="text-xs">Focus purely on academic subjects and GPA.</p>
        </div>
        <div class="mode-card ${profile.mode === 'placement' ? 'selected' : ''}" onclick="selectMode('placement', event)">
          <strong>💼 Placement Ready</strong><p class="text-xs">Balanced mix of academics and DSA/Aptitude.</p>
        </div>
        <div class="mode-card ${profile.mode === 'balanced' ? 'selected' : ''}" onclick="selectMode('balanced', event)">
          <strong>⚖️ Balanced Growth</strong><p class="text-xs">Equal focus on skills, projects and studies.</p>
        </div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:1.5rem;">
    <div class="section-header">
      <div><div class="section-title">📚 Subjects & Marks</div><div class="section-subtitle">Add your current semester subjects and internal marks</div></div>
      <button type="button" class="btn btn-teal btn-sm" onclick="addSubject()">+ Add Subject</button>
    </div>
    <div style="overflow-x:auto; margin-top:1.5rem;">
      <table class="data-table">
        <thead><tr><th>Subject Name</th><th>Credits</th><th>Difficulty</th><th>Attendance%</th><th>Mid 1 (30)</th><th>Mid 2 (30)</th><th>Action</th></tr></thead>
        <tbody>
          ${subjectData.map((s, i) => `
          <tr>
            <td><input class="form-input text-sm" value="${s.name}" onchange="updateSub(${i},'name',this.value)" placeholder="e.g. OS"></td>
            <td><input class="form-input text-sm" type="number" value="${s.credits}" onchange="updateSub(${i},'credits',this.value)" style="width:60px;"></td>
            <td>
              <select class="form-input form-select text-sm" onchange="updateSub(${i},'difficulty',this.value)">
                <option value="easy" ${s.difficulty === 'easy' ? 'selected' : ''}>Easy</option>
                <option value="medium" ${s.difficulty === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="hard" ${s.difficulty === 'hard' ? 'selected' : ''}>Hard</option>
              </select>
            </td>
            <td><input class="form-input text-sm" type="number" value="${s.attendance}" onchange="updateSub(${i},'attendance',this.value)" style="width:80px;"></td>
            <td><input class="form-input text-sm" type="number" value="${s.mid1}" onchange="updateSub(${i},'mid1',this.value)" style="width:70px;"></td>
            <td><input class="form-input text-sm" type="number" value="${s.mid2}" onchange="updateSub(${i},'mid2',this.value)" style="width:70px;"></td>
            <td><button type="button" class="btn-icon" onclick="removeSub(${i})"><i data-lucide="trash-2" style="width:16px;color:#ef4444;"></i></button></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div style="margin-top:2rem;display:flex;justify-content:flex-end;">
      <button type="submit" class="btn btn-teal" id="saveProfileBtn">
        <span id="saveBtnText">Save All Changes</span>
        <div class="spinner hidden" id="saveSpinner"></div>
      </button>
    </div>
  </div>
  </form>`;
}

async function loadProfile() {
  try {
    const doc = await db.collection('student_profiles').doc(user.id).get();
    if (doc.exists) {
      const data = doc.data();
      localStorage.setItem('profile', JSON.stringify(data));
      localStorage.setItem('subjects', JSON.stringify(data.subjects || []));
      subjectData = data.subjects || [];
    }
  } catch (e) { console.error("Error loading profile:", e); }
}

function initProfileForm() { lucide.createIcons(); }

function selectMode(mode, event) {
  document.getElementById('studyMode').value = mode;
  document.querySelectorAll('.mode-card').forEach(c => c.classList.remove('selected'));
  if (event) event.currentTarget.classList.add('selected');
}

function addSubject() {
  subjectData.push({ name: '', credits: 3, difficulty: 'medium', attendance: 75, mid1: 0, mid2: 0 });
  localStorage.setItem('subjects', JSON.stringify(subjectData));
  nav('profile');
}

function removeSub(i) {
  subjectData.splice(i, 1);
  localStorage.setItem('subjects', JSON.stringify(subjectData));
  nav('profile');
}

function updateSub(i, field, val) {
  if (!subjectData[i]) return;
  if (['credits', 'attendance', 'mid1', 'mid2'].includes(field)) val = Number(val);
  subjectData[i][field] = val;
  localStorage.setItem('subjects', JSON.stringify(subjectData));
}

async function saveProfile(e) {
  if (e) e.preventDefault();
  const btn = document.getElementById('saveProfileBtn');
  const sp = document.getElementById('saveSpinner');
  if (btn) btn.disabled = true;
  if (sp) sp.classList.remove('hidden');

  const payload = {
    user_id: user.id,
    branch: document.getElementById('branch').value,
    semester: Number(document.getElementById('semester').value),
    roll_number: document.getElementById('rollNo').value,
    previous_gpa: Number(document.getElementById('prevGpa').value),
    target_cgpa: Number(document.getElementById('targetCgpa').value),
    mode: document.getElementById('studyMode').value,
    subjects: subjectData
  };

  try {
    await db.collection('student_profiles').doc(user.id).set(payload, { merge: true });
    localStorage.setItem('profile', JSON.stringify(payload));
    const labels = { semester: 'Semester Mode', placement: 'Placement Mode', balanced: 'Balanced Mode' };
    const badge = document.getElementById('modeBadge');
    if (badge) badge.textContent = labels[payload.mode];
    window.toast('Profile saved successfully!', 'success');
  } catch (e) {
    console.error("Error saving profile:", e);
    window.toast('Failed to save profile', 'error');
  }
  if (btn) btn.disabled = false;
  if (sp) sp.classList.add('hidden');
}
