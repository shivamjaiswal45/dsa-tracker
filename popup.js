'use strict';

const KEY_P = 'dsaProblems';
const KEY_S = 'dsaStreak';

function loadProblems() {
  try { return JSON.parse(localStorage.getItem(KEY_P) || '[]'); } catch { return []; }
}
function save(arr) { localStorage.setItem(KEY_P, JSON.stringify(arr)); }
function loadStreak() {
  try { return JSON.parse(localStorage.getItem(KEY_S) || '{"count":0,"last":""}'); } catch { return { count: 0, last: '' }; }
}
function saveStreak(s) { localStorage.setItem(KEY_S, JSON.stringify(s)); }

function todayStr() { return new Date().toISOString().slice(0, 10); }

function touchStreak() {
  const today = todayStr();
  const s = loadStreak();
  if (s.last === today) return s;
  const yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  s.count = s.last === yest ? s.count + 1 : 1;
  s.last = today;
  saveStreak(s);
  return s;
}

let problems = loadProblems();
let selDiff   = 'Easy';
let selStatus = 'Solved';

const $ = id => document.getElementById(id);

function updateHero() {
  const solved = problems.filter(p => p.status === 'Solved');
  $('hTotal').textContent = solved.length;
  $('hEasy').textContent  = solved.filter(p => p.difficulty === 'Easy').length;
  $('hMed').textContent   = solved.filter(p => p.difficulty === 'Medium').length;
  $('hHard').textContent  = solved.filter(p => p.difficulty === 'Hard').length;
  $('hStreak').textContent = loadStreak().count;
}

document.querySelectorAll('.nav-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    btn.classList.add('active');
    const view = $('view-' + btn.dataset.view);
    view.classList.add('active');
    if (btn.dataset.view === 'list')  renderList();
    if (btn.dataset.view === 'stats') renderStats();
  });
});

function makeChipGroup(groupId, setter) {
  document.querySelectorAll(`#${groupId} .chip`).forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll(`#${groupId} .chip`).forEach(x => x.classList.remove('active'));
      c.classList.add('active');
      setter(c.dataset.val);
    });
  });
}
makeChipGroup('diffGroup',   v => { selDiff = v; });
makeChipGroup('statusGroup', v => { selStatus = v; });

$('saveBtn').addEventListener('click', () => {
  const name = $('fName').value.trim();
  if (!name) { toast('Enter a problem name.', true); return; }

  const p = {
    id: Date.now(),
    name,
    difficulty: selDiff,
    status: selStatus,
    topic: $('fTopic').value || 'Other',
    notes: $('fNotes').value.trim(),
    url: $('fUrl').value.trim(),
    date: new Date().toISOString()
  };

  problems.unshift(p);
  save(problems);
  if (selStatus === 'Solved') touchStreak();
  resetLog();
  updateHero();
  toast('Saved!');
});

function resetLog() {
  $('fName').value = '';
  $('fNotes').value = '';
  $('fUrl').value = '';
  $('fTopic').value = '';
  selDiff = 'Easy';
  selStatus = 'Solved';
  document.querySelectorAll('#diffGroup .chip').forEach(c => c.classList.remove('active'));
  document.querySelector('#diffGroup [data-val="Easy"]').classList.add('active');
  document.querySelectorAll('#statusGroup .chip').forEach(c => c.classList.remove('active'));
  document.querySelector('#statusGroup [data-val="Solved"]').classList.add('active');
}

function toast(msg, err) {
  const el = $('toast');
  el.textContent = msg;
  el.className = 'toast show' + (err ? ' err' : '');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2000);
}

function esc(s) {
  if (!s) return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function renderList() {
  const q    = ($('searchQ').value || '').toLowerCase();
  const diff = $('filterD').value;
  const stat = $('filterS').value;

  const list = problems.filter(p => {
    return (!q || p.name.toLowerCase().includes(q) || (p.topic||'').toLowerCase().includes(q))
        && (!diff || p.difficulty === diff)
        && (!stat || p.status === stat);
  });

  const el = $('problemList');

  if (!list.length) {
    el.innerHTML = `<p class="empty">${problems.length ? 'No matches.' : 'No problems logged yet.\nStart grinding! 🔥'}</p>`;
    return;
  }

  el.innerHTML = list.map(p => {
    const nameHtml = p.url
      ? `<a href="${esc(p.url)}" target="_blank">${esc(p.name)}</a>`
      : esc(p.name);
    return `<div class="p-card">
      <div class="p-dot d-${p.difficulty}"></div>
      <div class="p-body">
        <div class="p-name">${nameHtml}</div>
        <div class="p-meta">
          <span class="tag">${esc(p.topic||'Other')}</span>
          <span class="tag tag-status-${p.status}">${p.status}</span>
          <span class="p-date">${fmtDate(p.date)}</span>
        </div>
        ${p.notes ? `<div style="font-size:11px;color:var(--ink3);margin-top:3px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${esc(p.notes)}</div>` : ''}
      </div>
      <button class="p-del" data-id="${p.id}" title="Delete">✕</button>
    </div>`;
  }).join('');

  el.querySelectorAll('.p-del').forEach(btn => {
    btn.addEventListener('click', () => {
      problems = problems.filter(p => p.id !== Number(btn.dataset.id));
      save(problems);
      updateHero();
      renderList();
    });
  });
}

$('searchQ').addEventListener('input', renderList);
$('filterD').addEventListener('change', renderList);
$('filterS').addEventListener('change', renderList);

function renderStats() {
  renderTopics();
  renderHeat();
}

function renderTopics() {
  const counts = {};
  problems.filter(p => p.status === 'Solved').forEach(p => {
    const t = p.topic || 'Other';
    counts[t] = (counts[t] || 0) + 1;
  });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const el = $('topicBars');

  if (!sorted.length) {
    el.innerHTML = '<p class="empty" style="padding:12px 0">Solve problems to see breakdown.</p>';
    return;
  }

  const max = sorted[0][1];
  el.innerHTML = sorted.map(([t, n]) => {
    const pct = Math.round((n / max) * 100);
    return `<div class="t-row">
      <div class="t-name" title="${esc(t)}">${esc(t)}</div>
      <div class="t-track"><div class="t-fill" style="width:${pct}%"></div></div>
      <div class="t-num">${n}</div>
    </div>`;
  }).join('');
}

function renderHeat() {
  const el = $('heatRow');
  const counts = {};
  problems.forEach(p => {
    const d = p.date.slice(0, 10);
    counts[d] = (counts[d] || 0) + 1;
  });

  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    days.push(d);
  }

  el.innerHTML = days.map(d => {
    const n = counts[d] || 0;
    const cls = n === 0 ? '' : n === 1 ? 'h1' : n <= 3 ? 'h2' : 'h3';
    const lbl = new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }).replace(' ', '\n');
    const shortLbl = new Date(d).getDate();
    return `<div class="heat-cell" title="${d}: ${n} problem${n!==1?'s':''}">
      <div class="heat-box ${cls}"></div>
      <div class="heat-lbl">${shortLbl}</div>
    </div>`;
  }).join('');
}

updateHero();
